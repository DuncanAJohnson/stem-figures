// The table beside a network: its adjacency matrix or adjacency list, worked
// out from the network as it is and laid out as plain numbers for
// BesideDrawing.svelte to draw. Vertices are in order of name.
//
// The matrix reads from row to column: a one-way edge is in its start's row
// only, a two-way one in both. With no weights a cell counts the edges, 0 for
// none and a loop as 1; with weights it has the weight, all of them when there
// are several, and ∞ for no edge (an edge with no weight yet is a "?"). A
// two-way network's matrix can have its repeated half shaded and left out.
// The list has a row for each vertex, with weights in brackets: "B (4), C (7)".
//
// Any cell but a heading or a shaded one can be blanked. A blanked cell keeps
// its size, so the table never gives the answer away or moves.

import { LABEL_SCALE, type LabelSize } from '$shared/labelSize'
import type { MathBox } from '$lib/shared/mathSvg.js'
import { BASE_FS, drawNetwork, EDGE, plainText, weightText, type Drawn } from './figure'
import { isLoop, listKey, matrixKey, nameOf, type Edge, type Network, type Vertex } from './network'

const HEAD_FILL = '#e9ebef'
const SHADE_FILL = '#b9bec8'
/** The space between the network and its table. */
const GAP = 40
/** A figure wider than this many times its height has its table under it instead. */
const WIDE = 2.6

/** What a cell says: names, words and weights in turn. */
type Piece = string | { weight: string }

export interface Cell {
  x: number
  y: number
  w: number
  h: number
  fill?: string
  heading?: boolean
  /** its text, piece by piece, from its left end on its baseline; none when blanked or shaded */
  parts: { box: MathBox; x: number; y: number }[]
  /** the key it's blanked by; none when it can't be */
  key?: string
  /** what a screen reader calls it */
  name?: string
  blank?: boolean
}
export interface Beside { w: number; h: number; cells: Cell[] }

const inOrder = (n: Network): Vertex[] =>
  [...n.vertices].sort((a, b) => Number(!a.name.trim()) - Number(!b.name.trim()) || a.name.trim().localeCompare(b.name.trim(), 'en', { numeric: true }))

export const isWeighted = (n: Network) => n.edges.some((e) => e.weight.trim())
/** Whether every edge between two vertices runs both ways, so the matrix repeats itself. */
export const isTwoWay = (n: Network) => n.edges.every((e) => isLoop(e) || e.direction === 'both')

/** The edges that lead from one vertex to another (a vertex's loops, from itself to itself). */
const leading = (n: Network, from: string, to: string): Edge[] =>
  n.edges.filter((e) => (e.a === from && e.b === to && (e.direction !== 'back' || isLoop(e))) || (e.a === to && e.b === from && !isLoop(e) && e.direction !== 'forward'))

/** Pieces with a comma between each. */
const listed = (items: Piece[][]): Piece[] => items.flatMap((x, i) => (i ? [', ', ...x] : x))
const weightsOf = (edges: Edge[]): Piece[] => listed(edges.map((e) => [e.weight.trim() ? { weight: e.weight.trim() } : '?']))

function matrixEntry(n: Network, from: string, to: string): Piece[] {
  const es = leading(n, from, to)
  if (!isWeighted(n)) return [String(es.length)]
  return es.length ? weightsOf(es) : ['∞']
}

/** Where a vertex leads, in order: each neighbor with its weights in brackets, or once for each edge when there are none. */
function listEntry(n: Network, from: string): Piece[] {
  const items = inOrder(n).flatMap((v): Piece[][] => {
    const es = leading(n, from, v.id)
    if (!es.length) return []
    return isWeighted(n) ? [[nameOf(n, v.id), ' (', ...weightsOf(es), ')']] : es.map(() => [nameOf(n, v.id)])
  })
  return items.length ? listed(items) : ['–']
}

interface Entry { text: Piece[]; key?: string; name?: string; heading?: boolean; fill?: string; left?: boolean; none?: boolean }

function rowsOf(n: Network): Entry[][] {
  const vs = inOrder(n)
  const head = (name: string): Entry => ({ text: [name], heading: true, fill: HEAD_FILL })
  if (n.beside === 'list') {
    return [
      [head('Vertex'), head('Adjacent')],
      ...vs.map((v): Entry[] => [
        { text: [nameOf(n, v.id)], key: listKey(v.id, 'name'), name: `Row ${nameOf(n, v.id)}, vertex` },
        { text: listEntry(n, v.id), key: listKey(v.id, 'adjacent'), name: `Row ${nameOf(n, v.id)}, adjacent`, left: true },
      ]),
    ]
  }
  const shading = n.shade && isTwoWay(n)
  // The diagonal says something only when there are loops.
  const loops = n.edges.some(isLoop)
  return [
    [{ text: [], none: true }, ...vs.map((v) => head(nameOf(n, v.id)))],
    ...vs.map((r, i) => [
      head(nameOf(n, r.id)),
      ...vs.map((c, j): Entry =>
        shading && (j < i || (j === i && !loops))
          ? { text: [], fill: SHADE_FILL }
          : { text: matrixEntry(n, r.id, c.id), key: matrixKey(r.id, c.id), name: `Row ${nameOf(n, r.id)}, column ${nameOf(n, c.id)}` }),
    ]),
  ]
}

