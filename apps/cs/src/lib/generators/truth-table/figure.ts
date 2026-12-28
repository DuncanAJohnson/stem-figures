// Truth Tables' layout: the ruled table with its step columns and arrows, or
// the Karnaugh map with its loops, worked out from the settings. No DOM, so it
// runs on the server too.
//
// A cell's key says what it stands for, not where it is: a0r5 is the first
// expression's answer for input row 5 (counting 0 up in binary), so a clicked
// cell stays itself when the table turns into a map or 0 and 1 into T and F.

import { LABEL_SCALE } from '$shared/labelSize'
import { evaluate, exprKey, inputRows, plainText, readLines, steps, substitute, variables, write, type Expr, type Lines, type Statement, type Written } from '$shared/logic/logic'
import { cellSpots, layoutTable, type Cell, type TableLayout } from '$lib/shared/table'
import type { Spot } from '$lib/shared/Spots.svelte'
import { r2, textWidth } from '$lib/shared/text'
import type { Settings } from './settings'

const SIZE = 18

/** Pale fills for step columns, each with a dark partner for its arrows. */
const STEP_COLORS = [
  { fill: '#cdeccb', line: '#2c7a2a' },
  { fill: '#cfe0fb', line: '#2456b8' },
  { fill: '#ffe3a3', line: '#8a5a00' },
  { fill: '#f6d0e4', line: '#a81f66' },
  { fill: '#dfd3f7', line: '#6237b0' },
  { fill: '#c7ecec', line: '#0b6b70' },
]

export interface Arrow {
  /** the stretches of line, rising from each column used and across to the step */
  d: string
  /** the arrowhead, pointing down at the step's column */
  head: string
  color: string
}

export interface TableFigure {
  kind: 'table'
  width: number
  height: number
  /** room above the table for the arrows */
  top: number
  table: TableLayout
  arrows: Arrow[]
  spots: Spot[]
}

/** A group on the map: its first column and row, and how many of each. It
 *  carries on from the opposite edge when it runs past the last one. */
export interface Loop { c: number; r: number; w: number; h: number }

export interface MapText { key?: string; name?: string; text: string; x: number; y: number; anchor: 'start' | 'middle' | 'end'; bold?: boolean; blank?: boolean }

export interface MapFigure {
  kind: 'map'
  width: number
  height: number
  size: number
  cols: number
  rows: number
  /** the grid's corner, and the size of one square */
  x: number
  y: number
  cw: number
  ch: number
  table: TableLayout
  labels: MapText[]
  /** the slanted line between the two sets of names */
  slant: string
  loops: { key: string; name: string; d: string }[]
  /** clickable squares and edge labels; `at` is the square's column and row */
  spots: (Spot & { at?: [number, number] })[]
}

export type Figure = (TableFigure | MapFigure) & { label: string }

export interface Reading {
  lines: Lines
  /** what couldn't be read, in sentences */
  problems: string[]
  /** things worth knowing that aren't mistakes */
  notes: string[]
  /** the expression a Karnaugh map shows, or null when it has to be a table */
  mapped: Statement | null
}

export const sortedInputs = (st: Statement) =>
  variables(st.full).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))

export function readSettings(s: Settings): Reading {
  const lines = readLines(s.expr)
  const many = s.expr.trim().includes('\n')
  const problems = lines.errors.map((e) => (many && !e.message.startsWith('Only the first') ? `Line ${e.line + 1}: ${e.message}` : e.message))
  if (!lines.statements.length && !problems.length) problems.push('Type an expression, like A AND B.')
  const notes = [...lines.notes]
  const first = lines.statements[0]
  let mapped: Statement | null = null
  if (s.view === 'map' && first) {
    const n = sortedInputs(first).length
    if (n >= 2 && n <= 4) mapped = first
    else problems.push(`A Karnaugh map needs 2 to 4 inputs, and this has ${n}, so it’s shown as a table.`)
    if (mapped && lines.statements.length > 1) notes.push('A Karnaugh map shows one expression at a time. This is the first one.')
  }
  return { lines, problems, notes, mapped }
}

