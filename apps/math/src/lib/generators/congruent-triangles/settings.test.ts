import { describe, expect, test } from 'vitest'
import { exampleDetails } from '$lib/examples/details.server'
import { EXAMPLES } from '$lib/examples/examples'
import { buildPairFigure } from './layout.js'
import { pairAnswer } from './answer.js'
import { DEFAULT_SETTINGS, cleanSettings, fixedMeasures, marksOf, readPair, setMarks, settingsFromParams, settingsToQuery, switchLayout } from './settings.js'

const params = (q: string) => settingsFromParams(new URLSearchParams(q))
const opening = () => cleanSettings(DEFAULT_SETTINGS)

describe('the page address', () => {
  test('the opening pair has a bare address', () => {
    expect(settingsToQuery(opening())).toBe('')
  })

  test('a link comes back the same', () => {
    const q = 'layout=vertical&name3=M&a1=&a3=55&s12=&s23=5&s31=6&shortcut=custom&S23Marks=2&A3Label2=text&A3Text2=2x&copyFlip=0&rotate=-15&moved=va%3A4%2C-6'
    const s = params(q)
    expect([s.layout, s.a3, s.name3, s.shortcut, s.S23Marks, s.A3Label2, s.A3Text2, s.copyFlip, s.rotate, s.moved]).toEqual([
      'vertical', '55', 'M', 'custom', 2, 'text', '2x', false, -15, 'va:4,-6',
    ])
    expect(settingsToQuery(s)).toBe(q)
  })

  test('nonsense falls back to defaults', () => {
    const s = params('layout=star&shortcut=SSA&S12Marks=9&S12Label1=loud&copyTurn=999&round=7')
    expect([s.layout, s.shortcut, s.S12Marks, s.S12Label1, s.copyTurn, s.round]).toEqual(['separate', 'SAS', 0, 'none', 180, 1])
  })
})

describe('switching layout', () => {
  test('brings the layout’s own triangle, shortcut and arrows, and keeps names and unit', () => {
    const s = switchLayout(cleanSettings({ ...DEFAULT_SETTINGS, name1: 'P', unit: 'cm', S12Label1: 'text', moved: 'va:1,1' }), 'parallelogram')
    expect([s.layout, s.a1, s.s12, s.s31, s.shortcut, s.S12Arrows, s.S31Arrows]).toEqual(['parallelogram', '65', '8', '5', 'SAS', 1, 2])
    expect([s.name1, s.unit, s.S12Label1, s.moved, s.copyFlip]).toEqual(['P', 'cm', 'none', '', false])
  })

  test('every layout opens on a pair', () => {
    for (const layout of ['separate', 'shared', 'vertical', 'parallel', 'parallelogram', 'overlap', 'right'] as const) {
      expect(readPair(switchLayout(opening(), layout)).pair, layout).not.toBeNull()
    }
  })
})

describe('marks', () => {
  test('come from the shortcut until one is set by hand', () => {
    const s = opening()
    const shape = readPair(s).shape
    expect(marksOf(s, shape)).toMatchObject({ S12: 1, A1: 1, S31: 2, S23: 0 })
    const edited = cleanSettings({ ...s, ...setMarks(s, shape, 'S23', 3) })
    expect(edited.shortcut).toBe('custom')
    expect(marksOf(edited, shape)).toMatchObject({ S12: 1, A1: 1, S31: 2, S23: 3 })
  })

  test('are hidden for a blank copy, with letters and labels left', () => {
    const s = cleanSettings({ ...DEFAULT_SETTINGS, marks: false, S12Label1: 'measure' })
    const figure = buildPairFigure(s, readPair(s) as never)
    expect([figure.ticks, figure.arcs, figure.squares, figure.arrows].map((l) => l.length)).toEqual([0, 0, 0, 0])
    expect(figure.labels.map((l) => l.part)).toEqual(['sax', 'va', 'vb', 'vc', 'vd', 've', 'vf'])
  })
})

