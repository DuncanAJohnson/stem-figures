import { describe, expect, test } from 'vitest'
import { len, sub } from '$lib/shapes/vec.js'
import { buildPairFigure, measureToEdit, partId } from './layout.js'
import { LAYOUTS, measureOf, slotsOf } from './pair.js'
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

describe('editing a measure from a part’s popup', () => {
  test.each(LAYOUTS)('%s: both parts of a pair edit the first triangle’s measure they show', (layout) => {
    const s = switchLayout(cleanSettings(DEFAULT_SETTINGS), layout)
    const read = readPair(s)
    const shape = read.shape!
    const value = { a1: shape.angles[0], a2: shape.angles[1], a3: shape.angles[2], s12: shape.sides.S12, s23: shape.sides.S23, s31: shape.sides.S31 }
    for (const p of read.pair!.pairs) {
      const k = measureToEdit(layout, p.id)
      if (!k) continue
      for (const part of p.parts) expect(measureOf(read.pair!.points, part), `${p.id} in ${layout}`).toBeCloseTo(value[k], 6)
    }
  })

  test('changing ∠D of the copy changes ∠A too, and the second triangle follows', () => {
    const s = cleanSettings(DEFAULT_SETTINGS)
    const d = readPair(s).pair!.pairs.find((p) => p.id === 'A1')!
    expect(partId(d, 1)).toBe('aay')
    expect(measureToEdit(s.layout, d.id)).toBe('a1')
    const after = readPair(cleanSettings({ ...s, a1: '70', s12: '9' }))
    for (const id of ['A1', 'S12'] as const) {
      const pair = after.pair!.pairs.find((p) => p.id === id)!
      expect(pair.parts.map((part) => measureOf(after.pair!.points, part))).toEqual([expect.closeTo(id === 'A1' ? 70 : 9, 6), expect.closeTo(id === 'A1' ? 70 : 9, 6)])
    }
  })

  test('overlapping triangles’ outer pieces and right triangles’ 90° angle have no measure to edit', () => {
    expect(measureToEdit('overlap', 'P')).toBeNull()
    expect(measureToEdit('right', 'A3')).toBeNull()
    expect(measureToEdit('right', 'A1')).toBe('a1')
    expect(measureToEdit('separate', 'A3')).toBe('a3')
  })
})
