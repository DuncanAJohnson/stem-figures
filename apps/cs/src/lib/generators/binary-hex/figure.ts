// Binary and Hex's layout: rows of boxes, a sum or a conversion table, worked
// out from the settings. No DOM, so it runs on the server too.
//
// Keys name the clickable parts by the line they were typed on and their
// place from the right: b0g0p7 is a bit, h0g0p7 the heading over it, v0 the
// value beside the row; n1p3 is a digit of a sum, c3 a carry, a3 a digit of
// the answer; t2d, t2b and t2h are a table row's decimal, binary and hex.

import { LABEL_SCALE } from '$shared/labelSize'
import { cellSpots, layoutTable, type Cell, type TableLayout } from '$lib/shared/table'
import type { Spot } from '$lib/shared/Spots.svelte'
import { follow } from '$lib/shared/typedList'
import { textWidth } from '$lib/shared/text'
import { addUp, readNumbers, written, type Group, type Row } from './numbers'
import type { Settings } from './settings'

export interface Box { x: number; y: number; w: number; h: number; thin?: boolean }
export interface Label { text: string; x: number; y: number; size: number; bold?: boolean; anchor?: 'start' | 'middle' | 'end' }

export interface Figure {
  width: number
  height: number
  label: string
  boxes: Box[]
  texts: Label[]
  /** binary points */
  dots: { x: number; y: number; r: number }[]
  /** the lines above and below a sum's answer */
  rules: { x1: number; x2: number; y: number }[]
  table: TableLayout | null
  spots: Spot[]
}

type Parts = Pick<Figure, 'boxes' | 'texts' | 'dots' | 'rules' | 'spots'>
const parts = (): Parts => ({ boxes: [], texts: [], dots: [], rules: [], spots: [] })

/** What the bit `i` from the left is worth, as its heading says it. */
export function headingOf(g: Pick<Group, 'length' | 'point'>, i: number, signed: boolean) {
  const power = (g.point ?? g.length) - 1 - i
  const size = power < 0 ? `1/${2 ** -power}` : String(2 ** power)
  return signed && i === 0 ? `−${size}` : size
}

/** Long rows have a small gap between each four bits, counted from the right. */
const gapsBefore = (length: number, i: number) => (length > 8 ? Math.floor((length - 1) / 4) - Math.floor((length - 1 - i) / 4) : 0)

const shapeOf = (r: Row) => r.groups.map((g) => `${g.length}.${g.point}`).join('|')

