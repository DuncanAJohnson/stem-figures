import { describe, expect, it } from 'vitest'
import { pSeconds, sSeconds } from '$lib/quake/travelTime'
import { answerLines, arrivalsOf, buildSeismogram, windowOf } from './figure'
import { seismogramSettings, startSettings, stationsOf } from './settings'
import { EXAMPLES } from './examples'

const make = (partial: object) => startSettings(partial)

describe('seismogram settings', () => {
  it('starts on one trace, 2,600 km, a 10:00:00 quake on a clock axis', () => {
    const d = seismogramSettings.defaults
    expect(d.view).toBe('one')
    expect(stationsOf(d)).toEqual([{ index: 0, name: 'Station A', km: 2600 }])
    expect(d.origin).toBe('10:00:00')
    expect(d.minor).toBe('20')
    expect(d.arrivals).toBe('none')
  })
  it('keeps distances and the station count in range', () => {
    const s = seismogramSettings.tidy({ view: 'stacked', count: 9, km1: -50, km2: 20000, km3: 1234.6 })
    expect(s.count).toBe(4)
    expect(s.km1).toBe(0)
    expect(s.km2).toBe(10000)
    expect(s.km3).toBe(1235)
    expect(stationsOf(s)).toHaveLength(4)
    expect(stationsOf({ ...s, view: 'one' })).toHaveLength(1)
  })
})

describe('arrivals', () => {
  it('come from the travel-time table, P first, S later', () => {
    const [a] = arrivalsOf(make({ snap: false, km1: 4000 }))
    expect(a.p).toBe(36000 + Math.round(pSeconds(4000)))
    expect(a.s).toBe(36000 + Math.round(sSeconds(4000)))
    expect(a.s - a.p).toBeCloseTo(337, -1)
    expect(a.surface).toBeGreaterThan(a.s)
  })
  it('land on the small ticks when snapped, within half a tick of the table', () => {
    for (const minor of ['10', '20', '30'] as const) {
      const [a] = arrivalsOf(make({ minor, km1: 2600 }))
      expect(a.p % Number(minor)).toBe(0)
      expect(a.s % Number(minor)).toBe(0)
      expect(Math.abs(a.p - 36000 - pSeconds(2600))).toBeLessThanOrEqual(Number(minor) / 2)
    }
  })
  it('grow the S − P gap with distance', () => {
    const [near, far] = arrivalsOf(make({ view: 'stacked', count: 2, km1: 1000, km2: 6000 }))
    expect(far.s - far.p).toBeGreaterThan(near.s - near.p)
  })
  it('count from zero on an elapsed axis', () => {
    const [a] = arrivalsOf(make({ axis: 'elapsed', km1: 4000, snap: false }))
    expect(a.p).toBe(Math.round(pSeconds(4000)))
  })
  it('keep S after P even right next to the epicenter', () => {
    const [a] = arrivalsOf(make({ km1: 0 }))
    expect(a.s).toBeGreaterThan(a.p)
  })
})

describe('time axis', () => {
  it('starts at the origin minute and fits the surface waves', () => {
    const s = make({ origin: '10:01:30', km1: 2600 })
    const w = windowOf(s)
    expect(w.start).toBe(36060)
    const [a] = arrivalsOf(s)
    expect(w.end).toBeGreaterThan(a.surface)
    expect((w.end - w.start) % 60).toBe(0)
  })
  it('uses the chosen length', () => {
    const w = windowOf(make({ span: '15' }))
    expect(w.end - w.start).toBe(900)
  })
})

describe('the figure', () => {
  it('keeps every trace inside its row', () => {
    const fig = buildSeismogram(make({ view: 'stacked', count: 4, noise: 'medium' }))
    expect(fig.rows).toHaveLength(4)
    const rowH = fig.axis.y / 4
    fig.rows.forEach((r, i) => {
      const ys = [...r.d.matchAll(/[ML][\d.]+ ([\d.-]+)/g)].map((m) => Number(m[1]))
      expect(Math.min(...ys)).toBeGreaterThanOrEqual(i * rowH)
      expect(Math.max(...ys)).toBeLessThanOrEqual((i + 1) * rowH)
    })
  })
  it('labels P, S and surface waves when asked, and brackets S − P', () => {
    const fig = buildSeismogram(make({ arrivals: 'pss', gap: 'text', km1: 2600 }))
    const texts = fig.rows[0].labels.map((l) => l.text)
    expect(texts).toEqual(['P', 'S', 'Surface waves', expect.stringMatching(/^S − P = \d+:\d\d$/)])
    expect(fig.rows[0].arrows).toHaveLength(3)
    expect(fig.rows[0].bracket).toBeTruthy()
  })
  it('gives the arrivals, S − P and distance in the answer key', () => {
    const lines = answerLines(make({ km1: 1000, snap: false }))
    expect(lines[0]).toBe('Earthquake at 10:00:00')
    expect(lines[1]).toBe('Station A: P 10:02:08, S 10:03:49, S − P 1:41, 1,000 km')
  })
  it('builds every example', () => {
    expect(EXAMPLES.length).toBeGreaterThanOrEqual(5)
    for (const ex of EXAMPLES) {
      const fig = buildSeismogram(startSettings(ex.settings))
      expect(fig.width).toBeGreaterThan(300)
      expect(fig.rows.length).toBeGreaterThan(0)
    }
  })
})

describe('snapped arrivals', () => {
  it('keep S − P true to the distance, so the trace reads back to the key', () => {
    for (const km of [600, 2600, 6000, 9500]) {
      const s = make({ snap: true, km1: km })
      const [a] = arrivalsOf(s)
      // Within half a tick of the true lag (before: off by up to a whole tick).
      expect(Math.abs(a.s - a.p - (sSeconds(km) - pSeconds(km)))).toBeLessThanOrEqual(Number(s.minor) / 2)
    }
  })
})
