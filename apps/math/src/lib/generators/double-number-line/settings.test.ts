import { describe, expect, test } from 'vitest'
import {
  DEFAULT_SETTINGS, answerLines, cleanSettings, cleanShows, readLines, sameFigure, settingsFromParams, settingsToQuery, typedParts, valueLabel, valueText, withCommas,
} from './settings.js'

const roundTrip = (raw: Record<string, unknown>) => {
  const s = cleanSettings(raw)
  return settingsFromParams(new URLSearchParams(settingsToQuery(s)))
}

describe('the page address', () => {
  test('the defaults write nothing', () => {
    expect(settingsToQuery(cleanSettings({}))).toBe('')
    expect(settingsFromParams(new URLSearchParams(''))).toEqual(cleanSettings(DEFAULT_SETTINGS))
  })

  test('every line, choice and mark comes back from its link', () => {
    const s = cleanSettings({
      lines: [
        { label: 'percent', start: '0', step: '10', format: 'percent', shows: 'nxxxxxxxxxnxxxn' },
        { label: 'cost ($)', start: '0', step: '2', format: 'money', shows: 'nxxxxxxxxxqxxxn' },
        { label: 'a | b', start: '1/2', step: '1/4' },
      ],
      intervals: 14,
      answers: true,
      marked: [10, 14],
      markStyle: 'ring',
      startCap: 'circle',
      endCap: 'none',
      labelSize: 'large',
    })
    expect(roundTrip(s)).toEqual(s)
  })

  test('a line writes only what differs from its defaults, and trailing numbers are left off its shows', () => {
    const s = cleanSettings({ lines: [{ shows: 'nbnnn' }, { label: 'eggs', step: '4' }] })
    expect(settingsToQuery(s)).toBe('show1=nb&label2=eggs&step2=4')
  })

  test('a third line is lines=3; a fourth is dropped', () => {
    const s = cleanSettings({ lines: [{}, {}, { label: 'percent' }, { label: 'too many' }] })
    expect(s.lines).toHaveLength(3)
    expect(settingsToQuery(s)).toBe('lines=3&label3=percent')
    expect(roundTrip(s).lines[2].label).toBe('percent')
  })

  test('the same figure, however it was given', () => {
    expect(sameFigure({ marked: [3, 1, 1] }, { marked: [1, 3] })).toBe(true)
    expect(sameFigure({ lines: [{ shows: 'nnnnnnnn' }] }, {})).toBe(true)
    expect(sameFigure({ answers: true }, {})).toBe(false)
  })
})

describe('tidying settings', () => {
  test('equal parts stay between 1 and 20', () => {
    expect(cleanSettings({ intervals: 0 }).intervals).toBe(1)
    expect(cleanSettings({ intervals: 50 }).intervals).toBe(20)
    expect(cleanSettings({ intervals: 'lots' }).intervals).toBe(4)
  })

  test('the equal parts box takes a whole number from 1 to 20, and leaves anything else alone', () => {
    expect(typedParts('6')).toBe(6)
    expect(typedParts(' 12 ')).toBe(12)
    expect(typedParts('2.6')).toBe(3)
    expect(typedParts('0')).toBe(1)
    expect(typedParts('50')).toBe(20)
    expect(typedParts('')).toBeNull()
    expect(typedParts('six')).toBeNull()
  })

  test('an old address with equal parts still draws the same figure', () => {
    expect(settingsFromParams(new URLSearchParams('intervals=10')).intervals).toBe(10)
    expect(settingsFromParams(new URLSearchParams('intervals=99')).intervals).toBe(20)
  })

  test('a line’s shows fit its ticks, with unknown letters shown as numbers', () => {
    expect(cleanShows('bqz', 5)).toBe('bqnnn')
    expect(cleanShows('bbbbbbbb', 3)).toBe('bbb')
    expect(cleanShows(undefined, 2)).toBe('nn')
  })

  test('marks are whole ticks on the line, once each, in order', () => {
    expect(cleanSettings({ intervals: 4, marked: [5, 2, '1', 2, -1, 1.5] }).marked).toEqual([1, 2])
  })

  test('unknown choices fall back to their defaults', () => {
    const s = cleanSettings({ lines: [{ format: 'euros' }], markStyle: 'stars', startCap: 'flag' })
    expect(s.lines[0].format).toBe('number')
    expect(s.markStyle).toBe('dashed')
    expect(s.startCap).toBe('none')
  })
})

