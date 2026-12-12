// Lays a network out as plain numbers for NetworkDrawing.svelte to draw: each
// edge as a line (thick when highlighted, dashed or solid), an arrowhead in
// the middle of each one-way edge, a dot at each vertex, and every name and
// weight placed in clear space.
//
// Labels are placed one at a time, each trying a few spots and taking the
// first that is clear of everything already drawn:
//   - a vertex's name goes round the vertex, in the widest gap between its
//     edges (above it when it has none);
//   - an edge's weight goes beside the edge, just clear of the line (and of
//     its arrowhead), at its middle if that's clear, else a little along it,
//     on the side away from the middle of the network when both are clear.
// Names go first, so weights make room for them.

import { LABEL_SCALE, type LabelSize } from '$shared/labelSize'
import { layoutMath, type MathBox } from '$lib/shared/mathSvg.js'
import { add, dot, len, mul, perp, reach, sub, unit, type Vec } from '$lib/shapes/vec.js'
import type { Network } from './network'

/** Every label's font size at medium labels. */
export const BASE_FS = 20
export const DOT_R = 5
export const LINE_W = 2
/** A highlighted edge's width. */
export const BOLD_W = 5
export const DASH = '10 7'
const HEAD_LEN = 14
const HEAD_HALF = 6
/** White space round the figure when it's copied or downloaded. */
const EDGE = 8

export type Rect = { x0: number; y0: number; x1: number; y1: number }
export interface DrawnEdge { id: string; from: Vec; to: Vec; width: number; dashed: boolean }
export interface DrawnLabel {
  key: string
  /** what it names: a vertex or an edge, by id */
  of: { kind: 'vertex' | 'edge'; id: string }
  box: MathBox
  /** the label's left end, on its baseline */
  x: number
  y: number
  rect: Rect
}
export interface Drawn {
  edges: DrawnEdge[]
  /** arrowheads, as triangles */
  heads: Vec[][]
  dots: { id: string; at: Vec }[]
  labels: DrawnLabel[]
  /** the box round everything, with a little white space; null when there's nothing */
  crop: { x: number; y: number; w: number; h: number } | null
}

// ----- Collision tests

/** Whether segment pq crosses or lies in the rectangle (Liang–Barsky clipping). */
export function segmentHitsRect(p: Vec, q: Vec, r: Rect): boolean {
  const d = sub(q, p)
  let t0 = 0
  let t1 = 1
  const sides: [number, number][] = [
    [-d[0], p[0] - r.x0], [d[0], r.x1 - p[0]], [-d[1], p[1] - r.y0], [d[1], r.y1 - p[1]],
  ]
  for (const [pk, qk] of sides) {
    if (pk === 0) {
      if (qk < 0) return false
    } else {
      const t = qk / pk
      if (pk < 0) t0 = Math.max(t0, t)
      else t1 = Math.min(t1, t)
      if (t0 > t1) return false
    }
  }
  return true
}

const rectsMeet = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1
const grow = (r: Rect, by: number): Rect => ({ x0: r.x0 - by, y0: r.y0 - by, x1: r.x1 + by, y1: r.y1 + by })
const circleHitsRect = (c: Vec, radius: number, r: Rect) =>
  Math.hypot(c[0] - Math.max(r.x0, Math.min(c[0], r.x1)), c[1] - Math.max(r.y0, Math.min(c[1], r.y1))) < radius

/** A label's box centered on c. */
function rectAt(box: MathBox, c: Vec): Rect {
  const h = box.asc + box.desc
  return { x0: c[0] - box.w / 2, y0: c[1] - h / 2, x1: c[0] + box.w / 2, y1: c[1] + h / 2 }
}

/** The triangle of an arrowhead centered on `mid`, pointing along d. */
function headAt(mid: Vec, d: Vec, scale: number): Vec[] {
  const n = perp(d)
  const tip = add(mid, mul(d, (HEAD_LEN * scale) / 2))
  const back = sub(mid, mul(d, (HEAD_LEN * scale) / 2))
  return [tip, add(back, mul(n, HEAD_HALF * scale)), sub(back, mul(n, HEAD_HALF * scale))]
}

// ----- Layout

