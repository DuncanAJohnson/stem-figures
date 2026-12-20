// Seasons: the science (seasons by hemisphere, the direct ray, day length,
// axes parallel and lines that follow the tilt), the settings, and every
// example building.

import { describe, expect, it } from 'vitest'
import { project } from '$lib/astro/sphere'
import { answerLines, buildSeasons, oneEarthView } from './figure'
import {
  dayLength, directRayLatitude, noonAltitude, orbitPositions, parseLatitudes, positionOf, seasonLabel, seasonOn,
} from './science'
import { EXAMPLES } from './examples'
import { seasonsSettings, type SeasonsSettings } from './settings'

const make = (over: Partial<SeasonsSettings>) => seasonsSettings.tidy({ ...seasonsSettings.defaults, ...over })

describe('seasons by hemisphere', () => {
  it('gives the Southern Hemisphere the opposite season', () => {
    expect(seasonOn('jun', 'north')).toBe('summer')
    expect(seasonOn('jun', 'south')).toBe('winter')
    expect(seasonOn('dec', 'south')).toBe('summer')
    expect(seasonOn('mar', 'north')).toBe('spring')
    expect(seasonOn('mar', 'south')).toBe('fall')
  })

  it('orders the positions the way Earth goes, from March', () => {
    expect(orbitPositions(4).map((p) => p.date)).toEqual(['Mar 21', 'Jun 21', 'Sep 23', 'Dec 21'])
    const eight = orbitPositions(8)
    expect(eight.map((p) => p.event)).toEqual(['mar', null, 'jun', null, 'sep', null, 'dec', null])
    expect(eight[1]).toMatchObject({ date: 'May 6', north: 'spring', south: 'fall' })
    expect(positionOf('jun', 8)).toBe(2)
  })

  it('names the solstices and equinoxes for the chosen hemisphere', () => {
    const jun = orbitPositions(4)[1]
    expect(seasonLabel(jun, 'north')).toEqual(['Summer solstice'])
    expect(seasonLabel(jun, 'south')).toEqual(['Winter solstice'])
    expect(seasonLabel(jun, 'both')).toEqual(['North: summer', 'South: winter'])
  })
})

describe('the Sun', () => {
  it('puts the direct ray at the tilt in June and minus the tilt in December', () => {
    expect(directRayLatitude('jun', 23.5)).toBe(23.5)
    expect(directRayLatitude('dec', 23.5)).toBe(-23.5)
    expect(directRayLatitude('mar', 23.5)).toBe(0)
    expect(directRayLatitude('sep', 40)).toBe(0)
    expect(directRayLatitude('jun', 40)).toBe(40)
  })

  it('works out day length and the noon Sun', () => {
    expect(dayLength(40, 0)).toBe(12)
    expect(dayLength(66.5, 23.5)).toBeCloseTo(24, 4)
    expect(dayLength(70, 23.5)).toBe(24)
    expect(dayLength(-70, 23.5)).toBe(0)
    expect(dayLength(0, 23.5)).toBeCloseTo(12, 6)
    expect(dayLength(40, 23.5)).toBeCloseTo(14.8, 0)
    expect(dayLength(40, 23.5) + dayLength(-40, 23.5)).toBeCloseTo(24, 6)
    expect(noonAltitude(23.5, 23.5)).toBe(90)
    expect(noonAltitude(40, 23.5)).toBe(73.5)
    expect(noonAltitude(-80, 23.5)).toBe(0)
  })

  it('draws the direct ray hitting the Tropic of Cancer in June, on the Sun’s side', () => {
    for (const tilt of [23.5, 40]) {
      const v = oneEarthView({ x: 0, y: 0 }, 100, 'jun', tilt)
      const p = project(tilt, -90, v)
      expect(p.x).toBeCloseTo(-100, 6)
      expect(p.y).toBeCloseTo(0, 6)
    }
    // December: the Tropic of Capricorn.
    const d = project(-23.5, -90, oneEarthView({ x: 0, y: 0 }, 100, 'dec', 23.5))
    expect(d.x).toBeCloseTo(-100, 6)
    expect(d.y).toBeCloseTo(0, 6)
  })

  it('leans the North Pole toward the Sun (left) in June and away in December', () => {
    const jun = project(90, 0, oneEarthView({ x: 0, y: 0 }, 100, 'jun', 23.5))
    const dec = project(90, 0, oneEarthView({ x: 0, y: 0 }, 100, 'dec', 23.5))
    expect(jun.x).toBeLessThan(0)
    expect(dec.x).toBeGreaterThan(0)
  })
})