function layoutBoxes(s: Settings, rows: Row[], k: number): Figure {
  const f = parts()
  const flipped = new Set(s.flip)
  const signed = s.neg === 'twos'
  const size = 18 * k
  const small = 13 * k
  const labelText = 15 * k
  // The first heading of a group may stick out to the left, over the space there.
  const overhang = 7 * k
  const all = rows.flatMap((r) => r.groups)
  const headingWidths = s.head === 'hide' ? [] : all.flatMap((g) => Array.from({ length: g.length }, (_, i) => textWidth(headingOf(g, i, signed), small, true) - (i ? 0 : overhang)))
  const w = Math.max(size * 2.15, ...headingWidths.map((n) => n + 7 * k))
  const h = size * 1.85
  const nibble = 9 * k
  const groupGap = 34 * k
  const groupWidth = (g: Group) => g.length * w + (g.point === null ? gapsBefore(g.length, g.length - 1) * nibble : 0)
  const slotWidth = (g: Group, many: boolean) => Math.max(groupWidth(g), many ? textWidth(g.label, labelText) : 0)
  const rowWidth = (r: Row) => r.groups.reduce((n, g) => n + slotWidth(g, r.groups.length > 1), 0) + (r.groups.length - 1) * groupGap
  const sideLabel = (r: Row) => (r.groups.length === 1 ? r.groups[0].label : '')
  const sideWidth = Math.max(0, ...rows.map((r) => textWidth(sideLabel(r), labelText)))
  const left = sideWidth ? sideWidth + 12 * k : s.head === 'show' && signed ? overhang : 0
  const widest = Math.max(...rows.map(rowWidth))
  // Single rows of whole numbers line up on the right, so their places match.
  const toRight = rows.every((r) => r.groups.length === 1 && r.groups[0].point === null)
  let right = left + widest
  let y = 0
  let above = ''

  rows.forEach((r, n) => {
    const shape = shapeOf(r)
    if (n) y += 13 * k
    // Rows of the same shape share the headings over the first one.
    const headed = s.head !== 'hide' && shape !== above
    if (headed) {
      if (n) y += 6 * k
      y += 25 * k
    }
    above = shape
    const middle = y + h / 2
    if (sideLabel(r)) f.texts.push({ text: sideLabel(r), x: sideWidth, y: middle, size: labelText, anchor: 'end' })
    let x = toRight ? left + widest - rowWidth(r) : left
    const many = r.groups.length > 1
    r.groups.forEach((g, gi) => {
      const slot = slotWidth(g, many)
      const start = x + (slot - groupWidth(g)) / 2
      const lead = (rows.length > 1 ? `Row ${n + 1}, ` : '') + (g.label ? `${g.label}, ` : many ? `group ${gi + 1}, ` : '')
      for (let i = 0; i < g.length; i++) {
        const bx = start + i * w + (g.point === null ? gapsBefore(g.length, i) * nibble : 0)
        const place = g.length - 1 - i
        const heading = headingOf(g, i, signed)
        f.boxes.push({ x: bx, y, w, h })
        if (g.bits) {
          const key = `b${r.line}g${gi}p${place}`
          const blank = flipped.has(key)
          if (!blank) f.texts.push({ text: g.bits[i], x: bx + w / 2, y: middle, size })
          f.spots.push({ key, name: `${lead}bit ${i + 1}: ${g.bits[i]}`, on: blank, x: bx, y, w, h })
        }
        if (headed) {
          const key = `h${r.line}g${gi}p${place}`
          const blank = (s.head === 'blank') !== flipped.has(key)
          const box = { x: bx + 3 * k, y: y - 24 * k, w: w - 6 * k, h: 19 * k }
          if (blank) f.boxes.push({ ...box, thin: true })
          else {
            const wide = textWidth(heading, small, true)
            const tooWide = wide > w - 7 * k
            f.texts.push({ text: heading, x: tooWide ? bx + w - 3.5 * k : bx + w / 2, y: y - 13 * k, size: small, bold: true, anchor: tooWide ? 'end' : 'middle' })
          }
          f.spots.push({ key, name: `${lead}heading ${heading}`, on: blank, ...box })
        }
      }
      if (g.point !== null) f.dots.push({ x: start + g.point * w, y: middle, r: 4.5 * k })
      if (many && g.label) f.texts.push({ text: g.label, x: x + slot / 2, y: y + h + 14 * k, size: labelText })
      x += slot + groupGap
    })
    const only = many ? null : r.groups[0].value
    if (only !== null && s.head !== 'hide') {
      const text = `= ${written(only)}`
      const from = x - groupGap + 11 * k
      const wide = textWidth(text, 17 * k)
      const blank = flipped.has(`v${r.line}`)
      if (!blank) f.texts.push({ text, x: from, y: middle, size: 17 * k, anchor: 'start' })
      f.spots.push({ key: `v${r.line}`, name: `Value: ${written(only)}`, on: blank, x: from - 4 * k, y, w: wide + 8 * k, h })
      right = Math.max(right, from + wide + 4 * k)
    }
    y += h
    if (many && r.groups.some((g) => g.label)) y += 23 * k
  })

  const told = rows.map((r) => r.groups.map((g) => `${g.label ? `${g.label}: ` : ''}${g.bits ? (g.point === null ? g.bits : `${g.bits.slice(0, g.point)}.${g.bits.slice(g.point)}`) : `${g.length} empty boxes`}`).join(', '))
  return { ...f, table: null, width: right, height: y, label: `Binary number in boxes. ${told.join('; ')}` }
}

