import { describe, expect, it } from 'vitest'
import { arrivals, clock, kmFromSP, minSec, parseClock, pSeconds, spSeconds, sSeconds } from './travelTime'

describe('travel times', () => {
  it('matches the table at its points', () => {
    expect(pSeconds(1000)).toBeCloseTo(128)
    expect(sSeconds(1000)).toBeCloseTo(229)
    expect(spSeconds(4000)).toBeCloseTo(337)
    expect(pSeconds(10000)).toBeCloseTo(776)
  })
  it('reads the reference-table curve within 20 seconds between table points', () => {
    // Read from the NY reference-table graph: 2,600 km, P about 5:05 and S about 9:20.
    expect(Math.abs(pSeconds(2600) - 305)).toBeLessThan(20)
    expect(Math.abs(sSeconds(2600) - 553)).toBeLessThan(20)
  })
  it('grows the S − P gap with distance and reads it backward', () => {
    expect(spSeconds(6000)).toBeGreaterThan(spSeconds(1000))
    for (const km of [500, 2600, 7300]) expect(kmFromSP(spSeconds(km))).toBeCloseTo(km, 0)
  })
  it('gives arrival clock times', () => {
    const t = arrivals(parseClock('10:00:00')!, 1000)
    expect(clock(t.p)).toBe('10:02:08')
    expect(minSec(t.sp)).toBe('1:41')
    expect(parseClock('25:00')).toBeNull()
  })
})