/** What each row of the table says, as text, for a check or a screen reader. */
export const besideText = (n: Network): string[][] =>
  rowsOf(n).map((row) => row.map((c) => c.text.map((p) => (typeof p === 'string' ? p : p.weight)).join('')))

/** Space as wide as a piece's own: plainText trims, so ", " and " (" keep their room here. */
const room = (piece: string, fs: number) => ({ before: piece.startsWith(' ') ? 0.25 * fs : 0, after: piece.endsWith(' ') ? 0.25 * fs : 0 })

/** The table, laid out from its top left corner; null when there's none to draw. */
export function layoutBeside(n: Network, labelSize: LabelSize): Beside | null {
  if (!n.beside || !n.vertices.length) return null
  const fs = BASE_FS * LABEL_SCALE[labelSize]
  const pad = fs * 0.5
  const blanks = new Set(n.blanks)
  const rows = rowsOf(n).map((row) =>
    row.map((entry) => {
      const parts: Cell['parts'] = []
      let w = 0
      let asc = 0
      let desc = 0
      for (const piece of entry.text) {
        const box = typeof piece === 'string' ? plainText(piece, fs) : weightText(n, piece.weight, fs)
        if (!box) continue
        const space = typeof piece === 'string' ? room(piece, fs) : { before: 0, after: 0 }
        parts.push({ box, x: w + space.before, y: 0 })
        w += space.before + box.w + space.after
        asc = Math.max(asc, box.asc)
        desc = Math.max(desc, box.desc)
      }
      return { entry, parts, w, asc, desc }
    }),
  )
  const count = rows[0].length
  const widths = Array.from({ length: count }, (_, j) => Math.ceil(Math.max(1.8 * fs, ...rows.map((r) => r[j].w * (r[j].entry.heading ? 1.08 : 1) + 2 * pad))))
  // A matrix's columns are all as wide as its widest.
  if (n.beside === 'matrix') widths.fill(Math.max(...widths.slice(1)), 1)
  const cells: Cell[] = []
  let y = 0
  for (const row of rows) {
    const h = Math.ceil(Math.max(1.65 * fs, ...row.map((c) => c.asc + c.desc + 0.5 * fs)))
    let x = 0
    for (const [j, { entry, parts, w, asc, desc }] of row.entries()) {
      const blank = !!entry.key && blanks.has(entry.key)
      const left = x + (entry.left ? pad : (widths[j] - w * (entry.heading ? 1.04 : 1)) / 2)
      // Plain text is centered by its capitals and digits, anything taller by all of it.
      const base = y + h / 2 + (asc > 0.7 * fs ? (asc - desc) / 2 : asc / 2)
      if (!entry.none) {
        cells.push({
          x, y, w: widths[j], h, fill: entry.fill, heading: entry.heading, key: entry.key, name: entry.name, blank,
          parts: blank ? [] : parts.map((p) => ({ box: p.box, x: left + p.x, y: base })),
        })
      }
      x += widths[j]
    }
    y += h
  }
  return { w: widths.reduce((a, b) => a + b, 0), h: y, cells }
}

export interface Figure {
  drawn: Drawn
  /** the table and where its top left corner goes, beside the network or under it */
  beside: { table: Beside; x: number; y: number; under: boolean } | null
  /** the box round it all, as it's copied and downloaded; null when there's nothing */
  crop: Drawn['crop']
}

/** The whole figure as it prints: the network, and its table at the side, or under a wide network. */
export function drawFigure(n: Network, labelSize: LabelSize): Figure {
  const drawn = drawNetwork(n, labelSize)
  const table = layoutBeside(n, labelSize)
  const c = drawn.crop
  if (!c || !table) return { drawn, beside: null, crop: c }
  // The network's crop has its white space round it already; the table brings its own.
  const under = c.w + GAP + table.w > WIDE * Math.max(c.h, table.h)
  const w = under ? Math.max(c.w, table.w + 2 * EDGE) : c.w + GAP + table.w + EDGE
  const h = under ? c.h + GAP / 2 + table.h + EDGE : Math.max(c.h, table.h + 2 * EDGE)
  const x = Math.floor(under ? c.x - (w - c.w) / 2 : c.x)
  const y = Math.floor(under ? c.y : c.y - (h - c.h) / 2)
  return {
    drawn,
    beside: under
      ? { table, x: x + (w - table.w) / 2, y: c.y + c.h + GAP / 2, under }
      : { table, x: c.x + c.w + GAP, y: y + (h - table.h) / 2, under },
    crop: { x, y, w: Math.ceil(w) + 1, h: Math.ceil(h) + 1 },
  }
}
