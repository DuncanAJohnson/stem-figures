import { describe, expect, it } from 'vitest'
import { textWidth } from '$lib/shared/text'
import { buildFigure, placePointers, readFigure, type Figure } from './figure'
import { readPointers, readRows, writeRow } from './read'
import { settings, type Settings } from './settings'
import { SORTS, fillSort, sortRows, type Sort } from './sorts'

const make = (s: Partial<Settings>) => settings.tidy({ ...settings.defaults, pointers: '', shade: [], ...s })
const fig = (s: Partial<Settings>) => buildFigure(make(s))
const arrays = (line: string) => readRows(line).rows[0].arrays
const numbers = (f: Figure) => f.labels.filter((l) => l.soft).map((l) => l.text)
const label = (f: Figure, text: string) => f.labels.find((l) => l.text === text)!
const box = (f: Figure, key: string) => f.boxes.find((b) => b.key === key)!
const tipX = (f: Figure, i: number) => Number(/^M(\S+)/.exec(f.arrows[i].head)![1])

describe('reading rows', () => {
  it('reads empty boxes, gaps and labels', () => {
    expect(arrays('Ana, Raj, Mei, , ,')).toEqual([['Ana', 'Raj', 'Mei', '', '', '']])
    expect(arrays('6, 2 | 8, 1')).toEqual([['6', '2'], ['8', '1']])
    expect(readRows('Pass 2: , , , ,').rows).toEqual([{ label: 'Pass 2', arrays: [['', '', '', '', '']] }])
    expect(readRows('Pass 1:3, 7').rows).toEqual([{ label: 'Pass 1', arrays: [['3', '7']] }])
  })
  it('keeps a comma, bar or colon inside quotes, and a time as a value', () => {
    expect(arrays('"Lee, Al", “a|b”, "say ""hi"""')).toEqual([['Lee, Al', 'a|b', 'say "hi"']])
    expect(readRows('10:30, 11:45').rows).toEqual([{ label: '', arrays: [['10:30', '11:45']] }])
    expect(readRows('Times: 10:30, 11:45').rows).toEqual([{ label: 'Times', arrays: [['10:30', '11:45']] }])
  })
  it('explains what it can’t draw, and draws the rest', () => {
    expect(readRows(' \n').problems).toHaveLength(1)
    expect(readRows('"a, b').problems).toEqual(['Line 1: A quotation mark isn’t closed.'])
    const long = readRows(`\n${Array(20).fill('1').join(' | ')}`)
    expect(long.problems).toEqual(['Line 2: Only the first 16 boxes are drawn.'])
    expect(long.rows[0].arrays.flat()).toHaveLength(16)
    expect(readRows(Array(20).fill('1').join('\n')).rows).toHaveLength(16)
    expect(readRows('x'.repeat(50)).rows[0].arrays[0][0]).toHaveLength(30)
  })
  it('writes rows that read back the same', () => {
    for (const row of [{ label: 'Pass 1', arrays: [['a, b', '"q"', '10:30', '']] }, { label: '', arrays: [['x: y', '5" pipe'], ['c|d']] }]) {
      expect(readRows(writeRow(row)).rows).toEqual([row])
    }
  })
})

