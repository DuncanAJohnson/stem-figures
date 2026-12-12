// Lays out a tape diagram for TapeFigure.svelte to draw.
//
// Each part's length comes first, in units: its number when drawn to scale
// (so 8 is twice 4), or 1 for equal parts. A letter, ? or empty part has no
// number, so it's drawn as long as the size typed for it, or else as the
// average numbered part, never solved, so the picture doesn't give the
// answer away. Every part with the same label is the same length.
//
// Then the tapes are stacked and lined up on the left, with one unit length
// for all of them (or each stretched to the same length), their names to the
// left, braces over and under them in rows where they'd overlap, braces
// across tapes down the right side, and the caption underneath.

import { LABEL_SCALE } from '$shared/labelSize'
import { layoutMath, type MathBox, type MathItem } from '$lib/shared/mathSvg.js'
import type { PlacedLabel } from '$lib/shapes/layout.js'
import { r1, type Vec } from '$lib/shapes/vec.js'
import { bracePath } from '../segment-addition/layout.js'
import { SHADES, sizeKey, valueOf, type Brace, type LabelMode, type Settings, type Shade } from './settings.js'

const BASE_FS = 21 // labels, at medium labels
const FIT = 480 // the longest tape, before it grows to fit its labels
const MAX_LENGTH = 960
const GAP = 18 // between one tape and the next (and its braces)
const NAME_GAP = 12 // between a tape's name and the tape
const BRACE = 11 // a brace's depth
const BRACE_GAP = 6 // between a tape (or a row of braces) and a brace
const PAD = 12

export type Blank = { x1: number; x2: number; y: number }
export type Rect = { x: number; y: number; w: number; h: number }
export type Line = { x1: number; y1: number; x2: number; y2: number; width: number; dashed: boolean }
export type DrawnPart = Rect & { tape: number; part: number; shade: Shade; dashed: boolean }
export type TapeLayout = ReturnType<typeof buildTapes>

/** Strokes: a tape's outline, a plain divider, and in a tape in groups, the dividers between groups and inside one. */
export const OUTLINE = 2.2
export const DIVIDER = 1.8
export const THICK = 2.8
export const THIN = 1

/** Lay out text as math, with mixed numbers like 3 1/2 as a whole number beside a fraction. */
export function labelBox(text: string, size: number, upright = false): MathBox | null {
  const t = text.trim()
  if (!t) return null
  const pieces = t.split(/(\d+\/\d+)/)
  // Only split where a whole number stands before a fraction; anything else is laid out whole.
  if (!/\d\s+\d+\/\d+/.test(t)) return layoutMath(t, size, { upright })
  const boxes: MathBox[] = []
  const gapBefore: number[] = []
  pieces.forEach((p, i) => {
    if (!p.trim()) return
    const box = layoutMath(p.trim(), size, { upright })
    if (!box) return
    // A fraction sits close after its whole number; other pieces keep a space.
    gapBefore.push(boxes.length ? (i % 2 === 1 && /\d\s+$/.test(pieces[i - 1]) ? 0.1 * size : 0.25 * size) : 0)
    boxes.push(box)
  })
  if (!boxes.length) return null
  const out: MathBox = { w: 0, asc: 0, desc: 0, items: [] }
  boxes.forEach((b, i) => {
    const x = out.w + gapBefore[i]
    out.items.push(...b.items.map((it) => shift(it, x)))
    out.w = x + b.w
    out.asc = Math.max(out.asc, b.asc)
    out.desc = Math.max(out.desc, b.desc)
  })
  return out
}

function shift(it: MathItem, dx: number): MathItem {
  if (it.kind === 'text') return { ...it, x: it.x + dx }
  if (it.kind === 'line') return { ...it, x1: it.x1 + dx, x2: it.x2 + dx }
  return { ...it, points: it.points.map(([x, y]) => [x + dx, y] as [number, number]) }
}

/** The length of every part, in units, tape by tape. */
export function partSizes(s: Settings): number[][] {
  if (s.scale === 'equal') return s.tapes.map((t) => t.parts.map(() => 1))
  // Numbered parts on tapes of two or more parts: a lone part is usually a whole, not a unit.
  const numbered = (alone: boolean) =>
    s.tapes.flatMap((t) => (t.parts.length > 1 || alone ? t.parts.map((p) => valueOf(p.label)).filter((v): v is number => v !== null) : []))
  const known = numbered(false).length ? numbered(false) : numbered(true)
  const fallback = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1
  const typed = new Map(s.sizes.map((z) => [z.label, valueOf(z.size)]))
  return s.tapes.map((t) => t.parts.map((p) => valueOf(p.label) ?? typed.get(sizeKey(p)) ?? fallback))
}

