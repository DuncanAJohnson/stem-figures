// Orbit and Eccentricity: the science (e = d ÷ L at the printed size, the Sun
// at a focus, equal-area wedges), the settings' rules, and every starting
// point drawing with its labels clear of each other.

import { describe, expect, it } from 'vitest'
import { PX_PER_CM, polygonArea } from '$lib/astro/ellipse'
import { distance } from '$lib/shared/geom'
import { boxesMeet, textBox, boxAround } from '$lib/shared/placement'
import { WEDGE_SPAN, answerLines, buildOrbit, cmText, measurements, printInches } from './figure'
import { orbitSettings, type OrbitSettings } from './settings'
import { STARTS, settingsFor, startOf } from './starts'

const make = (over: Partial<OrbitSettings> = {}) => orbitSettings.tidy({ ...orbitSettings.defaults, ...over })

describe('the orbit', () => {
  it('prints the major axis at its length in cm, and d ÷ L gives e back', () => {
    for (const e of [0, 0.017, 0.2, 0.4, 0.75, 0.95]) {
      for (const cm of [6, 10, 16]) {
        const fig = buildOrbit(make({ e, cm }))
        const L = 2 * fig.o.a
        expect(L).toBeCloseTo(cm * PX_PER_CM, 6)
        const d = fig.foci.length === 2 ? distance(fig.foci[0], fig.foci[1]) : 0
        expect(Math.round((d / L) * 1000) / 1000).toBe(e)
      }
    }
  })

  it('keeps the foci apart and the shape right when turned', () => {
    for (const orientation of ['horizontal', 'vertical', 'tilted'] as const) {
      for (const sunAt of ['left', 'right', 'none'] as const) {
        const fig = buildOrbit(make({ e: 0.4, orientation, sunAt }))
        expect(distance(fig.foci[0], fig.foci[1]) / (2 * fig.o.a)).toBeCloseTo(0.4, 9)
      }
    }
  })

  it('puts the Sun at a focus, not the center', () => {
    const fig = buildOrbit(make({ e: 0.5 }))
    expect(fig.sun).not.toBeNull()
    expect(fig.sun!.at).toEqual(fig.foci[0])
    expect(distance(fig.sun!.at, fig.o.center)).toBeCloseTo(fig.o.c, 9)
    expect(fig.o.c).toBeGreaterThan(0)
  })

  it('draws Earth’s orbit as nearly a circle', () => {
    const fig = buildOrbit(make({ planet: 'earth' }))
    expect(fig.o.e).toBe(0.017)
    expect(fig.o.b / fig.o.a).toBeGreaterThan(0.9998)
  })

  it('leaves out the Sun when it is at neither focus', () => {
    expect(buildOrbit(make({ sunAt: 'none' })).sun).toBeNull()
  })

  it('draws a circle with one focus at e = 0', () => {
    const fig = buildOrbit(make({ e: 0 }))
    expect(fig.foci).toHaveLength(1)
    expect(fig.o.a).toBe(fig.o.b)
  })
})

describe('Kepler’s second law', () => {
  it('makes wedges with really equal areas', () => {
    for (const e of [0.2, 0.55, 0.9]) {
      for (const wedgeCount of ['2', '3'] as const) {
        const fig = buildOrbit(make({ e, wedges: true, wedgeCount }))
        const polys = fig.wedges.map((d) => [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => ({ x: +m[1], y: +m[2] })))
        expect(polys).toHaveLength(Number(wedgeCount))
        const areas = polys.map(polygonArea)
        const expected = (Math.PI * fig.o.a * fig.o.b * WEDGE_SPAN) / 360
        for (const a of areas) expect(Math.abs(a - expected) / expected).toBeLessThan(0.01)
      }
    }
  })
})