describe('sorts', () => {
  const text = (list: string, sort: Sort) => (fillSort(list, sort) as { text: string }).text.split('\n')
  it('bubble shows each pass and stops when in order', () => {
    expect(text('7, 3, 9, 2, 5', 'bubble')).toEqual(['Start: 7, 3, 9, 2, 5', 'Pass 1: 3, 7, 2, 5, 9', 'Pass 2: 3, 2, 5, 7, 9', 'Pass 3: 2, 3, 5, 7, 9'])
    expect(text('1, 2, 3', 'bubble')).toEqual(['Start: 1, 2, 3', 'Pass 1: 1, 2, 3'])
  })
  it('insertion and selection show every step', () => {
    expect(text('7, 3, 9, 2', 'insertion')).toEqual(['Start: 7, 3, 9, 2', 'Pass 1: 3, 7, 9, 2', 'Pass 2: 3, 7, 9, 2', 'Pass 3: 2, 3, 7, 9'])
    expect(text('7, 3, 9, 2', 'selection')).toEqual(['Start: 7, 3, 9, 2', 'Pass 1: 2, 3, 9, 7', 'Pass 2: 2, 3, 9, 7', 'Pass 3: 2, 3, 7, 9'])
  })
  it('merge splits, then merges', () => {
    expect(text('6, 2, 8, 1', 'merge')).toEqual(['6, 2, 8, 1', '6, 2 | 8, 1', '6 | 2 | 8 | 1', '2, 6 | 1, 8', '1, 2, 6, 8'])
    expect(text('3, 2, 1', 'merge')).toEqual(['3, 2, 1', '3, 2 | 1', '3 | 2 | 1', '2, 3 | 1', '1, 2, 3'])
  })
  it('sorts numbers by size and words by letter', () => {
    expect(text('10, 9, −2, 1.5', 'bubble').at(-1)).toMatch(/: −2, 1.5, 9, 10$/)
    expect(text('pear, Fig, apple', 'insertion').at(-1)).toMatch(/: apple, Fig, pear$/)
  })
  it('sorts only the first line, dropping its label', () => {
    expect(text('Start: 2, 1\nPass 1: 9, 9', 'bubble')).toEqual(['Start: 2, 1', 'Pass 1: 1, 2'])
  })
  it('says why it can’t sort', () => {
    for (const t of ['', '5', '5, , 3']) expect(fillSort(t, 'merge')).toHaveProperty('problem')
  })
  it('sorts any list, keeping every value in every row, within the rows allowed', () => {
    let seed = 7
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n
    for (let t = 0; t < 1500; t++) {
      const values = Array.from({ length: 2 + random(15) }, () => String(random(40) - 10))
      const sorted = [...values].sort((a, b) => Number(a) - Number(b))
      for (const sort of Object.keys(SORTS) as Sort[]) {
        const rows = sortRows(values, sort)
        expect(rows[0].arrays.flat()).toEqual(values)
        expect(rows.at(-1)!.arrays).toEqual([sorted])
        for (const r of rows) expect(r.arrays.flat().sort()).toEqual([...values].sort())
        rows.forEach((r, i) => {
          const a = r.arrays[0].map(Number)
          if (sort === 'bubble' && i) expect(r.arrays[0].slice(-i)).toEqual(sorted.slice(-i))
          if (sort === 'selection' && i) expect(r.arrays[0].slice(0, i)).toEqual(sorted.slice(0, i))
          if (sort === 'insertion') {
            expect(a.slice(0, i + 1)).toEqual([...a.slice(0, i + 1)].sort((x, y) => x - y))
            expect(r.arrays[0].slice(i + 1)).toEqual(values.slice(i + 1))
          }
        })
        const back = readRows(rows.map(writeRow).join('\n'))
        expect(back).toEqual({ rows, problems: [] })
      }
    }
  })
})

describe('the layout', () => {
  it('centers rows with gaps, and lines up rows without', () => {
    const f = fig({ rows: '6, 2, 8, 1\n6, 2 | 8, 1' })
    const mid = (r: number) => (box(f, `r${r}c0`).x + box(f, `r${r}c3`).x + box(f, `r${r}c3`).w) / 2
    expect(mid(0)).toBeCloseTo(mid(1))
    expect(box(f, 'r1c2').x - box(f, 'r1c1').x - box(f, 'r1c1').w).toBe(22)
    const g = fig({ rows: '1, 2, 3\n1, 2' })
    expect(box(g, 'r0c0').x).toBe(box(g, 'r1c0').x)
  })
  it('makes every box as wide as the longest value needs', () => {
    const f = fig({ rows: 'a, Constantinople\nb, c' })
    expect(new Set(f.boxes.map((b) => b.w)).size).toBe(1)
    expect(f.boxes[0].w).toBeGreaterThan(textWidth('Constantinople', f.size) + 10)
  })
  it('puts index 0 at the bottom of a column', () => {
    const f = fig({ rows: 'a, b\nc, d, e', layout: 'column' })
    expect(box(f, 'r0c0').y).toBeGreaterThan(box(f, 'r0c1').y)
    expect(box(f, 'r0c0').y).toBe(box(f, 'r1c0').y)
    expect(numbers(f)).toEqual(['[0]', '[1]', '[0]', '[1]', '[2]'])
  })
  it('numbers the first row, and any row the numbers above don’t line up with', () => {
    expect(numbers(fig({ rows: '1, 2\n3, 4\n5' }))).toEqual(['0', '1'])
    expect(numbers(fig({ rows: '1, 2\n3, 4, 5', index: 'one' }))).toEqual(['1', '2', '1', '2', '3'])
    expect(numbers(fig({ rows: '6, 2\n6 | 2', index: 'other', start: 400 }))).toEqual(['400', '401', '400', '401'])
    expect(numbers(fig({ rows: '1, 2', index: 'none' }))).toEqual([])
  })
  it('numbers a grid’s rows and columns, with no gaps and no short rows', () => {
    const s = make({ rows: '1, 2 | 3\n4', layout: 'grid', pointers: 'Top 9' })
    const f = buildFigure(s)
    expect(numbers(f)).toEqual(['0', '1', '2', '0', '1'])
    expect(f.boxes).toHaveLength(6)
    expect(box(f, 'r1c0').y).toBeCloseTo(box(f, 'r0c0').y + box(f, 'r0c0').h)
    expect(readFigure(s).notes).toHaveLength(2)
    expect(f.arrows).toEqual([])
  })
  it('shades and blanks boxes, and ignores keys that are gone', () => {
    const f = fig({ rows: '1, 2,', shade: ['r0c1', 'r9c9'], blank: ['r0c1', 'r0c2'] })
    expect(f.boxes.map((b) => [b.shaded, b.blank])).toEqual([[false, false], [true, true], [false, false]])
    expect(f.label).not.toContain('2,')
  })
})

