// Tests for Latitude and Longitude: reading points, the settings' defaults
// and tidying, the globe's clipping to its front, the polar map's
// orientation, labels that always name the hemisphere, and every starting
// point building.

import { describe, expect, it } from 'vitest'
import { project, type GlobeView } from '$lib/astro/sphere'
import { answerLines, buildLatLon, clipToFront, describe as describeFigure, pointText } from './figure'
import { LAND, coastsOf, densify } from './land'
import { STARTING_POINTS } from './presets'
import { VIEWS, calloutsOf, formatPoints, latLonSettings, parsePoints, type LatLonSettings } from './settings'

const make = (changes: Partial<LatLonSettings>) => latLonSettings.tidy({ ...latLonSettings.defaults, ...changes })

describe('points', () => {
  it('reads letters and coordinates with hemispheres', () => {
    expect(parsePoints('A 40N 30W; B 30S 60E')).toEqual([
      { name: 'A', lat: 40, lon: -30 },
      { name: 'B', lat: -30, lon: 60 },
    ])
    expect(parsePoints('C 40° N, 74° W')).toEqual([{ name: 'C', lat: 40, lon: -74 }])
    expect(parsePoints('-33.9 151.2')).toEqual([{ name: 'A', lat: -33.9, lon: 151.2 }])
  })
  it('gives unlettered points the next free letter and skips nonsense', () => {
    const pts = parsePoints('A 10N 10E; 20N 20E; hello; 95N 0E; B 0N 190E')
    expect(pts.map((p) => p.name)).toEqual(['A', 'B'])
    expect(pts[1]).toMatchObject({ lat: 20, lon: 20 })
  })
  it('writes points back the way it reads them', () => {
    const text = 'A 40N 30W; B 33.5S 151E'
    expect(formatPoints(parsePoints(text))).toBe(text)
  })
  it('labels a point by letter, coordinates or both, always with N, S, E or W', () => {
    const p = { name: 'A', lat: 40, lon: -30 }
    expect(pointText(p, 'letter')).toBe('A')
    expect(pointText(p, 'coords')).toBe('40° N, 30° W')
    expect(pointText(p, 'both')).toBe('A (40° N, 30° W)')
  })
})

describe('settings', () => {
  it('starts as the teacher asked: a globe with lines every 10° and one sample point', () => {
    const d = latLonSettings.defaults
    expect(d).toMatchObject({ view: 'globe', latStep: '10', lonStep: '10', bold: true, continents: 'none', pointLabels: 'letter' })
    expect(parsePoints(d.points)).toHaveLength(1)
  })
  it('keeps turning, tilt and observer latitude in range and whole', () => {
    const s = latLonSettings.tidy({ lon0: 400, tilt: -75.4, observer: 41.6 })
    expect([s.lon0, s.tilt, s.observer]).toEqual([180, -40, 42])
    expect(latLonSettings.tidy({ observer: -20 }).observer).toBe(0)
  })
  it('keeps only known callouts, in order', () => {
    expect(calloutsOf('equator,bogus,northPole')).toEqual(['northPole', 'equator'])
    expect(latLonSettings.tidy({ callouts: 'equator,,northPole' }).callouts).toBe('northPole,equator')
  })
  it('shows each setting only in the views that use it', () => {
    expect(VIEWS.shows('globe', 'tilt')).toBe(true)
    expect(VIEWS.shows('flat', 'tilt')).toBe(false)
    expect(VIEWS.shows('polaris', 'latStep')).toBe(false)
    expect(VIEWS.shows('polaris', 'observer')).toBe(true)
    expect(VIEWS.shows('pole', 'points')).toBe(true)
  })
})

