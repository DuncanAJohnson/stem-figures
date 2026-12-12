import { describe, expect, test } from 'vitest'
import { exampleDetails } from '$lib/examples/details.server'
import { EXAMPLES } from '$lib/examples/examples'
import {
  DEFAULT_SETTINGS, centerName, cleanSettings, toggleSquare, midsegmentsOf, readTriangle, segmentsOf, settingsFromParams, settingsToQuery, sidesInParts, sidesWithPoints,
} from './settings.js'

const params = (q: string) => settingsFromParams(new URLSearchParams(q))

describe('the page address', () => {
  test('the opening figure has a bare address', () => {
    expect(settingsToQuery(cleanSettings(DEFAULT_SETTINGS))).toBe('')
  })

  test('a link comes back the same', () => {
    const q = 'A=25&B=&BC=6&cALabel=text&cAText=4x-8&pointAB=&circumName=O&center=incenter&reach=center&circle=1&spokes=1&spokeStyle=dotted&marks=0&rotate=-15&moved=cA%3A4%2C-6'
    const s = params(q)
    expect([s.A, s.B, s.BC, s.cALabel, s.cAText, s.pointAB, s.circumName, s.center, s.reach, s.circle, s.spokes, s.spokeStyle, s.marks, s.rotate, s.moved]).toEqual(
      ['25', '', '6', 'text', '4x-8', '', 'O', 'incenter', 'center', true, true, 'dotted', false, -15, 'cA:4,-6'],
    )
    expect(settingsToQuery(s)).toBe(q)
  })

  test('marks and labels set on the figure come back the same, and nonsense in them is ignored', () => {
    const q = 'ABTicks=1&ALabel=measure&AArcs=2&ABaTicks=0&cATicks=3'
    const s = params(q)
    expect([s.ALabel, s.AArcs, s.ABTicks, s.ABaTicks, s.ABbTicks, s.cATicks]).toEqual(['measure', 2, 1, 0, -1, 3])
    expect(settingsToQuery(s)).toBe(q)
    const bad = params('AArcs=9&ABTicks=-1&cATicks=7')
    expect([bad.AArcs, bad.ABTicks, bad.cATicks]).toEqual([0, 0, -1])
  })

  test('squares clicked off come back the same, in order, and nonsense in them is ignored', () => {
    expect(params('noSquares=C,AB,XY,AB').noSquares).toBe('AB,C')
    expect(toggleSquare('', 'BC')).toBe('BC')
    expect(toggleSquare('AB,BC', 'AB')).toBe('BC')
    expect(toggleSquare('BC', 'A')).toBe('BC,A')
  })

  test('nonsense falls back to defaults', () => {
    const s = params('center=euler&reach=far&midsegment=XY&style=wavy&cALabel=loud&round=7&base=XY&rotate=999&orthoName=HHHHHH')
    expect([s.center, s.reach, s.midsegment, s.style, s.cALabel, s.round, s.base, s.rotate, s.orthoName]).toEqual(
      ['circumcenter', 'side', 'AB', 'solid', 'none', 1, 'AB', 180, 'HHHH'],
    )
  })
})

describe('what each construction offers', () => {
  test('each center keeps its own letter', () => {
    expect(['circumcenter', 'incenter', 'centroid', 'orthocenter', 'midsegment'].map((center) => centerName(params(`center=${center}`)))).toEqual(['P', 'I', 'G', 'H', ''])
  })

  test('the segments to label follow the construction and its options', () => {
    expect(segmentsOf(params(''))).toEqual(['oBC', 'oCA', 'oAB', 'ABa', 'ABb', 'BCa', 'BCb', 'CAa', 'CAb'])
    expect(segmentsOf(params('spokes=1'))).toContain('cA')
    expect(segmentsOf(params('center=incenter'))).toEqual(['cA', 'cB', 'cC'])
    expect(segmentsOf(params('center=centroid&reach=center'))).toEqual(['cA', 'cB', 'cC', 'ABa', 'ABb', 'BCa', 'BCb', 'CAa', 'CAb'])
    expect(segmentsOf(params('center=orthocenter'))).toEqual(['hA', 'hB', 'hC'])
    expect(segmentsOf(params('center=midsegment&midsegment=BC'))).toEqual(['mBC', 'ABa', 'ABb', 'CAa', 'CAb'])
  })

  test('a midsegment has points on the two sides it joins', () => {
    const s = params('center=midsegment')
    expect([midsegmentsOf(s), sidesWithPoints(s)]).toEqual([['AB'], ['BC', 'CA']])
    expect(midsegmentsOf(params('center=midsegment&midsegment=all'))).toEqual(['AB', 'BC', 'CA'])
    expect(sidesWithPoints(params('center=incenter'))).toEqual([])
    expect(sidesWithPoints(params('center=incenter&circle=1'))).toEqual(['AB', 'BC', 'CA'])
  })

  test('a side is split into labeled parts only where the construction has them', () => {
    expect(sidesInParts(params(''))).toEqual(['AB', 'BC', 'CA'])
    expect(sidesInParts(params('center=incenter&circle=1'))).toEqual([])
    expect(sidesInParts(params('center=midsegment&midsegment=BC'))).toEqual(['AB', 'CA'])
  })

  test('the triangle is read the Triangle Generator’s way', () => {
    expect(readTriangle(params('')).triangle!.angles.C).toBeCloseTo(60)
    expect(readTriangle(params('A=100&B=90')).problem).toMatch(/180°/)
  })
})

describe('the examples', () => {
  test('each is drawn as written, with its answer key', () => {
    const examples = EXAMPLES.filter((e) => e.generator === 'triangle-centers')
    expect(examples.length).toBeGreaterThanOrEqual(3)
    expect(examples.map((e) => exampleDetails(e).answer?.lines)).toEqual([
      ['The triangle is acute.', 'P is inside the triangle, the same distance from every corner.', 'PA = PB = PC = 5.8'],
      ['The triangle is acute.', 'I is inside the triangle, the same distance from every side.', 'Distance from I to each side = 2.8'],
      ['The triangle is acute.', 'G is inside the triangle, two thirds of the way along each median: the part from the corner is twice the part to the midpoint.', 'AG = 6.3, GD = 3.2'],
      ['The triangle is obtuse.', 'H is outside the triangle.'],
      ['The triangle is acute.', 'The midsegment is parallel to AB and half as long: 5.'],
      ['The triangle is right.', 'P is at the middle of the hypotenuse, the same distance from every corner.', 'PA = PB = PC = 5'],
    ])
  })
})
