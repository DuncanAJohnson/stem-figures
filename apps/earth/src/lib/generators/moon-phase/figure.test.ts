import { describe, expect, it } from 'vitest'
import { fractionLit, litFacePath } from '../../astro/lighting'
import { answerLines, buildMoonFace, describe as describeFigure, oneAngle, percentText, phaseName, rowAngles } from './figure'
import { STARTERS } from './presets'
import { moonPhaseSettings, type MoonPhaseSettings } from './settings'

const settingsOf = (query: string) => moonPhaseSettings.fromParams(new URLSearchParams(query))
const tidy = (p: Partial<MoonPhaseSettings>) => moonPhaseSettings.tidy({ ...moonPhaseSettings.defaults, ...p })

describe('the phase', () => {
  it('comes from a name, a percent with waxing or waning, or days since new', () => {
    expect(oneAngle(settingsOf('phase=firstQuarter'))).toBe(90)
    expect(oneAngle(settingsOf('setBy=percent&percent=50&waxing=waning'))).toBeCloseTo(270)
    expect(oneAngle(settingsOf('setBy=days&days=14.765'))).toBeCloseTo(180)
  })

  it('draws quarters exactly half lit, not a quarter lit', () => {
    for (const phase of ['firstQuarter', 'thirdQuarter']) {
      const s = settingsOf(`phase=${phase}`)
      expect(fractionLit(oneAngle(s))).toBeCloseTo(0.5)
      expect(percentText(oneAngle(s))).toBe('50%')
    }
  })

  it('takes "1% illuminated, waning" and keeps it 1%', () => {
    const s = settingsOf('setBy=percent&percent=1&waxing=waning')
    const a = oneAngle(s)
    expect(percentText(a)).toBe('1%')
    expect(phaseName(a)).toBe('Waning crescent')
    // waning: lit on the left from the Northern Hemisphere
    const d = litFacePath({ x: 0, y: 0 }, 10, a, 'northern')!
    expect(d).toMatch(/^M0 -10A10 10 0 0 0 0 10/)
  })

  it('keeps tiny slivers from printing as 0% or 100%', () => {
    expect(percentText(oneAngle(settingsOf('setBy=percent&percent=0.04')))).toBe('0.1%')
    expect(percentText(oneAngle(settingsOf('setBy=percent&percent=99.97')))).toBe('99.9%')
    expect(percentText(0)).toBe('0%')
    expect(percentText(180)).toBe('100%')
  })

  it('a waning percent and a waxing one mirror each other', () => {
    const wax = oneAngle(settingsOf('setBy=percent&percent=30'))
    const wane = oneAngle(settingsOf('setBy=percent&percent=30&waxing=waning'))
    expect(wax + wane).toBeCloseTo(360)
    expect(litFacePath({ x: 0, y: 0 }, 10, wax, 'southern')).toBe(litFacePath({ x: 0, y: 0 }, 10, wane, 'northern'))
  })
})

describe('the one-face view', () => {
  it('draws one face, or two for both hemispheres side by side', () => {
    expect(buildMoonFace(settingsOf('')).faces).toHaveLength(1)
    const both = buildMoonFace(settingsOf('hemisphere=both&caption=name'))
    expect(both.faces.map((f) => f.hemisphere)).toEqual(['northern', 'southern'])
    expect(both.words.map((w) => w.text)).toEqual(['Northern Hemisphere', 'Waxing crescent', 'Southern Hemisphere', 'Waxing crescent'])
  })

  it('captions with the name, the percent, both or a blank line', () => {
    const words = (caption: string) => buildMoonFace(settingsOf(`phase=full&caption=${caption}`)).words
    expect(words('none')).toEqual([])
    expect(words('name').map((w) => w.text)).toEqual(['Full moon'])
    expect(words('both').map((w) => w.text)).toEqual(['Full moon', '100% lit'])
    expect(words('blank')[0].blank).toBeTruthy()
  })

  it('keeps the words under the face', () => {
    const f = buildMoonFace(settingsOf('caption=both'))
    const face = f.faces[0]
    for (const w of f.words) expect(w.y - w.size).toBeGreaterThan(face.y + face.r)
    expect(f.height).toBeGreaterThan(f.words.at(-1)!.y)
  })
})

