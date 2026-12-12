// Lays out a tape diagram for TapeFigure.svelte to draw.
//
// Each part's length comes first, in units: its number when drawn to scale
// (so 8 is twice 4), or 1 for equal parts. A letter, ? or empty part has no
// number, so it's drawn as long as the size typed for it, or else its length
// worked out from the braces (solve.ts), or else as the average numbered
// part. Every part with the same label is the same length.
//
// Then the tapes are stacked and lined up on the left, with one unit length
// for all of them (or each stretched to the same length), their names to the
// left, braces over and under them in rows where they'd overlap (boxes right
// against the tape, curly braces beyond them), braces across tapes down the
// right side just past the tapes they cover, and the caption underneath.

import { LABEL_SCALE } from '$shared/labelSize'
import { layoutMath, type MathBox, type MathItem } from '$lib/shared/mathSvg.js'
import type { PlacedLabel } from '$lib/shapes/layout.js'
import { r1, type Vec } from '$lib/shapes/vec.js'
import { bracePath } from '../segment-addition/layout.js'
import { SHADES, sizeKey, valueOf, type Brace, type LabelMode, type Settings, type Shade } from './settings.js'
import { solveUnknowns } from './solve.js'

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
export type Line = { x1: number; y1: number; x2: number; y2: number; width: number }
export type DrawnPart = Rect & { tape: number; part: number; shade: Shade }
/** A brace drawn as a box: its rectangle, outlined and shaded. */
export type DrawnBox = Rect & { brace: number; shade: Shade }
export type TapeLayout = ReturnType<typeof buildTapes>

/** Strokes: a tape's outline, a plain divider, and in a tape in groups, the dividers between groups and inside one. */
export const OUTLINE = 2.2
export const DIVIDER = 1.8
export const THICK = 2.8
export const THIN = 1

/** Boxes side by side, `gap` apart. */
function joinBoxes(boxes: (MathBox | null)[], gap: number): MathBox | null {
  const out: MathBox = { w: 0, asc: 0, desc: 0, items: [] }
  for (const b of boxes) {
    if (!b) continue
    const x = out.items.length ? out.w + gap : 0
    out.items.push(...b.items.map((it) => shift(it, x)))
    out.w = x + b.w
    out.asc = Math.max(out.asc, b.asc)
    out.desc = Math.max(out.desc, b.desc)
  }
  return out.items.length ? out : null
}

