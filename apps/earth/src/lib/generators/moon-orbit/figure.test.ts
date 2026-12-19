import { describe, expect, it } from 'vitest'
import { answerLines, buildMoonOrbit, positionsOf, sideOf } from './figure'
import { STARTERS } from './presets'
import { moonOrbitSettings, settingsFrom } from './settings'

const at = (s: ReturnType<typeof settingsFrom>, id: string) => positionsOf(s).find((p) => p.phase.id === id)!
const side = (s: ReturnType<typeof settingsFrom>, id: string) => sideOf(at(s, id).angle)

describe('moon orbit science', () => {
  it('puts new moon between Earth and the Sun, whichever side the sunlight comes from', () => {
    for (const [sun, where] of [['left', 'the left'], ['right', 'the right'], ['top', 'the top'], ['bottom', 'the bottom']] as const)
      expect(side(settingsFrom({ sun }), 'new')).toBe(where)
  })

  it('goes counterclockwise: first quarter a quarter turn on from new', () => {
    // Sunlight from the left: new on the left, then bottom, right, top (counterclockwise on paper).
    const s = settingsFrom({ sun: 'left' })
    expect(side(s, 'firstQuarter')).toBe('the bottom')
    expect(side(s, 'full')).toBe('the right')
    expect(side(s, 'thirdQuarter')).toBe('the top')
    expect(side(s, 'waxingCrescent')).toBe('lower left')
    // From the right: first quarter on top.
    expect(side(settingsFrom({ sun: 'right' }), 'firstQuarter')).toBe('the top')
  })

  it('lights every Moon on the side facing the Sun, never toward Earth', () => {
    const fig = buildMoonOrbit(settingsFrom({ sun: 'left' }))
    const darks = fig.shapes.filter((sh) => sh.kind === 'path' && sh.fill === '#3a3a3a')
    expect(darks).toHaveLength(8)
    // Each dark half starts at the top of its Moon and sweeps through the right (away from a Sun on the left).
    for (const d of darks) expect((d as { d: string }).d).toMatch(/A14 14 0 0 1/)
  })

  it('draws four quarters when there are four positions', () => {
    const s = settingsFrom({ positions: '4' })
    expect(positionsOf(s).map((p) => p.phase.id)).toEqual(['new', 'firstQuarter', 'full', 'thirdQuarter'])
  })

  it('letters counterclockwise from the chosen first position', () => {
    const s = settingsFrom({ labels: 'letters', first: 'full' })
    expect(at(s, 'full').mark).toBe('A')
    expect(at(s, 'waningGibbous').mark).toBe('B')
    expect(at(s, 'waxingGibbous').mark).toBe('H')
    const n = settingsFrom({ labels: 'numbers', first: 'firstQuarter' })
    expect(at(n, 'firstQuarter').mark).toBe('1')
    expect(at(n, 'waxingCrescent').mark).toBe('8')
  })

  it('shows the faces seen from Earth only in the ring view, mirrored for the Southern Hemisphere', () => {
    const orbit = buildMoonOrbit(settingsFrom({}))
    const north = buildMoonOrbit(settingsFrom({ view: 'ring' }))
    const south = buildMoonOrbit(settingsFrom({ view: 'ring', hemisphere: 'southern' }))
    expect(north.shapes.length).toBeGreaterThan(orbit.shapes.length)
    const lit = (f: typeof north) => f.shapes.filter((sh) => sh.kind === 'path' && sh.fill === '#fff').map((sh) => (sh as { d: string }).d)
    expect(lit(north)).not.toEqual(lit(south))
    expect(north.shapes.some((sh) => sh.kind === 'text' && sh.lines[0].startsWith('Outer ring'))).toBe(true)
  })
})

describe('moon orbit answer key', () => {
  it('lists each letter’s phase', () => {
    const lines = answerLines(settingsFrom({ labels: 'letters' }))
    expect(lines[0]).toBe('A: New moon, B: Waxing crescent, C: First quarter, D: Waxing gibbous')
    expect(lines[1]).toBe('E: Full moon, F: Waning gibbous, G: Third quarter, H: Waning crescent')
  })
  it('says where the main phases are when the positions aren’t lettered', () => {
    expect(answerLines(settingsFrom({ sun: 'top' }))[0]).toBe('New moon: the top, first quarter: the left')
  })
  it('names the highlighted Moon', () => {
    expect(answerLines(settingsFrom({ highlight: 'waxingGibbous' })).at(-1)).toMatch(/Waxing gibbous \(85%/)
  })
})

describe('moon orbit settings', () => {
  it('has sensible defaults', () => {
    const d = moonOrbitSettings.defaults
    expect(d).toMatchObject({ view: 'orbit', sun: 'left', positions: '8', labels: 'names', first: 'new', moons: 'lit', notToScale: true })
  })
  it('keeps A and the highlight on a quarter when there are four positions', () => {
    const s = settingsFrom({ positions: '4', first: 'waxingGibbous', highlight: 'waningCrescent' })
    expect(s.first).toBe('firstQuarter')
    expect(s.highlight).toBe('none')
  })
  it('throws out values it does not know', () => {
    const s = moonOrbitSettings.tidy({ sun: 'east', positions: 6, labels: 'emoji' })
    expect(s).toMatchObject({ sun: 'left', positions: '8', labels: 'names' })
  })
  it('builds every starting point and every combination of the main choices', () => {
    for (const p of Object.values(STARTERS).flat()) expect(() => buildMoonOrbit(settingsFrom(p.settings))).not.toThrow()
    for (const view of ['orbit', 'ring'] as const)
      for (const sun of ['left', 'right', 'top', 'bottom'] as const)
        for (const labels of ['names', 'letters', 'numbers', 'blank', 'none'] as const)
          for (const eclipse of ['none', 'lunar', 'solar'] as const) {
            const fig = buildMoonOrbit(settingsFrom({ view, sun, labels, eclipse, tides: true, times: true, positions: '4' }))
            expect(fig.width).toBeGreaterThan(200)
            expect(fig.shapes.every((sh) => sh.kind !== 'path' || !sh.d.includes('NaN'))).toBe(true)
          }
  })
})
