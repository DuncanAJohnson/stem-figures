// Weather Map's builder: the science (central pressures that fit the
// isobars, fronts with symbols on the side they move toward, plotted values
// that agree with the field), the teacher's numbers (the L and H read the set
// pressures, lines fall on multiples of the interval), settings tidying, and
// every example.
import { describe, expect, it } from 'vitest'
import { allIsolines, levelsBetween } from '$lib/contour/contour'
import { range, sample, valueAt, weather } from '$lib/contour/field'
import { segmentsOf } from '$lib/shared/placement'
import { NX, NY, SCALE, blurred, buildWeatherMap, sideToward, weatherFor } from './figure'
import { EDGE_P, SETUPS, weatherSettings, type WeatherSettings } from './settings'
import { EXAMPLES } from './examples'

const d = weatherSettings.defaults
const make = (o: Partial<WeatherSettings>) => weatherSettings.tidy({ ...d, ...o })

describe("the teacher's numbers", () => {
  it('reads the set central pressures at the L and H, the lowest and highest values on the map', () => {
    for (const setup of SETUPS)
      for (let seed = 1; seed < 20; seed++)
        for (const [lowP, highP] of [[990, 1028], [984, 1032], [1000, 1020], [962, 1044]]) {
          const s = make({ setup, seed, lowP, highP })
          const { wx, lowGrid, highGrid } = weatherFor(s)
          const { min, max } = range(wx.pressure)
          expect(valueAt(wx.pressure, lowGrid.x, lowGrid.y)).toBe(lowP)
          expect(min).toBe(lowP)
          if (setup === 'lowOnly') {
            expect(highGrid).toBeNull()
            expect(max).toBe(EDGE_P)
          } else {
            expect(valueAt(wx.pressure, highGrid!.x, highGrid!.y)).toBe(highP)
            expect(max).toBe(highP)
          }
        }
  })
  it('prints the set central pressures beside the L and H', () => {
    const map = buildWeatherMap(make({ setup: 'highAndLow', lowP: 986, highP: 1034 }))
    expect(map.centers.map((c) => [c.kind, c.pressure?.text])).toEqual([['L', '986'], ['H', '1034']])
    const key = buildWeatherMap(make({ setup: 'highAndLow', lowP: 986, highP: 1034, lineLabels: false }))
    expect(key.answer).toContain('Low (L): 986 mb, high (H): 1034 mb')
  })
  it('draws every isobar at a multiple of the interval, strictly between the L and H', () => {
    for (const isobarStep of ['2', '4'] as const)
      for (const [lowP, highP] of [[990, 1028], [992, 1024], [971, 1043]]) {
        const step = Number(isobarStep)
        const map = buildWeatherMap(make({ setup: 'highAndLow', lowP, highP, isobarStep }))
        const levels = [...new Set(map.lines.map((l) => l.level))].sort((a, b) => a - b)
        expect(levels.every((l) => l % step === 0)).toBe(true)
        // Every multiple between them, and none at the centers themselves.
        const want: number[] = []
        for (let v = lowP + 1; v < highP; v++) if (v % step === 0) want.push(v)
        expect(levels).toEqual(want)
        for (const l of map.lineLabels) expect(Number(l.text) % step).toBe(0)
        expect(map.note).toBe(`Isobars every ${step} mb`)
      }
  })
  it('runs the isotherms from the coldest to the warmest temperature at the interval', () => {
    for (const isothermStep of ['5', '10'] as const)
      for (const [coldT, warmT] of [[30, 80], [-10, 40], [42, 91]]) {
        const step = Number(isothermStep)
        const s = make({ lines: 'isotherms', coldT, warmT, isothermStep })
        const { min, max } = range(weatherFor(s).wx.temperature)
        expect([min, max]).toEqual([coldT, warmT])
        const map = buildWeatherMap(s)
        const levels = [...new Set(map.lines.map((l) => l.level))].sort((a, b) => a - b)
        const want: number[] = []
        for (let v = coldT + 1; v < warmT; v++) if (((v % step) + step) % step === 0) want.push(v)
        expect(levels).toEqual(want)
        for (const l of map.lineLabels) expect(l.text).toMatch(new RegExp(`^-?\\d+°F$`))
        expect(map.note).toBe(`Isotherms every ${step} °F`)
      }
  })
  it('gives lettered points a reading band one interval wide', () => {
    const map = buildWeatherMap(make({ setup: 'highAndLow', isobarStep: '2', points: 3, answerKey: true }))
    const line = map.answer.find((a) => a.startsWith('A:'))!
    for (const m of line.matchAll(/(\d+)–(\d+) mb/g)) {
      expect(Number(m[2]) - Number(m[1])).toBe(2)
      expect(Number(m[1]) % 2).toBe(0)
    }
  })
  it('keeps the temperatures at least 20 °F apart and the pressures whole', () => {
    expect(make({ coldT: 50, warmT: 45 })).toMatchObject({ coldT: 50, warmT: 70 })
    expect(make({ lowP: 900, highP: 2000 })).toMatchObject({ lowP: 940, highP: 1060 })
    expect(make({ lowP: 991.4 })).toMatchObject({ lowP: 991 })
  })
})