describe('reading the triangle', () => {
  test('right triangles always have a right angle at C', () => {
    const read = readPair(cleanSettings({ ...switchLayout(opening(), 'right'), a3: '40' }))
    expect(read.shape!.angles[2]).toBeCloseTo(90)
  })

  test('a measure that isn’t a number', () => {
    const read = readPair(cleanSettings({ ...DEFAULT_SETTINGS, s12: 'x+' }))
    expect(read.pair).toBeNull()
    expect(read.problems.s12).toMatch(/Type a number/)
  })

  test('names the first triangle’s parts in messages', () => {
    const read = readPair(cleanSettings({ ...DEFAULT_SETTINGS, a1: '120', a2: '70', s12: '5', s31: '' }))
    expect(read.problem).toMatch(/∠A \+ ∠B/)
  })
})

describe('the answer key', () => {
  test('gives the statement, the shortcut and x from matching expressions', () => {
    const s = cleanSettings({ ...DEFAULT_SETTINGS, S12Label1: 'text', S12Text1: '2x+4', S12Label2: 'text', S12Text2: '3x-1' })
    expect(pairAnswer(s)).toEqual(['△ABC ≅ △DEF by SAS (Side-Angle-Side)', '2x + 4 = 3x − 1, so x = 5'])
    expect(pairAnswer(switchLayout(s, 'overlap'))).toEqual(['△ABD ≅ △ACE by SAS (Side-Angle-Side)'])
  })
})

describe('the examples', () => {
  test('each is drawn as written, with its answer key and its marks matching its caption', () => {
    const examples = EXAMPLES.filter((e) => e.generator === 'congruent-triangles')
    const expected: Record<string, [string[], Partial<Record<string, number>>]> = {
      'sas-congruent-triangles-one-flipped': [['△ABC ≅ △DEF by SAS (Side-Angle-Side)'], { S12: 1, A1: 1, S31: 2 }],
      'kite-with-a-shared-side-sss': [['△ABC ≅ △ADC by SSS (Side-Side-Side)'], { S12: 1, S23: 2 }],
      'vertical-angles-bowtie-sas': [['△ABC ≅ △EDC by SAS (Side-Angle-Side)'], { S23: 1, A3: 1, S31: 2 }],
      'overlapping-triangles-sharing-an-angle': [['△ABD ≅ △ACE by SAS (Side-Angle-Side)'], { P: 1, A1: 1, S31: 2 }],
      'hl-right-triangles-one-turned': [['△ABC ≅ △DEF by HL (Hypotenuse-Leg)'], { S23: 1, S12: 2 }],
      'cpctc-solve-for-x-with-matching-sides': [['△ABC ≅ △DEF by SAS (Side-Angle-Side)', '2x + 4 = 3x − 1, so x = 5'], { S12: 1, A1: 1, S31: 2 }],
    }
    expect(examples.map((e) => e.slug)).toEqual(Object.keys(expected))
    for (const e of examples) {
      const s = cleanSettings(e.settings)
      const marks = Object.fromEntries(Object.entries(marksOf(s, readPair(s).shape)).filter(([, n]) => n))
      expect([e.slug, exampleDetails(e).answer?.lines, marks]).toEqual([e.slug, ...expected[e.slug]])
    }
  })

  test('the measures the given ones fix', () => {
    const blank = { a1: '', a2: '', a3: '', s12: '', s23: '', s31: '' }
    const fixed = (patch: object, layout = 'separate') => fixedMeasures(readPair(cleanSettings({ ...switchLayout(opening(), layout as never), ...blank, ...patch })).given)
    expect(fixed({ a1: '40', a2: '60' })).toEqual(['a3'])
    expect(fixed({ a1: '40', a2: '60', s12: '5' })).toEqual(['a3', 's23', 's31'])
    expect(fixed({ s12: '5' })).toEqual([])
    // A right triangle's 90° counts as given, so one more angle fixes the third.
    expect(fixed({ a1: '40' }, 'right')).toEqual(['a2'])
  })
})
