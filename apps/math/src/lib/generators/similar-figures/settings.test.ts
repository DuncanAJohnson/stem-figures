import { describe, expect, test } from 'vitest'
import { EXAMPLES } from '$lib/examples/examples'
import { answerLines } from './answer.js'
import { LAYOUTS, SHAPES } from './parts.js'
import { DEFAULT_SETTINGS, cleanSettings, defaultsFor, fixedMeasures, readSimilar, settingsFromParams, settingsToQuery, switchTo } from './settings.js'

const params = (q: string) => settingsFromParams(new URLSearchParams(q))

describe('the page address', () => {
  test('the opening figure has a bare address', () => {
    expect(settingsToQuery(cleanSettings(DEFAULT_SETTINGS))).toBe('')
    expect(settingsToQuery(cleanSettings({}))).toBe('')
  })

  test('every layout and shape opens on its own figure, named in the address', () => {
    for (const layout of LAYOUTS) {
      for (const shape of layout === 'side' ? SHAPES : (['triangle'] as const)) {
        const s = cleanSettings(defaultsFor(layout, shape))
        const q = settingsToQuery(s)
        expect(q).toBe([layout !== 'side' ? `layout=${layout}` : '', shape !== 'triangle' ? `shape=${shape}` : ''].filter(Boolean).join('&'))
        expect(params(q)).toEqual(s)
      }
    }
  })

  test('a link comes back the same', () => {
    const q = 'layout=nested&nameD=P&ABLabel=text&ABText=2x%2B3&BCArrows=2&aBArcs=1&k=2%2F5&toScale=0&note=Not+to+scale&rotate=-20&moved=AB%3A4%2C-6'
    const s = params(q)
    expect([s.layout, s.k, s.ABLabel, s.ABText, s.BCArrows, s.aBArcs, s.nameD, s.toScale, s.note, s.rotate, s.moved]).toEqual([
      'nested', '2/5', 'text', '2x+3', 2, 1, 'P', false, 'Not to scale', -20, 'AB:4,-6',
    ])
    expect(settingsToQuery(s)).toBe(q)
  })

  test('nonsense falls back to the layout’s defaults', () => {
    const s = params('layout=bowtie&ABLabel=loud&DETicks=9&rayStyle=wavy&rotate=999&shape=kite&round=7')
    expect([s.layout, s.shape, s.ABLabel, s.DETicks, s.rayStyle, s.rotate, s.round]).toEqual(['bowtie', 'triangle', 'measure', 0, 'dashed', 180, 1])
    expect(params('layout=cube').layout).toBe('side')
  })

  test('only the layout’s own measures are kept', () => {
    const s = params('layout=altitude&AB=5&PQ=3')
    expect([s.AB, s.PQ, s.AD, s.BD]).toEqual(['', '', '4', '9'])
  })
})

describe('switching', () => {
  test('a new layout opens on its figure, keeping the rounding and label size', () => {
    const s = cleanSettings({ round: 2, labelSize: 'large', unit: 'cm', k: '7' })
    const next = switchTo(s, 'mirror')
    expect([next.layout, next.round, next.labelSize, next.unit, next.k]).toEqual(['mirror', 2, 'large', 'ft', '3'])
  })

  test('a new shape keeps the scale factor and where the copy stands', () => {
    const s = cleanSettings({ k: '5/2', copyFlip: true, unit: 'cm' })
    const next = switchTo(s, 'side', 'kite')
    expect([next.shape, next.k, next.copyFlip, next.unit, next.AB, next.DA, next.B]).toEqual(['kite', '5/2', true, 'cm', '5', '9', '100'])
  })
})