describe('pointers', () => {
  it('reads names and indexes', () => {
    expect(readPointers('Top 2, Front=3; p1 : −1').pointers).toEqual([{ name: 'Top', index: 2 }, { name: 'Front', index: 3 }, { name: 'p1', index: -1 }])
    expect(readPointers('Top, 5').problems).toHaveLength(2)
    expect(readPointers('a 1, b 1, c 1, d 1, e 1')).toMatchObject({ pointers: { length: 4 }, problems: { length: 1 } })
  })
  it('points at the index as numbered, on the last row', () => {
    const f = fig({ rows: '1, 2, 3\n4, 5, 6', index: 'one', pointers: 'i 2' })
    expect(tipX(f, 0)).toBeCloseTo(box(f, 'r1c1').x + box(f, 'r1c1').w / 2)
    expect(label(f, 'i').y).toBeGreaterThan(box(f, 'r1c1').y + box(f, 'r1c1').h)
  })
  it('shares one arrow between names on the same box', () => {
    const f = fig({ rows: '1, 2, 3', pointers: 'low 1, high 1' })
    expect(f.arrows).toHaveLength(1)
    expect(label(f, 'high').y - label(f, 'low').y).toBeGreaterThan(15)
    expect(label(fig({ rows: '1, 2', layout: 'column', pointers: 'Front 1, Rear 1' }), 'Front, Rear')).toBeDefined()
  })
  it('draws one just off either end, and explains one further off', () => {
    const f = fig({ rows: ', ,', pointers: 'Top -1, Next 3' })
    expect(f.arrows).toHaveLength(2)
    expect(numbers(f)).toEqual(['0', '1', '2', '−1', '3'])
    const s = make({ rows: '1, 2', index: 'one', pointers: 'Top 4, Rear 0' })
    expect(placePointers(s, readFigure(s).rows)).toEqual({
      pointers: [{ name: 'Rear', index: 0 }],
      problems: ['Top 4 is off the end, so it isn’t drawn. The indexes in the array are 1 to 2.'],
    })
  })
  it('never lets text overlap other text or a box, or run off the figure', () => {
    for (const labelSize of ['small', 'medium', 'large'] as const) {
      for (const layout of ['row', 'column', 'grid'] as const) {
        for (const index of ['zero', 'other', 'none'] as const) {
          for (const rows of ['Values: 1, 2, 3', 'Start: 6, 2, 8\n6, 2 | 8\nA long label: 1 | 2 | 3', 'a, b\nc, d, e, f']) {
            const first = index === 'other' ? 99990 : 0
            const f = fig({ rows, layout, index, start: 99990, labelSize, pointers: `TopOfStack ${first - 1}, FrontOfQueue ${first}, mid ${first + 2}, RearOfQueue ${first + 1}` })
            const spans = f.labels.map((l) => {
              const w = textWidth(l.text, l.size)
              return { x: l.anchor === 'start' ? l.x : l.anchor === 'end' ? l.x - w : l.x - w / 2, y: l.y - l.size * 0.4, w, h: l.size * 0.8 }
            })
            spans.forEach((a, i) => {
              expect(a.x).toBeGreaterThanOrEqual(0)
              expect(a.x + a.w).toBeLessThanOrEqual(f.width)
              expect(a.y + a.h).toBeLessThanOrEqual(f.height)
              for (const b of [...spans.slice(i + 1), ...f.boxes]) {
                expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, `${f.labels[i].text} in ${layout} ${labelSize}`).toBe(false)
              }
            })
          }
        }
      }
    }
  })
})

describe('settings', () => {
  it('never fail, whatever is typed', () => {
    for (const layout of ['row', 'column', 'grid'] as const) {
      for (const rows of ['', '|', ':', ',', '"', '""', 'a:', '::', '| | |', 'W'.repeat(3000), Array(30).fill(Array(30).fill('9').join(',')).join('\n')]) {
        const f = fig({ rows, layout, pointers: rows })
        expect(f.width).toBeGreaterThan(20)
        expect(JSON.stringify(f)).not.toMatch(/NaN|Infinity|null/)
      }
    }
  })
  it('survive the page address', () => {
    const s = make({ rows: 'Pass 1: 3, "a, b" | , 2\n1', layout: 'column', index: 'other', start: 12, pointers: 'Top -1', shade: ['r0c0'], blank: ['r0c1', 'r1c0'], labelSize: 'large' })
    expect(settings.fromParams(new URLSearchParams(settings.toQuery(s)))).toEqual(s)
    expect(settings.toQuery(settings.defaults)).toBe('')
    expect(settings.fromParams(new URLSearchParams(settings.toQuery(make({}))))).toEqual(make({}))
  })
})
