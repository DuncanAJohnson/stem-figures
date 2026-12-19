// Topographic Map: the science the figure must get right (index contours,
// depressions, the stream V's, points on contours, gradient, the profile's
// range), the settings' defaults and tidying, and every starting point.

import { describe, expect, it } from 'vitest'
import { allIsolines, levelsBetween } from '$lib/contour/contour'
import { range, sample } from '$lib/contour/field'
import { STARTERS, topoSettings, type TopoSettings } from './settings'
import { answerLines, buildTopo, climb, describe as describeFig, K, landOf, ringsLowGround, terrainOf } from './figure'

const make = (over: Partial<TopoSettings> = {}) => topoSettings.tidy({ ...topoSettings.defaults, ...over })

describe('settings', () => {
  it('starts on one hill, 20 m interval, index every 5th, three points', () => {
    const d = topoSettings.defaults
    expect([d.view, d.terrain, d.interval, d.unit, d.indexEvery, d.labels, d.points]).toEqual(['map', 'hill', '20', 'm', '5', 'index', 3])
  })
  it('tidies bad values back into range', () => {
    const s = topoSettings.tidy({ relief: 99, points: -2, terrain: 'volcano', base: 1234, interval: '50' })
    expect(s.relief).toBe(15)
    expect(s.points).toBe(0)
    expect(s.terrain).toBe('hill')
    expect(s.base % 50).toBe(0)
  })
  it('reads itself back from the address', () => {
    const s = make({ terrain: 'valley', view: 'profile', seed: 42, unit: 'ft' })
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
  it('puts each lettered point on a contour, the first two at different elevations', () => {
    const s = make({ points: 4 })
    const fig = buildTopo(s)
    const f = landOf(s).field
    expect(fig.points.map((p) => p.text)).toEqual(['A', 'B', 'C', 'D'])
    for (const p of fig.points) expect(Math.abs(sample(f, p.anchor.x / K, p.anchor.y / K) - p.level)).toBeLessThan(6)
    expect(fig.points[0].level).not.toBe(fig.points[1].level)
  })
  it('works out the gradient as elevation change over distance', () => {
    const s = make({ points: 2 })
    const fig = buildTopo(s)
    const [a, b] = fig.points
    const km = Number(((Math.hypot(a.anchor.x - b.anchor.x, a.anchor.y - b.anchor.y) * 2) / 600).toFixed(2))
    const g = Math.abs(a.level - b.level) / km
    const line = answerLines(s).find((l) => l.startsWith('Gradient'))!
    expect(line).toContain(`${km.toFixed(2)} km`)
    expect(line).toContain(`≈ ${g.toFixed(g < 10 ? 1 : 0)} m/km`)
  })
  it('letters points from C when A and B are the profile line', () => {
    expect(buildTopo(make({ view: 'profile', points: 2 })).points.map((p) => p.text)).toEqual(['C', 'D'])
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

describe('starting points', () => {
  it.each(STARTERS.map((p) => [p.name, p.settings] as const))('%s builds', (_, over) => {
    const s = make(over)
    const fig = buildTopo(s)
    expect(fig.width).toBeGreaterThan(0)
    expect(answerLines(s).length).toBeGreaterThan(0)
    expect(describeFig(s)).toMatch(/\.$/)
  })
  it('every terrain and seed builds', () => {
    for (const terrain of ['hill', 'twoPeaks', 'ridge', 'valley', 'depression', 'steep', 'random'] as const)
      for (const seed of [1, 2, 3, 99, 4242]) expect(() => buildTopo(make({ terrain, seed, labels: 'all', points: 6 }))).not.toThrow()
  })
})
