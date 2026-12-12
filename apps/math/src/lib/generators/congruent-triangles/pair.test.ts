import { describe, expect, test } from 'vitest'
import { cross, len, sub, unit, type Vec } from '$lib/shapes/vec.js'
import { LAYOUTS, buildPair, layoutProblem, measureOf, type LayoutId, type Pair } from './pair.js'
import { DEFAULT_SETTINGS, cleanSettings, readPair, switchLayout } from './settings.js'

const pairFor = (layout: LayoutId, more: Record<string, unknown> = {}) => {
  const read = readPair(cleanSettings({ ...switchLayout(cleanSettings(DEFAULT_SETTINGS), layout), ...more }))
  if (!read.pair) throw new Error(read.problem ?? 'no pair')
  return read.pair
}
const byId = (pairs: Pair[], id: string) => pairs.find((p) => p.id === id)!
const collinear = (p: Vec, q: Vec, r: Vec) => Math.abs(cross(unit(sub(q, p)), sub(r, p))) < 1e-9

describe('every layout', () => {
  test.each(LAYOUTS)('%s: matching parts are equal', (layout) => {
    const pair = pairFor(layout)
    for (const p of pair.pairs) {
      const [a, b] = p.parts.map((part) => measureOf(pair.points, part))
      if (b !== undefined) expect(b, p.id).toBeCloseTo(a, 9)
    }
  })

  test.each(LAYOUTS)('%s: the first triangle has the given measures', (layout) => {
    const s = switchLayout(cleanSettings(DEFAULT_SETTINGS), layout)
    const pair = pairFor(layout)
    const given = { A1: s.a1, A2: s.a2, A3: s.a3, S12: s.s12, S23: s.s23, S31: s.s31 } as Record<string, string>
    for (const p of pair.pairs) if (given[p.id]) expect(measureOf(pair.points, p.parts[0]), p.id).toBeCloseTo(Number(given[p.id]), 9)
  })
})

describe('layouts', () => {
  test('a kite shares side AC, with B and D mirror images across it', () => {
    const { points: [a, b, c, d], pairs } = pairFor('shared')
    expect(byId(pairs, 'S31').parts).toHaveLength(1)
    expect(len(sub(b!, a!))).toBeCloseTo(len(sub(d!, a!)))
    expect(b![1]).toBeCloseTo(-d![1])
    expect(a![1]).toBeCloseTo(0)
    expect(c![1]).toBeCloseTo(0)
  })

  test('a bowtie crosses at C, the midpoint of AE and BD, with vertical angles there', () => {
    const { points: [a, b, c, d, e], pairs } = pairFor('vertical')
    expect(len(sub(a!, c!))).toBeCloseTo(len(sub(e!, c!)))
    expect(len(sub(b!, c!))).toBeCloseTo(len(sub(d!, c!)))
    expect(collinear(a!, c!, e!)).toBe(true)
    expect(collinear(b!, c!, d!)).toBe(true)
    const vertical = byId(pairs, 'A3')
    expect(vertical.parts).toHaveLength(2)
    expect(vertical.parts.map((p) => (p.kind === 'angle' ? p.at : -1))).toEqual([2, 2])
  })

  test('a Z has AB parallel to DE, and only those sides take parallel arrows', () => {
    const { points: [a, b, , d, e], pairs } = pairFor('parallel')
    expect(Math.abs(cross(unit(sub(b!, a!)), unit(sub(e!, d!))))).toBeLessThan(1e-9)
    expect(pairs.filter((p) => p.parallel).map((p) => p.id)).toEqual(['S12'])
  })

  test('a parallelogram shares its diagonal BD, and both pairs of opposite sides are parallel', () => {
    const { points: [a, b, c, d], pairs } = pairFor('parallelogram')
    expect(sub(b!, a!)[0]).toBeCloseTo(sub(c!, d!)[0])
    expect(sub(b!, a!)[1]).toBeCloseTo(sub(c!, d!)[1])
    expect(byId(pairs, 'S23').parts).toHaveLength(1)
    expect(pairs.filter((p) => p.parallel).map((p) => p.id)).toEqual(['S12', 'S31'])
    // ∠ABD and ∠CDB are alternate interior angles, at different corners.
    expect(byId(pairs, 'A2').parts.map((p) => (p.kind === 'angle' ? p.at : -1))).toEqual([1, 3])
  })

  test('overlapping triangles share angle A, with E on AB and D on AC', () => {
    const { points: [a, b, c, d, e], pairs } = pairFor('overlap')
    expect(collinear(a!, b!, e!)).toBe(true)
    expect(collinear(a!, c!, d!)).toBe(true)
    expect(len(sub(e!, a!))).toBeLessThan(len(sub(b!, a!)))
    expect(len(sub(d!, a!))).toBeLessThan(len(sub(c!, a!)))
    expect(byId(pairs, 'A1').parts).toHaveLength(1)
    // The long sides are marked by their outer pieces, EB and DC, which are equal.
    expect(pairs.map((p) => p.id)).not.toContain('S12')
    const [eb, dc] = byId(pairs, 'P').parts.map((p) => measureOf([a, b, c, d, e, null], p))
    expect(eb).toBeCloseTo(dc)
  })

  test('right triangles have their right angle at C and F', () => {
    const { points, pairs } = pairFor('right')
    for (const part of byId(pairs, 'A3').parts) expect(measureOf(points, part)).toBeCloseTo(90, 9)
  })

  test('parallel arrows go only on matching sides that are parallel, not along one line', () => {
    const parallel = (more: Record<string, unknown>) => pairFor('separate', more).pairs.filter((p) => p.parallel).map((p) => p.id)
    // Slid straight across, AB and DE lie along one line.
    expect(parallel({ copyFlip: false, copyTurn: 0 })).toEqual(['S23', 'S31'])
    expect(parallel({ copyFlip: false, copyTurn: 180 })).toEqual(['S12', 'S23', 'S31'])
    expect(parallel({ copyFlip: true })).toEqual([])
  })

  test('the second of a separate pair sits clear to the right of the first', () => {
    const { points } = pairFor('separate', { copyTurn: 37 })
    const right = Math.max(...points.slice(0, 3).map((p) => p![0]))
    expect(Math.min(...points.slice(3).map((p) => p![0]))).toBeGreaterThan(right)
  })
})

describe('layout problems', () => {
  const shape = (s12: number, s31: number) => ({ angles: [40, 70, 70] as [number, number, number], sides: { S12: s12, S23: 5, S31: s31 } })
  test('overlapping triangles need AB longer than AD', () => {
    expect(layoutProblem('overlap', shape(5, 9), [...'ABCDEF'])).toMatch(/AB has to be longer than AD/)
    expect(layoutProblem('overlap', shape(5, 5), [...'ABCDEF'])).not.toBeNull()
    expect(layoutProblem('overlap', shape(9, 5), [...'ABCDEF'])).toBeNull()
  })

  test('the panel says so', () => {
    const read = readPair(cleanSettings({ ...switchLayout(cleanSettings(DEFAULT_SETTINGS), 'overlap'), s12: '4' }))
    expect(read.pair).toBeNull()
    expect(read.problem).toMatch(/longer than AD/)
  })

  test('buildPair places every slot the layout uses', () => {
    for (const layout of LAYOUTS) {
      const pair = buildPair(layout, { angles: [50, 60, 70], sides: { S12: 9, S23: 8, S31: 6 } })
      for (const i of pair.tris.flat()) expect(pair.points[i], `${layout} ${i}`).not.toBeNull()
    }
  })
})
