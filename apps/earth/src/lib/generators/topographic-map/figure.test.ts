// Topographic Map: the science the figure must get right (index contours,
// depressions, the stream V's, points on contours, gradient, the profile's
// range), the settings' defaults and tidying, and every example.

import { describe, expect, it } from 'vitest'
import { allIsolines, levelsBetween } from '$lib/contour/contour'
import { range, sample } from '$lib/contour/field'
import { readSpots, topoSettings, writeSpots, type TopoSettings } from './settings'
import { answerLines, buildTopo, climb, describe as describeFig, K, landOf, ringsLowGround, terrainOf } from './figure'
import { EXAMPLES } from './examples'

const make = (over: Partial<TopoSettings> = {}) => topoSettings.tidy({ ...topoSettings.defaults, ...over })

describe('settings', () => {
  it('starts on one hill, 20 m interval, index every 5th, no points', () => {
    const d = topoSettings.defaults
    expect([d.view, d.terrain, d.interval, d.unit, d.indexEvery, d.labels, d.points, d.line]).toEqual(['map', 'hill', '20', 'm', '5', 'index', '', ''])
  })
  it('tidies bad values back into range', () => {
    const s = topoSettings.tidy({ relief: 99, points: 'junk_12.6x-4_900x30', line: '10x10', terrain: 'volcano', base: 1234, interval: '50' })
    expect(s.relief).toBe(15)
    expect(s.points).toBe('13x6_594x30')
    expect(s.line).toBe('')
    expect(s.terrain).toBe('hill')
    expect(s.base % 50).toBe(0)
  })
  it('reads itself back from the address', () => {
    const s = make({ terrain: 'valley', view: 'profile', seed: 42, unit: 'ft', points: '100x200_300x120', line: '40x300_560x100' })
    expect(topoSettings.fromParams(new URLSearchParams(topoSettings.toQuery(s)))).toEqual(s)
  })
})

describe('the land', () => {
  it('rises about `relief` contours above the base', () => {
    const s = make({ base: 100, relief: 8 })
    const { min, max } = range(landOf(s).field)
    expect(min).toBeGreaterThanOrEqual(100)
    const levels = levelsBetween(min, max, 20)
    expect(levels.length).toBeGreaterThanOrEqual(7)
    expect(levels.length).toBeLessThanOrEqual(9)
  })
  it('picks a terrain from the seed when random', () => {
    expect(terrainOf('random', 5)).toBe(terrainOf('random', 5))
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => terrainOf('random', n))).size).toBeGreaterThan(2)
  })
  it('finds the summit by climbing', () => {
    const L = landOf(make())
    const top = climb(L.field, L.peaks[0])
    expect(top.value).toBeCloseTo(range(L.field).max, 0)
  })
})

describe('contours', () => {
  it('draws index contours bold at multiples of 5 intervals', () => {
    const fig = buildTopo(make())
    expect(fig.contours.filter((c) => c.index).every((c) => c.level % 100 === 0)).toBe(true)
    expect(fig.contours.some((c) => c.index)).toBe(true)
    expect(fig.labels.every((l) => l.text === '100')).toBe(true)
  })
  it('labels every line when asked, and leaves blank boxes when asked', () => {
    expect(new Set(buildTopo(make({ labels: 'all' })).labels.map((l) => l.text)).size).toBeGreaterThan(3)
    expect(buildTopo(make({ labels: 'blank' })).labels.some((l) => l.text === null)).toBe(true)
    expect(buildTopo(make({ labels: 'none' })).labels).toHaveLength(0)
  })
  it('hachures the depression and not the hill around it', () => {
    const L = landOf(make({ terrain: 'depression', seed: 5, relief: 9 }))
    const { min, max } = range(L.field)
    const lines = allIsolines(L.field, levelsBetween(min, max, 20))
    const low = lines.filter((l) => ringsLowGround(L.field, l))
    expect(low.length).toBeGreaterThan(0)
    // Every hachured ring holds the pit's center, and its inside is lower than the ring.
    for (const l of low) expect(sample(L.field, L.depression!.x, L.depression!.y)).toBeLessThan(l.level)
    // The hill's own rings (higher inside, near the rim) are not hachured.
    expect(lines.filter((l) => l.closed).length).toBeGreaterThan(low.length)
    expect(buildTopo(make({ terrain: 'depression', seed: 5, relief: 9 })).hachures).not.toBe('')
    expect(buildTopo(make()).hachures).toBe('')
  })
  it('bends contours into V’s pointing upstream where they cross the stream', () => {
    const L = landOf(make({ terrain: 'valley', seed: 3 }))
    const c = L.stream![Math.floor(L.stream!.length / 2)]
    // On the stream the land is lower than either bank at the same latitude...
    expect(sample(L.field, c.x, c.y)).toBeLessThan(sample(L.field, c.x - 10, c.y))
    expect(sample(L.field, c.x, c.y)).toBeLessThan(sample(L.field, c.x + 10, c.y))
    // ...so a contour reaches farther north (upstream) along the stream than on the banks.
    const level = sample(L.field, c.x, c.y)
    const northOnBank = sample(L.field, c.x + 10, c.y - 3)
    expect(northOnBank).toBeGreaterThan(level)
    // And the stream runs downhill, north to south.
    expect(sample(L.field, L.stream![0].x, L.stream![0].y)).toBeGreaterThan(sample(L.field, L.stream!.at(-1)!.x, L.stream!.at(-1)!.y))
  })
})

