import { describe, expect, test } from 'vitest'
import { buildCenters } from './layout.js'
import { partOfLabel, pickableOf, squaresToClick, stillThere } from './pick.js'
import { cleanSettings, readTriangle, type RawSettings } from './settings.js'

const layout = (raw: RawSettings) => {
  const s = cleanSettings(raw)
  const { triangle, given } = readTriangle(s)
  return buildCenters(s, triangle!, given)
}
const pickable = (raw: RawSettings) => {
  const s = cleanSettings(raw)
  const { triangle, given } = readTriangle(s)
  return pickableOf(buildCenters(s, triangle!, given), s, (p) => `${p.kind} ${p.key}`)
}

describe('what can be clicked on the figure', () => {
  test('a side split at its point is clicked in its two parts', () => {
    const p = pickable({})
    expect(p.segments.map((g) => g.id)).toEqual(['ABa', 'ABb', 'BCa', 'BCb', 'CAa', 'CAb', 'oAB', 'oBC', 'oCA'])
    expect(p.angles.map((a) => [a.key, Math.round(a.measure)])).toEqual([['A', 50], ['B', 70], ['C', 60]])
    expect(p.spots.map((s) => s.key)).toEqual(['vA', 'vB', 'vC', 'pAB', 'pBC', 'pCA', 'o'])
  })

  test('a side with no point on it is clicked whole', () => {
    expect(pickable({ center: 'incenter' }).segments.map((g) => g.id)).toEqual(['AB', 'BC', 'CA', 'cA', 'cB', 'cC'])
  })

  test('a right triangle’s altitudes along its legs are clicked as its sides, and its orthocenter as the corner', () => {
    const p = pickable({ center: 'orthocenter', A: '', B: '90', AB: '3', BC: '4' })
    expect(p.segments.map((g) => g.id)).toEqual(['AB', 'BC', 'CA', 'hB'])
    expect(p.spots.map((s) => s.key)).toEqual(['vA', 'vB', 'vC', 'pCA'])
  })

  test('a label opens the popup of the part it labels', () => {
    expect(['AB', 'ABa', 'cA', 'A', 'vB', 'o', 'pCA', 'fA', 'x'].map(partOfLabel)).toEqual([
      { kind: 'line', key: 'AB' },
      { kind: 'line', key: 'ABa' },
      { kind: 'line', key: 'cA' },
      { kind: 'angle', key: 'A' },
      { kind: 'point', key: 'vB' },
      { kind: 'point', key: 'o' },
      { kind: 'point', key: 'pCA' },
      { kind: 'point', key: 'pBC' },
      null,
    ])
  })

  test('a popup closes when its part leaves the figure, but a whole side stays', () => {
    const p = pickable({ center: 'orthocenter' })
    expect(stillThere({ kind: 'line', key: 'oAB' }, p)).toBe(false)
    expect(stillThere({ kind: 'line', key: 'AB' }, p)).toBe(true)
    expect(stillThere({ kind: 'line', key: 'hA' }, p)).toBe(true)
  })
})

describe('right-angle squares to click', () => {
  test('each square where a line meets a side can be clicked, shown or not; a right angle’s own is left to its angle', () => {
    expect(squaresToClick(layout({ noSquares: 'CA' })).map((q) => [q.id, q.shown])).toEqual([['AB', true], ['BC', true], ['CA', false]])
    expect(squaresToClick(layout({ center: 'orthocenter', A: '', B: '90', AB: '3', BC: '4' })).map((q) => q.id)).toEqual(['CA'])
    expect(squaresToClick(layout({ center: 'centroid' }))).toEqual([])
  })
})

