// A ruled table, laid out from its cells: truth tables, pointer tables and
// number tables are all one of these. Table.svelte draws it.
//
//   const t = layoutTable({ head: [[{ text: 'A' }, { text: 'B' }]], rows: [[{ text: '0', key: 'r0c0' }, …]], size: 18 * k })
//   t.width, t.height, t.cells        each cell with its x, y, w, h

import type { Written } from '$shared/logic/logic'
import { HEAD_FILL, textWidth } from './text'

export interface Cell {
  /** what's written in it; '' leaves it empty */
  text: string | Written
  /** names it for clicking (see Spots.svelte); a cell without one can't be clicked */
  key?: string
  /** what a screen reader calls it when it can be clicked */
  name?: string
  blank?: boolean
  fill?: string
  bold?: boolean
  /** columns it stretches across (heading rows only) */
  span?: number
  align?: 'middle' | 'start'
}

export interface TableSpec {
  /** heading rows, gray and bold */
  head?: Cell[][]
  rows: Cell[][]
  /** text size */
  size: number
  /** the least width of each column, or of them all */
  minWidth?: number | number[]
  /** row height; 1.65 × the text unless given */
  rowHeight?: number
  /** words outside the table, right-aligned left of each row (an array's [0], [1]) */
  sideLabels?: string[]
}

export interface PlacedCell extends Cell { x: number; y: number; w: number; h: number }
export interface TableLayout {
  width: number
  height: number
  size: number
  cells: PlacedCell[]
  side: { text: string; x: number; y: number }[]
  /** where the ruled part starts, right of any side labels */
  left: number
  columns: { x: number; w: number }[]
}

const words = (t: Cell['text']) => (typeof t === 'string' ? t : t.text)
const barLevels = (t: Cell['text']) => (typeof t === 'string' || !t.bars.length ? 0 : Math.max(...t.bars.map((b) => b.level)) + 1)

export function layoutTable({ head = [], rows, size, minWidth = size * 2.2, rowHeight = size * 1.65, sideLabels }: TableSpec): TableLayout {
  const pad = size * 0.55
  const count = Math.max(1, ...[...head, ...rows].map((r) => r.reduce((n, c) => n + (c.span ?? 1), 0)))
  const need = (c: Cell, bold: boolean) => textWidth(words(c.text), size, bold || c.bold) + 2 * pad
  const widths = Array.from({ length: count }, (_, i) => (Array.isArray(minWidth) ? (minWidth[i] ?? size * 2.2) : minWidth))
  const each = (list: Cell[][], bold: boolean, visit: (c: Cell, col: number, w: number) => void) =>
    list.forEach((row) => { let col = 0; for (const c of row) { visit(c, col, need(c, bold)); col += c.span ?? 1 } })
  const grow = (c: Cell, col: number, w: number) => { if ((c.span ?? 1) === 1) widths[col] = Math.max(widths[col], w) }
  each(head, true, grow)
  // A blanked cell keeps its width, so blanking never moves the table.
  each(rows, false, grow)
  each(head, true, (c, col, w) => {
    const span = c.span ?? 1
    if (span === 1) return
    const have = widths.slice(col, col + span).reduce((a, b) => a + b, 0)
    if (w > have) for (let i = col; i < col + span; i++) widths[i] += (w - have) / span
  })
  const left = sideLabels?.length ? Math.max(...sideLabels.map((t) => textWidth(t, size))) + size * 0.6 : 0
  const xs = widths.map((_, i) => left + widths.slice(0, i).reduce((a, b) => a + b, 0))
  const cells: PlacedCell[] = []
  const side: TableLayout['side'] = []
  let y = 0
  const place = (row: Cell[], heading: boolean) => {
    // Room for NOT bars above a heading's letters.
    const h = rowHeight + Math.max(0, ...row.map((c) => barLevels(c.text))) * size * 0.2
    let col = 0
    for (const c of row) {
      const span = c.span ?? 1
      cells.push({ ...c, bold: c.bold ?? heading, fill: c.fill ?? (heading ? HEAD_FILL : undefined), x: xs[col], y, w: widths.slice(col, col + span).reduce((a, b) => a + b, 0), h })
      col += span
    }
    y += h
  }
  head.forEach((r) => place(r, true))
  rows.forEach((r, i) => {
    if (sideLabels?.[i]) side.push({ text: sideLabels[i], x: left - size * 0.6, y: y + rowHeight / 2 })
    place(r, false)
  })
  return { width: left + widths.reduce((a, b) => a + b, 0), height: y, size, cells, side, left, columns: xs.map((x, i) => ({ x, w: widths[i] })) }
}

/** The table's clickable cells, for Spots.svelte, moved by (dx, dy). */
export const cellSpots = (t: TableLayout, dx = 0, dy = 0) =>
  t.cells.filter((c) => c.key).map((c) => ({ key: c.key!, name: c.name ?? (words(c.text) || 'Empty cell'), on: !!c.blank, x: c.x + dx, y: c.y + dy, w: c.w, h: c.h }))