const named = (st: Statement) => (st.name ? `${st.name} = ` : '') + plainText(st.expr, st.notation)

/** Text put in front of an expression, moving its bars along. */
const after = (lead: string, w: Written): Written => ({
  text: lead + w.text,
  bars: w.bars.map((b) => ({ ...b, from: b.from + lead.length, to: b.to + lead.length })),
})

interface Column {
  key: string
  kind: 'input' | 'step' | 'space' | 'answer'
  heading: string | Written
  /** what a screen reader calls the column */
  name: string
  value: (row: Record<string, boolean>) => boolean
  /** what it works out, in inputs alone */
  says: string
  /** the columns it's worked out from, by position */
  uses: number[]
}

/** The table's columns, left to right: the inputs, each step once, then each answer. */
export function columnsOf(s: Settings, { statements, inputs }: Lines): Column[] {
  const columns: Column[] = inputs.map((name, i) => ({ key: `i${i}`, kind: 'input', heading: name, name, says: name, value: (row) => row[name], uses: [] }))
  const stepwise = s.middle === 'steps' || s.middle === 'color'
  const known = new Map(statements.filter((st) => st.name).map((st) => [st.name, st.full]))
  const full = (e: Expr) => substitute(e, known)
  /** Where each thing worked out so far is, by its expression in inputs alone. */
  const at = new Map(inputs.map((name, i) => [exprKey({ op: 'var', name }), i]))
  const answers = statements.map((st) => exprKey(st.full))
  const usesOf = (e: Expr) => {
    const parts = e.op === 'var' ? [e] : e.op === 'const' ? [] : e.op === 'not' ? [e.a] : [e.a, e.b]
    return [...new Set(parts.map((p) => at.get(exprKey(full(p)))).filter((n): n is number => n !== undefined))]
  }

  const found: { step: Expr; st: Statement; key: string }[] = []
  if (stepwise) {
    statements.forEach((st, n) => {
      for (const step of steps(st.expr).slice(0, -1)) {
        const key = exprKey(full(step))
        // An earlier line's answer already has its column.
        if (answers.indexOf(key) >= 0 && answers.indexOf(key) < n) continue
        if (!found.some((f) => f.key === key)) found.push({ step, st, key })
      }
    })
  }
  const answersFrom = inputs.length + found.length
  // Where the answers will be, for a step that uses an earlier line's name.
  answers.forEach((key, n) => { if (!at.has(key) && !found.some((f) => f.key === key)) at.set(key, answersFrom + n) })
  found.forEach((f, i) => at.set(f.key, inputs.length + i))
  found.forEach(({ step, st }, i) => {
    const e = full(step)
    columns.push({ key: `s${i}`, kind: 'step', heading: write(step, st.notation), name: plainText(step, st.notation), says: exprKey(e), value: (row) => evaluate(e, row), uses: usesOf(step) })
  })
  if (s.middle === 'space') columns.push({ key: 'space', kind: 'space', heading: 'Working space', name: 'Working space', says: '', value: () => false, uses: [] })
  statements.forEach((st, n) => {
    const text = write(st.expr, st.notation)
    columns.push({
      key: `a${n}`, kind: 'answer', name: st.name || plainText(st.expr, st.notation),
      heading: !st.name ? text : stepwise ? after(`${st.name} = `, text) : st.name,
      says: exprKey(st.full), value: (row) => evaluate(st.full, row), uses: usesOf(st.expr),
    })
  })
  return columns
}

/** Whether Leave blank empties this kind of value, before any clicks. */
function bulkBlank(blank: Settings['blank'], kind: Column['kind']) {
  if (blank === 'all') return true
  if (blank === 'most') return kind !== 'input'
  return blank === 'answers' && kind === 'answer'
}

