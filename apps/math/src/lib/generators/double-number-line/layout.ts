// Lays out a double number line as plain numbers for DoubleNumberLine.svelte
// to draw: two or three lines one above the other, each with its label on the
// left, ticks at the same places on every line, and at each tick its number,
// a blank box, a ? or nothing. The first line's numbers sit above it and the
// others' below theirs, so the room between the first two lines is clear for
// the dashed line linking a marked pair.
//
// The lines are LINE units long, like the Number Line's. When a line's numbers
// are too wide to sit side by side (20 parts of $1,250s), they are staggered on
// two rows, every other one a row further out, so they keep their size on the
// page; only if that still isn't enough do the lines grow longer (and the SVG,
// which scales to fit wherever it's shown, gets smaller).

import { textWidth } from '$shared/graph/labels'
import { LABEL_SCALE } from '$shared/labelSize'
import type { Label } from '$shared/graph/numbering'
import { readLines, valueLabel, valueText, lineName, type Settings, type Show } from './settings.js'

export const LINE = 600
const BASE_FS = 16 // numbers, at medium labels
const PAD = 16
const EXT = 22 // how far a line runs past its end tick, to its end cap
const TICK = 9 // half height of a tick
const GAP = 6 // from a tick to its number
const NUMBER_GAP = 10 // the least room between two numbers side by side
const LABEL_GAP = 14 // from a line's label to the line
const BETWEEN = 34 // the room between one line and the next, at medium labels
const RING_PAD = 5 // around a ringed pair
const LABEL_WRAP = 9 // a line's name wraps past this many font sizes wide
const STAGGER_GAP = 4 // between a staggered line's two rows of numbers
const STRETCH = 1.35 // numbers this much too wide for LINE stretch it rather than stagger

/** Words in rows no wider than max, a word too long for a row on a row of its own. */
export function wrap(text: string, max: number, width: (t: string) => number): string[] {
  const rows: string[] = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = rows.at(-1)
    if (last !== undefined && width(`${last} ${word}`) <= max) rows[rows.length - 1] = `${last} ${word}`
    else rows.push(word)
  }
  return rows
}

/** What goes at one tick on one line, where it is and how big. */
export type Cell = {
  line: number
  tick: number
  show: Show
  x: number
  /** the top and bottom of the room the cell takes up, by its line (its own row on a staggered line) */
  top: number
  bottom: number
  /** what's written: a number, a ? or an answer; null for a box left empty or nothing */
  label: Label | null
  answer: boolean
  /** a blank box, centered on the cell */
  box: { x: number; y: number; w: number; h: number } | null
}

/** A number on the figure: on one line of text, or a stacked fraction; an answer is drawn in the answer key's ink. */
type DrawnNumber =
  | { x: number; text: string; y: number; answer: boolean; sign?: undefined; num?: undefined; den?: undefined }
  | { x: number; sign: string; num: string; den: string; numY: number; barY: number; denY: number; answer: boolean; text?: undefined; y?: undefined }

/** A double number line laid out for DoubleNumberLine.svelte to draw. */
export type DoubleLayout = ReturnType<typeof buildDouble>

