import { describe, expect, test } from 'vitest'
import { cleanSettings, newBrace, newTape, type RawSettings } from './settings.js'
import { reduce, solveUnknowns } from './solve.js'

const solve = (raw: RawSettings) => Object.fromEntries(solveUnknowns(cleanSettings({ braces: [], sizes: [], ...raw })))
const tapes = (...rows: string[][]) => rows.map((labels) => newTape(labels))

describe('working out the unknowns', () => {
  test('part-part-whole: a total of 120 over 45 and ?', () => {
    expect(solve({ tapes: tapes(['45', '?']), braces: [newBrace('above', 0, 0, 1, '120')] })).toEqual({ '?': 75 })
  })

  test('equal letters are equal: x, x, x, 4 under 25', () => {
    expect(solve({ tapes: tapes(['x', 'x', 'x', '4']), braces: [newBrace('below', 0, 0, 3, '25')] })).toEqual({ x: 7 })
  })

  test('mixed numbers and fractions in the parts and the total', () => {
    const v = solve({ tapes: tapes(['1 1/2', '?']), braces: [newBrace('above', 0, 0, 1, '3 3/4', { style: 'box' })] })
    expect(v['?']).toBeCloseTo(2.25, 9)
  })

  test('a brace over some of the parts settles just those', () => {
    expect(solve({ tapes: tapes(['a', 'b', '10']), braces: [newBrace('above', 0, 0, 0, '6'), newBrace('above', 0, 0, 2, '30')] })).toEqual({ a: 6, b: 14 })
  })

  test('a brace across tapes: Boys 2 units and Girls 3, 40 in all', () => {
    expect(solve({ tapes: tapes(['', ''], ['', '', '']), braces: [newBrace('right', 0, 0, 1, '40')] })).toEqual({ '': 8 })
  })

  test('tapes stretched to the same length are equal: 36 over 8 and four w', () => {
    expect(solve({ tapes: tapes(['36'], ['8', 'w', 'w', 'w', 'w']), align: 'width' })).toEqual({ w: 7 })
    // On one unit length, tapes can differ, so nothing is settled.
    expect(solve({ tapes: tapes(['36'], ['8', 'w', 'w', 'w', 'w']) })).toEqual({})
  })

  test('a typed length counts as known, and settles the rest', () => {
    expect(solve({ tapes: tapes(['a', 'b']), braces: [newBrace('above', 0, 0, 1, '10')], sizes: [{ label: 'a', size: '4' }] })).toEqual({ b: 6 })
  })

  test('a typed length that disagrees with the braces is left out of working out the rest', () => {
    expect(solve({ tapes: tapes(['45', '?']), braces: [newBrace('above', 0, 0, 1, '120')], sizes: [{ label: '?', size: '40' }] })).toEqual({ '?': 75 })
  })

  test('gives up on what the figure doesn’t settle', () => {
    // Two unknowns, one total.
    expect(solve({ tapes: tapes(['x', 'y']), braces: [newBrace('above', 0, 0, 1, '10')] })).toEqual({})
    // One settled, one not.
    expect(solve({ tapes: tapes(['x', 'y', 'z']), braces: [newBrace('above', 0, 0, 0, '3'), newBrace('above', 0, 1, 2, '9')] })).toEqual({ x: 3 })
    // No numbers on the braces.
    expect(solve({ tapes: tapes(['x', '4']), braces: [newBrace('above', 0, 0, 1, 'y'), newBrace('above', 0, 0, 1, '?')] })).toEqual({})
  })

  test('gives up on a length of zero or less', () => {
    expect(solve({ tapes: tapes(['50', '?']), braces: [newBrace('above', 0, 0, 1, '30')] })).toEqual({})
  })

  test('gives up on braces that disagree', () => {
    expect(solve({ tapes: tapes(['x', '4']), braces: [newBrace('above', 0, 0, 1, '10'), newBrace('below', 0, 0, 1, '12')] })).toEqual({})
  })

  test('braces that agree are fine', () => {
    expect(solve({ tapes: tapes(['x', '4']), braces: [newBrace('above', 0, 0, 1, '10'), newBrace('below', 0, 0, 1, '10')] })).toEqual({ x: 6 })
  })
})

describe('the elimination', () => {
  test('a settled system', () => {
    const v = reduce([[1, 1, 10], [1, -1, 2]], 2)!
    expect(v[0]).toBeCloseTo(6, 9)
    expect(v[1]).toBeCloseTo(4, 9)
  })
  test('a free unknown leaves only what is settled', () => {
    expect(reduce([[1, 0, 0, 3], [0, 1, 1, 9]], 3)).toEqual([3, null, null])
  })
  test('a contradiction is null', () => {
    expect(reduce([[1, 1, 10], [2, 2, 21]], 2)).toBeNull()
  })
  test('no equations settles nothing', () => {
    expect(reduce([], 2)).toEqual([null, null])
  })
})
