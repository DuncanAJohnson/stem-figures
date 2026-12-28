import { describe, expect, it } from 'vitest'
import { textWidth } from '$lib/shared/text'
import { buildFigure, columnsOf, grayCode, loopBetween, moveMarks, readLoop, readSettings, type MapFigure, type TableFigure } from './figure'
import { settings, type Settings } from './settings'

const make = (s: Partial<Settings>) => settings.tidy({ ...settings.defaults, ...s })
const table = (s: Partial<Settings>) => buildFigure(make(s)) as TableFigure
const map = (s: Partial<Settings>) => buildFigure(make({ view: 'map', ...s })) as MapFigure
const text = (t: string | { text: string }) => (typeof t === 'string' ? t : t.text)
const headings = (s: Partial<Settings>) => columnsOf(make(s), readSettings(make(s)).lines).map((c) => text(c.heading))
/** What prints in the cells whose keys start with this, top to bottom, _ for a blank. */
const column = (f: { table: TableFigure['table'] }, key: string) =>
  f.table.cells.filter((c) => c.key?.startsWith(`${key}r`)).map((c) => (c.blank ? '_' : text(c.text))).join('')

describe('columns', () => {
  it('shows each step once, then the answers', () => {
    expect(headings({ expr: "(A·B)'\nA' + B'" })).toEqual(['A', 'B', 'A·B', 'A', 'B', 'A·B', 'A + B'])
    expect(headings({ expr: 'NOT A AND B\nNOT A OR B' })).toEqual(['A', 'B', 'NOT A', 'NOT A AND B', 'NOT A OR B'])
  })
  it('heads a named answer with its name, and with the expression too beside steps', () => {
    const expr = 'Z = (A NAND B) XOR C'
    expect(headings({ expr, middle: 'none' })).toEqual(['A', 'B', 'C', 'Z'])
    expect(headings({ expr, middle: 'space' })).toEqual(['A', 'B', 'C', 'Working space', 'Z'])
    expect(headings({ expr, middle: 'steps' }).at(-1)).toBe('Z = (A NAND B) XOR C')
  })
  it('lets a line use an earlier name, with no second column for it', () => {
    const s = make({ expr: 'P = A AND B\nQ = P OR C' })
    const columns = columnsOf(s, readSettings(s).lines)
    expect(columns.map((c) => c.key)).toEqual(['i0', 'i1', 'i2', 'a0', 'a1'])
    expect(text(columns[4].heading)).toBe('Q = P OR C')
    expect(columns[4].uses).toEqual([3, 2])
    expect(column(table(s), 'a1')).toBe('01010111')
  })
})

describe('the table', () => {
  it('counts up in 0 and 1, and starts from all true in T and F', () => {
    expect(column(table({ expr: 'A AND NOT B', middle: 'none' }), 'a0')).toBe('0010')
    const tf = table({ expr: 'p ∧ ¬q', values: 'tf' })
    expect([column(tf, 'i0'), column(tf, 'i1'), column(tf, 'a0')]).toEqual(['TTFF', 'TFTF', 'FTFF'])
  })
  it('blanks in bulk, with clicked cells the other way round', () => {
    const f = table({ expr: 'Z = NOT (A OR B)', blank: 'answers', flip: ['a0r0', 'i0r3'] })
    expect([column(f, 'i0'), column(f, 's0'), column(f, 'a0')]).toEqual(['001_', '0111', '1___'])
    expect(column(table({ expr: 'NOT (A OR B)', blank: 'most' }), 's0')).toBe('____')
    expect(column(table({ expr: 'NOT (A OR B)', blank: 'most' }), 'i0')).toBe('0011')
    expect(column(table({ expr: 'A OR B', blank: 'all' }), 'i0')).toBe('____')
  })
  it('keeps a clicked cell on the same inputs when T and F reverse the rows', () => {
    expect(column(table({ expr: 'A AND B', flip: ['a0r3'] }), 'a0')).toBe('000_')
    expect(column(table({ expr: 'A AND B', flip: ['a0r3'], values: 'tf' }), 'a0')).toBe('_FFF')
  })
  it('ignores clicked cells that are gone', () => {
    expect(buildFigure(make({ expr: 'A OR B', flip: ['a2r15', 's7r1', 'nonsense'] }))).toEqual(buildFigure(make({ expr: 'A OR B' })))
  })
  it('adds Inputs and Outputs over two named outputs, the middle headings filling both rows', () => {
    const top = (f: TableFigure) => f.table.cells.filter((c) => c.y === 0).map((c) => text(c.text))
    expect(top(table({ expr: 'C = A AND B\nS = A XOR B', middle: 'none' }))).toEqual(['Inputs', 'Outputs'])
    expect(top(table({ expr: 'C = A AND B\nS = A XOR B', middle: 'space' }))).toEqual(['Inputs', 'Outputs', 'Working space'])
    expect(top(table({ expr: 'A AND B\nA XOR B', middle: 'none' }))).toEqual(['A', 'B', 'A AND B', 'A XOR B'])
  })
  it('makes every cell wide enough for its text at every label size', () => {
    for (const labelSize of ['small', 'medium', 'large'] as const) {
      const f = table({ expr: 'Alarm = Extraordinarilylongname AND (NOT Door OR Window)', labelSize })
      for (const c of f.table.cells) expect(c.w).toBeGreaterThan(textWidth(text(c.text), f.table.size, c.bold))
    }
  })
})

