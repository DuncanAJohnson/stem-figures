import { describe, expect, test } from 'vitest'
import { len, sub } from '$lib/shapes/vec.js'
import { buildPairFigure, partId } from './layout.js'
import { LAYOUTS, slotsOf } from './pair.js'
import { DEFAULT_SETTINGS, cleanSettings, readPair, switchLayout, type Settings } from './settings.js'

const figureFor = (s: Settings) => {
  const read = readPair(s)
  if (!read.pair) throw new Error(read.problem ?? 'no pair')
  return { pair: read.pair, figure: buildPairFigure(s, read as typeof read & { pair: NonNullable<typeof read.pair> }) }
}

describe('what can be clicked on the figure', () => {
  test.each(LAYOUTS)('%s: every side, angle and point, by the ids its labels use', (layout) => {
    const { pair, figure } = figureFor(switchLayout(cleanSettings(DEFAULT_SETTINGS), layout))
    const sides = pair.pairs.filter((p) => p.kind === 'side').flatMap((p) => p.parts.map((_, k) => partId(p, k)))
    const angles = pair.pairs.filter((p) => p.kind === 'angle').flatMap((p) => p.parts.map((_, k) => partId(p, k)))
    expect(figure.pick.segments.map((g) => g.id)).toEqual(sides)
    expect(figure.pick.angles.map((a) => a.key)).toEqual(angles)
    expect(figure.pick.spots.map((p) => p.key).sort()).toEqual(slotsOf(layout).map((i) => `v${i}`))
  })

  test('a side runs between its two points, and an angle opens at its vertex', () => {
    const { figure } = figureFor(cleanSettings(DEFAULT_SETTINGS))
    const ab = figure.pick.segments.find((g) => g.id === 'sax')!
    expect(ab.name).toBe('Side AB')
    expect(len(sub(ab.from, figure.triangles[0][0]))).toBeCloseTo(0, 6)
    const a = figure.pick.angles.find((x) => x.key === 'aax')!
    expect(a.measure).toBeCloseTo(50, 6)
    expect(a.ghost?.text).toBe('50°')
    expect(a.wedge.startsWith(`M${figure.triangles[0][0].map((v) => Math.round(v * 10) / 10).join(',')}`)).toBe(true)
  })

  test('an angle’s label is named the way the hover layer looks for it, so no ghost is written over it', () => {
    const { figure } = figureFor(cleanSettings({ ...DEFAULT_SETTINGS, A1Label1: 'measure', S12Label1: 'measure' }))
    expect(figure.pick.labels.map((l) => l.part)).toEqual(expect.arrayContaining(['angle:aax', 'sax', 'va']))
  })

  test('a point with no letter is still named for a screen reader', () => {
    const { figure } = figureFor(cleanSettings({ ...DEFAULT_SETTINGS, name1: '' }))
    expect(figure.pick.spots.find((p) => p.key === 'v0')?.name).toBe('Point A')
  })
})