export function buildFigure(s: Settings): Figure {
  const reading = readSettings(s)
  return reading.mapped ? buildMap(s, reading.mapped) : buildTable(s, reading.lines)
}

// ---------- marks, as the text changes

/** The inputs a column's row numbers count through. */
const rowsOf = ({ mapped, lines }: Reading, column: string) => (mapped && column === 'a0' ? sortedInputs(mapped) : lines.inputs).join()

/** A line's inputs and its answer for every row of them: what its Karnaugh map shows. */
const answersOf = (st: Statement, inputs = sortedInputs(st)) => `${inputs} ${inputRows(inputs).map((row) => +evaluate(st.full, row)).join('')}`

/** The new settings with only the old ones' clicked cells and loops that still
 *  mean the same. A cell goes with its column, and stays while its row stands
 *  for the same inputs. Loops stay while the map's inputs and values do. */
export function moveMarks(from: Settings, to: Settings): Settings {
  const [old, now] = [readSettings(from), readSettings(to)]
  /** Each column by what it works out, the same thing twice told apart by its number. */
  const contents = ({ lines }: Reading) => {
    const count = new Map<string, number>()
    // Steps count whether or not they're showing.
    return (lines.statements.length ? columnsOf({ ...to, middle: 'steps' }, lines) : []).map(({ key, kind, says }) => {
      const what = `${kind} ${says}`
      count.set(what, (count.get(what) ?? 0) + 1)
      return { key, what: `${what}#${count.get(what)}`, values: kind === 'answer' ? `${key} ${answersOf(lines.statements[Number(key.slice(1))], lines.inputs)}` : '' }
    })
  }
  const [before, after] = [contents(old), contents(now)]
  /** Old columns to new: the same expression, or for an answer the same values on the same line. */
  const moved = new Map<string, { key: string; exact: boolean }>()
  const taken = new Set<string>()
  for (const exact of [true, false]) {
    for (const c of before) {
      const found = moved.has(c.key) ? undefined : after.find((n) => !taken.has(n.key) && (exact ? n.what === c.what : !!c.values && n.values === c.values))
      if (!found) continue
      moved.set(c.key, { key: found.key, exact })
      taken.add(found.key)
    }
  }

  const [was, is] = [old, now].map(({ lines }) => lines.statements[0])
  const flip = from.flip.flatMap((key) => {
    if (['h-in', 'h-out', 'h-space'].includes(key)) return [key]
    // The codes along the map's edges.
    if (/^k[cr]\d$/.test(key)) return was && is && sortedInputs(was).join() === sortedInputs(is).join() ? [key] : []
    const [, head, column, row] = /^(h-)?([isa]\d+)(r\d+)?$/.exec(key) ?? []
    const c = moved.get(column)
    if (!c || !head === !row) return []
    if (head) return c.exact ? [`h-${c.key}`] : []
    return rowsOf(old, column) === rowsOf(now, c.key) ? [c.key + row] : []
  })
  const loops = was && is && answersOf(was) === answersOf(is) ? from.loops : []
  return { ...to, flip: flip.sort(), loops }
}

// ---------- the table

