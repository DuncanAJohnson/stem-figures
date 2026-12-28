// Works out the Arrays, Stacks and Queues figure: where each box, index
// number, row label and pointer goes. No drawing here.

import type { Spot } from '$lib/shared/Spots.svelte'
import { r2, textWidth } from '$lib/shared/text'
import { LABEL_SCALE } from '$shared/labelSize'
import { readPointers, readRows, type Pointer, type Row } from './read'
import type { Settings } from './settings'

export interface Box {
  key: string
  x: number
  y: number
  w: number
  h: number
  value: string
  shaded: boolean
  blank: boolean
  /** "Pass 1, index 3" */
  name: string
}
export interface Label {
  text: string
  x: number
  /** the middle of the text */
  y: number
  size: number
  anchor: 'start' | 'middle' | 'end'
  soft?: boolean
}
export interface Arrow {
  d: string
  head: string
}
export interface Figure {
  width: number
  height: number
  label: string
  size: number
  boxes: Box[]
  labels: Label[]
  arrows: Arrow[]
  spots: Spot[]
}

/** Index numbers as printed, with a real minus sign. */
const show = (n: number) => String(n).replace('-', '−')

export const firstIndex = (s: Settings) => (s.index === 'one' ? 1 : s.index === 'other' ? s.start : 0)

/** The rows as drawn: a grid has no gaps and every row is the same length. */
export function readFigure(s: Settings) {
  const { rows, problems } = readRows(s.rows)
  const notes: string[] = []
  let drawn: Row[] = rows
  if (s.layout === 'grid') {
    const longest = Math.max(...rows.map((r) => r.arrays.flat().length))
    if (rows.some((r) => r.arrays.length > 1)) notes.push('A grid has no gaps, so | works like a comma here.')
    if (rows.some((r) => r.arrays.flat().length < longest)) notes.push('Shorter rows are filled out with empty boxes.')
    drawn = rows.map((r) => ({ label: r.label, arrays: [Array.from({ length: longest }, (_, i) => r.arrays.flat()[i] ?? '')] }))
  }
  return { rows: drawn, problems, notes }
}

/** The pointers that can be drawn, on the last line. One just before the first
 *  box or just after the last is drawn there: an empty stack, say. */
export function placePointers(s: Settings, rows: Row[]): { pointers: Pointer[]; problems: string[] } {
  if (s.layout === 'grid') return { pointers: [], problems: [] }
  const { pointers, problems } = readPointers(s.pointers)
  const first = firstIndex(s)
  const last = first + rows.at(-1)!.arrays.flat().length - 1
  const fits = (p: Pointer) => p.index >= first - 1 && p.index <= last + 1
  for (const p of pointers) {
    if (!fits(p)) {
      const line = rows.length > 1 ? 'the last line' : 'the array'
      problems.push(`${p.name} ${show(p.index)} is off the end, so it isn’t drawn. The indexes in ${line} are ${first} to ${last}.`)
    }
  }
  return { pointers: pointers.filter(fits), problems }
}