function layoutSum(s: Settings, typed: Row[], k: number): Figure {
  const f = parts()
  const flipped = new Set(s.flip)
  const length = Number(s.bits)
  const size = 22 * k
  const small = 14 * k
  const w = size * 1.45
  const line = size * 1.55
  const nibble = 9 * k
  const left = size * 1.7
  /** The middle of the column this many places from the right; `length` is one past the left end. */
  const at = (place: number) => (place === length ? left - w / 2 : left + (length - 1 - place + 0.5) * w + gapsBefore(length, length - 1 - place) * nibble)
  const width = at(0) + w / 2 + 4 * k
  // Two rows at least, so a sum still being typed keeps its shape.
  const rows = [...typed.map((r) => ({ line: r.line, bits: r.groups[0].bits! })), ...Array(Math.max(0, 2 - typed.length)).fill(null)] as ({ line: number; bits: string } | null)[]
  const sum = typed.length > 1 ? addUp(typed.map((r) => r.groups[0].bits!)) : null

  let y = 0
  if (s.head !== 'hide') {
    const side = 19 * k
    for (let p = 1; p <= length; p++) {
      const carry = sum?.carries[p] ?? 0
      const box = { x: at(p) - side / 2, y: 1, w: side, h: side }
      const blank = (s.head === 'blank') !== flipped.has(`c${p}`)
      // The carry that doesn't fit has no empty box, which would give it away.
      if (s.head === 'blank' && p === length) continue
      if (carry && !blank) f.texts.push({ text: String(carry), x: at(p), y: 1 + side / 2, size: small })
      else if (blank && (carry || s.head === 'blank')) f.boxes.push({ ...box, thin: true })
      if (carry) f.spots.push({ key: `c${p}`, name: p === length ? `Extra carry: ${carry}` : `Carry into column ${length - p} from the left: ${carry}`, on: blank, ...box })
    }
    y = side + 5 * k
  }
  const digits = (bits: string, key: string, name: string) => {
    for (let p = 0; p < length; p++) {
      const digit = bits[length - 1 - p]
      const blank = flipped.has(`${key}${p}`)
      if (!blank) f.texts.push({ text: digit, x: at(p), y: y + line / 2, size })
      f.spots.push({ key: `${key}${p}`, name: `${name}, digit ${length - p}: ${digit}`, on: blank, x: at(p) - w / 2, y, w, h: line })
    }
  }
  rows.forEach((r, i) => {
    if (r) digits(r.bits, `n${r.line}p`, `Number ${i + 1}`)
    if (i === rows.length - 1) f.texts.push({ text: '+', x: size * 0.55, y: y + line / 2, size })
    y += line
  })
  y += 3 * k
  f.rules.push({ x1: 0, x2: width, y })
  y += 4 * k
  if (sum) digits(sum.answer, 'a', 'Answer')
  y += line + 4 * k
  f.rules.push({ x1: 0, x2: width, y })
  const told = typed.map((r) => r.groups[0].bits).join(' + ')
  return { ...f, table: null, width, height: y + 1, label: `Binary addition${told ? `: ${told}` : ''}` }
}

/** The one cell given in each table row to start with goes round the three columns. */
const COLUMNS = ['d', 'b', 'h'] as const

/** The keys that show every cell of the table. */
export const fillAll = (rows: Row[]) => rows.flatMap((r, i) => COLUMNS.filter((_, c) => c !== i % 3).map((c) => `t${r.line}${c}`))