describe('arrows', () => {
  it('runs one to each step, within the room above the table', () => {
    const f = table({ expr: '((p ∧ ¬q) → r) ↔ (q ∨ ¬r)', middle: 'color' })
    const worked = columnsOf(make({ expr: '((p ∧ ¬q) → r) ↔ (q ∨ ¬r)' }), readSettings(make({ expr: '((p ∧ ¬q) → r) ↔ (q ∨ ¬r)' })).lines).filter((c) => c.kind !== 'input')
    expect(f.arrows).toHaveLength(worked.length)
    for (const a of f.arrows) {
      const ys = [...a.d.matchAll(/M[\d.]+ ([\d.]+)|V([\d.]+)/g)].map((m) => Number(m[1] ?? m[2]))
      expect(Math.min(...ys)).toBeGreaterThan(0)
      expect(Math.max(...ys)).toBeLessThan(f.top)
    }
  })
  it('never lays one line over another', () => {
    const f = table({ expr: '((p ∧ ¬q) → r) ↔ (q ∨ ¬r)', middle: 'color' })
    const runs = f.arrows.map((a) => a.d.match(/^M([\d.]+) ([\d.]+)H([\d.]+)/)!.slice(1).map(Number))
    runs.forEach(([a, y, b], i) => runs.slice(i + 1).forEach(([c, y2, d]) => expect(y === y2 && a < d && c < b).toBe(false)))
    const uprights = f.arrows.flatMap((a) => [...a.d.matchAll(/M([\d.]+) [\d.]+V/g)].map((m) => m[1]))
    expect(new Set(uprights).size).toBe(uprights.length)
  })
})

describe('the Karnaugh map', () => {
  it('goes round in Gray code', () => {
    expect(grayCode(2)).toEqual([0, 1, 3, 2])
    const f = map({ expr: '(B AND D) OR (A AND NOT C AND NOT D)' })
    expect(f.table.cells.map((c) => c.text).join('')).toBe('0011' + '0110' + '0110' + '0000')
    expect(f.labels.map((l) => l.text)).toEqual(['AB', 'CD', '00', '01', '11', '10', '00', '01', '11', '10'])
  })
  it('puts two inputs across and one down for three', () => {
    const f = map({ expr: 'AB + BC + AC' })
    expect([f.cols, f.rows]).toEqual([4, 2])
    expect(f.table.cells.map((c) => c.text).join('')).toBe('00100111')
  })
  it('turns into a table, with the reason, when the inputs don’t suit it', () => {
    const s = make({ view: 'map', expr: 'NOT A' })
    expect(buildFigure(s).kind).toBe('table')
    expect(readSettings(s).problems[0]).toMatch(/needs 2 to 4 inputs/)
  })
  it('uses the first expression’s own inputs, and says so', () => {
    const s = make({ view: 'map', expr: 'A OR B\nC AND D' })
    expect((buildFigure(s) as MapFigure).table.cells).toHaveLength(4)
    expect(readSettings(s).notes[0]).toMatch(/first one/)
  })
  it('loops from a drag either way, and past an edge', () => {
    expect(loopBetween([1, 1], [2, 2], 4, 4)).toEqual({ c: 1, r: 1, w: 2, h: 2 })
    expect(loopBetween([2, 2], [1, 1], 4, 4)).toEqual({ c: 1, r: 1, w: 2, h: 2 })
    expect(loopBetween([3, 0], [4, 0], 4, 4)).toEqual({ c: 3, r: 0, w: 2, h: 1 })
    expect(loopBetween([0, 0], [-1, -1], 4, 4)).toEqual({ c: 3, r: 3, w: 2, h: 2 })
    expect(loopBetween([1, 0], [7, 0], 4, 4)).toEqual({ c: 0, r: 0, w: 4, h: 1 })
  })
  it('draws a wrapping loop as open pieces, and drops loops that don’t fit', () => {
    const f = map({ expr: "B'D' + ABC", loops: ['c3r3w2h2', 'c1r1w2h2', 'c0r0w5h1', 'junk'] })
    expect(f.loops).toHaveLength(2)
    const pieces = (key: string) => f.loops.find((l) => l.key === key)!.d
    expect(pieces('c3r3w2h2').match(/M/g)).toHaveLength(4)
    expect(pieces('c3r3w2h2')).not.toContain('Z')
    expect(pieces('c1r1w2h2')).toMatch(/^M[^M]*Z$/)
    expect(readLoop('c3r0w1h1', 4, 2)).toEqual({ c: 3, r: 0, w: 1, h: 1 })
    expect(readLoop('c0r3w1h1', 4, 2)).toBeNull()
  })
  it('blanks the squares, and the edge labels only with everything', () => {
    const some = map({ expr: 'A AND B', blank: 'answers', flip: ['a0r3'] })
    expect(some.table.cells.map((c) => (c.blank ? '_' : c.text)).join('')).toBe('___1')
    expect(some.labels.some((l) => l.blank)).toBe(false)
    expect(map({ expr: 'A AND B', blank: 'all' }).labels.filter((l) => l.blank)).toHaveLength(4)
  })
})