describe('the globe', () => {
  const v: GlobeView = { cx: 0, cy: 0, r: 100, lon0: 0, tilt: 0, roll: 0 }
  it('draws a parallel and a meridian for every step', () => {
    const f = buildLatLon(make({ latStep: '30', lonStep: '90', callouts: '' }))
    // 60 S, 30 S, 0, 30 N, 60 N and four meridians (180 W, 90 W, 0, 90 E)
    expect(f.lines).toHaveLength(5 + 4)
    expect(f.lines.filter((l) => l.width > 2)).toHaveLength(2)
  })
  it('leaves lines plain when bold is off, and leaves sets of lines off', () => {
    const plain = buildLatLon(make({ bold: false, callouts: '' }))
    expect(plain.lines.every((l) => l.width === 1)).toBe(true)
    const none = buildLatLon(make({ latStep: 'none', lonStep: 'none', callouts: '' }))
    expect(none.lines).toHaveLength(0)
  })
  it('draws the line a callout points to even when its set is off', () => {
    const f = buildLatLon(make({ latStep: 'none', lonStep: 'none', callouts: 'equator' }))
    expect(f.lines).toHaveLength(1)
    expect(f.callouts).toEqual(['equator'])
  })
  it('clips land to the side facing the viewer', () => {
    // A square on the front stays whole; one on the back disappears.
    const front = clipToFront([[10, -10], [10, 10], [-10, 10], [-10, -10]], v)
    expect(front).not.toBeNull()
    expect(clipToFront([[10, 160], [10, 175], [-10, 175], [-10, 160]], v)).toBeNull()
    // One straddling the edge keeps only its front, all inside the globe.
    const edge = clipToFront([[10, 80], [10, 100], [-10, 100], [-10, 80]], v)!
    expect(edge.every((p) => Math.hypot(p.x, p.y) <= 100 + 1e-6)).toBe(true)
    expect(Math.max(...edge.map((p) => p.x))).toBeCloseTo(100, 0)
  })
  it('hides points on the far side and says which', () => {
    const f = buildLatLon(make({ points: 'A 0N 0E; B 0N 180E' }))
    expect(f.dots).toHaveLength(1)
    expect(f.hidden).toEqual(['B'])
  })
  it('only points to the North Pole when it can be seen', () => {
    expect(buildLatLon(make({ tilt: 20, callouts: 'northPole' })).callouts).toEqual(['northPole'])
    const away = buildLatLon(make({ tilt: -20, callouts: 'northPole' }))
    expect(away.callouts).toEqual([])
    expect(away.notes).toHaveLength(1)
  })
  it('always names the hemisphere in degree labels', () => {
    const f = buildLatLon(make({ latStep: '30', lonStep: '30', callouts: '', points: '' }))
    const degrees = f.labels.map((l) => l.text).filter((t) => t.includes('°') && t !== '0°' && t !== '180°')
    expect(degrees.length).toBeGreaterThan(3)
    expect(degrees.every((t) => /° [NSEW]$/.test(t))).toBe(true)
  })
  it('keeps every label inside the figure', () => {
    for (const changes of [{}, { callouts: 'northPole,southPole,equator,primeMeridian,parallel,meridian,compass' }, { view: 'flat' as const }]) {
      const f = buildLatLon(make(changes))
      for (const l of f.labels) {
        expect(l.x + f.dx).toBeGreaterThan(0)
        expect(l.x + f.dx).toBeLessThan(f.width)
        expect(l.y + f.dy).toBeGreaterThan(0)
        expect(l.y + f.dy).toBeLessThan(f.height)
      }
    }
  })
})

describe('above a pole', () => {
  it('puts 0° at the bottom with east counterclockwise over the North Pole', () => {
    const f = buildLatLon(make({ view: 'pole', points: 'A 0N 0E; B 0N 90E' }))
    const [a, b] = f.dots.slice(1)
    expect(a.x).toBeCloseTo(0)
    expect(a.y).toBeGreaterThan(100)
    // 90° E is to the right, a quarter turn counterclockwise from the bottom.
    expect(b.x).toBeGreaterThan(100)
  })
  it('leaves out points in the other hemisphere', () => {
    const f = buildLatLon(make({ view: 'pole', pole: 'north', points: 'A 40N 0E; B 40S 0E' }))
    expect(f.hidden).toEqual(['B'])
    expect(buildLatLon(make({ view: 'pole', pole: 'south', points: 'A 40N 0E; B 40S 0E' })).hidden).toEqual(['A'])
  })
})

describe('the flat map', () => {
  it('places points by longitude across and latitude up', () => {
    const f = buildLatLon(make({ view: 'flat', points: 'A 90N 180W; B 0N 0E; C 90S 180E' }))
    expect(f.dots.map((p) => [p.x, p.y])).toEqual([[0, 0], [270, 135], [540, 270]])
  })
})