describe('measuring and the answer key', () => {
  it('works out what a ruler gives', () => {
    expect(measurements(make({ e: 0.4, cm: 10 }))).toMatchObject({ d: 4, dRuler: 4, eRuler: 0.4 })
    expect(measurements(make({ planet: 'earth', cm: 10 })).eRuler).toBe(0.02)
  })

  it('writes lengths to the tenth or the hundredth', () => {
    expect(cmText(4)).toBe('4.0 cm')
    expect(cmText(1.1)).toBe('1.1 cm')
    expect(cmText(0.93)).toBe('0.93 cm')
  })

  it('gives e as a ratio, never in centimeters', () => {
    const lines = answerLines(make({ planet: 'mars', measure: 'values', answerKey: true }))
    expect(lines[0]).toBe('Mars: e = d ÷ L = 0.093')
    expect(lines.join(' ')).not.toMatch(/cm/)
  })

  it('names the fastest and slowest positions', () => {
    expect(answerLines(make({ e: 0.5, positions: 4 }))[1]).toBe('Fastest, and strongest gravity, at A; slowest at C')
    expect(answerLines(make({ e: 0.5, positions: 3 }))[1]).toMatch(/at A; slowest at B and C$/)
    expect(answerLines(make({ e: 0.5, positions: 4, positionLabels: 'names' }))[1]).toMatch(/at perihelion; slowest at aphelion$/)
  })

  it('prints at the figure’s own width in inches', () => {
    const s = make()
    const fig = buildOrbit(s)
    expect(printInches(s, fig)).toBeCloseTo((fig.width + 32) / 96, 9)
  })

  it('makes the 1 cm check bar exactly 1 cm', () => {
    const bar = buildOrbit(make()).checkBar!
    expect(distance(bar.from, bar.to)).toBeCloseTo(PX_PER_CM, 9)
  })
})

describe('settings', () => {
  it('starts as a 10 cm orbit with e = 0.400 and the Sun at the left focus', () => {
    expect(orbitSettings.defaults).toMatchObject({ planet: 'custom', e: 0.4, cm: 10, sunAt: 'left', positions: 0, wedges: false })
  })

  it('takes a planet’s eccentricity from the tables', () => {
    expect(make({ planet: 'mercury', e: 0.5 }).e).toBe(0.206)
    expect(make({ planet: 'halley' }).e).toBe(0.967)
  })

  it('rounds and clamps what is typed', () => {
    const s = orbitSettings.tidy({ e: 0.12345, cm: 40, positions: 3.6 })
    expect(s).toMatchObject({ e: 0.123, cm: 16, positions: 4 })
    expect(orbitSettings.tidy({ e: 3 }).e).toBe(0.967)
  })

  it('reads its starting point back', () => {
    for (const start of STARTS) {
      const s = orbitSettings.tidy(settingsFor(start, orbitSettings.defaults, orbitSettings.defaults))
      expect(startOf(s, orbitSettings.defaults)).toBe(start.id)
    }
  })
})

describe('every starting point', () => {
  const variants: Partial<OrbitSettings>[] = [{}, { orientation: 'vertical' }, { orientation: 'tilted' }, { sunAt: 'right' }]
  for (const start of STARTS) {
    for (const v of variants) {
      it(`${start.name} ${JSON.stringify(v)} draws with labels apart and inside`, () => {
        const s = orbitSettings.tidy({ ...settingsFor(start, orbitSettings.defaults, orbitSettings.defaults), ...v })
        const fig = buildOrbit(s)
        expect(fig.width).toBeGreaterThan(0)
        const boxes = fig.labels.map((l) => {
          const t = textBox(l.blank ? '___________' : l.text, l.size)
          return boxAround({ x: l.at.x + fig.shift.x, y: l.at.y + fig.shift.y }, t.halfWidth - 1, t.halfHeight - 1)
        })
        for (const b of boxes) {
          expect(b.left).toBeGreaterThanOrEqual(0)
          expect(b.top).toBeGreaterThanOrEqual(0)
          expect(b.right).toBeLessThanOrEqual(fig.width)
          expect(b.bottom).toBeLessThanOrEqual(fig.height)
        }
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) expect(boxesMeet(boxes[i], boxes[j])).toBe(false)
        expect(answerLines(s).length).toBeGreaterThan(0)
      })
    }
  }
})