describe('readSimilar', () => {
  test('the first triangle’s measures the given ones fix', () => {
    const fixed = (patch: object) => {
      const s = cleanSettings({ A: '', B: '', C: '', AB: '', BC: '', CA: '', ...patch })
      return fixedMeasures(s, readSimilar(s))
    }
    expect(fixed({ A: '40', B: '60' })).toEqual(['C'])
    expect(fixed({ AB: '3', BC: '4', CA: '5' })).toEqual(['A', 'B', 'C'])
    expect(fixed({ AB: '3', BC: '4' })).toEqual([])
    // Only the triangle's own measures lock: a side-by-side quadrilateral has none.
    expect(fixed({ layout: 'side', shape: 'rectangle' })).toEqual([])
  })

  test('the scale factor has to be a number more than 0', () => {
    expect(readSimilar(cleanSettings({ k: 'x' })).problems.k).toMatch(/Type a number/)
    expect(readSimilar(cleanSettings({ k: '0' })).problems.k).toMatch(/more than 0/)
    expect(readSimilar(cleanSettings({ k: '' })).problems.k).toMatch(/Give a scale factor/)
    expect(readSimilar(cleanSettings({ layout: 'nested', k: '1' })).problems.k).toMatch(/scale factor of 1/)
    expect(readSimilar(cleanSettings({ k: '1' })).base).not.toBeNull()
  })

  test('fractions and roots are numbers', () => {
    const r = readSimilar(cleanSettings({ k: '2/3', AB: '3sqrt(2)', BC: '3', CA: '3' }))
    expect(r.k).toBeCloseTo(2 / 3)
    expect(r.base?.kind === 'triangle' && r.base.triangle.angles.C).toBeCloseTo(90)
  })

  test('measures that make no figure say why', () => {
    expect(readSimilar(cleanSettings({ AB: '1', BC: '1', CA: '5' })).problem).toMatch(/can't make a triangle/)
    expect(readSimilar(cleanSettings({ shape: 'square', AB: '' })).problems.AB).toMatch(/Give AB a length/)
    expect(readSimilar(cleanSettings({ layout: 'shadow', PR: '-2' })).problems.PR).toMatch(/more than 0/)
  })

  test('with the first figure’s names shown, a message names its parts by them', () => {
    const read = (s: Record<string, unknown>) => readSimilar(cleanSettings(s))
    expect(read({ AB: '1', BC: '1', CA: '5' }).problem).toBe("These sides can't make a triangle: AB + BC has to be longer than CA.")
    expect(read({ A: '100', B: '90', CA: '5', AB: '', BC: '' }).problem).toBe('∠A + ∠B is already 190°, and a triangle\'s angles add up to 180°.')
    expect(read({ nameA: 'J', nameB: 'K', nameC: 'L', AB: '0', BC: '3', CA: '4' }).problem).toBe('JK has to be longer than 0.')
    expect(read({ shape: 'kite', AB: '5', DA: '1', B: '100' }).problem).toBe('DA is too short to reach: with these measures it has to be longer than 3.83.')
    expect(read({ shape: 'square', AB: '' }).problems.AB).toBe('Give AB a length.')
  })

  test('with the first figure’s names cleared, a message names its parts as their rows do, never by hidden letters', () => {
    const hidden = { nameA: '', nameB: '', nameC: '', nameD: '' }
    const read = (s: Record<string, unknown>) => readSimilar(cleanSettings({ ...s, ...hidden }))
    expect(read({ AB: '1', BC: '1', CA: '5' }).problem).toBe("These sides can't make a triangle: side 1 + side 2 has to be longer than side 3.")
    expect(read({ A: '100', B: '90', CA: '5', AB: '', BC: '' }).problem).toBe("Angle 1 + angle 2 is already 190°, and a triangle's angles add up to 180°.")
    expect(read({ A: '120', AB: '5', BC: '3', CA: '' }).problem).toBe('Side 2 has to be the longest side, since angle 1 is obtuse.')
    expect(read({ layout: 'nested', AB: '1', BC: '1', CA: '5' }).problem).toBe("These sides can't make a triangle: side 1 + side 2 has to be longer than side 3.")
    expect(read({ shape: 'kite', AB: '5', DA: '1', B: '100' }).problem).toBe('Side 4 is too short to reach: with these measures it has to be longer than 3.83.')
    expect(read({ shape: 'trapezoid', AB: '7', CD: '7', h: '5', A: '65' }).problem).toBe('With bases the same length, this is a parallelogram. Make side 1 and side 3 different lengths.')
    expect(read({ shape: 'square', AB: '' }).problems.AB).toBe('Give side 1 a length.')
    expect(read({ shape: 'parallelogram', AB: '5', DA: '3', A: '190' }).problems.A).toBe('Angle 1 has to be between 0° and 180°.')
  })

  test('with only some names cleared, a named part keeps its name', () => {
    expect(readSimilar(cleanSettings({ nameB: '', AB: '1', BC: '1', CA: '5' })).problem).toBe("These sides can't make a triangle: side 1 + side 2 has to be longer than CA.")
  })
})

describe('answer keys', () => {
  test('every example’s x is worked out', () => {
    const lines = EXAMPLES.filter((e) => e.generator === 'similar-figures').map((e) => answerLines(cleanSettings(e.settings)))
    expect(lines).toEqual([
      ['Scale factor: 3/2', 'FD = x = 7.5'],
      ['Scale factor: 3/2', 'DE = x = 10.5'],
      ['Scale factor: 3/2', 'DE = x = 6'],
      ['CD = x = 6'],
      ['Scale factor: 5', 'The second object = x = 30 ft'],
      ['Scale factor: 3', 'FG = 2x + 3 = 18'],
    ])
  })
})