describe('the row view', () => {
  it('starts as four answer choices labeled (1) to (4)', () => {
    const s = settingsOf('view=row')
    const f = buildMoonFace(s)
    expect(f.faces).toHaveLength(4)
    expect(f.words.map((w) => w.text)).toEqual(['(1)', '(2)', '(3)', '(4)'])
    expect(rowAngles(s)).toEqual([45, 315, 135, 225])
  })

  it('takes a percent for any face', () => {
    const s = settingsOf('view=row&f2=percent&p2=62&w2=waning')
    expect(percentText(rowAngles(s)[1])).toBe('62%')
    expect(phaseName(rowAngles(s)[1])).toBe('Waning gibbous')
  })

  it('splits into two rows that don’t overlap', () => {
    const f = buildMoonFace(tidy(STARTERS.find((p) => p.name === 'All eight phases in order')!.settings))
    expect(new Set(f.faces.map((x) => x.y)).size).toBe(2)
    const words = f.words.filter((w) => w.text)
    for (const a of words)
      for (const b of words) {
        if (a === b || Math.abs(a.y - b.y) > 1) continue
        const half = (w: typeof a) => (w.text.length * w.size * 0.56) / 2
        expect(Math.abs(a.x - b.x)).toBeGreaterThan(half(a) + half(b))
      }
    for (const w of words) for (const face of f.faces) if (Math.abs(w.x - face.x) < 1) expect(Math.abs(w.y - face.y)).toBeGreaterThan(face.r)
  })

  it('has no two-row option and no "both" hemisphere with too few faces or in a row', () => {
    const s = settingsOf('view=row&count=3&rows=2&hemisphere=both')
    expect(s.rows).toBe('1')
    expect(s.hemisphere).toBe('northern')
  })

  it('labels days and adds the percent under each', () => {
    const f = buildMoonFace(settingsOf('view=row&count=2&itemLabels=days&showPercent=1&f1=firstQuarter&f2=full'))
    expect(f.words.map((w) => w.text)).toEqual(['Day 1', '50% lit', 'Day 2', '100% lit'])
  })
})

describe('the answer key', () => {
  it('names each face and its percent', () => {
    expect(answerLines(settingsOf('phase=firstQuarter'))).toEqual(['First quarter, 50% lit'])
    const lines = answerLines(settingsOf('view=row&count=6'))
    expect(lines).toHaveLength(3)
    expect(lines[0]).toBe('(1): Waxing crescent, 15% lit; (2): Waning crescent, 15% lit')
    expect(lines[2]).toContain('(6): First quarter, 50% lit')
  })
})

describe('settings', () => {
  it('fall back to the defaults and clamp numbers', () => {
    const s = settingsOf('percent=140&tilt=-200&count=12&view=nope')
    expect(s.percent).toBe(100)
    expect(s.tilt).toBe(-90)
    expect(s.count).toBe(8)
    expect(s.view).toBe('one')
    expect(moonPhaseSettings.toQuery(moonPhaseSettings.defaults)).toBe('')
  })

  it('every starting point builds and describes itself', () => {
    for (const p of STARTERS) {
      const s = tidy(p.settings)
      expect(s.view).toBe(p.view)
      const f = buildMoonFace(s)
      expect(f.faces.length).toBeGreaterThan(0)
      expect(f.width).toBeGreaterThan(0)
      expect(answerLines(s).join(' ')).toMatch(/lit/)
      expect(describeFigure(s)).toMatch(/Moon/)
    }
  })

  it('a new moon is still an outlined circle with no lit sliver', () => {
    expect(litFacePath({ x: 0, y: 0 }, 10, oneAngle(settingsOf('phase=new')))).toBe('')
  })
})