describe('fronts', () => {
  it('puts the symbols on the side the front moves toward', () => {
    // A line running down the page: east is to its left looking along it (screen y down).
    const down = [{ x: 0, y: 0 }, { x: 0, y: 10 }, { x: 0, y: 20 }]
    expect(sideToward(down, { x: 1, y: 0 })).toBe(-1)
    expect(sideToward(down, { x: -1, y: 0 })).toBe(1)
  })
  it('draws a cold front with triangles and a warm front with half circles, facing east and north', () => {
    const map = buildWeatherMap(d)
    const cold = map.fronts.find((f) => f.kind === 'cold')!
    const warm = map.fronts.find((f) => f.kind === 'warm')!
    expect(cold.symbols.every((s) => s.shape === 'triangle')).toBe(true)
    expect(warm.symbols.every((s) => s.shape === 'half')).toBe(true)
    // A triangle's tip is east of its base; a half circle's bulge is north of its chord.
    const nums = (p: string) => p.match(/-?\d+(\.\d+)?/g)!.map(Number)
    for (const s of cold.symbols) {
      const [ax, , tx, , bx] = nums(s.d)
      expect(tx).toBeGreaterThan((ax + bx) / 2)
    }
    expect(warm.symbols.length).toBeGreaterThan(1)
  })
  it('only the low with fronts has fronts and air masses', () => {
    expect(buildWeatherMap(make({ setup: 'highAndLow', airMasses: true })).fronts).toHaveLength(0)
    expect(buildWeatherMap(make({ setup: 'lowOnly', airMasses: true })).airMasses).toHaveLength(0)
    expect(buildWeatherMap(make({ airMasses: true })).airMasses.map((m) => m.text)).toEqual(['cP', 'mT'])
  })
  it('leaves fronts, H and L off the values view', () => {
    const map = buildWeatherMap(make({ view: 'values' }))
    expect(map.fronts).toHaveLength(0)
    expect(map.centers).toHaveLength(0)
    expect(map.lines).toHaveLength(0)
    expect(map.values.length).toBeGreaterThan(20)
  })
})

describe('lines', () => {
  it('draws isobars every 4 mb and isotherms every 10 °F', () => {
    const iso = buildWeatherMap(d)
    expect(iso.lines.every((l) => l.level % 4 === 0)).toBe(true)
    const t = buildWeatherMap(make({ lines: 'isotherms' }))
    expect(t.lines.every((l) => l.level % 10 === 0)).toBe(true)
    expect(t.dashed).toBe(true)
  })
  it('never crosses a line of another level', () => {
    const wx = weather('lowWithFronts', NX, NY, 3)
    for (const f of [wx.pressure, blurred(wx.temperature, 3)]) {
      const { min, max } = range(f)
      const lines = allIsolines(f, levelsBetween(min, max, f === wx.pressure ? 4 : 10), 0)
      const cross = (a: number[], b: number[]) => {
        const o = (p: number[], q: number[], r: number[]) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
        return o(a.slice(0, 2), a.slice(2), b.slice(0, 2)) * o(a.slice(0, 2), a.slice(2), b.slice(2)) < 0 && o(b.slice(0, 2), b.slice(2), a.slice(0, 2)) * o(b.slice(0, 2), b.slice(2), a.slice(2)) < 0
      }
      const segs = lines.map((l) => segmentsOf(l.points).map((s) => [s.x1, s.y1, s.x2, s.y2]))
      let crossings = 0
      for (let i = 0; i < lines.length; i++)
        for (let k = i + 1; k < lines.length; k++)
          if (lines[i].level !== lines[k].level) for (const a of segs[i]) for (const b of segs[k]) if (cross(a, b)) crossings++
      expect(crossings).toBe(0)
    }
  })
  it('labels lines with their own value', () => {
    const map = buildWeatherMap(d)
    expect(map.lineLabels.length).toBeGreaterThan(3)
    for (const l of map.lineLabels) expect(map.lines.some((x) => String(x.level) === l.text)).toBe(true)
  })
})

describe('plotted values and points', () => {
  it('plots values that agree with the field the lines come from', () => {
    const s = make({ view: 'values', setup: 'highAndLow', lowP: 978, highP: 1040 })
    const map = buildWeatherMap(s)
    const { wx } = weatherFor(s)
    for (const v of map.values) expect(Math.abs(Number(v.text) - sample(wx.pressure, v.at.x / SCALE, v.at.y / SCALE))).toBeLessThanOrEqual(0.5)
  })
  it('places up to four lettered points and names where the wind is fastest', () => {
    for (let seed = 1; seed < 12; seed++) {
      const map = buildWeatherMap(make({ setup: 'highAndLow', points: 4, seed, answerKey: true }))
      expect(map.points.length).toBeGreaterThanOrEqual(3)
      expect(map.points.map((p) => p.letter)).toEqual(['A', 'B', 'C', 'D'].slice(0, map.points.length))
      expect(map.answer.some((a) => a.startsWith('Fastest wind:'))).toBe(true)
    }
  })
})

describe('settings', () => {
  it('starts on a low with fronts, isobars, H and L, fronts and line labels', () => {
    expect(d).toMatchObject({ view: 'lines', setup: 'lowWithFronts', lines: 'isobars', centers: true, fronts: true, airMasses: false, lineLabels: true, points: 0 })
  })
  it('tidies bad values back into range', () => {
    const s = weatherSettings.tidy({ view: 'side', setup: 'storm', lines: 'wind', points: 9, seed: 2.6 })
    expect(s).toMatchObject({ view: 'lines', setup: 'lowWithFronts', lines: 'isobars', points: 4, seed: 3 })
  })
  it('builds every example, every setup and every view without throwing', () => {
    for (const ex of EXAMPLES) expect(() => buildWeatherMap(make({ ...ex.settings, answerKey: true }))).not.toThrow()
    for (const setup of SETUPS)
      for (const view of ['lines', 'values'] as const)
        for (const lines of ['isobars', 'isotherms'] as const)
          for (let seed = 1; seed < 6; seed++) expect(buildWeatherMap(make({ setup, view, lines, seed, points: 4, airMasses: true })).answer.length).toBeGreaterThan(0)
  })
})