function buildTable(s: Settings, lines: Lines): Figure {
  const k = LABEL_SCALE[s.labelSize]
  const size = SIZE * k
  const flipped = new Set(s.flip)
  const letter = (v: boolean) => (s.values === 'tf' ? (v ? 'T' : 'F') : v ? '1' : '0')
  // Nothing readable: an empty two-input table, so the page isn't bare.
  const nothing = !lines.statements.length
  const inputs = nothing ? ['A', 'B'] : lines.inputs
  const columns = columnsOf(s, { ...lines, inputs })
  if (nothing) columns.push({ key: 'a0', kind: 'answer', heading: '', name: 'Answer', says: '', value: () => false, uses: [] })

  const colored = s.middle === 'color'
  const firstWorked = columns.findIndex((c) => c.kind !== 'input')
  const colorOf = (i: number) => (colored && columns[i].kind !== 'input' ? STEP_COLORS[(i - firstWorked) % STEP_COLORS.length] : null)

  // The arrows have to reach the columns' own headings, so colored steps go without the row above.
  const outputs = lines.statements.length
  const grouped = !colored && inputs.length > 0 && lines.statements.filter((st) => st.name).length >= 2
  const middle = columns.length - inputs.length - outputs
  const heading = (c: Column, i: number): Cell => {
    const key = `h-${c.key}`
    return { text: c.heading, key, name: `Heading: ${c.name}`, blank: flipped.has(key), fill: colorOf(i)?.fill }
  }
  const head: Cell[][] = [columns.map(heading)]
  if (grouped) {
    head.unshift([
      { text: 'Inputs', span: inputs.length, key: 'h-in', name: 'Heading: Inputs', blank: flipped.has('h-in') },
      ...(middle ? [{ text: '', span: middle }] : []),
      { text: 'Outputs', span: outputs, key: 'h-out', name: 'Heading: Outputs', blank: flipped.has('h-out') },
    ])
  }

  const order = inputRows(inputs).map((row, m) => ({ row, m }))
  // Logic books start from every input true.
  if (s.values === 'tf') order.reverse()
  const rows = order.map(({ row, m }) => {
    const given = inputs.map((n) => `${n} = ${letter(row[n])}`).join(', ')
    return columns.map((c, i): Cell => {
      if (c.kind === 'space') return { text: '' }
      const key = `${c.key}r${m}`
      const text = nothing && c.kind === 'answer' ? '' : letter(c.value(row))
      return {
        text, key: text ? key : undefined, name: c.kind === 'input' ? `${given}: ${c.name}` : `${given ? `${given}: ` : ''}${c.name} is ${text}`,
        blank: bulkBlank(s.blank, c.kind) !== flipped.has(key), fill: colorOf(i)?.fill,
      }
    })
  })

  const table = layoutTable({ head, rows, size, minWidth: columns.map((c) => size * (c.kind === 'space' ? 12 : c.kind === 'input' ? 2.6 : 3.2)) })
  if (grouped && middle) {
    // Middle headings take both heading rows, with no empty cell over them.
    const gap = table.cells.findIndex((c) => !c.key && c.y === 0)
    const [over] = table.cells.splice(gap, 1)
    for (const c of table.cells) {
      if (c.y === over.h && c.x >= over.x - 0.01 && c.x < over.x + over.w - 0.01) { c.y = 0; c.h += over.h }
    }
  }

  const { arrows, top } = colored ? layoutArrows(columns, table, k, (i) => colorOf(i)!.line) : { arrows: [], top: 0 }
  return {
    kind: 'table', table, arrows, top, width: table.width, height: top + table.height, spots: cellSpots(table, 0, top),
    label: describeTable(s, lines),
  }
}

/** For each step, a line that rises from the columns it uses, runs across at
 *  a height of its own, and comes down on the step. Short ones run lowest. */