export function buildFigure(s: Settings): Figure {
  const k = LABEL_SCALE[s.labelSize]
  const size = 16 * k
  const small = 13 * k
  const name = 15 * k
  const { rows } = readFigure(s)
  const { pointers } = placePointers(s, rows)
  const first = firstIndex(s)
  const numbered = s.index !== 'none'
  const across = s.layout !== 'column'
  const longest = Math.max(...rows.map((r) => r.arrays.flat().length))
  // Bracketed beside a column, where a bare number could pass for a value. A
  // chosen start is more likely a memory address, which takes no brackets.
  const number = (n: number) => (!across && s.index !== 'other' ? `[${show(n)}]` : show(n))
  const numberW = Math.max(textWidth(number(first - 1), small), textWidth(number(first + longest), small))

  // Pointers on the same box share an arrow.
  const spotsAt = [...new Set(pointers.map((p) => p.index - first))].sort((a, b) => a - b)
  const groups = spotsAt.map((at) => {
    const names = pointers.filter((p) => p.index - first === at).map((p) => p.name)
    return { at, names, w: Math.max(...names.map((n) => textWidth(n, name))) }
  })

  // Every box in the figure is the same size, wide enough for the longest
  // value, and for the names of pointers on neighboring boxes to clear each other.
  const h = 16 + 18 * k
  const valueW = Math.max(...rows.flatMap((r) => r.arrays.flat()).map((v) => textWidth(v, size)))
  let w = Math.max(across ? 14 + 30 * k : 30 + 50 * k, valueW + 18)
  if (across) {
    if (numbered) w = Math.max(w, numberW + 10)
    for (let i = 1; i < groups.length; i++) w = Math.max(w, ((groups[i].w + groups[i - 1].w) / 2 + 10 * k) / (groups[i].at - groups[i - 1].at))
  } else w = Math.max(w, ...rows.map((r) => textWidth(r.label, name) + 4))
  w = Math.round(w)
  const [step, gap] = across ? [w, 22] : [h, 16]

  /** How far along the line each box starts. */
  const lines = rows.map((r) => {
    const starts = r.arrays.flatMap((a, i) => a.map((_, j) => (r.arrays.slice(0, i).flat().length + j) * step + i * gap))
    return { starts, length: starts.at(-1)! + step }
  })
  const full = Math.max(...lines.map((l) => l.length))
  const centered = s.layout === 'row' && rows.some((r) => r.arrays.length > 1)

  const boxes: Box[] = []
  const labels: Label[] = []
  const arrows: Arrow[] = []
  let covered: number[] = []
  /** How far down the next row starts, or across the next column. */
  let side = 0
  rows.forEach((row, r) => {
    const from = centered ? (full - lines[r].length) / 2 : 0
    const starts = lines[r].starts.map((at) => at + from)
    const isLast = r === rows.length - 1
    // Pointers just off either end of the last line, which get an index number too.
    const beyond = isLast ? groups.filter((g) => g.at < 0 || g.at >= starts.length).map((g) => ({ at: g.at, start: g.at < 0 ? starts[0] - step : starts.at(-1)! + step })) : []
    // Index numbers go over the first line, and again only over a line whose
    // boxes don't sit under the numbers already printed.
    const print = numbered && (r === 0 || (s.layout !== 'grid' && starts.some((at, i) => covered[i] !== at)))
    if (r > 0 && s.layout !== 'grid') side += across ? 12 : 26
    if (print) {
      covered = starts
      side += across ? small + 6 : numberW + 10
    }
    const numberAt = (i: number, start: number) =>
      labels.push(
        across
          ? { text: number(first + i), x: start + w / 2, y: side - 6 - small * 0.36, size: small, anchor: 'middle', soft: true }
          : { text: number(first + i), x: side - 10, y: -start - h / 2, size: small, anchor: 'end', soft: true },
      )
    if (print) starts.forEach((start, i) => numberAt(i, start))
    if (print) for (const b of beyond) numberAt(b.at, b.start)

    const values = row.arrays.flat()
    starts.forEach((start, c) => {
      const key = `r${r}c${c}`
      const box = numbered ? `index ${first + c}` : `box ${c + 1}`
      const line = row.label || `${across ? 'row' : 'column'} ${r + 1}`
      const at = s.layout === 'grid' ? `${row.label ? `${row.label}, ` : ''}row ${r + (numbered ? first : 1)}, column ${c + (numbered ? first : 1)}` : rows.length > 1 || row.label ? `${line}, ${box}` : box
      boxes.push({
        key, w, h, value: values[c], shaded: s.shade.includes(key), blank: !!values[c] && s.blank.includes(key), name: at[0].toUpperCase() + at.slice(1),
        x: across ? start : side, y: across ? side : -start - h,
      })
    })
    if (s.layout === 'grid' && numbered) labels.push({ text: show(first + r), x: -10, y: side + h / 2, size: small, anchor: 'end', soft: true })
    if (row.label && across) {
      // Clear of the grid's row numbers, and of a pointer at −1.
      const clear = s.layout === 'grid' && numbered ? numberW + 24 : 14
      const off = groups[0]?.at < 0 ? step : 0
      labels.push({ text: row.label, x: -clear - off, y: side + h / 2, size: name, anchor: 'end' })
    } else if (row.label) {
      const off = groups[0]?.at < 0 ? step : 0
      labels.push({ text: row.label, x: side + w / 2, y: off + 10 + name * 0.5, size: name, anchor: 'middle' })
    }

    if (isLast) {
      for (const g of groups) {
        const at = (starts[g.at] ?? beyond.find((b) => b.at === g.at)!.start) + step / 2
        const tail = 22 * k
        if (across) {
          const tip = side + h + 4
          arrows.push({ d: `M${r2(at)} ${r2(tip + tail)}V${r2(tip + 6)}`, head: `M${r2(at)} ${r2(tip)}l4 9h-8Z` })
          g.names.forEach((n, i) => labels.push({ text: n, x: at, y: tip + tail + 4 + name * (0.5 + i * 1.15), size: name, anchor: 'middle' }))
        } else {
          const tip = side + w + 4
          arrows.push({ d: `M${r2(tip + tail + 4)} ${r2(-at)}H${r2(tip + 6)}`, head: `M${r2(tip)} ${r2(-at)}l9 -4v8Z` })
          labels.push({ text: g.names.join(', '), x: tip + tail + 10, y: -at, size: name, anchor: 'start' })
        }
      }
    }
    side += across ? h : w
  })

  // Move everything so the drawing starts at (0, 0).
  const spans = labels.map((l) => {
    const tw = textWidth(l.text, l.size)
    const left = l.anchor === 'start' ? l.x : l.anchor === 'end' ? l.x - tw : l.x - tw / 2
    return { x: left, y: l.y - l.size / 2, w: tw, h: l.size }
  })
  const edge = [...boxes, ...spans]
  const x0 = Math.min(...edge.map((b) => b.x)) - 1
  const y0 = Math.min(...edge.map((b) => b.y)) - 1
  const move = <T extends { x: number; y: number }>(p: T): T => ({ ...p, x: r2(p.x - x0), y: r2(p.y - y0) })
  const placed = boxes.map(move)
  return {
    width: r2(Math.max(...edge.map((b) => b.x + b.w)) - x0 + 1),
    height: r2(Math.max(...edge.map((b) => b.y + b.h)) - y0 + 1),
    label: describe(s, rows, boxes, pointers),
    size,
    boxes: placed,
    labels: labels.map(move),
    arrows: arrows.map((a) => ({ d: shift(a.d, x0, y0), head: shift(a.head, x0, y0) })),
    spots: placed.map((b) => ({ key: b.key, name: `${b.name}: ${contents(b)}`, x: b.x, y: b.y, w: b.w, h: b.h, on: b.shaded || b.blank })),
  }
}

/** A path of ours moved: its M, H and V are the only absolute numbers. */
const shift = (d: string, x0: number, y0: number) =>
  d
    .replace(/M(\S+) ([^A-Za-z]+)/, (_, x, y) => `M${r2(x - x0)} ${r2(y - y0)}`)
    .replace(/H([^A-Za-z]+)/, (_, x) => `H${r2(x - x0)}`)
    .replace(/V([^A-Za-z]+)/, (_, y) => `V${r2(y - y0)}`)

const contents = (b: Box) => `${b.blank ? 'blank' : b.value || 'empty'}${b.shaded ? ', shaded' : ''}`

function describe(s: Settings, rows: Row[], boxes: Box[], pointers: Pointer[]) {
  const kind = s.layout === 'grid' ? '2D array' : s.layout === 'column' ? 'Array drawn as a column, from the bottom up' : 'Array'
  const lines = rows.map((r, i) => `${r.label ? `${r.label}: ` : ''}${boxes.filter((b) => b.key.startsWith(`r${i}c`)).map(contents).join(', ')}`)
  const points = pointers.map((p) => `${p.name} points at index ${show(p.index)}`)
  return `${kind}. ${[...lines, ...points].join('. ')}.`
}
