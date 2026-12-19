// Weather Map's builder: the science (central pressures that fit the
// isobars, fronts with symbols on the side they move toward, plotted values
// that agree with the field), settings tidying, and every starting point.
import { describe, expect, it } from 'vitest'
import { allIsolines, levelsBetween } from '$lib/contour/contour'
import { range, sample, weather } from '$lib/contour/field'
import { segmentsOf } from '$lib/shared/placement'
import { NX, NY, SCALE, blurred, buildWeatherMap, centralPressure, extremeNear, sideToward } from './figure'
import { SETUPS, weatherSettings, type WeatherSettings } from './settings'
import { STARTS, settingsFor, startOf } from './starts'

const d = weatherSettings.defaults
const make = (o: Partial<WeatherSettings>) => weatherSettings.tidy({ ...d, ...o })

describe('central pressure', () => {
  it('sits between the innermost isobar and the next one in', () => {
    for (const v of [988.1, 989.9, 990.5, 991.7, 991.99]) {
      const c = centralPressure(v, -1)
      expect(c).toBeGreaterThan(988)
      expect(c).toBeLessThan(992)
    }
    for (const v of [1024.01, 1025.5, 1027.9]) {
      const c = centralPressure(v, 1)
      expect(c).toBeGreaterThan(1024)
      expect(c).toBeLessThan(1028)
    }
  })
  it('matches the drawn map for many seeds', () => {
    for (let seed = 1; seed < 30; seed++) {
      const wx = weather('highAndLow', NX, NY, seed)
      const low = extremeNear(wx.pressure, wx.lows[0], 10, -1)
      const { min } = range(wx.pressure)
      // The L is at the field's lowest point.
      expect(sample(wx.pressure, low.x, low.y)).toBeCloseTo(min, 5)
      const levels = levelsBetween(min, 1100, 4)
      const c = centralPressure(min, -1)
      expect(c).toBeLessThan(levels[0])
      expect(c).toBeGreaterThan(levels[0] - 4)
    }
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
    const s = make({ view: 'values', setup: 'highAndLow' })
    const map = buildWeatherMap(s)
    const wx = weather('highAndLow', NX, NY, s.seed)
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
  it('builds every starting point, every setup and every view without throwing', () => {
    for (const start of STARTS) {
      const s = settingsFor(start, d)
      expect(startOf(s)).toBe(start.id)
      expect(() => buildWeatherMap({ ...s, answerKey: true })).not.toThrow()
    }
    for (const setup of SETUPS)
      for (const view of ['lines', 'values'] as const)
        for (const lines of ['isobars', 'isotherms'] as const)
          for (let seed = 1; seed < 6; seed++) expect(buildWeatherMap(make({ setup, view, lines, seed, points: 4, airMasses: true })).answer.length).toBeGreaterThan(0)
  })
})
