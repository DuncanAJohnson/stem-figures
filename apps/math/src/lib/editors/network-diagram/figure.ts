// Lays a network out as plain numbers for NetworkDrawing.svelte to draw: each
// edge as a path (thick when highlighted, dashed or solid), an arrowhead at
// the end of each one-way edge with its tip touching the dot it points to, a
// dot at each vertex, and every name and weight placed in clear space.
//
// An edge is straight, unless two vertices are joined by several edges: then
// they bow apart as gentle arcs, symmetric about the straight line (the middle
// one straight when there's an odd number). A loop is a small round loop off
// its vertex, pointing into the widest gap between the vertex's other edges;
// several loops at a vertex spread over its gaps, sharing a wide one evenly,
// and a loop in a tight gap is drawn narrower so it keeps off its neighbors.
//
// Labels are placed one at a time, each trying a few spots and taking the
// first that is clear of everything already drawn:
//   - a vertex's name goes round the vertex, in the widest gap between its
//     edges and loops (above it when it has none), with a little room
//     between it and any line, stepping further out when a busy vertex
//     leaves no such room beside its dot;
//   - an edge's weight goes beside the edge, just clear of the line, at its
//     middle if that's clear, else a little along it, on the outside of an
//     arc, or for a straight edge the side away from the middle of the
//     network, when both are clear;
//   - a loop's weight goes just beyond the loop.
// Names go first, so weights make room for them.

import { LABEL_SCALE, type LabelSize } from '$shared/labelSize'
import { layoutMath, type MathBox } from '$lib/shared/mathSvg.js'
import { add, dot, len, mul, perp, reach, sub, unit, type Vec } from '$lib/shapes/vec.js'
import { BOARD, type Edge, type Network } from './network'

/** Every label's font size at medium labels. */
export const BASE_FS = 20
export const DOT_R = 5
export const LINE_W = 2
/** A highlighted edge's width. */
export const BOLD_W = 5
export const DASH = '10 7'
const HEAD_LEN = 14
const HEAD_HALF = 6
/** How far apart the arcs of several edges joining the same two vertices bow, at their middles. */
export const ARC_GAP = 40
/** A loop's size: how far its control points reach, and how wide it opens. */
const LOOP_REACH = 80
const LOOP_OPEN = (50 * Math.PI) / 180
/** How narrow a loop may get to fit between a busy vertex's edges, and the room it keeps from them. */
const LOOP_OPEN_MIN = (25 * Math.PI) / 180
const LOOP_MARGIN = (10 * Math.PI) / 180
/** White space round the figure when it's copied or downloaded. */
const EDGE = 8

export type Rect = { x0: number; y0: number; x1: number; y1: number }
export interface DrawnEdge {
  id: string
  /** the path as drawn, stopping under its arrowhead when it has one */
  d: string
  /** the whole path, vertex to vertex, for picking and lighting it in the editor */
  whole: string
  /** points along the whole path, close enough together to treat as straight segments */
  pts: Vec[]
  width: number
  dashed: boolean
}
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

/** How far a point is from a rectangle (0 inside it). */
const pointToRect = (c: Vec, r: Rect) =>
  Math.hypot(c[0] - Math.max(r.x0, Math.min(c[0], r.x1)), c[1] - Math.max(r.y0, Math.min(c[1], r.y1)))
/** How far a point is from segment pq. */
function segmentToPoint(p: Vec, q: Vec, c: Vec): number {
  const d = sub(q, p)
  const l2 = dot(d, d)
  const t = l2 > 0 ? Math.max(0, Math.min(1, dot(sub(c, p), d) / l2)) : 0
  return len(sub(c, add(p, mul(d, t))))
}
/** How far segment pq is from a rectangle (0 when it touches it). */
export function segmentToRect(p: Vec, q: Vec, r: Rect): number {
  if (segmentHitsRect(p, q, r)) return 0
  const corners: Vec[] = [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]]
  return Math.min(pointToRect(p, r), pointToRect(q, r), ...corners.map((c) => segmentToPoint(p, q, c)))
}