function layoutConversion(s: Settings, rows: Row[], k: number): Figure {
  const length = Number(s.bits)
  const flipped = new Set(s.flip)
  const size = 18 * k
  const denary = flipped.has('denary')
  const names = [denary ? 'Denary' : 'Decimal', `${length}-bit binary`, 'Hexadecimal']
  const head: Cell[] = names.map((text, c) => (c ? { text } : { text, key: 'denary', name: `Heading: ${text}. Change to ${denary ? 'Decimal' : 'Denary'}` }))
  const body = rows.map((r, i): Cell[] => {
    const { bits, value } = r.groups[0]
    if (bits === null) return COLUMNS.map(() => ({ text: '' }))
    // 16 bits are easier to read in fours.
    const cells = [written(value!), length > 8 ? bits.replace(/(\d{4})(?=\d)/g, '$1 ') : bits, parseInt(bits, 2).toString(16).toUpperCase().padStart(length / 4, '0')]
    return cells.map((text, c) => {
      const key = `t${r.line}${COLUMNS[c]}`
      return { text, key, name: `Row ${i + 1}, ${names[c]}: ${text}`, blank: (c !== i % 3) !== flipped.has(key) }
    })
  })
  const table = layoutTable({ head: [head], rows: body.length ? body : [COLUMNS.map(() => ({ text: '' }))], size, minWidth: [size * 6, size * 8, size * 7], rowHeight: size * 1.75 })
  const spots = cellSpots(table).map((spot) => (spot.key === 'denary' ? { ...spot, on: undefined } : spot))
  const rowWords = rows.length === 1 ? '1 row' : `${rows.length} rows`
  return { ...parts(), table, spots, width: table.width, height: table.height, label: `Conversion table with columns ${names.join(', ')} and ${rowWords}` }
}

/** The clicked parts after the numbers are edited: each stays with its line,
 *  and goes when the line does. Headings belong to a run of rows of one shape,
 *  and carries and the answer to the whole sum. */
export function moveFlip(s: Settings, next: string): string[] {
  const [a, b] = [readNumbers(s).rows, readNumbers({ ...s, numbers: next }).rows]
  const linesOf = (text: string) => text.split('\n').map((l) => l.trim())
  const to = follow(linesOf(s.numbers), linesOf(next))
  const kept = a.some((r) => b.some((n) => n.line === to[r.line]))
  const allBlank = Array.from({ length: Number(s.bits) }, (_, p) => `a${p}`).every((key) => s.flip.includes(key))
  /** The line whose row has the headings for this one. */
  const headLine = (line: number) => {
    let n = b.findIndex((r) => r.line === line)
    while (n > 0 && shapeOf(b[n - 1]) === shapeOf(b[n])) n--
    return b[n]?.line
  }
  const moved = s.flip.flatMap((key) => {
    const m = /^([bhnv])(\d+)(.*)$/.exec(key)
    if (m) {
      const line = to[Number(m[2])]
      const at = m[1] === 'h' && line !== undefined ? headLine(line) : line
      return at === undefined ? [] : [`${m[1]}${at}${m[3]}`]
    }
    if (/^t\d/.test(key)) return []
    if (/^a\d/.test(key)) return kept || allBlank ? [key] : []
    return kept || !/^c\d/.test(key) ? [key] : []
  })
  // Which cell a table row starts with depends on its place, so a row that
  // was clicked keeps what it shows, not what was flipped.
  const cells = a.flatMap((r, i) => {
    const now = b.findIndex((n) => n.line === to[r.line])
    if (now < 0 || !COLUMNS.some((c) => s.flip.includes(`t${r.line}${c}`))) return []
    return COLUMNS.filter((c, n) => ((n !== i % 3) !== s.flip.includes(`t${r.line}${c}`)) !== (n !== now % 3)).map((c) => `t${b[now].line}${c}`)
  })
  return [...new Set([...moved, ...cells])].sort()
}

export function buildFigure(s: Settings): Figure {
  const { rows } = readNumbers(s)
  const k = LABEL_SCALE[s.labelSize]
  if (s.layout === 'sum') return layoutSum(s, rows, k)
  if (s.layout === 'table') return layoutConversion(s, rows, k)
  // With nothing to draw, a row of empty boxes.
  const empty: Row = { line: 0, groups: [{ label: '', bits: null, length: Number(s.bits), point: null, value: null }] }
  return layoutBoxes(s, rows.length ? rows : [empty], k)
}