export function buildDouble(s: Settings) {
  const scale = LABEL_SCALE[s.labelSize]
  const FS = BASE_FS * scale
  const UNIT_FS = FS * 0.85
  const { lines } = readLines(s)
  const n = s.intervals

  // How wide a number is, stacked fractions by their longer part.
  const labelWidth = (l: Label) => (l.text !== undefined ? textWidth(l.text, FS) : textWidth(l.num.length > l.den.length ? l.num : l.den, FS) + (l.sign ? FS * 0.6 : 0) + 2)
  const stacked = (l: Label) => l.text === undefined
  const labels = lines.map((l) => l.values.map((v) => valueLabel(v, l.format, l.numbering)))

  // Every blank box on the figure is the same size, big enough for the widest answer.
  const boxed = lines.flatMap((l, i) => l.shows.flatMap((show, k) => (show === 'b' ? [labels[i][k]] : [])))
  const boxW = Math.max(FS * 2.6, ...boxed.map((l) => labelWidth(l) + FS * 0.9))
  const boxH = boxed.some(stacked) ? FS * 2.6 : FS * 1.6

  // What each cell holds, and its size.
  const cells0 = lines.flatMap((l, i) =>
    l.shows.map((show, k) => {
      const value = labels[i][k]
      const label: Label | null = show === 'n' ? value : show === 'q' ? (s.answers ? value : { text: '?' }) : show === 'b' && s.answers ? value : null
      const w = show === 'b' ? boxW : label ? labelWidth(label) : 0
      const h = show === 'b' ? boxH : label ? (stacked(label) ? FS * 2.3 : FS) : 0
      return { line: i, tick: k, show, label, answer: s.answers && (show === 'b' || show === 'q'), w, h }
    }),
  )

  // The lines are long enough for their widest numbers to sit side by side,
  // or, when that's much longer than LINE, staggered on two rows.
  const widestOn = lines.map((_, i) => Math.max(0, ...cells0.filter((c) => c.line === i).map((c) => c.w)))
  const sideBySide = n * (Math.max(0, ...widestOn) + NUMBER_GAP)
  const length = sideBySide <= LINE * STRETCH ? Math.max(LINE, sideBySide) : Math.max(LINE, sideBySide / 2)
  const spacing = length / n
  const staggered = widestOn.map((w) => n > 1 && w + NUMBER_GAP > spacing + 1e-9)
  // On a staggered line the odd ticks' numbers sit a row further from the line.
  const far = (line: number, tick: number) => staggered[line] && tick % 2 === 1

  // Each row of numbers is as tall as its tallest cell; a staggered line has two.
  const subH = lines.map((_, i) => Math.max(0, ...cells0.filter((c) => c.line === i).map((c) => c.h)))
  const rowH = subH.map((h, i) => (staggered[i] && h ? 2 * h + STAGGER_GAP : h))

  // Labels on the left: "flour (cups)" is written as flour over (cups), and a
  // long name wraps onto more rows so it doesn't push the lines off the page.
  const names = s.lines.map((l) => {
    const t = l.label.trim()
    const m = /^(.*\S)\s+(\(.*\))$/.exec(t)
    const [name, unit] = m ? [m[1], m[2]] : [t, '']
    return { rows: wrap(name, FS * LABEL_WRAP, (w) => textWidth(w, FS)), unit }
  })
  const labelW = Math.max(0, ...names.map((l) => Math.max(...l.rows.map((r) => textWidth(r, FS)), textWidth(l.unit, UNIT_FS) * 0.92)))
  const labelRight = labelW ? PAD + labelW + LABEL_GAP : PAD
  // How tall each label is, centered on its line.
  const ROW = FS * 1.15
  const UNIT_ROW = UNIT_FS * 1.15
  const labelH = names.map((l) => l.rows.length * ROW + (l.unit ? UNIT_ROW : 0))

  const extL = s.startCap === 'none' ? 0 : EXT
  const extR = s.endCap === 'none' ? 0 : EXT
  // Half the width of a column's numbers, or of its ring if it has one, so a
  // ring at either end stays clear of the labels and the edge.
  const ringWidth = (ws: number[]) => Math.max(FS * 1.6, ...ws) + 2 * RING_PAD + 4
  const ringed = (k: number) => s.markStyle === 'ring' && s.marked.includes(k)
  const halfAt = (k: number) => {
    const ws = cells0.filter((c) => c.tick === k).map((c) => c.w)
    return ringed(k) ? ringWidth(ws) / 2 : Math.max(0, ...ws) / 2
  }
  const firstHalf = halfAt(0)
  const lastHalf = halfAt(n)
  const L = labelRight + Math.max(extL, firstHalf - (labelW ? LABEL_GAP - GAP : 0))
  const width = L + length + Math.max(extR, lastHalf) + PAD
  const x = (k: number) => L + k * spacing

  // Down the figure, one line at a time.
  const axisY: number[] = []
  let y = PAD
  lines.forEach((_, i) => {
    const above = i === 0 && rowH[0] ? rowH[0] + GAP : 0
    // The label is centered on its line, so it needs room above the first line too.
    axisY.push(Math.max(y + above + TICK, y + labelH[i] / 2 + 1))
    const below = i === 0 ? TICK : TICK + (rowH[i] ? GAP + rowH[i] : 0)
    y = axisY[i] + Math.max(below, labelH[i] / 2 + 1)
    if (i < lines.length - 1) y += BETWEEN * scale
  })
  const height = y + PAD

  // Where each cell sits: the first line's above it, the others' below, each
  // in the middle of its row, a staggered line's odd ticks a row further out.
  const cells: Cell[] = cells0.map((c) => {
    const h = subH[c.line]
    const out = far(c.line, c.tick) ? h + STAGGER_GAP : 0
    const top = c.line === 0 ? axisY[0] - TICK - GAP - h - out : axisY[c.line] + TICK + GAP + out
    const bottom = top + h
    const mid = (top + bottom) / 2
    return {
      line: c.line,
      tick: c.tick,
      show: c.show,
      x: x(c.tick),
      top,
      bottom,
      label: c.label,
      answer: c.answer,
      box: c.show === 'b' ? { x: x(c.tick) - boxW / 2, y: mid - boxH / 2, w: boxW, h: boxH } : null,
    }
  })

  // Numbers: one line of text, or a stacked fraction, in the middle of the cell's height.
  const numbers = cells.flatMap((c): DrawnNumber[] => {
    if (!c.label) return []
    const h = stacked(c.label) ? FS * 2.3 : FS
    const top = (c.top + c.bottom - h) / 2
    const ink = c.answer
    return [
      c.label.text !== undefined
        ? { x: c.x, text: c.label.text, y: top + FS * 0.85, answer: ink }
        : { x: c.x, sign: c.label.sign, num: c.label.num, den: c.label.den, numY: top + FS * 0.85, barY: top + FS * 1.1, denY: top + FS * 2.05, answer: ink },
    ]
  })

  // The marked pairs: a dashed line down between each two lines, stopping
  // short of the numbers, or a ring around the whole column.
  const marks = s.marked.filter((k) => k <= n).map((k) => {
    const column = cells.filter((c) => c.tick === k)
    const extent = (c: Cell) => (c.box || c.label ? { top: c.box?.y ?? c.top, bottom: c.box ? c.box.y + c.box.h : c.bottom } : null)
    if (s.markStyle === 'ring') {
      const top = Math.min(axisY[0] - TICK, ...column.flatMap((c) => extent(c)?.top ?? []))
      const bottom = Math.max(axisY.at(-1)! + TICK, ...column.flatMap((c) => extent(c)?.bottom ?? []))
      const w = ringWidth(column.map((c) => (c.box ? c.box.w : c.label ? labelWidth(c.label) : 0)))
      const h = bottom - top + 2 * RING_PAD
      return { ring: { x: x(k) - w / 2, y: top - RING_PAD, w, h, r: Math.min(w / 2, 18 * scale) }, dashes: [] }
    }
    const dashes = lines.slice(1).map((_, j) => {
      const upper = column[j]
      const e = j > 0 ? extent(upper) : null
      return { x: x(k), y1: (e ? e.bottom : axisY[j] + TICK) + 4, y2: axisY[j + 1] - TICK - 4 }
    }).filter((d) => d.y2 > d.y1)
    return { ring: null, dashes }
  })

  // Labels, right-aligned beside their lines.
  const lineLabels = names.flatMap((l, i) => {
    if (!l.rows.length && !l.unit) return []
    const top = axisY[i] - labelH[i] / 2
    return [{
      x: labelRight - LABEL_GAP,
      rows: l.rows.map((text, r) => ({ text, y: top + (r + 0.5) * ROW + FS * 0.36 })),
      unit: l.unit,
      unitY: top + l.rows.length * ROW + UNIT_ROW / 2 + UNIT_FS * 0.36,
    }]
  })

  // Where the teacher clicks a tick's number to change what it shows: its
  // place in its line's row, at least a number high even when the row is empty.
  const hits = cells.map((c) => {
    const room = staggered[c.line] ? 2 * spacing : spacing
    const w = Math.min(room - 4, Math.max(FS * 2.2, c.box?.w ?? 0, c.label ? labelWidth(c.label) + 8 : 0))
    const h = Math.max(FS * 1.2, c.bottom - c.top + 6)
    const y = c.line === 0 ? c.bottom + 3 - h : c.top - 3
    return { line: c.line, tick: c.tick, x: c.x - w / 2, y, w, h }
  })

  // What the figure shows, in words, for screen readers.
  const said = (i: number) => {
    const l = lines[i]
    const each = l.shows.map((show, k) => (show === 'n' || s.answers ? valueText(l.values[k], l.format, l.numbering) : show === 'b' ? 'blank' : show === 'q' ? '?' : '–'))
    return `${lineName(s, i)}: ${each.join(', ')}`
  }
  const description = `A double number line split into ${n} equal ${n === 1 ? 'part' : 'parts'}, with ${lines.length} lines. ${lines.map((_, i) => said(i)).join('; ')}.`

  return {
    width,
    height,
    fs: FS,
    unitFs: UNIT_FS,
    axes: axisY.map((y) => ({ x1: L - extL, x2: L + length + extR, y })),
    ticks: axisY.flatMap((y) => Array.from({ length: n + 1 }, (_, k) => ({ x: x(k), y1: y - TICK, y2: y + TICK }))),
    cells,
    numbers,
    boxes: cells.flatMap((c) => (c.box ? [c.box] : [])),
    marks,
    labels: lineLabels,
    hits,
    description,
  }
}
