import { describe, expect, it } from 'vitest'
import { allIsolines, hachures, isIndex, isolines, labelOnLine, levelsBetween, spotValues, toPx } from './contour'
import { bumpsField, land, profile, range, sample, weather } from './field'

const hill = bumpsField(40, 30, [{ x: 20, y: 15, sx: 8, sy: 6, h: 180 }], 0)

describe('levels', () => {
  it('lists every interval between the low and high', () => {
    expect(levelsBetween(3, 101, 20)).toEqual([20, 40, 60, 80, 100])
    expect(levelsBetween(986, 1030, 4)[0]).toBe(988)
  })
  it('marks every fifth line as an index contour', () => {
    expect([100, 120, 200].map((l) => isIndex(l, 20, 5))).toEqual([true, false, true])
  })
})

describe('isolines', () => {
  it('rings a hill with one closed line per level', () => {
    for (const level of [20, 100, 160]) {
      const lines = isolines(hill, level)
      expect(lines).toHaveLength(1)
      expect(lines[0].closed).toBe(true)
    }
  })
  it('lies on the level it was traced for', () => {
    const [line] = isolines(hill, 100, 0)
    for (const p of line.points) expect(sample(hill, p.x, p.y)).toBeCloseTo(100, 0)
  })
  it('never crosses a line of another level', () => {
    const lines = allIsolines(hill, levelsBetween(0, 180, 20))
    const seg = (l: { points: { x: number; y: number }[]; closed: boolean }) =>
      l.points.map((p, i) => [p, l.points[(i + 1) % l.points.length]] as const).slice(0, l.closed ? undefined : -1)
    const cross = (a: readonly [any, any], b: readonly [any, any]) => {
      const d = (p: any, q: any, r: any) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
      return d(a[0], a[1], b[0]) * d(a[0], a[1], b[1]) < 0 && d(b[0], b[1], a[0]) * d(b[0], b[1], a[1]) < 0
    }
    for (let i = 0; i < lines.length; i++)
      for (let j = i + 1; j < lines.length; j++)
        for (const s of seg(lines[i])) for (const t of seg(lines[j])) expect(cross(s, t)).toBe(false)
  })
  it('ends open lines at the edge', () => {
    const slope = bumpsField(20, 20, [], 0)
    slope.values.forEach((_, k) => (slope.values[k] = k % 20))
    const [line] = isolines(slope, 10.5)
    expect(line.closed).toBe(false)
    expect(line.points[0].y).toBeCloseTo(0)
    expect(line.points.at(-1)!.y).toBeCloseTo(19)
  })
})

describe('labels and hachures', () => {
  it('finds room for a label and cuts the line round it', () => {
    const [line] = isolines(hill, 60)
    const spot = labelOnLine(toPx(line.points, 10), true, 24)!
    expect(spot.pieces).toHaveLength(2)
    expect(Math.abs(spot.angle)).toBeLessThanOrEqual(90)
  })
  it('hachures the ring round a depression, not a hilltop', () => {
    const pit = land('depression', 50, 40, 0, 200, 3)
    const levels = levelsBetween(range(pit.field).min, range(pit.field).max, 20)
    const rings = allIsolines(pit.field, levels).filter((l) => l.closed)
    const marked = rings.map((l) => hachures(pit.field, l)).filter(Boolean)
    expect(marked.length).toBeGreaterThan(0)
    expect(hachures(hill, isolines(hill, 160)[0])).toBeNull()
  })
})

describe('land and weather', () => {
  it('makes the same map from the same seed', () => {
    expect(land('hill', 30, 20, 0, 200, 7).field.values).toEqual(land('hill', 30, 20, 0, 200, 7).field.values)
  })
  it('slopes a stream valley down to the south', () => {
    const v = land('valley', 40, 30, 200, 400, 2)
    expect(sample(v.field, 5, 2)).toBeGreaterThan(sample(v.field, 5, 27))
  })
  it('profiles from A to B', () => {
    const p = profile(hill, { x: 5, y: 15 }, { x: 35, y: 15 }, 30)
    expect(Math.max(...p.map((s) => s.value))).toBeCloseTo(180, 0)
  })
  it('puts a low below 1000 mb and a high above 1024', () => {
    const w = weather('highAndLow', 60, 40, 1)
    expect(sample(w.pressure, w.lows[0].x, w.lows[0].y)).toBeLessThan(1000)
    expect(sample(w.pressure, w.highs[0].x, w.highs[0].y)).toBeGreaterThan(1024)
  })
  it('spreads plotted values over the map', () => {
    const spots = spotValues(hill, 24, 5)
    expect(spots).toHaveLength(24)
    expect(new Set(spots.map((s) => Math.round(s.at.x / 10))).size).toBeGreaterThan(2)
  })
})