describe('the figure', () => {
  /** The dashed axis paths (dash "4 3") in a figure. */
  const axes = (s: SeasonsSettings) =>
    buildSeasons(s).shapes.filter((x) => x.kind === 'path' && x.dash === '4 3').map((x) => (x as { d: string }).d)
  const slope = (d: string) => {
    const [a, b] = [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])])
    return Math.atan2(b[0] - a[0], a[1] - b[1]) / (Math.PI / 180)
  }

  it('keeps every axis parallel on the orbit, leaning by the tilt', () => {
    for (const tilt of [23.5, 40]) {
      const lines = axes(make({ tilt }))
      expect(lines).toHaveLength(4)
      for (const d of lines) expect(Math.abs(slope(d))).toBeCloseTo(tilt, 0)
      expect(new Set(lines.map((d) => Math.round(slope(d))))).toHaveProperty('size', 1)
    }
  })

  it('moves the Tropics and polar circles with the tilt', () => {
    const dashes = (tilt: number) =>
      buildSeasons(make({ view: 'one', tilt, tropics: true, polar: true })).shapes.filter((x) => x.kind === 'path' && (x.dash === '5 3' || x.dash === '2 3'))
    const a = dashes(23.5).map((x) => (x as { d: string }).d)
    const b = dashes(40).map((x) => (x as { d: string }).d)
    expect(a.length).toBeGreaterThanOrEqual(4)
    expect(a).not.toEqual(b)
    // At 0° there are no Tropics or polar circles to draw.
    expect(dashes(0)).toHaveLength(0)
  })

  it('shades a night half on every Earth', () => {
    const nights = (s: SeasonsSettings) => buildSeasons(s).shapes.filter((x) => x.kind === 'path' && x.opacity)
    expect(nights(make({}))).toHaveLength(4)
    expect(nights(make({ positions: '8', view: 'above' }))).toHaveLength(8)
    expect(nights(make({ view: 'one' }))).toHaveLength(1)
    expect(nights(make({ view: 'one', compare: true }))).toHaveLength(2)
    expect(nights(make({ night: false }))).toHaveLength(0)
  })

  it('writes the answer key for both hemispheres', () => {
    expect(answerLines(make({ labels: 'letters' }))).toEqual([
      'A (Jun 21): Northern Hemisphere summer, Southern Hemisphere winter',
      'B (Sep 23): Northern Hemisphere fall, Southern Hemisphere spring',
      'C (Dec 21): Northern Hemisphere winter, Southern Hemisphere summer',
      'D (Mar 21): Northern Hemisphere spring, Southern Hemisphere fall',
    ])
    expect(answerLines(make({ labels: 'letters', first: 'dec' }))[0]).toMatch(/^A \(Dec 21\)/)
    const one = answerLines(make({ view: 'one', date: 'dec', lats: 'A 70S, B 0' }))
    expect(one[0]).toBe('Dec 21: the North Pole leans away from the Sun')
    expect(one[2]).toBe('Direct ray at 23.5° S; Tropics at 23.5°, polar circles at 66.5°')
    expect(one[3]).toBe('A (70° S): 24 h of daylight, noon Sun 43.5° high')
    expect(one[4]).toBe('B (0°): 12 h of daylight, noon Sun 66.5° high')
  })

  it('reads lettered latitudes', () => {
    expect(parseLatitudes('A 66.5N, B 23.5N, C 0, D 40S')).toEqual([
      { letter: 'A', lat: 66.5 },
      { letter: 'B', lat: 23.5 },
      { letter: 'C', lat: 0 },
      { letter: 'D', lat: -40 },
    ])
    expect(parseLatitudes('40° S; 10')).toEqual([
      { letter: 'A', lat: -40 },
      { letter: 'B', lat: 10 },
    ])
    expect(parseLatitudes('A 95N, nonsense')).toEqual([])
  })
})

describe('settings', () => {
  it('tidies tilts to half degrees within 0° to 90°', () => {
    expect(make({ tilt: 23.4 }).tilt).toBe(23.5)
    expect(make({ tilt: 120 }).tilt).toBe(90)
    expect(make({ tilt: -5 }).tilt).toBe(0)
    expect(seasonsSettings.defaults.tilt).toBe(23.5)
    expect(seasonsSettings.defaults.view).toBe('around')
  })

  it('builds every example at every tilt without throwing', () => {
    for (const ex of EXAMPLES)
      for (const tilt of [0, 23.5, 45, 90]) {
        const s = { ...make(ex.settings), tilt, polaris: true, perihelion: true, calloutCircle: true }
        const fig = buildSeasons(s)
        expect(fig.shapes.length).toBeGreaterThan(5)
        expect(JSON.stringify(fig)).not.toMatch(/NaN|Infinity/)
        expect(answerLines(s).length).toBeGreaterThan(0)
      }
  })

  it('gives each view at least one example', () => {
    expect(new Set(EXAMPLES.map((ex) => make(ex.settings).view))).toEqual(new Set(['around', 'above', 'one']))
  })
})