/** Lay out text as math, with mixed numbers like 3 1/2 as a whole number beside a fraction. */
export function labelBox(text: string, size: number, upright = false): MathBox | null {
  const t = text.trim()
  if (!t) return null
  // Math drops spaces, so words like "total cost" are laid out one at a time with a space between.
  const words = t.split(/(?<=[\p{L}\d?)])\s+(?=[\p{L}\d?(])/u)
  if (words.length > 1 && !/\d\s+\d+\/\d+/.test(t)) return joinBoxes(words.map((w) => layoutMath(w, size, { upright })), 0.3 * size)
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
  const solved = solveUnknowns(s)
  return s.tapes.map((t) => t.parts.map((p) => valueOf(p.label) ?? typed.get(sizeKey(p)) ?? solved.get(sizeKey(p)) ?? fallback))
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
  // A box over or under parts holds its label too: [tape, units it spans, room its label needs].
  const boxRoom = s.braces.flatMap((b) => {
    if (b.style !== 'box' || b.side === 'right') return []
    const box = boxOf(b.label, b.mode)
    return box ? [[b.tape, sizes[b.tape].slice(b.from, b.to + 1).reduce((a, v) => a + v, 0), box.w + 20]] : []
  })
  let scales: number[]
  if (s.align === 'unit') {
    const need = Math.max(0, ...sizes.flatMap((row, k) => row.map((v, j) => roomFor(k, j) / v)), ...boxRoom.map(([, units, w]) => w / units))
    const scale = Math.min(MAX_LENGTH / longest, Math.max(FIT / longest, need))
    scales = totals.map(() => scale)
  } else {
    const need = Math.max(0, ...sizes.flatMap((row, k) => row.map((v, j) => (roomFor(k, j) * totals[k]) / v)), ...boxRoom.map(([k, units, w]) => (w * totals[k]) / units))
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

  // Braces over and under each tape, in rows: boxes right against the tape, then curly
  // braces beyond them, shorter spans nearer the tape, and a span that overlaps one
  // already in a row goes in the next row out.
  type Row = { braces: number[]; depth: number; box: boolean }
  const rowsOf = (tape: number, side: 'above' | 'below') => {
    const list = s.braces.map((b, k) => ({ b, k })).filter(({ b }) => b.side === side && b.tape === tape)
    list.sort((p, q) => Number(p.b.style !== 'box') - Number(q.b.style !== 'box') || p.b.to - p.b.from - (q.b.to - q.b.from) || p.b.from - q.b.from)
    const rows: { spans: Brace[]; braces: number[]; depth: number; box: boolean }[] = []
    for (const { b, k } of list) {
      const box = b.style === 'box'
      let r = rows.findIndex((row) => row.box === box && row.spans.every((o) => b.to < o.from || b.from > o.to))
      if (r < 0) r = rows.push({ spans: [], braces: [], depth: box ? H : BRACE, box }) - 1
      rows[r].spans.push(b)
      rows[r].braces.push(k)
      const label = boxOf(b.label, b.mode)
      if (label && !box) rows[r].depth = Math.max(rows[r].depth, BRACE + 5 + heightOf(label))
    }
    return rows.map(({ braces, depth, box }): Row => ({ braces, depth, box }))
  }
  const above = s.tapes.map((_, k) => rowsOf(k, 'above'))
  const below = s.tapes.map((_, k) => rowsOf(k, 'below'))
  const extent = (rows: Row[]) => rows.reduce((t, r) => t + (r.box ? 0 : BRACE_GAP) + r.depth, 0)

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

  // The tapes: each part's fill, each tape's outline, and the dividers between parts:
  // thick at the end of each group, thin inside one.
  const parts: DrawnPart[] = []
  const outlines: Rect[] = []
  const lines: Line[] = []
  s.tapes.forEach((t, k) => {
    const at = edges[k]
    const top = tops[k]
    t.parts.forEach((p, j) => {
      parts.push({ x: at[j], y: top, w: at[j + 1] - at[j], h: H, tape: k, part: j, shade: p.shade })
      const box = partBoxes[k][j]
      if (box) place(`part:${k}:${j}`, box, (at[j] + at[j + 1]) / 2, top + H / 2)
    })
    outlines.push({ x: 0, y: top, w: at[at.length - 1], h: H })
    for (let j = 1; j < t.parts.length; j++) {
      const width = t.group > 1 ? (j % t.group ? THIN : THICK) : DIVIDER
      lines.push({ x1: at[j], y1: top, x2: at[j], y2: top + H, width })
    }
  })

  // The braces over and under each tape: a box shares its edge with the tape (or the
  // row of boxes before it), a curly brace keeps a little gap.
  const braces: string[] = []
  const boxes: DrawnBox[] = []
  // Where a curly brace and its label can be clicked, to change it.
  const hits: (Rect & { brace: number })[] = []
  const tips: Vec[] = []
  const brace = (k: number, side: 'above' | 'below', rows: Row[]) => {
    const dir = side === 'above' ? -1 : 1
    let edge = side === 'above' ? tops[k] : tops[k] + H
    for (const row of rows) {
      if (!row.box) edge += dir * BRACE_GAP
      for (const i of row.braces) {
        const b = s.braces[i]
        const [x1, x2] = [edges[k][b.from], edges[k][b.to + 1]]
        const label = boxOf(b.label, b.mode)
        if (row.box) {
          boxes.push({ x: x1, y: Math.min(edge, edge + dir * H), w: x2 - x1, h: H, brace: i, shade: b.shade })
          if (label) place(`brace:${i}`, label, (x1 + x2) / 2, edge + (dir * H) / 2)
          continue
        }
        braces.push(bracePath([x1, edge], [x2, edge], [0, dir], BRACE))
        tips.push([x1, edge], [x2, edge])
        const w = Math.max(x2 - x1, label?.w ?? 0)
        hits.push({ x: (x1 + x2 - w) / 2, y: Math.min(edge, edge + dir * row.depth), w, h: row.depth, brace: i })
        if (label) place(`brace:${i}`, label, (x1 + x2) / 2, edge + dir * (BRACE + 5 + heightOf(label) / 2))
      }
      edge += dir * row.depth
    }
  }
  s.tapes.forEach((_, k) => {
    brace(k, 'above', above[k])
    brace(k, 'below', below[k])
  })

  // Braces across tapes, down the right side, each just past the tapes it covers: boxes
  // first, right against them, then curly braces a little out. Each one clears anything
  // already drawn beside it (a longer tape in its range, a brace label over or under a
  // tape that reaches past the end, another brace down the side), so it never cuts through.
  const sideBraces = s.braces.map((b, k) => ({ b, k })).filter(({ b }) => b.side === 'right')
  sideBraces.sort((p, q) => Number(p.b.style !== 'box') - Number(q.b.style !== 'box') || p.b.to - p.b.from - (q.b.to - q.b.from) || p.b.from - q.b.from)
  // What's in the way, down the right: solid things (tapes and boxes) a box can sit right against, and ink to keep a gap from.
  type Block = { x: number; y1: number; y2: number; solid: boolean }
  const blocks: Block[] = s.tapes.map((_, k) => ({ x: edges[k][edges[k].length - 1], y1: tops[k], y2: tops[k] + H, solid: true }))
  for (const b of boxes) blocks.push({ x: b.x + b.w, y1: b.y, y2: b.y + b.h, solid: true })
  for (const l of labels) if (l.part.startsWith('brace:')) blocks.push({ x: l.x + l.box.w, y1: l.y - l.box.asc, y2: l.y + l.box.desc, solid: false })
  for (const b of blanks) blocks.push({ x: b.x2, y1: b.y - FS * 0.8, y2: b.y + 2, solid: false })
  const SIDE_GAP = 10
  const clearOf = (y1: number, y2: number, box: boolean) => {
    let x = 0
    for (const b of blocks) if (b.y1 < y2 - 0.5 && b.y2 > y1 + 0.5) x = Math.max(x, b.x + (box && b.solid ? 0 : SIDE_GAP))
    return x
  }
  for (const { b, k } of sideBraces) {
    const [y1, y2] = [tops[b.from], tops[b.to] + H]
    const label = boxOf(b.label, b.mode)
    if (b.style === 'box') {
      const x = clearOf(y1, y2, true)
      const w = Math.max(H, label ? label.w + 20 : 0)
      boxes.push({ x, y: y1, w, h: y2 - y1, brace: k, shade: b.shade })
      blocks.push({ x: x + w, y1, y2, solid: true })
      if (label) place(`brace:${k}`, label, x + w / 2, (y1 + y2) / 2)
      continue
    }
    const x = clearOf(y1, y2, false)
    braces.push(bracePath([x, y1], [x, y2], [1, 0], BRACE))
    tips.push([x, y1], [x, y2], [x + BRACE, (y1 + y2) / 2])
    hits.push({ x, y: y1, w: BRACE + (label ? 6 + label.w : 0), h: y2 - y1, brace: k })
    blocks.push({ x: x + BRACE, y1, y2, solid: false })
    if (label) {
      place(`brace:${k}`, label, x + BRACE + 6 + label.w / 2, (y1 + y2) / 2)
      blocks.push({ x: x + BRACE + 6 + label.w + 4, y1, y2, solid: false })
    }
  }
  for (const b of boxes) tips.push([b.x, b.y], [b.x + b.w, b.y + b.h])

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

  return { frame, parts, outlines, lines, braces, boxes, hits, labels, blanks, edges, tops, height: H, description: describe(s) }
}

/** The figure in words, for screen readers. */
function describe(s: Settings) {
  const said = (label: string, mode: LabelMode) => (mode === 'blank' ? 'a blank' : mode === 'text' && label.trim() ? label.trim() : 'empty')
  const tapes = s.tapes.map((t, k) => {
    const parts = t.parts.map((p) => {
      return `${said(p.label, p.mode)}${p.shade !== 'none' ? ` (shaded ${SHADES[p.shade].toLowerCase()})` : ''}`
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
    if (b.style === 'box') {
      const shade = b.shade !== 'none' ? `, shaded ${SHADES[b.shade].toLowerCase()}` : ''
      return `A box ${where}${shade}${what === 'empty' ? '' : what === 'a blank' ? ', left blank' : `${shade ? ',' : ''} labeled ${what}`}.`
    }
    return `A brace ${where}${what === 'empty' ? '' : what === 'a blank' ? ', left blank' : ` labeled ${what}`}.`
  })
  const caption = s.captionMode === 'text' && s.caption.trim() ? `Below: ${s.caption.trim()}.` : s.captionMode === 'blank' ? 'A blank line below.' : ''
  const count = s.tapes.length === 1 ? 'one tape' : `${s.tapes.length} tapes`
  return [`A tape diagram with ${count}.`, ...tapes, ...braces, caption].filter(Boolean).join(' ')
}