describe('Polaris', () => {
  it('gives the altitude of Polaris as the observer’s latitude', () => {
    expect(answerLines(make({ view: 'polaris', observer: 42 }))[0]).toContain('42°')
    const asked = buildLatLon(make({ view: 'polaris', observer: 42, polarisAngles: 'altitude' }))
    expect(asked.labels.map((l) => l.text)).toEqual(expect.arrayContaining(['42°', '?']))
  })
  it('leaves names as blank lines when asked', () => {
    const f = buildLatLon(make({ view: 'polaris', polarisLabels: 'blank' }))
    expect(f.blanks).toHaveLength(5)
    expect(f.labels.map((l) => l.text)).not.toContain('Horizon')
  })
})

describe('words', () => {
  it('lists each point’s coordinates in the answer key, four to a line', () => {
    const lines = answerLines(make({ points: 'A 1N 1E; B 2N 2E; C 3N 3E; D 4N 4E; E 5S 5W', callouts: '' }))
    expect(lines).toHaveLength(2)
    expect(lines[1]).toBe('E: 5° S, 5° W')
  })
  it('numbers the callouts it drew in the answer key', () => {
    const lines = answerLines(make({ points: '', callouts: 'northPole,equator', calloutMode: 'numbers' }))
    expect(lines).toEqual(['1 North Pole · 2 Equator'])
  })
  it('describes the figure', () => {
    expect(describeFigure(make({}))).toMatch(/globe with latitude lines every 10°/)
  })
})

describe('continents', () => {
  it('keeps every outline on the globe and clear of 180°', () => {
    for (const ring of LAND) {
      for (const [lat, lon] of ring) {
        expect(Math.abs(lat)).toBeLessThanOrEqual(90)
        expect(Math.abs(lon)).toBeLessThanOrEqual(180)
      }
      // (Antarctica's run along the South Pole itself is the one exception.)
      for (let i = 0; i < ring.length - 1; i++) {
        if (ring[i][0] !== -90) expect(Math.abs(ring[i + 1][1] - ring[i][1])).toBeLessThan(180)
      }
    }
  })
  it('never draws Antarctica’s closing edge through the South Pole as coast', () => {
    const antarctica = LAND.find((r) => r.some(([lat]) => lat === -90))!
    const coasts = coastsOf(antarctica)
    expect(coasts).toHaveLength(1)
    expect(coasts[0].every(([lat]) => lat > -90)).toBe(true)
  })
  it('adds points along long edges', () => {
    expect(densify([[0, 0], [0, 10]], 2).length).toBe(10)
  })
  it('shows land on each map view', () => {
    for (const view of ['globe', 'pole', 'flat'] as const) {
      const f = buildLatLon(make({ view, continents: 'outline' }))
      expect(f.land.length).toBeGreaterThan(3)
      expect(f.coasts.length).toBeGreaterThan(3)
    }
  })
  it('puts Africa in front when the globe faces 20° E', () => {
    const v: GlobeView = { cx: 0, cy: 0, r: 100, lon0: 20, tilt: 0, roll: 0 }
    expect(project(0, 20, v).front).toBe(true)
    const africa = LAND.find((r) => r.some(([lat, lon]) => lat === -34.8 && lon === 20))!
    expect(clipToFront(africa, v)).not.toBeNull()
  })
})

describe('starting points', () => {
  it('has one for every example in the plan, grouped by view', () => {
    expect(STARTING_POINTS.map((p) => p.name)).toEqual([
      'Labeled grid globe', 'Continents with latitude only', 'Lettered points to locate', 'Callouts left blank',
      'Looking down on the North Pole', 'Flat grid map', 'Polaris altitude equals latitude',
    ])
    for (const p of STARTING_POINTS) expect(p.settings.view).toBe(p.view)
  })
  it('builds every one, with labels and a size', () => {
    for (const p of STARTING_POINTS) {
      const f = buildLatLon(p.settings)
      expect(f.width).toBeGreaterThan(200)
      expect(f.height).toBeGreaterThan(200)
      expect(f.labels.length + f.blanks.length).toBeGreaterThan(0)
      expect(f.hidden).toEqual([])
      expect(f.notes).toEqual([])
    }
  })
})