function layoutArrows(columns: Column[], table: TableLayout, k: number, color: (i: number) => string) {
  const spans = columns
    .map((c, to) => ({ to, uses: c.uses, min: Math.min(to, ...c.uses), max: Math.max(to, ...c.uses), lane: 0 }))
    .filter((a) => a.uses.length)
    .sort((a, b) => a.max - a.min - (b.max - b.min) || a.to - b.to)
  if (!spans.length) return { arrows: [], top: 0 }
  spans.forEach((a, i) => {
    const under = spans.slice(0, i).filter((b) => b.min < a.max && a.min < b.max)
    a.lane = under.length ? Math.max(...under.map((b) => b.lane)) + 1 : 0
  })
  // Where each line meets its column: arriving first, then leaving, highest first, so few lines cross.
  const portX = new Map<string, number>()
  table.columns.forEach(({ x, w }, c) => {
    const ports = [
      ...spans.filter((a) => a.to === c).map((a) => ({ id: `${a.to}<`, lane: Infinity })),
      ...spans.filter((a) => a.uses.includes(c)).map((a) => ({ id: `${a.to}>${c}`, lane: a.lane })),
    ].sort((a, b) => b.lane - a.lane)
    const gap = Math.min(16 * k, w / (ports.length + 1))
    ports.forEach((p, i) => portX.set(p.id, x + w / 2 + (i - (ports.length - 1) / 2) * gap))
  })
  const lanes = Math.max(...spans.map((a) => a.lane)) + 1
  const first = 18 * k
  const gap = 12 * k
  const base = first + (lanes - 1) * gap + 2
  const [long, wide] = [9 * k, 3.6 * k]
  // Stop just short of the table, clear of its border.
  const foot = base - 1
  const arrows = spans.map((a): Arrow => {
    const y = r2(base - first - a.lane * gap)
    const to = r2(portX.get(`${a.to}<`)!)
    const from = a.uses.map((c) => r2(portX.get(`${a.to}>${c}`)!))
    const all = [to, ...from]
    return {
      d: `M${Math.min(...all)} ${y}H${Math.max(...all)}` + from.map((x) => `M${x} ${r2(foot)}V${y}`).join('') + `M${to} ${y}V${r2(foot - long * 0.7)}`,
      head: `M${to} ${r2(foot)}L${r2(to - wide)} ${r2(foot - long)}H${r2(to + wide)}Z`,
      color: color(a.to),
    }
  })
  return { arrows, top: base }
}

const BLANK_WORDS: Record<Settings['blank'], string> = { none: '', answers: ', answers left blank', most: ', everything but the inputs left blank', all: ', every value left blank' }

function describeTable(s: Settings, { statements, inputs }: Lines) {
  if (!statements.length) return 'An empty truth table with inputs A and B'
  const middle = { none: '', steps: ', with a column for each step', color: ', with a colored column for each step', space: ', with a working space' }[s.middle]
  return `Truth table for ${statements.map(named).join(' and ')}${inputs.length ? `, inputs ${inputs.join(', ')}` : ''}${middle}${BLANK_WORDS[s.blank]}`
}

// ---------- the Karnaugh map

/** Neighbors differ by one bit, all the way round: 00, 01, 11, 10. */
export const grayCode = (bits: number) => Array.from({ length: 2 ** bits }, (_, i) => i ^ (i >> 1))

export const loopKey = ({ c, r, w, h }: Loop) => `c${c}r${r}w${w}h${h}`

/** A loop from its key, or null if it doesn't fit this map. */
export function readLoop(key: string, cols: number, rows: number): Loop | null {
  const m = /^c(\d)r(\d)w(\d)h(\d)$/.exec(key)
  if (!m) return null
  const [c, r, w, h] = m.slice(1).map(Number)
  return c < cols && r < rows && w >= 1 && w <= cols && h >= 1 && h <= rows ? { c, r, w, h } : null
}

/** The loop dragged from one square to another. The end may be past an edge
 *  (column −1 or 4), which carries on from the opposite side. */
export function loopBetween(from: [number, number], to: [number, number], cols: number, rows: number): Loop {
  const run = (a: number, b: number, n: number): [number, number] => {
    const long = Math.min(n, Math.abs(b - a) + 1)
    return long === n ? [0, n] : [(((b < a ? a - long + 1 : a) % n) + n) % n, long]
  }
  const [c, w] = run(from[0], to[0], cols)
  const [r, h] = run(from[1], to[1], rows)
  return { c, r, w, h }
}

/** A run of squares as the stretches it's drawn in: one, or two open halves when it wraps. */
const stretches = (start: number, long: number, n: number) =>
  start + long <= n
    ? [{ from: start, to: start + long, openStart: false, openEnd: false }]
    : [{ from: start, to: n, openStart: false, openEnd: true }, { from: 0, to: start + long - n, openStart: true, openEnd: false }]