/** A label's box centered on c. */
function rectAt(box: MathBox, c: Vec): Rect {
  const h = box.asc + box.desc
  return { x0: c[0] - box.w / 2, y0: c[1] - h / 2, x1: c[0] + box.w / 2, y1: c[1] + h / 2 }
}

// ----- Curves: a straight line (2 points), a quadratic (3) or a cubic (4), as Bézier control points

type Curve = Vec[]

/** The point at t along a curve (de Casteljau). */
function pointAt(c: Curve, t: number): Vec {
  let ps = c
  while (ps.length > 1) ps = ps.slice(1).map((q, i) => add(mul(ps[i], 1 - t), mul(q, t)))
  return ps[0]
}

/** The part of a curve from its start to t. */
function upTo(c: Curve, t: number): Curve {
  const out: Vec[] = [c[0]]
  let ps = c
  while (ps.length > 1) {
    ps = ps.slice(1).map((q, i) => add(mul(ps[i], 1 - t), mul(q, t)))
    out.push(ps[0])
  }
  return out
}

/** The direction a curve runs at t. */
function tangentAt(c: Curve, t: number): Vec {
  const h = 1e-3
  return unit(sub(pointAt(c, Math.min(1, t + h)), pointAt(c, Math.max(0, t - h))))
}

const f1 = (v: number) => v.toFixed(1)
function pathOf(c: Curve): string {
  const [p, ...rest] = c
  const cmd = rest.length === 1 ? 'L' : rest.length === 2 ? 'Q' : 'C'
  return `M${f1(p[0])},${f1(p[1])} ${cmd}${rest.map((q) => `${f1(q[0])},${f1(q[1])}`).join(' ')}`
}

/** The t, near the end of a curve, where it is r from its end point. */
function tAwayFromEnd(c: Curve, r: number): number {
  const end = c[c.length - 1]
  let [lo, hi] = [0, 1]
  // Walk back from the end to the first point at least r away, then narrow down.
  for (let k = 1; k <= 64; k++) {
    const t = 1 - k / 64
    if (len(sub(pointAt(c, t), end)) >= r) {
      lo = t
      hi = t + 1 / 64
      break
    }
  }
  for (let k = 0; k < 30; k++) {
    const t = (lo + hi) / 2
    if (len(sub(pointAt(c, t), end)) >= r) lo = t
    else hi = t
  }
  return lo
}

/** A direction turned by angle a (clockwise on the page, y being down). */
const turn = (d: Vec, a: number): Vec => [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)]
const angleBetween = (p: Vec, q: Vec) => Math.acos(Math.max(-1, Math.min(1, dot(p, q))))

// ----- Layout

