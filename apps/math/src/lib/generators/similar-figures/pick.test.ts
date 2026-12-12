import { describe, expect, test } from 'vitest'
import { measuresOf } from './geometry.js'
import { buildSimilar } from './layout.js'
import { LAYOUTS, partsOf } from './parts.js'
import { partOfLabel, pickableOf } from './pick.js'
import { cleanSettings, defaultsFor, readSimilar, type LayoutId, type Settings } from './settings.js'

function picked(layout: LayoutId, extra: Partial<Settings> = {}, shape: Settings['shape'] = 'triangle') {
  const s = cleanSettings({ ...defaultsFor(layout, shape), ...extra })
  const read = readSimilar(s)
  const drawing = buildSimilar(s, read.base!, read.k!)
  const parts = partsOf(s.layout, s.shape, s.shared)
  const m = measuresOf(s.layout, s.shape, read.base!, read.k!, s.shared)
  return { s, drawing, parts, pick: pickableOf(drawing, parts, m.angles, s.round, (p) => `${p.kind} ${p.key}`) }
}

describe('clicking the figure', () => {
  test('every side, angle and point of every layout can be clicked', () => {
    for (const layout of LAYOUTS) {
      for (const shared of layout === 'shadow' ? [false, true] : [false]) {
        const { parts, pick } = picked(layout, { shared })
        expect(pick.segments.map((g) => g.id).sort()).toEqual(parts.lengths.map((l) => l.id).sort())
        expect(pick.angles.map((a) => a.key).sort()).toEqual(parts.angles.map((a) => a.id).sort())
        expect(pick.spots.map((p) => p.key).sort()).toEqual(parts.points.map((p) => p.id).sort())
      }
    }
  })

  test('both figures side by side, the copy where it is drawn, right of the first', () => {
    const { pick } = picked('side')
    const at = (key: string) => pick.spots.find((p) => p.key === key)!.at
    expect(at('P')[0]).toBeGreaterThan(at('B')[0])
    // On the copy's corner, its angle's wedge starts there.
    const wedge = pick.angles.find((a) => a.key === 'P')!.wedge
    expect(wedge.startsWith(`M${Math.round(at('P')[0] * 10) / 10},${Math.round(at('P')[1] * 10) / 10}`)).toBe(true)
  })

  test('a copy on the left swaps where the figures are clicked too', () => {
    const { pick } = picked('side', { swap: true })
    const at = (key: string) => pick.spots.find((p) => p.key === key)!.at
    expect(at('A')[0]).toBeGreaterThan(at('R')[0])
  })

  test('a quadrilateral pair has four of each on each figure', () => {
    const { pick } = picked('side', {}, 'rectangle')
    expect(pick.spots).toHaveLength(8)
    expect(pick.segments).toHaveLength(8)
    expect(pick.angles.find((a) => a.key === 'A')!.ghost!.text).toBe('90°')
  })

  test('a whole side is clicked out beside it, clear of its pieces', () => {
    const { pick } = picked('nested')
    const seg = (id: string) => pick.segments.find((g) => g.id === id)!
    const [ad, ab] = [seg('AD'), seg('AB')]
    const A = pick.spots.find((p) => p.key === 'A')!.at
    // AB runs from A; the whole side AD runs beside it, not through A.
    expect(ab.from).toEqual(A)
    expect(Math.hypot(ad.from[0] - A[0], ad.from[1] - A[1])).toBeGreaterThan(10)
  })

  test('angle labels are named as angles, so a hovered angle’s measure isn’t written over its own', () => {
    const { pick } = picked('side')
    expect(pick.labels.map((l) => l.part)).toEqual(expect.arrayContaining(['AB', 'vA']))
    const { pick: labeled } = picked('side', { ALabel: 'measure' })
    expect(labeled.labels.map((l) => l.part)).toContain('angle:A')
  })

  test('a label belongs to its part, a name to its point', () => {
    const parts = partsOf('bowtie')
    expect(partOfLabel('DE', parts)).toEqual({ kind: 'line', key: 'DE' })
    expect(partOfLabel('aP', parts)).toEqual({ kind: 'angle', key: 'aP' })
    expect(partOfLabel('vA', parts)).toEqual({ kind: 'point', key: 'A' })
    expect(partOfLabel('note', parts)).toBeNull()
  })
})