/** A rounded rectangle's outline without its open sides ([top, right, bottom, left]). */
function outline(x0: number, y0: number, x1: number, y1: number, open: boolean[], radius: number) {
  const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
  const along = [[1, 0], [0, 1], [-1, 0], [0, -1]]
  const start = open.findIndex((o, i) => !o && open[(i + 3) % 4])
  const closed = start < 0
  const pt = ([x, y]: number[], [dx, dy]: number[] = [0, 0], by = 0) => `${r2(x + dx * by)} ${r2(y + dy * by)}`
  let d = closed ? `M${pt(corners[0], along[0], radius)}` : ''
  for (let n = 0; n < 4; n++) {
    const i = ((closed ? 0 : start) + n) % 4
    if (open[i]) continue
    const next = (i + 1) % 4
    if (open[(i + 3) % 4]) d += `M${pt(corners[i])}`
    d += open[next] ? `L${pt(corners[next])}` : `L${pt(corners[next], along[i], -radius)}Q${pt(corners[next])} ${pt(corners[next], along[next], radius)}`
  }
  return closed ? `${d}Z` : d
}

export type MapBox = Pick<MapFigure, 'x' | 'y' | 'cw' | 'ch' | 'cols' | 'rows' | 'size'>

export function loopPath(l: Loop, m: MapBox, tier = 0) {
  const k = m.size / SIZE
  const inset = (4 + tier * 4) * k
  const past = 7 * k
  return stretches(l.r, l.h, m.rows).flatMap((v) => stretches(l.c, l.w, m.cols).map((u) => outline(
    m.x + u.from * m.cw + (u.openStart ? -past : inset), m.y + v.from * m.ch + (v.openStart ? -past : inset),
    m.x + u.to * m.cw + (u.openEnd ? past : -inset), m.y + v.to * m.ch + (v.openEnd ? past : -inset),
    [v.openStart, u.openEnd, v.openEnd, u.openStart], 13 * k - tier * 2 * k,
  ))).join('')
}

const squaresOf = (l: Loop, cols: number, rows: number) =>
  Array.from({ length: l.w * l.h }, (_, i) => `${(l.c + (i % l.w)) % cols},${(l.r + Math.floor(i / l.w)) % rows}`)