export function buildTapes(s: Settings) {
  const FS = BASE_FS * LABEL_SCALE[s.labelSize]
  const H = Math.round(FS * 2.1) // a tape's height

  const blankBox = (): MathBox => ({ w: FS * 2.4, asc: FS * 0.75, desc: FS * 0.1, items: [] })
  const boxOf = (label: string, mode: LabelMode) => (mode === 'blank' ? blankBox() : mode === 'text' ? labelBox(label, FS) : null)

  // Along the tapes: each part's length, and the scale that makes the longest tape FIT long
  // and every label fit inside its part, up to MAX_LENGTH.
  const sizes = partSizes(s)
  const totals = sizes.map((row) => row.reduce((a, b) => a + b, 0))
  const longest = Math.max(...totals)
  const partBoxes = s.tapes.map((t) => t.parts.map((p) => boxOf(p.label, p.mode)))
  const roomFor = (k: number, j: number) => (partBoxes[k][j] ? partBoxes[k][j]!.w + 20 : 0)
  // Units to pixels, tape by tape: one for all, or each tape stretched to the same length.
  let scales: number[]
  if (s.align === 'unit') {
    const need = Math.max(0, ...sizes.flatMap((row, k) => row.map((v, j) => roomFor(k, j) / v)))
    const scale = Math.min(MAX_LENGTH / longest, Math.max(FIT / longest, need))
    scales = totals.map(() => scale)
  } else {
    const need = Math.max(0, ...sizes.flatMap((row, k) => row.map((v, j) => (roomFor(k, j) * totals[k]) / v)))
    const L = Math.min(MAX_LENGTH, Math.max(FIT, need))
    scales = totals.map((t) => L / t)
  }
  const edges = sizes.map((row, k) => {
    const at = [0]
    for (const v of row) at.push(at[at.length - 1] + v * scales[k])
    return at
  })
  const right = Math.max(...edges.map((at) => at[at.length - 1]))

  const labels: PlacedLabel[] = []
  const blanks: Blank[] = []
  /** Put a label (or a blank) centered at (cx, cy). */
  const place = (part: string, box: MathBox, cx: number, cy: number) => {
    const y = cy + (box.asc - box.desc) / 2
    if (!box.items.length) blanks.push({ x1: cx - box.w / 2, x2: cx + box.w / 2, y })
    else labels.push({ part, box, cx, cy, x: cx - box.w / 2, y, along: [1, 0], across: [0, 1], offset: [0, 0] })
  }
  const heightOf = (box: MathBox) => box.asc + box.desc

  // Braces over and under each tape, in rows: shorter spans nearer the tape, and a span that
  // overlaps one already in a row goes in the next row out.
  type Row = { braces: number[]; depth: number }
  const rowsOf = (tape: number, side: 'above' | 'below') => {
    const list = s.braces.map((b, k) => ({ b, k })).filter(({ b }) => b.side === side && b.tape === tape)
    list.sort((p, q) => p.b.to - p.b.from - (q.b.to - q.b.from) || p.b.from - q.b.from)
    const rows: { spans: Brace[]; braces: number[]; depth: number }[] = []
    for (const { b, k } of list) {
      let r = rows.findIndex((row) => row.spans.every((o) => b.to < o.from || b.from > o.to))
      if (r < 0) r = rows.push({ spans: [], braces: [], depth: BRACE }) - 1
      rows[r].spans.push(b)
      rows[r].braces.push(k)
      const box = boxOf(b.label, b.mode)
      if (box) rows[r].depth = Math.max(rows[r].depth, BRACE + 5 + heightOf(box))
    }
    return rows.map(({ braces, depth }): Row => ({ braces, depth }))
  }
  const above = s.tapes.map((_, k) => rowsOf(k, 'above'))
  const below = s.tapes.map((_, k) => rowsOf(k, 'below'))
  const extent = (rows: Row[]) => rows.reduce((t, r) => t + BRACE_GAP + r.depth, 0)

  // Down the page: each tape below the braces over it, and below the last one's braces under it.
  const tops: number[] = []
  let y = 0
  s.tapes.forEach((_, k) => {
    if (k) y += GAP
    y += extent(above[k])
    tops.push(y)
    y += H + extent(below[k])
  })
  const bottom = y

  // The tapes: each part's fill, the outline of each run of solid parts, dashed parts' edges,
  // and the dividers between parts: thick at the end of each group, thin inside one.
  const parts: DrawnPart[] = []
  const outlines: Rect[] = []
  const lines: Line[] = []
  s.tapes.forEach((t, k) => {
    const at = edges[k]
    const top = tops[k]
    t.parts.forEach((p, j) => {
      parts.push({ x: at[j], y: top, w: at[j + 1] - at[j], h: H, tape: k, part: j, shade: p.shade, dashed: p.dashed })
      const box = partBoxes[k][j]
      if (box) place(`part:${k}:${j}`, box, (at[j] + at[j + 1]) / 2, top + H / 2)
    })
    let run = -1
    t.parts.forEach((p, j) => {
      if (!p.dashed && run < 0) run = j
      if (run >= 0 && (p.dashed || j === t.parts.length - 1)) {
        const end = p.dashed ? j : j + 1
        outlines.push({ x: at[run], y: top, w: at[end] - at[run], h: H })
        run = -1
      }
      if (p.dashed) {
        // Its top and bottom, and its ends where it ends the tape; dividers come below.
        const [x1, x2] = [at[j], at[j + 1]]
        const edge = (ax: number, ay: number, bx: number, by: number) => lines.push({ x1: ax, y1: ay, x2: bx, y2: by, width: OUTLINE * 0.8, dashed: true })
        edge(x1, top, x2, top)
        edge(x1, top + H, x2, top + H)
        if (j === 0) edge(x1, top, x1, top + H)
        if (j === t.parts.length - 1) edge(x2, top, x2, top + H)
      }
    })
    for (let j = 1; j < t.parts.length; j++) {
      const [a, b] = [t.parts[j - 1], t.parts[j]]
      // Where a solid run meets a dashed part, the run's outline already draws the line.
      if (a.dashed !== b.dashed) continue
      const width = a.dashed ? OUTLINE * 0.8 : t.group > 1 ? (j % t.group ? THIN : THICK) : DIVIDER
      lines.push({ x1: at[j], y1: top, x2: at[j], y2: top + H, width, dashed: a.dashed })
    }
  })

  // The braces over and under each tape.
  const braces: string[] = []
  const tips: Vec[] = []
  const brace = (k: number, side: 'above' | 'below', rows: Row[]) => {
    const dir = side === 'above' ? -1 : 1
    let edge = side === 'above' ? tops[k] : tops[k] + H
    for (const row of rows) {
      edge += dir * BRACE_GAP
      for (const i of row.braces) {
        const b = s.braces[i]
        const [x1, x2] = [edges[k][b.from], edges[k][b.to + 1]]
        braces.push(bracePath([x1, edge], [x2, edge], [0, dir], BRACE))
        tips.push([x1, edge], [x2, edge])
        const box = boxOf(b.label, b.mode)
        if (box) place(`brace:${i}`, box, (x1 + x2) / 2, edge + dir * (BRACE + 5 + heightOf(box) / 2))
      }
      edge += dir * row.depth
    }
  }
  s.tapes.forEach((_, k) => {
    brace(k, 'above', above[k])
    brace(k, 'below', below[k])
  })

  // Braces across tapes, down the right side: one column each, unless they don't overlap.
  const sideBraces = s.braces.map((b, k) => ({ b, k })).filter(({ b }) => b.side === 'right')
  sideBraces.sort((p, q) => p.b.to - p.b.from - (q.b.to - q.b.from) || p.b.from - q.b.from)
  const columns: { spans: Brace[]; width: number }[] = []
  const columnOf = new Map<number, number>()
  for (const { b, k } of sideBraces) {
    let c = columns.findIndex((col) => col.spans.every((o) => b.to < o.from || b.from > o.to))
    if (c < 0) c = columns.push({ spans: [], width: BRACE }) - 1
    columns[c].spans.push(b)
    columnOf.set(k, c)
    const box = boxOf(b.label, b.mode)
    if (box) columns[c].width = Math.max(columns[c].width, BRACE + 6 + box.w)
  }
  // Clear of the tapes, and of any brace label over or under them that reaches past their end.
  let x = right
  for (const l of labels) if (l.part.startsWith('brace:')) x = Math.max(x, l.x + l.box.w)
  for (const b of blanks) x = Math.max(x, b.x2)
  x = Math.max(right, x - 4) + BRACE_GAP + 4
  columns.forEach((col, c) => {
    for (const { b, k } of sideBraces) {
      if (columnOf.get(k) !== c) continue
      const [y1, y2] = [tops[b.from], tops[b.to] + H]
      braces.push(bracePath([x, y1], [x, y2], [1, 0], BRACE))
      tips.push([x, y1], [x, y2], [x + BRACE, (y1 + y2) / 2])
      const box = boxOf(b.label, b.mode)
      if (box) place(`brace:${k}`, box, x + BRACE + 6 + box.w / 2, (y1 + y2) / 2)
    }
    x += col.width + 14
  })

  // Each tape's name, to its left, lined up on the right.
  s.tapes.forEach((t, k) => {
    const box = labelBox(t.name, FS, true)
    if (box) place(`name:${k}`, box, -NAME_GAP - box.w / 2, tops[k] + H / 2)
  })

  // The caption, under everything, centered under the tapes.
  let low = bottom
  for (const l of labels) low = Math.max(low, l.y + l.box.desc)
  const caption = s.captionMode === 'blank' ? { ...blankBox(), w: FS * 6 } : s.captionMode === 'text' ? labelBox(s.caption, FS) : null
  if (caption) place('caption', caption, right / 2, low + 18 + heightOf(caption) / 2)

  // The frame holds everything drawn.
  const all: Vec[] = [[0, 0], [right, bottom], ...tips]
  for (const l of labels) all.push([l.x, l.y - l.box.asc], [l.x + l.box.w, l.y + l.box.desc])
  for (const b of blanks) all.push([b.x1, b.y + 2], [b.x2, b.y - FS * 0.8])
  const minX = Math.min(...all.map((p) => p[0])) - PAD
  const minY = Math.min(...all.map((p) => p[1])) - PAD
  const maxX = Math.max(...all.map((p) => p[0])) + PAD
  const maxY = Math.max(...all.map((p) => p[1])) + PAD
  const frame = { x: r1(minX), y: r1(minY), w: r1(maxX - minX), h: r1(maxY - minY) }

  return { frame, parts, outlines, lines, braces, labels, blanks, edges, tops, height: H, description: describe(s) }
}

