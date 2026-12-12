import { describe, expect, test } from 'vitest'
import { LINE, buildDouble, wrap } from './layout.js'
import { cleanSettings } from './settings.js'

const layout = (raw: Record<string, unknown>) => buildDouble(cleanSettings(raw))

describe('laying out a double number line', () => {
  test('every line has its ticks at the same places, equally spaced', () => {
    const g = layout({ lines: [{}, {}, {}], intervals: 5 })
    const xs = (i: number) => g.ticks.slice(i * 6, i * 6 + 6).map((t) => t.x)
    expect(xs(1)).toEqual(xs(0))
    expect(xs(2)).toEqual(xs(0))
    const gaps = xs(0).slice(1).map((x, k) => x - xs(0)[k])
    for (const gap of gaps) expect(gap).toBeCloseTo(LINE / 5, 9)
  })

  test('the lines go down the figure in order, with the first line’s numbers above it and the others’ below', () => {
    const g = layout({ lines: [{}, {}, {}] })
    const ys = g.axes.map((a) => a.y)
    expect(ys[0]).toBeLessThan(ys[1])
    expect(ys[1]).toBeLessThan(ys[2])
    for (const c of g.cells) {
      if (c.line === 0) expect(c.bottom).toBeLessThan(ys[0])
      else expect(c.top).toBeGreaterThan(ys[c.line])
    }
  })

  test('each number sits on its tick', () => {
    const g = layout({})
    const ticks = g.ticks.slice(0, 5).map((t) => t.x)
    expect(g.numbers.slice(0, 5).map((n) => n.x)).toEqual(ticks)
  })

  test('a blank box is empty on the student copy and filled in red on the answer key', () => {
    const shows = { lines: [{ shows: 'nbnnn' }, {}] }
    const student = layout(shows)
    expect(student.boxes).toHaveLength(1)
    expect(student.numbers.some((n) => n.answer)).toBe(false)
    const key = layout({ ...shows, answers: true })
    expect(key.boxes).toHaveLength(1)
    expect(key.numbers.filter((n) => n.answer).map((n) => n.text)).toEqual(['2'])
  })

  test('a ? is written until the answer key fills it in; nothing writes nothing', () => {
    const shows = { lines: [{ shows: 'qxnnn' }, {}] }
    expect(layout(shows).numbers.filter((n) => n.x === layout(shows).ticks[0].x).map((n) => n.text)).toEqual(['?', '0'])
    expect(layout(shows).numbers).toHaveLength(9)
    expect(layout({ ...shows, answers: true }).numbers).toHaveLength(9)
  })

  test('the labels sit left of the lines, a unit in brackets under its name', () => {
    const g = layout({})
    expect(g.labels[0]).toMatchObject({ rows: [{ text: 'flour' }], unit: '(cups)' })
    expect(g.labels[0].unitY).toBeGreaterThan(g.labels[0].rows[0].y)
    for (const l of g.labels) expect(l.x).toBeLessThan(g.axes[0].x1)
  })

  test('a long label wraps onto more rows instead of pushing the lines over', () => {
    const long = 'distance the train traveled in all'
    const g = layout({ lines: [{}, {}, { label: long }] })
    const label = g.labels[2]
    expect(label.rows.length).toBeGreaterThan(1)
    expect(label.rows.map((r) => r.text).join(' ')).toBe(long)
    // its rows are centered on its line and stay below the line above's numbers
    const ys = label.rows.map((r) => r.y)
    expect(ys[0]).toBeLessThan(g.axes[2].y)
    expect(ys.at(-1)!).toBeGreaterThan(g.axes[2].y)
    const above = g.cells.filter((c) => c.line === 1)
    expect(ys[0] - g.fs).toBeGreaterThan(Math.max(...above.map((c) => c.bottom)))
    expect(g.axes[0].x1).toBeLessThan(layout({ lines: [{}, {}, { label: long.replaceAll(' ', '_') }] }).axes[0].x1)
  })

  test('wrapping puts words in rows no wider than the room, and a long word on its own', () => {
    const w = (t: string) => t.length
    expect(wrap('a bb ccc dddd', 6, w)).toEqual(['a bb', 'ccc', 'dddd'])
    expect(wrap('  ', 6, w)).toEqual([])
    expect(wrap('abcdefghij k', 6, w)).toEqual(['abcdefghij', 'k'])
  })

  test('numbers too wide for their room stretch the lines instead of running together', () => {
    const g = layout({ lines: [{ start: '1000000', step: '1000000' }, {}], intervals: 20 })
    const xs = g.ticks.slice(0, 21).map((t) => t.x)
    expect(xs[20] - xs[0]).toBeGreaterThan(LINE)
  })

  test('long numbers on 20 parts are staggered on two rows instead of shrinking the figure', () => {
    const g = layout({ lines: [{ start: '0', step: '1250', format: 'money' }, { start: '0', step: '1' }], intervals: 20 })
    const xs = g.ticks.slice(0, 21).map((t) => t.x)
    // the lines stay about their usual length, so the numbers keep their size on the page
    expect(xs[20] - xs[0]).toBeLessThan(LINE * 1.5)
    const top = g.cells.filter((c) => c.line === 0)
    // every other number sits a row further out, and neighbours in a row don't touch
    for (let k = 1; k <= 20; k++) expect(top[k].bottom).not.toBe(top[k - 1].bottom)
    expect(top[1].bottom).toBeLessThan(top[0].top)
    const width = (k: number) => g.numbers.find((n) => n.x === xs[k] && n.text?.startsWith('$'))!.text!.length * g.fs * 0.6
    for (let k = 2; k <= 20; k++) expect(xs[k] - xs[k - 2]).toBeGreaterThan((width(k) + width(k - 2)) / 2)
    // the short numbers on the other line still sit on one row
    const bottom = g.cells.filter((c) => c.line === 1)
    expect(new Set(bottom.map((c) => c.top)).size).toBe(1)
    expect(Math.min(...bottom.map((c) => c.top))).toBeGreaterThan(g.axes[1].y)
  })

  test('numbers that only just don’t fit stretch the lines a little instead of staggering', () => {
    const g = layout({ lines: [{ start: '0', step: '10' }, {}], intervals: 20 })
    expect(new Set(g.cells.filter((c) => c.line === 0).map((c) => c.top)).size).toBe(1)
  })

  test('a dashed mark runs between the lines at its tick; a ring goes round the whole column', () => {
    const dashed = layout({ marked: [2] })
    const [mark] = dashed.marks
    expect(mark.dashes).toHaveLength(1)
    expect(mark.dashes[0].x).toBe(dashed.ticks[2].x)
    expect(mark.dashes[0].y1).toBeGreaterThan(dashed.axes[0].y)
    expect(mark.dashes[0].y2).toBeLessThan(dashed.axes[1].y)

    const ringed = layout({ marked: [2], markStyle: 'ring' })
    const ring = ringed.marks[0].ring!
    expect(ring.x + ring.w / 2).toBeCloseTo(ringed.ticks[2].x, 9)
    const column = ringed.cells.filter((c) => c.tick === 2)
    for (const c of column) {
      expect(ring.y).toBeLessThan(c.top)
      expect(ring.y + ring.h).toBeGreaterThan(c.bottom)
    }
  })

  test('a ring at either end stays clear of the labels and inside the figure', () => {
    for (const labelSize of ['small', 'medium', 'large']) {
      const g = layout({ marked: [0, 4], markStyle: 'ring', labelSize, lines: [{ label: 'total distance the car drove' }, {}] })
      const [first, last] = g.marks.map((m) => m.ring!)
      for (const l of g.labels) expect(first.x).toBeGreaterThan(l.x)
      expect(last.x + last.w).toBeLessThan(g.width)
    }
  })

  test('a line with no end cap stops at its end tick', () => {
    const g = layout({})
    expect(g.axes[0].x1).toBe(g.ticks[0].x)
    expect(g.axes[0].x2).toBeGreaterThan(g.ticks[4].x)
  })
})