function buildMap(s: Settings, st: Statement): Figure {
  const k = LABEL_SCALE[s.labelSize]
  const size = SIZE * k
  const flipped = new Set(s.flip)
  const letter = (v: number) => (s.values === 'tf' ? (v ? 'T' : 'F') : String(v))
  const inputs = sortedInputs(st)
  const across = inputs.slice(0, Math.ceil(inputs.length / 2))
  const down = inputs.slice(across.length)
  const [colCodes, rowCodes] = [grayCode(across.length), grayCode(down.length)]
  const [cols, rows] = [colCodes.length, rowCodes.length]
  const code = (v: number, bits: number) => Array.from({ length: bits }, (_, i) => letter((v >> (bits - 1 - i)) & 1)).join('')
  const written = (names: string[]) => names.join(names.every((n) => n.length === 1) ? '' : ', ')
  const [cw, ch] = [54 * k, 50 * k]

  // Above the grid: the column names, then the codes. Left of it: the codes,
  // with the row names in the corner under the slanted line.
  const clear = 11 * k
  const codeY = clear + size * 0.45
  const nameY = codeY + size * 1.15
  const y = nameY + size * 0.6
  const slantW = 52 * k
  const slantH = y - size * 0.15
  /** how far left of the grid the slanted line is, this far above it */
  const slantAt = (up: number) => (slantW * up) / slantH
  const rowNameUp = clear * 0.5 + size * 0.36
  const rowNameEnd = slantAt(rowNameUp + size * 0.4) + 5 * k
  const x = Math.max(
    slantW,
    rowNameEnd + textWidth(written(down), size, true),
    clear + Math.max(...rowCodes.map((v) => textWidth(code(v, down.length), size))),
  )

  const labels: MapText[] = [
    { text: written(across), x: x - slantAt(nameY - size * 0.45) + 5 * k, y: y - nameY, anchor: 'start', bold: true },
    { text: written(down), x: x - rowNameEnd, y: y - rowNameUp, anchor: 'end', bold: true },
  ]
  const edge = (key: string, names: string[], v: number, tx: number, ty: number, anchor: MapText['anchor']) => {
    const text = code(v, names.length)
    labels.push({ key, name: `Label: ${written(names)} = ${text}`, text, x: tx, y: ty, anchor, blank: (s.blank === 'all') !== flipped.has(key) })
  }
  colCodes.forEach((v, c) => edge(`kc${v}`, across, v, x + (c + 0.5) * cw, y - codeY, 'middle'))
  rowCodes.forEach((v, r) => edge(`kr${v}`, down, v, x - clear, y + (r + 0.5) * ch, 'end'))

  const spots: MapFigure['spots'] = labels.filter((l) => l.key).map((l) => {
    const w = Math.max(textWidth(l.text, size), size) + 6 * k
    const mid = l.anchor === 'end' ? l.x - textWidth(l.text, size) / 2 : l.x
    return { key: l.key!, name: l.name!, on: !!l.blank, x: mid - w / 2, y: l.y - size * 0.6, w, h: size * 1.2 }
  })
  const values = inputRows(inputs)
  const cells: Cell[][] = rowCodes.map((rv, r) => colCodes.map((cv, c) => {
    const m = (cv << down.length) | rv
    const text = letter(+evaluate(st.full, values[m]))
    const key = `a0r${m}`
    const blank = (s.blank !== 'none') !== flipped.has(key)
    spots.push({
      key, on: blank, at: [c, r], x: x + c * cw, y: y + r * ch, w: cw, h: ch,
      name: `${written(across)} = ${code(cv, across.length)}, ${written(down)} = ${code(rv, down.length)}: ${text}`,
    })
    return { text, key, blank }
  }))
  const table = layoutTable({ rows: cells, size: size * 1.05, minWidth: cw, rowHeight: ch })

  const box: MapBox = { x, y, cw, ch, cols, rows, size }
  // Bigger loops go outside smaller ones, and loops that share squares get different insets.
  const placed: { key: string; loop: Loop; squares: string[]; tier: number }[] = s.loops
    .map((key) => ({ key, loop: readLoop(key, cols, rows) }))
    .filter((l): l is { key: string; loop: Loop } => !!l.loop)
    .map((l) => ({ ...l, squares: squaresOf(l.loop, cols, rows), tier: 0 }))
    .sort((a, b) => b.squares.length - a.squares.length)
  placed.forEach((l, i) => {
    const near = placed.slice(0, i).filter((o) => o.squares.some((q) => l.squares.includes(q))).map((o) => o.tier)
    l.tier = [0, 1, 2].find((t) => !near.includes(t)) ?? i % 3
  })
  const loops = placed.map((l) => ({
    key: l.key, d: loopPath(l.loop, box, l.tier),
    name: `Loop around ${l.squares.length} ${l.squares.length === 1 ? 'square' : 'squares'}. Remove it`,
  }))

  const count = loops.length ? `, with ${loops.length} ${loops.length === 1 ? 'group' : 'groups'} looped` : ''
  return {
    kind: 'map', ...box, table, labels, loops, spots,
    slant: `M${r2(x)} ${r2(y)}L${r2(x - slantW)} ${r2(y - slantH)}`,
    width: Math.max(x + cols * cw, ...labels.filter((l) => l.anchor === 'start').map((l) => l.x + textWidth(l.text, size, true))),
    height: y + rows * ch,
    label: `Karnaugh map for ${named({ ...st, expr: st.full })}, ${written(across)} across and ${written(down)} down${count}${s.blank === 'none' ? '' : s.blank === 'all' ? ', every value left blank' : ', squares left blank'}`,
  }
}
