import { describe, expect, it } from 'vitest'
import { kmFromSP, spSeconds } from '$lib/quake/travelTime'
import { answerLines, buildMap, buildTable, describe as describeFigure } from './figure'
import { EXAMPLES } from './examples'
import { MAP_H, MAP_W, crossingAngle, makeQuake, otherCrossing, readableDistances } from './quake'
import { epicenterSettings, stationNames, type EpicenterSettings } from './settings'

const make = (over: Partial<EpicenterSettings> = {}) => epicenterSettings.tidy({ ...epicenterSettings.defaults, ...over })

describe('the earthquake', () => {
  it('puts every station at its stated distance from the epicenter', () => {
    for (const seed of [1, 2, 3, 99, 12345]) {
      const q = makeQuake(seed, 3, 500, 20)
      for (const st of q.stations) {
        const px = Math.hypot(st.at.x - q.epicenter.x, st.at.y - q.epicenter.y)
        expect(px * q.kmPerPx).toBeCloseTo(st.km, 6)
        expect(st.r).toBeCloseTo(px, 6)
      }
    }
  })

  it('uses round distances whose S − P lands on the rounding step', () => {
    for (const step of [10, 20, 60]) {
      for (const seed of [1, 7, 42]) {
        for (const st of makeQuake(seed, 3, 500, step).stations) {
          expect(st.km % 100).toBe(0)
          expect(st.sp % step).toBe(0)
          // Reading the S − P back off the graph lands within 100 km of the distance.
          expect(Math.abs(kmFromSP(st.sp) - st.km)).toBeLessThan(100)
          expect(Math.abs(spSeconds(st.km) - st.sp)).toBeLessThan(10)
          expect(st.km).toBeLessThanOrEqual(9500)
        }
      }
    }
    expect(readableDistances(60)[0]).toBeGreaterThan(400)
  })

  it('keeps stations on the map and circles crossing cleanly, for many seeds', () => {
    for (const count of [1, 2, 3, 4]) {
      for (const squareKm of [250, 500, 1000]) {
        for (let seed = 1; seed <= 150; seed++) {
          const q = makeQuake(seed, count, squareKm, 20)
          expect(q.wellConditioned).toBe(true)
          for (const st of q.stations) {
            expect(st.at.x).toBeGreaterThan(15)
            expect(st.at.x).toBeLessThan(MAP_W - 15)
            expect(st.at.y).toBeGreaterThan(15)
            expect(st.at.y).toBeLessThan(MAP_H - 15)
          }
          for (let i = 0; i < count; i++)
            for (let j = i + 1; j < count; j++) expect(crossingAngle(q.stations[i].at, q.stations[j].at, q.epicenter)).toBeGreaterThanOrEqual(32)
        }
      }
    }
  })

  it('finds where only two circles cross', () => {
    const a = { x: 0, y: 0 }
    const b = { x: 10, y: 0 }
    const q = otherCrossing(a, b, { x: 3, y: 4 })
    expect(q.x).toBeCloseTo(3)
    expect(q.y).toBeCloseTo(-4)
  })

  it('is the same earthquake for the same seed', () => {
    expect(makeQuake(5, 3, 500, 20)).toEqual(makeQuake(5, 3, 500, 20))
    expect(makeQuake(5, 3, 500, 20).epicenter).not.toEqual(makeQuake(6, 3, 500, 20).epicenter)
  })
})

describe('settings', () => {
  it('starts on a three-station map with nothing drawn', () => {
    const s = epicenterSettings.defaults
    expect([s.view, s.count, s.circles, s.mark, s.round]).toEqual(['map', 3, 'none', 'none', '20'])
  })
  it('tidies out-of-range values', () => {
    const s = epicenterSettings.tidy({ count: 9, seed: 2.7, view: 'globe' })
    expect([s.count, s.seed, s.view]).toEqual([4, 3, 'map'])
  })
  it('numbers the stations when the epicenter is one of letters A–D', () => {
    expect(make({ mark: 'candidates' }).naming).toBe('numbers')
    expect(stationNames(make({ mark: 'candidates' }))).toEqual(['Station 1', 'Station 2', 'Station 3'])
    expect(stationNames(make({ naming: 'custom', names: 'Denver, , Miami', count: 3 }))).toEqual(['Denver', 'Station B', 'Miami'])
  })
})