describe('reading the lines', () => {
  test('each line counts from its start by its own step, so the ticks line up', () => {
    const { lines } = readLines(cleanSettings({ lines: [{ start: '0', step: '2' }, { start: '1', step: '0.1' }], intervals: 3 }))
    expect(lines[0].values).toEqual([0, 2, 4, 6])
    expect(lines[1].values).toEqual([1, 1.1, 1.2, 1.3])
  })

  test('numbers are written as fractions, percents or money', () => {
    expect(valueText(0.75, 'number', 'fraction')).toBe('3/4')
    expect(valueText(140, 'percent', 'decimal')).toBe('140%')
    expect(valueText(7, 'money', 'decimal')).toBe('$7')
    expect(valueText(3.5, 'money', 'decimal')).toBe('$3.50')
    expect(valueText(0.1 + 0.2, 'number', 'decimal')).toBe('0.3')
  })

  test('numbers of 1000 or more get thousands commas, decimals and signs left as they are', () => {
    expect(valueText(1000, 'money', 'decimal')).toBe('$1,000')
    expect(valueText(1234.5, 'money', 'decimal')).toBe('$1,234.50')
    expect(valueText(-2500, 'money', 'decimal')).toBe('−$2,500')
    expect(valueText(12500, 'percent', 'decimal')).toBe('12,500%')
    expect(valueText(1000000, 'number', 'decimal')).toBe('1,000,000')
    expect(valueText(-1234.5678, 'number', 'decimal')).toBe('−1,234.5678')
    expect(valueText(999, 'number', 'decimal')).toBe('999')
    expect(valueText(0.00012345, 'number', 'decimal')).toBe('0.00012345')
    expect(valueLabel(2501 / 2, 'number', 'fraction')).toEqual({ sign: '', num: '2,501', den: '2' })
    expect(withCommas('1000π')).toBe('1,000π')
  })

  test('the answer key writes big numbers with commas too; the line labels are left as typed', () => {
    const s = cleanSettings({ lines: [{ label: 'cost 1000', start: '0', step: '1000', format: 'money', shows: 'nnb' }, { label: 'tickets', step: '1' }], intervals: 2 })
    expect(answerLines(s)).toEqual(['cost 1000: $2,000, lined up with 2 on tickets'])
  })

  test('a line that can’t be read says why, and counts 0, 1, 2…', () => {
    const { lines } = readLines(cleanSettings({ lines: [{ start: 'x' }, { step: '-2' }] }))
    expect(lines[0].problems.start).toMatch(/^Type a number/)
    expect(lines[1].problems.step).toBe('Count by a number bigger than 0.')
    expect(lines[1].values).toEqual([0, 1, 2, 3, 4])
  })

  test('the answer key lists every blank box and ?, with what it lines up with', () => {
    const s = cleanSettings({
      lines: [{ label: 'cost ($)', step: '7', format: 'money', shows: 'nbxxnx' }, { label: 'tickets', step: '1', shows: 'nnnnnq' }],
      intervals: 5,
    })
    expect(readLines(s).blanks).toEqual([{ line: 0, tick: 1, text: '$7' }, { line: 1, tick: 5, text: '5' }])
    expect(answerLines(s)).toEqual(['cost ($): $7, lined up with 1 on tickets', 'tickets: 5, lined up with $35 on cost ($)'])
  })
})

describe('the examples', () => {
  test('each is kept as written, and its answer key comes from the lines', async () => {
    const { EXAMPLES } = await import('$lib/examples/examples')
    const { exampleDetails } = await import('$lib/examples/details.server')
    const examples = EXAMPLES.filter((e) => e.generator === 'double-number-line')
    expect(examples.length).toBeGreaterThanOrEqual(3)
    expect(Object.fromEntries(examples.map((e) => [e.slug, exampleDetails(e).answer?.lines ?? null]))).toMatchInlineSnapshot(`
      {
        "double-number-line-for-a-recipe-ratio": null,
        "double-number-line-for-a-unit-rate": [
          "cost ($): $7, lined up with 1 on tickets",
        ],
        "double-number-line-with-blanks-for-equivalent-ratios": [
          "blue paint (cups): 9, lined up with 15 on yellow paint (cups)",
          "blue paint (cups): 15, lined up with 25 on yellow paint (cups)",
          "yellow paint (cups): 10, lined up with 6 on blue paint (cups)",
          "yellow paint (cups): 20, lined up with 12 on blue paint (cups)",
        ],
        "fraction-decimal-and-percent-number-lines": [
          "fraction: 1/2, lined up with 0.5 on decimal and 50% on percent",
          "decimal: 0.25, lined up with 1/4 on fraction and 25% on percent",
          "decimal: 0.75, lined up with 3/4 on fraction and 75% on percent",
          "percent: 75%, lined up with 3/4 on fraction and 0.75 on decimal",
        ],
        "percent-double-number-line-find-20-percent": [
          "pages: 4, lined up with 20% on percent",
        ],
        "percent-double-number-line-past-100-percent-find-the-whole": [
          "cost ($): $20, lined up with 100% on percent",
        ],
      }
    `)
  })
})