/** The figure in words, for screen readers. */
function describe(s: Settings) {
  const said = (label: string, mode: LabelMode) => (mode === 'blank' ? 'a blank' : mode === 'text' && label.trim() ? label.trim() : 'empty')
  const tapes = s.tapes.map((t, k) => {
    const parts = t.parts.map((p) => {
      const notes = [p.shade !== 'none' ? `shaded ${SHADES[p.shade].toLowerCase()}` : '', p.dashed ? 'dashed' : ''].filter(Boolean)
      return `${said(p.label, p.mode)}${notes.length ? ` (${notes.join(', ')})` : ''}`
    })
    const name = t.name.trim() || `Tape ${k + 1}`
    return `${name}: ${parts.join(', ')}${t.group > 1 ? `, in groups of ${t.group}` : ''}.`
  })
  const braces = s.braces.map((b) => {
    const where =
      b.side === 'right'
        ? `across tapes ${b.from + 1} to ${b.to + 1}`
        : `${b.side} ${b.from === b.to ? `part ${b.from + 1}` : `parts ${b.from + 1} to ${b.to + 1}`} of tape ${b.tape + 1}`
    const what = said(b.label, b.mode)
    return `A brace ${where}${what === 'empty' ? '' : what === 'a blank' ? ', left blank' : ` labeled ${what}`}.`
  })
  const caption = s.captionMode === 'text' && s.caption.trim() ? `Below: ${s.caption.trim()}.` : s.captionMode === 'blank' ? 'A blank line below.' : ''
  const count = s.tapes.length === 1 ? 'one tape' : `${s.tapes.length} tapes`
  return [`A tape diagram with ${count}.`, ...tapes, ...braces, caption].filter(Boolean).join(' ')
}