export function drawNetwork(n: Network, labelSize: LabelSize): Drawn {
  const fs = BASE_FS * LABEL_SCALE[labelSize]
  const gap = fs * 0.25
  const at = new Map(n.vertices.map((v) => [v.id, [v.x, v.y] as Vec]))

  // Each edge's curve, from e.a to e.b. Edges joining the same two vertices
  // bow apart; loops wait until every other edge's ends are known.
  const curves = new Map<string, Curve>()
  /** Which way an arc bows (zero for a straight edge), to put its weight outside it. */
  const bows = new Map<string, Vec>()
  /** The directions edges leave each vertex in. */
  const leaving = new Map<string, Vec[]>(n.vertices.map((v) => [v.id, []]))
  const groups = new Map<string, Edge[]>()
  for (const e of n.edges) {
    if (e.a === e.b) continue
    const key = [e.a, e.b].sort().join(' ')
    groups.set(key, [...(groups.get(key) ?? []), e])
  }
  for (const [key, es] of groups) {
    const [lo, hi] = key.split(' ')
    const [p, q] = [at.get(lo)!, at.get(hi)!]
    const length = len(sub(q, p))
    const nrm = length > 0 ? perp(unit(sub(q, p))) : ([0, -1] as Vec)
    const spread = Math.min(ARC_GAP, (0.7 * length) / Math.max(1, es.length - 1))
    for (const [i, e] of es.entries()) {
      // How far this arc's middle sits off the straight line: the quadratic's control point is twice as far.
      const bow = (i - (es.length - 1) / 2) * spread
      const ctrl = add(mul(add(p, q), 0.5), mul(nrm, 2 * bow))
      const [a, b] = [at.get(e.a)!, at.get(e.b)!]
      const c: Curve = Math.abs(bow) < 0.01 ? [a, b] : [a, ctrl, b]
      curves.set(e.id, c)
      bows.set(e.id, mul(nrm, Math.sign(bow)))
      leaving.get(e.a)!.push(unit(sub(c[1], a)))
      leaving.get(e.b)!.push(unit(sub(c[c.length - 2], b)))
    }
  }
  /** Where each loop points, out from its vertex. */
  const loopDirs = new Map<string, Vec>()
  for (const v of n.vertices) {
    const loops = n.edges.filter((e) => e.a === v.id && e.b === v.id)
    if (!loops.length) continue
    const p = at.get(v.id)!
    // The gaps between its other edges, as a start angle and a width (clockwise on the page);
    // with no other edges, one gap all the way round, starting straight up.
    const angles = leaving.get(v.id)!.filter((d) => len(d) > 0).map((d) => Math.atan2(d[1], d[0])).sort((x, y) => x - y)
    const gaps = angles.length
      ? angles.map((t, i) => ({ start: t, width: i + 1 < angles.length ? angles[i + 1] - t : angles[0] + 2 * Math.PI - t, loops: 0 }))
      : [{ start: -Math.PI / 2, width: 2 * Math.PI, loops: 0 }]
    const around = !angles.length
    /** Where the k-th of c loops in a gap points. */
    const slot = (g: (typeof gaps)[number], k: number, c: number) =>
      g.start + (around ? (k * g.width) / c : ((k + 0.5) * g.width) / c)
    const dirAt = (t: number): Vec => [Math.cos(t), Math.sin(t)]
    const offBoard = (t: number) => {
      const far = add(p, mul(dirAt(t), LOOP_REACH * 0.8))
      return far[0] < 0 || far[1] < 0 || far[0] > BOARD.w || far[1] > BOARD.h
    }
    // Each loop in turn goes to the gap that leaves it the most room, sharing it evenly with any loops already there.
    for (let k = 0; k < loops.length; k++) {
      let best = gaps[0]
      let bestScore = -Infinity
      for (const g of gaps) {
        const c = g.loops + 1
        const off = Array.from({ length: c }, (_, i) => slot(g, i, c)).some(offBoard)
        const score = g.width / c - (off ? 0.5 : 0)
        if (score > bestScore + 1e-9) [best, bestScore] = [g, score]
      }
      best.loops++
    }
    let next = 0
    for (const g of gaps) {
      // Narrower when sharing a tight gap, so it keeps off the edges and loops beside it.
      const open = Math.max(LOOP_OPEN_MIN, Math.min(LOOP_OPEN, g.width / g.loops / 2 - LOOP_MARGIN))
      for (let i = 0; i < g.loops; i++) {
        const e = loops[next++]
        const d = dirAt(slot(g, i, g.loops))
        loopDirs.set(e.id, d)
        // Out on the left of d and back on its right, so 'forward' runs clockwise on the page.
        const [l, r] = [turn(d, -open), turn(d, open)]
        curves.set(e.id, e.direction === 'back'
          ? [p, add(p, mul(r, LOOP_REACH)), add(p, mul(l, LOOP_REACH)), p]
          : [p, add(p, mul(l, LOOP_REACH)), add(p, mul(r, LOOP_REACH)), p])
        leaving.get(v.id)!.push(l, r, d)
      }
    }
  }

  const edges: DrawnEdge[] = []
  const heads: Vec[][] = []
  /** Everything a label must keep clear of: lines (with half their width), dots, and labels placed so far. */
  const lines: { p: Vec; q: Vec; half: number }[] = []
  for (const e of n.edges) {
    const whole = curves.get(e.id)!
    const width = e.highlight ? BOLD_W : LINE_W
    const pts = whole.length === 2 ? whole : Array.from({ length: 25 }, (_, k) => pointAt(whole, k / 24))
    for (let k = 1; k < pts.length; k++) lines.push({ p: pts[k - 1], q: pts[k], half: width / 2 })
    // A one-way edge runs from its start to its arrowhead; a loop's curve already runs its way.
    const run = e.direction === 'back' && e.a !== e.b ? [...whole].reverse() : whole
    let shown = whole
    if (e.direction !== 'both' && (e.a === e.b || len(sub(run[run.length - 1], run[0])) > 2 * DOT_R + HEAD_LEN)) {
      const scale = e.highlight ? 1.3 : 1
      const tTip = tAwayFromEnd(run, DOT_R)
      const tBack = tAwayFromEnd(run, DOT_R + HEAD_LEN * scale)
      const [tip, back] = [pointAt(run, tTip), pointAt(run, tBack)]
      const nrm = perp(unit(sub(tip, back)))
      const head = [tip, add(back, mul(nrm, HEAD_HALF * scale)), sub(back, mul(nrm, HEAD_HALF * scale))]
      heads.push(head)
      head.forEach((p, i) => lines.push({ p, q: head[(i + 1) % 3], half: 0.5 }))
      // The line stops just inside the arrowhead's base, so it never pokes past the tip.
      shown = upTo(run, tBack + (tTip - tBack) * 0.15)
    }
    edges.push({ id: e.id, d: pathOf(shown), whole: pathOf(whole), pts, width, dashed: e.dashed })
  }
  /** Loops, as polygons: a label inside one would read as belonging to it. */
  const loopShapes = edges.filter((d) => n.edges.find((e) => e.id === d.id)!.a === n.edges.find((e) => e.id === d.id)!.b).map((d) => d.pts)
  const inside = (q: Vec, poly: Vec[]) => {
    let odd = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [a, b] = [poly[i], poly[j]]
      if (a[1] > q[1] !== b[1] > q[1] && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd
    }
    return odd
  }
  const placed: Rect[] = []
  const everything = { lines, dots: n.vertices.map((v): Vec => [v.x, v.y]) }
  /** How many things a label's box would cover; near lists only what's close, to save time. */
  const hits = (r: Rect, near: typeof everything = everything) => {
    let k = 0
    const mid: Vec = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]
    for (const poly of loopShapes) if (inside(mid, poly)) k++
    for (const l of near.lines) if (segmentHitsRect(l.p, l.q, grow(r, l.half + 1))) k++
    for (const v of near.dots) if (pointToRect(v, r) < DOT_R + 2) k++
    for (const p of placed) if (rectsMeet(grow(r, 1), p)) k++
    return k
  }

  const labels: DrawnLabel[] = []
  const keep = (key: string, of: DrawnLabel['of'], box: MathBox, c: Vec) => {
    const rect = rectAt(box, c)
    placed.push(rect)
    labels.push({ key, of, box, x: c[0] - box.w / 2, y: rect.y0 + box.asc, rect })
  }

  // Names, round their vertices: in clear space with a little room to spare,
  // as close to the dot as that allows, in the widest gap between its edges.
  const DIRS: Vec[] = Array.from({ length: 32 }, (_, k) => {
    const t = -Math.PI / 2 + (k * Math.PI) / 16
    return [Math.cos(t), Math.sin(t)]
  })
  /** How much room a name wants between it and any line or other dot. */
  const want = fs * 0.4
  for (const v of n.vertices) {
    const box = layoutMath(v.name.trim(), fs, { upright: true })
    if (!box) continue
    const p: Vec = [v.x, v.y]
    const out = leaving.get(v.id)!.filter((d) => len(d) > 0)
    // Only what's near this vertex can crowd its name.
    const near = LOOP_REACH + 3 * fs + box.w
    const close = (q: Vec) => Math.abs(q[0] - p[0]) < near && Math.abs(q[1] - p[1]) < near
    const nearLines = lines.filter((l) => close(l.p) || close(l.q) || segmentToPoint(l.p, l.q, p) < near)
    const otherDots = n.vertices.filter((u) => u.id !== v.id && close([u.x, u.y])).map((u): Vec => [u.x, u.y])
    const nearby = { lines: nearLines, dots: [p, ...otherDots] }
    /** The gap between a spot for the name and the nearest line or other dot (0 when touching). */
    const room = (r: Rect) => {
      let m = want
      for (const l of nearLines) m = Math.min(m, segmentToRect(l.p, l.q, r) - l.half)
      for (const u of otherDots) m = Math.min(m, pointToRect(u, r) - DOT_R)
      return Math.max(0, m)
    }
    let best: { c: Vec; cost: number; ok: boolean } | null = null
    // Right beside the dot when there's room; further out, step by step, when a busy vertex leaves none.
    for (const further of [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3]) {
      for (const [k, d] of DIRS.entries()) {
        const c = add(p, mul(d, DOT_R + gap + reach(box, d) + further * fs))
        const r = rectAt(box, c)
        // The smallest angle to any of its edges: the bigger, the clearer.
        const clear = out.length ? Math.min(...out.map((e) => angleBetween(d, e))) : Math.PI
        const [covers, crowded] = [hits(r, nearby), (want - room(r)) / want]
        const cost = covers * 1000 + crowded * 150 - clear * 20 + k * 0.02 + further * 40
        if (!best || cost < best.cost) best = { c, cost, ok: covers === 0 && crowded === 0 }
      }
      // A clear spot with room round it: no need to look further out.
      if (best!.ok) break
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
    const c0 = curves.get(e.id)!
    const half = (e.highlight ? BOLD_W : LINE_W) / 2
    let best: { c: Vec; cost: number } | null = null
    if (e.a === e.b) {
      // Just beyond the loop, straight out from the vertex if that's clear.
      const p = at.get(e.a)!
      const pts = edges.find((x) => x.id === e.id)!.pts
      for (const [k, off] of [0, -0.35, 0.35, -0.7, 0.7].entries()) {
        const d = turn(loopDirs.get(e.id)!, off)
        const out = Math.max(...pts.map((q) => dot(sub(q, p), d))) + half + gap + reach(box, d)
        const c = add(p, mul(d, out))
        const cost = hits(rectAt(box, c)) * 1000 + k
        if (!best || cost < best.cost) best = { c, cost }
      }
    } else {
      const bow = bows.get(e.id)!
      const away = len(bow) > 0 ? bow : sub(pointAt(c0, 0.5), middle)
      for (const t of [0.5, 0.4, 0.6, 0.3, 0.7]) {
        const nrm = perp(tangentAt(c0, t))
        const off = reach(box, nrm) + half + gap
        for (const side of [1, -1]) {
          const c = add(pointAt(c0, t), mul(nrm, side * off))
          const outward = dot(mul(nrm, side), away) >= 0
          const cost = hits(rectAt(box, c)) * 1000 + Math.abs(t - 0.5) * 10 + (outward ? 0 : 0.5)
          if (!best || cost < best.cost) best = { c, cost }
        }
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
    for (const e of edges) for (const [x, y] of e.pts) take({ x0: x - e.width / 2, y0: y - e.width / 2, x1: x + e.width / 2, y1: y + e.width / 2 })
    const x = Math.floor(box.x0 - EDGE)
    const y = Math.floor(box.y0 - EDGE)
    crop = { x, y, w: Math.ceil(box.x1 + EDGE) - x, h: Math.ceil(box.y1 + EDGE) - y }
  }

  return { edges, heads, dots: n.vertices.map((v) => ({ id: v.id, at: [v.x, v.y] as Vec })), labels, crop }
}
