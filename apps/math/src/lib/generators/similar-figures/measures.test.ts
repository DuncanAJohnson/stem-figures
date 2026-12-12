import { describe, expect, it } from 'vitest'
import { parseNumber } from '$lib/shared/math.js'
import { copyLength, editableOf, firstLength, numberText } from './measures.js'
import { partsOf, type LayoutId, type ShapeId } from './parts.js'

const part = (layout: LayoutId, id: string, shape: ShapeId = 'triangle', shared = false) => {
  const parts = partsOf(layout, shape, shared)
  return [...parts.lengths, ...parts.angles].find((p) => p.id === id)!
}
const edits = (layout: LayoutId, id: string, shape: ShapeId = 'triangle', shared = false) => editableOf(layout, shape, part(layout, id, shape, shared))

describe('which measure a part edits', () => {
  it('a triangle side by side: its own, and the copy’s through its match', () => {
    expect(edits('side', 'A')).toEqual({ key: 'A', scaled: false })
    expect(edits('side', 'BC')).toEqual({ key: 'BC', scaled: false })
    expect(edits('side', 'Q')).toEqual({ key: 'B', scaled: false })
    expect(edits('side', 'RP')).toEqual({ key: 'CA', scaled: true })
  })

  it('nested and bowtie triangles: angles kept under "a", the copy’s matched', () => {
    expect(edits('nested', 'aA')).toEqual({ key: 'A', scaled: false })
    expect(edits('nested', 'aE')).toEqual({ key: 'C', scaled: false })
    expect(edits('bowtie', 'aP')).toEqual({ key: 'A', scaled: false })
    expect(edits('bowtie', 'DE')).toEqual({ key: 'BC', scaled: true })
    // The part between isn't one of the measures.
    expect(edits('nested', 'BD')).toBeNull()
  })

  it('a quadrilateral: only its givens, and sides equal to one', () => {
    expect(edits('side', 'AB', 'square')).toEqual({ key: 'AB', scaled: false })
    expect(edits('side', 'CD', 'square')).toEqual({ key: 'AB', scaled: false })
    expect(edits('side', 'RS', 'rectangle')).toEqual({ key: 'AB', scaled: true })
    expect(edits('side', 'A', 'square')).toBeNull()
    expect(edits('side', 'A', 'parallelogram')).toEqual({ key: 'A', scaled: false })
    expect(edits('side', 'P', 'parallelogram')).toEqual({ key: 'A', scaled: false })
    expect(edits('side', 'B', 'parallelogram')).toBeNull()
    expect(edits('side', 'BC', 'trapezoid')).toBeNull()
  })

  it('the other layouts: their two lengths, and the copy’s matches', () => {
    expect(edits('altitude', 'AD')).toEqual({ key: 'AD', scaled: false })
    expect(edits('altitude', 'CD')).toBeNull()
    expect(edits('altitude', 'aA')).toBeNull()
    expect(edits('shadow', 'SU')).toEqual({ key: 'PR', scaled: true })
    expect(edits('shadow', 'SR', 'triangle', true)).toEqual({ key: 'PR', scaled: true })
    expect(edits('shadow', 'aR')).toBeNull()
    expect(edits('mirror', 'ST')).toEqual({ key: 'PQ', scaled: true })
    expect(edits('mirror', 'aMQ')).toBeNull()
    expect(edits('mirror', 'aQ')).toBeNull()
  })
})

describe('numbers written as a teacher would type them', () => {
  it.each([
    [8, '8'], [2.5, '2.5'], [1.25, '1.25'], [2 / 3, '2/3'], [14 / 3, '14/3'], [-0.5, '-0.5'],
    [3 * Math.SQRT2, '3sqrt(2)'], [Math.SQRT2 / 2, 'sqrt(2)/2'], [(2 * Math.sqrt(12)) / 3, '4sqrt(3)/3'], [(3 * Math.PI) / 2, '3pi/2'],
  ])('%s → %s', (v, text) => {
    expect(numberText(v)).toBe(text)
    expect(parseNumber(text)).toBeCloseTo(v, 9)
  })

  it('rounds what it can’t write exactly', () => {
    expect(numberText(Math.E)).toBe('2.7183')
  })
})

describe('a copy’s length through the scale factor', () => {
  it('reads the first figure’s length times k', () => {
    expect(copyLength('6', 1.5)).toBe('9')
    expect(copyLength('5', 1.5)).toBe('7.5')
    expect(copyLength('3sqrt(2)', 1.5)).toBe('9sqrt(2)/2')
    expect(copyLength('', 1.5)).toBe('')
    expect(copyLength('6', null)).toBe('')
  })

  it('keeps a typed one on the first figure, divided by k', () => {
    expect(firstLength('12', 1.5)).toBe('8')
    expect(firstLength('7', 1.5)).toBe('14/3')
    expect(firstLength('9sqrt(2)/2', 1.5)).toBe('3sqrt(2)')
    expect(firstLength('', 1.5)).toBe('')
    expect(firstLength('12/', 1.5)).toBe('12/')
  })

  it('reads back what was typed', () => {
    for (const typed of ['12', '7', '2.4', '1/3', '5sqrt(3)']) expect(parseNumber(copyLength(firstLength(typed, 1.5), 1.5))).toBeCloseTo(parseNumber(typed)!, 9)
  })
})