describe('marks when the text changes', () => {
  const edit = (s: Partial<Settings>, expr: string) => { const from = make(s); return moveMarks(from, { ...from, expr }) }
  it('keeps loops only while the map’s inputs and values are the same', () => {
    const s = { view: 'map' as const, expr: '(B AND D) OR (A AND NOT C AND NOT D)', loops: ['c1r1w2h2'] }
    for (const same of ['X = (B AND D) OR (A AND NOT C AND NOT D)', '(B  AND  D)  OR (A AND NOT C AND NOT D)', "BD + AC'D'"]) expect(edit(s, same).loops, same).toEqual(s.loops)
    for (const other of ['(B AND D) OR (A AND NOT C AND D)', '(B AND E) OR (A AND NOT C AND NOT E)', 'A AND B', '', 'A AND']) expect(edit(s, other).loops, other).toEqual([])
  })
  it('moves clicked cells with their column and drops the rest', () => {
    const s = { expr: 'A AND B\nNOT A OR B', flip: ['a0r1', 'a1r2', 'h-a1', 's0r3', 'i1r0'] }
    expect(edit(s, 'P = A AND B\nNOT A OR B').flip).toEqual([...s.flip].sort())
    expect(edit(s, 'NOT A OR B\nA AND B').flip).toEqual(['a0r2', 'a1r1', 'h-a0', 'i1r0', 's0r3'])
    expect(edit(s, 'A XOR B\nNOT A OR B').flip).toEqual(['a1r2', 'h-a1', 'i1r0', 's0r3'])
    expect(edit(s, 'A AND B\nNOT A OR C').flip).toEqual([])
    expect(edit({ expr: 'P = A AND B\nNOT P OR B', flip: ['s0r0'] }, 'P = A OR B\nNOT P OR B').flip).toEqual([])
  })
  it('keeps an answer’s cells when it’s written another way, but not its heading', () => {
    expect(edit({ expr: 'A OR B', flip: ['a0r1', 'h-a0'] }, 'B OR A').flip).toEqual(['a0r1'])
  })
  it('drops cells whose row stands for other inputs on the map', () => {
    const from = make({ expr: 'C AND D\nA OR B', flip: ['a0r3', 'a1r3'] })
    expect(moveMarks(from, { ...from, view: 'map' }).flip).toEqual(['a1r3'])
    const one = make({ expr: 'A AND B', flip: ['a0r3'] })
    expect(moveMarks(one, { ...one, view: 'map' }).flip).toEqual(['a0r3'])
  })
})

describe('what’s typed', () => {
  it('says how ^ and letters side by side were read', () => {
    expect(readSettings(make({ expr: 'A ^ B' })).notes).toEqual(['^ is read as AND; for exclusive or, type XOR instead.'])
    expect(headings({ expr: 'X = AB', view: 'map' })).toEqual(['A', 'B', 'X = A·B'])
    expect(map({ expr: 'X = AB' }).table.cells.map((c) => c.text).join('')).toBe('0001')
  })
  it('draws what it can and explains the rest', () => {
    const s = make({ expr: 'A AND B\nA OR (B' })
    expect(readSettings(s).problems).toEqual(['Line 2: A bracket isn’t closed.'])
    expect(column(table(s), 'a0')).toBe('0001')
  })
  it('never fails, whatever is typed', () => {
    for (const view of ['table', 'map'] as const) {
      for (const middle of ['none', 'steps', 'color', 'space'] as const) {
        for (const expr of ['', '   \n ', 'A AND', ')(', '%%%', 'A', '1', 'X = 1 AND 0', 'A AND A', 'A\nA\nA', 'A = A', 'A AND B AND C AND D AND E', 'W'.repeat(300), 'A\nB\nC\nD']) {
          const f = buildFigure(make({ expr, view, middle }))
          expect(f.width).toBeGreaterThan(20)
          expect(f.height).toBeGreaterThan(20)
          expect(JSON.stringify(f)).not.toMatch(/NaN|Infinity|null/)
        }
      }
    }
    expect(readSettings(make({ expr: '' })).problems).toHaveLength(1)
  })
  it('survives the page address', () => {
    const s = make({ expr: "C = A·B + C'\nS = A ⊕ B", middle: 'color', values: 'tf', blank: 'most', view: 'map', flip: ['a0r1', 'h-a0'], loops: ['c3r0w2h1'], labelSize: 'large' })
    expect(settings.fromParams(new URLSearchParams(settings.toQuery(s)))).toEqual(s)
    expect(settings.toQuery(settings.defaults)).toBe('')
  })
})