describe('points and gradient', () => {
  it('snaps a click near a contour onto it, and leaves one far from any line where it is', () => {
    const s = make({ points: '100x216_267x192' })
    const fig = buildTopo(s)
    const f = landOf(s).field
    expect(fig.points.map((p) => p.text)).toEqual(['A', 'B'])
    const [a, b] = fig.points
    expect(a.level).toBe(60)
    expect(Math.abs(sample(f, a.anchor.x / K, a.anchor.y / K) - 60)).toBeLessThan(3)
    // B is the summit, inside the top contour: between 160 and 180 m.
    expect(b.level).toBeNull()
    expect(b.anchor).toEqual({ x: 267, y: 192 })
    expect(b.between).toEqual([160, 180])
    expect(answerLines(s)).toContain('A = 60 m, B: between 160 and 180 m')
    expect(answerLines(s).some((l) => l.startsWith('Gradient'))).toBe(false)
  })
  it('keeps at most 8 points, written back as placed', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ x: 50 + i * 50, y: 100 }))
    expect(readSpots(writeSpots(many))).toHaveLength(8)
    expect(buildTopo(make({ points: writeSpots(many) })).points.at(-1)!.text).toBe('H')
  })
  it('works out the gradient as elevation change over distance', () => {
    const s = make({ points: '98x214_344x188' })
    const fig = buildTopo(s)
    const [a, b] = fig.points
    const km = Number(((Math.hypot(a.anchor.x - b.anchor.x, a.anchor.y - b.anchor.y) * 2) / 600).toFixed(2))
    const g = Math.abs(a.level! - b.level!) / km
    const line = answerLines(s).find((l) => l.startsWith('Gradient'))!
    expect(line).toContain(`${km.toFixed(2)} km`)
    expect(line).toContain(`≈ ${g.toFixed(g < 10 ? 1 : 0)} m/km`)
  })
  it('letters points from C when A and B are the profile line', () => {
    expect(buildTopo(make({ view: 'profile', points: '98x214_344x188' })).points.map((p) => p.text)).toEqual(['C', 'D'])
  })
  it('runs line A–B where the teacher drew it, or across the middle when it is too short', () => {
    const drawn = buildTopo(make({ view: 'profile', line: '520x60_80x380' }))
    expect(drawn.line!.a).toEqual({ x: 520, y: 60 })
    expect(drawn.line!.b).toEqual({ x: 80, y: 380 })
    // The grid is as long as the line and fits in the figure.
    expect(drawn.profile!.width).toBeCloseTo(Math.hypot(440, 320), 0)
    expect(drawn.width).toBeGreaterThanOrEqual(drawn.profile!.x + drawn.profile!.width)
    const short = buildTopo(make({ view: 'profile', line: '300x200_320x210' }))
    expect(short.line!.a).toEqual(buildTopo(make({ view: 'profile' })).line!.a)
  })
  it('gives the highest possible hilltop elevation when the hilltop number is hidden', () => {
    const s = make({ hilltop: 'mark' })
    const L = landOf(s)
    const top = climb(L.field, L.peaks[0]).value
    const expected = Math.floor(top / 20) * 20 + 19
    expect(answerLines(s)).toContain(`Highest possible elevation of the hilltop: ${expected} m`)
  })
})

describe('profile', () => {
  it('covers the whole range along A–B, one row per interval', () => {
    const s = make({ view: 'profile', profile: 'drawn' })
    const fig = buildTopo(s)
    const p = fig.profile!
    const labels = p.rows.map((r) => r.label).filter((l): l is string => l !== null).map(Number)
    const lo = Math.min(...labels)
    const hi = Math.max(...labels)
    expect(hi - lo).toBe((p.rows.length - 1) * 20)
    // The curve stays inside the grid.
    const ys = [...p.curve!.matchAll(/[ML][\d.]+ ([\d.]+)/g)].map((m) => Number(m[1]))
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(p.y - 0.1)
    expect(Math.max(...ys)).toBeLessThanOrEqual(p.y + p.height + 0.1)
    expect(p.dots.length).toBeGreaterThan(4)
  })
  it('leaves the grid blank, or leaves it off for the line only', () => {
    expect(buildTopo(make({ view: 'profile', profile: 'blank' })).profile!.curve).toBeNull()
    expect(buildTopo(make({ view: 'profile', profile: 'line' })).profile).toBeNull()
    expect(buildTopo(make({ view: 'profile', profile: 'line' })).line).not.toBeNull()
  })
})

describe('spot elevations', () => {
  it('plots values with no contour lines', () => {
    const fig = buildTopo(make({ spots: true }))
    expect(fig.contours).toHaveLength(0)
    expect(fig.spots.length).toBeGreaterThan(30)
  })
})

describe('examples', () => {
  it.each(EXAMPLES.map((e) => [e.title, e.settings] as const))('%s builds', (_, over) => {
    const s = make(over)
    const fig = buildTopo(s)
    expect(fig.width).toBeGreaterThan(0)
    expect(answerLines(s).length).toBeGreaterThan(0)
    expect(describeFig(s)).toMatch(/\.$/)
  })
  it('every terrain and seed builds', () => {
    for (const terrain of ['hill', 'twoPeaks', 'ridge', 'valley', 'depression', 'steep', 'random'] as const)
      for (const seed of [1, 2, 3, 99, 4242]) expect(() => buildTopo(make({ terrain, seed, labels: 'all', points: '100x100_200x200_300x300_400x100_500x200_550x380' }))).not.toThrow()
  })
})