export function drawNetwork(n: Network, labelSize: LabelSize): Drawn {
  const fs = BASE_FS * LABEL_SCALE[labelSize]
  const gap = fs * 0.25
  const at = new Map(n.vertices.map((v) => [v.id, [v.x, v.y] as Vec]))

  const edges: DrawnEdge[] = []
  const heads: Vec[][] = []
  /** Everything a label must keep clear of: lines (with half their width), dots, and labels placed so far. */
  const lines: { p: Vec; q: Vec; half: number; edge: string | null }[] = []
  for (const e of n.edges) {
    const [a, b] = [at.get(e.a)!, at.get(e.b)!]
    const width = e.highlight ? BOLD_W : LINE_W
    edges.push({ id: e.id, from: a, to: b, width, dashed: e.dashed })
    lines.push({ p: a, q: b, half: width / 2, edge: e.id })
    if (e.direction !== 'both' && len(sub(b, a)) > 0) {
      const [from, to] = e.direction === 'forward' ? [a, b] : [b, a]
      const head = headAt(mul(add(a, b), 0.5), unit(sub(to, from)), e.highlight ? 1.3 : 1)
      heads.push(head)
      head.forEach((p, i) => lines.push({ p, q: head[(i + 1) % 3], half: 0.5, edge: null }))
    }
  }
  const placed: Rect[] = []
  const hits = (r: Rect, skipEdge: string | null = null) => {
    let k = 0
    for (const l of lines) if (l.edge === null || l.edge !== skipEdge) if (segmentHitsRect(l.p, l.q, grow(r, l.half + 1))) k++
    for (const v of n.vertices) if (circleHitsRect([v.x, v.y], DOT_R + 2, r)) k++
    for (const p of placed) if (rectsMeet(grow(r, 1), p)) k++
    return k
  }

  const labels: DrawnLabel[] = []
  const keep = (key: string, of: DrawnLabel['of'], box: MathBox, c: Vec) => {
    const rect = rectAt(box, c)
    placed.push(rect)
    labels.push({ key, of, box, x: c[0] - box.w / 2, y: rect.y0 + box.asc, rect })
  }

  // Names, round their vertices.
  const DIRS: Vec[] = Array.from({ length: 16 }, (_, k) => {
    const t = -Math.PI / 2 + (k * Math.PI) / 8
    return [Math.cos(t), Math.sin(t)]
  })
  for (const v of n.vertices) {
    const box = layoutMath(v.name.trim(), fs, { upright: true })
    if (!box) continue
    const p: Vec = [v.x, v.y]
    const out: Vec[] = n.edges
      .filter((e) => e.a === v.id || e.b === v.id)
      .map((e) => unit(sub(at.get(e.a === v.id ? e.b : e.a)!, p)))
      .filter((d) => len(d) > 0)
    let best: { c: Vec; cost: number } | null = null
    for (const [k, d] of DIRS.entries()) {
      const c = add(p, mul(d, DOT_R + gap + reach(box, d)))
      // The smallest angle to any of its edges: the bigger, the clearer.
      const clear = out.length ? Math.min(...out.map((e) => Math.acos(Math.max(-1, Math.min(1, dot(d, e)))))) : Math.PI
      const cost = hits(rectAt(box, c)) * 1000 - clear * 20 + k * 0.05
      if (!best || cost < best.cost) best = { c, cost }
    }
    keep(`v:${v.id}`, { kind: 'vertex', id: v.id }, box, best!.c)
  }

  // Weights, beside their edges.
  const middle: Vec = n.vertices.length
    ? mul(n.vertices.reduce<Vec>((s, v) => add(s, [v.x, v.y]), [0, 0]), 1 / n.vertices.length)
    : [0, 0]
  for (const e of n.edges) {
    const box = e.weight.trim() ? layoutMath(e.weight.trim(), fs) : null
    if (!box) continue
    const [a, b] = [at.get(e.a)!, at.get(e.b)!]
    const d = len(sub(b, a)) > 0 ? unit(sub(b, a)) : ([1, 0] as Vec)
    const nrm = perp(d)
    const half = e.direction !== 'both' ? HEAD_HALF * (e.highlight ? 1.3 : 1) : (e.highlight ? BOLD_W : LINE_W) / 2
    const off = reach(box, nrm) + half + gap
    const mid = mul(add(a, b), 0.5)
    let best: { c: Vec; cost: number } | null = null
    for (const t of [0.5, 0.4, 0.6, 0.3, 0.7]) {
      for (const side of [1, -1]) {
        const c = add(add(a, mul(sub(b, a), t)), mul(nrm, side * off))
        const outward = dot(mul(nrm, side), sub(mid, middle)) >= 0
        const cost = hits(rectAt(box, c), e.id) * 1000 + Math.abs(t - 0.5) * 10 + (outward ? 0 : 0.5)
        if (!best || cost < best.cost) best = { c, cost }
      }
    }
    keep(`e:${e.id}`, { kind: 'edge', id: e.id }, box, best!.c)
  }

  // The box round everything.
  let crop: Drawn['crop'] = null
  if (n.vertices.length) {
    const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
    const take = (r: Rect) => {
      box.x0 = Math.min(box.x0, r.x0)
      box.y0 = Math.min(box.y0, r.y0)
      box.x1 = Math.max(box.x1, r.x1)
      box.y1 = Math.max(box.y1, r.y1)
    }
    for (const v of n.vertices) take({ x0: v.x - DOT_R, y0: v.y - DOT_R, x1: v.x + DOT_R, y1: v.y + DOT_R })
    for (const l of labels) take(l.rect)
    for (const h of heads) for (const [x, y] of h) take({ x0: x - 1, y0: y - 1, x1: x + 1, y1: y + 1 })
    const x = Math.floor(box.x0 - EDGE)
    const y = Math.floor(box.y0 - EDGE)
    crop = { x, y, w: Math.ceil(box.x1 + EDGE) - x, h: Math.ceil(box.y1 + EDGE) - y }
  }

  return { edges, heads, dots: n.vertices.map((v) => ({ id: v.id, at: [v.x, v.y] as Vec })), labels, crop }
}