describe('the map', () => {
  it('draws circles for the first N stations only', () => {
    expect(buildMap(make({ circles: 'two' })).circles).toHaveLength(2)
    expect(buildMap(make({ circles: 'all', count: 4 })).circles).toHaveLength(4)
    expect(buildMap(make()).circles).toHaveLength(0)
  })
  it('makes the epicenter one of four lettered points', () => {
    const f = buildMap(make({ mark: 'candidates', circles: 'all' }))
    expect(f.candidates).toHaveLength(4)
    const q = makeQuake(1, 3, 500, 20)
    const right = f.candidates.find((c) => c.letter === f.answerLetter)!
    expect(right.at).toEqual(q.epicenter)
    expect(f.star).toBeNull()
  })
  it('keeps every label inside the map', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const f = buildMap(make({ seed, circles: 'all', mark: 'labeled', radiusLabels: true }))
      for (const t of [...f.stations.map((s) => s.label), ...f.radiusLabels, f.epicenterLabel!]) {
        expect(t.box.left).toBeGreaterThanOrEqual(0)
        expect(t.box.right).toBeLessThanOrEqual(MAP_W)
        expect(t.box.top).toBeGreaterThanOrEqual(0)
        expect(t.box.bottom).toBeLessThanOrEqual(MAP_H)
      }
    }
  })
  it('has a scale bar two grid squares long', () => {
    expect(buildMap(make()).scale.length).toBe(1000)
    expect(buildMap(make({ squareKm: '250' })).scale.length).toBe(500)
    expect(buildMap(make({ squareKm: '1000' })).scale.length).toBe(2000)
  })
})

describe('the data table', () => {
  it('has the columns asked for, blank or written', () => {
    const t = buildTable(make({ view: 'table', pCol: 'text', sCol: 'blank', spCol: 'text', kmCol: 'none' }))
    expect(t.columns.map((c) => c.head[0])).toEqual(['Station', 'P-wave arrival', 'S-wave arrival', 'S − P time'])
    expect(t.columns[2].cells.every((c) => c === null)).toBe(true)
  })
  it('gives arrival times whose gap is the S − P time', () => {
    const t = buildTable(make({ view: 'table', pCol: 'text', sCol: 'text', origin: '9:58:00' }))
    const toS = (c: string) => c.split(':').map(Number).reduce((a, b) => a * 60 + b, 0)
    t.columns[1].cells.forEach((p, i) => {
      const sp = t.columns[3].cells[i]!
      expect(toS(t.columns[2].cells[i]!) - toS(p!)).toBe(toS(sp))
      expect(toS(p!)).toBeGreaterThan(toS('9:58:00'))
    })
  })
  it('puts the blank columns in the answer key', () => {
    const lines = answerLines(make({ view: 'table', spCol: 'blank', originMode: 'blank' }))
    expect(lines[0]).toMatch(/^S − P: Station A \d+:\d\d/)
    expect(lines.at(-1)).toBe('Origin time: 10:00:00')
  })
})

describe('answers and examples', () => {
  it('says where the epicenter is', () => {
    expect(answerLines(make())[1]).toMatch(/^Epicenter: .* of Station A$/)
    expect(answerLines(make({ mark: 'candidates' }))[1]).toMatch(/^Epicenter: point [A-D]$/)
    expect(answerLines(make({ count: 1 }))[1]).toMatch(/three stations/)
  })
  it('builds every example', () => {
    for (const p of EXAMPLES) {
      const s = make(p.settings)
      expect(s.view).toBe(p.settings.view ?? 'map')
      expect(() => (s.view === 'map' ? buildMap(s) : buildTable(s))).not.toThrow()
      expect(describeFigure(s).length).toBeGreaterThan(20)
    }
  })
})
