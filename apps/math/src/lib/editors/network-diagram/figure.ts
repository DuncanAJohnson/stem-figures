// Lays a network out as plain numbers for NetworkDrawing.svelte to draw: each
// edge as a path (thick when highlighted, dashed or solid), an arrowhead at
// the end of each one-way edge with its tip touching the dot it points to, a
// dot at each vertex, and every name and weight placed in clear space.
//
// An edge is straight, unless two vertices are joined by several edges: then
// they bow apart as gentle arcs, symmetric about the straight line (the middle
// one straight when there's an odd number). When the vertices are too close to
// show an edge between them, or a one-way edge's arrowhead (which shrinks a
// little first), their edges arch over from one to the other instead, so a
// one-way edge always shows its direction. A loop is a small round loop off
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
//
// With circles, names go inside the circles instead, all of one size, and each
// edge, arrowhead and loop ends at the circle's edge. A start state's arrow
// comes in on a side with no edge, from the left when it can, and a loop goes
// above its circle when there's room. Weights are written as they were typed,
// upright, so they can be a state machine's labels ("0, 1" or "a | b").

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
/** The shortest an arrowhead gets between two close vertices, and how high an edge arches over them when even that won't fit. */
const HEAD_MIN = 10
const ARCH = 22
/** How far apart the arcs of several edges joining the same two vertices bow, at their middles. */
export const ARC_GAP = 40
/** A loop's size: how far its control points reach, and how wide it opens. */
const LOOP_REACH = 80
const LOOP_OPEN = (50 * Math.PI) / 180
/** How narrow a loop may get to fit between a busy vertex's edges, and the room it keeps from them. */
const LOOP_OPEN_MIN = (25 * Math.PI) / 180
const LOOP_MARGIN = (10 * Math.PI) / 180
/** A circle's outline, the space inside a double one, and the longest name (in text sizes) a circle grows for: longer names are written smaller. */
export const CIRCLE_W = 1.5
export const DOUBLE_GAP = 5
const LONGEST_NAME = 4.5
/** How long a start state's arrow is. */
const START_LEN = 42
/** White space round the figure when it's copied or downloaded. */
export const EDGE = 8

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
  /** with circles: the size they all are, the double ones, and the start states' arrows (their heads are with the others) */
  circles?: { r: number; double: Set<string>; starts: { id: string; d: string }[] }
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

// ----- Text as typed

/** Text on one line, upright and with its spaces, with "S_0" or "S₀" written with a subscript. */
export function plainText(text: string, fs: number): MathBox | null {
  if (!text.trim()) return null
  const box: MathBox = { w: 0, asc: 0, desc: 0, items: [] }
  for (const part of text.trim().split(/(_\d+|[₀-₉]+)/)) {
    if (!part) continue
    const sub = /^(_\d|[₀-₉])/.test(part)
    const shown = sub ? [...part.replace('_', '')].map((c) => (c >= '₀' ? String.fromCharCode(c.charCodeAt(0) - 0x2050) : c)).join('') : part
    // Nothing to read as math, and the text after it: layoutMath's plain text.
    const run = layoutMath('', sub ? fs * 0.7 : fs, { suffix: shown })
    if (!run) continue
    const down = sub ? fs * 0.18 : 0
    for (const it of run.items) if (it.kind === 'text') box.items.push({ ...it, x: it.x + box.w, y: it.y + down })
    // The widths don't know "|" and "∞", which are narrower and wider than their guess.
    box.w += run.w + ([...shown].filter((c) => c === '∞').length * 0.16 - [...shown].filter((c) => c === '|').length * 0.35) * fs
    box.asc = Math.max(box.asc, run.asc - down)
    box.desc = Math.max(box.desc, run.desc + down)
  }
  return box
}

/** An edge's weight: math, or with circles upright and, when it's a list of labels or has spaces, just as typed. */
export function weightText(n: Network, weight: string, fs: number): MathBox | null {
  const text = weight.trim()
  if (!text) return null
  // The math field never leaves a space round a "|", so with dots that's a label typed with circles.
  return (n.circles ? /[,|\s_₀-₉]/ : / \| /).test(text) ? plainText(text, fs) : layoutMath(text, fs, { upright: n.circles })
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

/** A curve between two circles of radius r, from the edge of one to the edge of the other (just a point when they overlap). */
function betweenCircles(c: Curve, r: number): Curve {
  const t1 = tAwayFromEnd(c, r)
  const t0 = 1 - tAwayFromEnd([...c].reverse(), r)
  if (t0 >= t1) return [pointAt(c, 0.5), pointAt(c, 0.5)]
  return upTo(upTo(c, t1).reverse(), 1 - t0 / t1).reverse()
}

/** How much of an edge shows between its two vertices, end to end; `inset` is how far a dot covers each end. */
const showing = (c: Curve, inset: number) => len(sub(c[c.length - 1], c[0])) - 2 * inset

/** A direction turned by angle a (clockwise on the page, y being down). */
const turn = (d: Vec, a: number): Vec => [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)]
const angleBetween = (p: Vec, q: Vec) => Math.acos(Math.max(-1, Math.min(1, dot(p, q))))

// ----- Layout

export function drawNetwork(n: Network, labelSize: LabelSize): Drawn {
  const fs = BASE_FS * LABEL_SCALE[labelSize]
  const gap = fs * 0.25
  const at = new Map(n.vertices.map((v) => [v.id, [v.x, v.y] as Vec]))
  // With circles, the names go inside: their size, and the circles', suit the longest.
  const names = new Map(n.circles ? n.vertices.map((v) => [v.id, plainText(v.name, fs)]) : [])
  const longest = Math.max(0, ...[...names.values()].map((b) => b?.w ?? 0))
  const nameScale = Math.min(1, (LONGEST_NAME * fs) / longest)
  /** How far a vertex reaches: its dot's or circle's radius. */
  const R = n.circles ? Math.round(Math.max(1.15 * fs, Math.hypot(longest * nameScale, 0.7 * fs) / 2 + 0.15 * fs + DOUBLE_GAP)) : DOT_R
  /** How far an arrowhead's tip is from the end of its edge's curve, which stops at a circle but runs under a dot to its middle. */
  const inset = n.circles ? 0 : DOT_R
  const loopReach = n.circles ? LOOP_REACH * 0.85 + 2.1 * R : LOOP_REACH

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
  /** Edges between two vertices that are too close, even one on top of the other: arches out of one and into the other, on each side in turn, each further out. */
  const arches = (lo: string, hi: string, es: Edge[]) => {
    const [p, q] = [at.get(lo)!, at.get(hi)!]
    const apart = len(sub(q, p))
    const along: Vec = apart > 0 ? unit(sub(q, p)) : [1, 0]
    /** The k-th arch out on one side, from lo to hi. */
    const arch = (out: Vec, k: number): Curve => {
      const lean = Math.min(0.8, 18 / R) * k
      // Its middle is three quarters as high as its control points.
      const high = (R + ARCH + k * ARC_GAP) / 0.75
      const wide = Math.max(0, Math.max(R, 24) - apart / 2) + lean * high
      return [p, add(p, sub(mul(out, high), mul(along, wide))), add(q, add(mul(out, high), mul(along, wide))), q]
    }
    // The first goes above (or left), unless another vertex or the board's edge is in the way there and not below.
    const nrm = perp(along)
    const up = nrm[1] < -0.01 || (Math.abs(nrm[1]) <= 0.01 && nrm[0] < 0) ? nrm : mul(nrm, -1)
    const inWay = (out: Vec) => {
      const c = arch(out, 0)
      const pts = Array.from({ length: 13 }, (_, k) => pointAt(c, k / 12))
      return n.vertices.filter((v) => v.id !== lo && v.id !== hi && pts.some((s) => len(sub(s, [v.x, v.y])) < R + 6)).length
        + (pts.some(([x, y]) => x < 0 || y < 0 || x > BOARD.w || y > BOARD.h) ? 0.5 : 0)
    }
    const first = inWay(mul(up, -1)) < inWay(up) ? mul(up, -1) : up
    return es.map((e, i) => {
      const bow = i % 2 ? mul(first, -1) : first
      const c = arch(bow, Math.floor(i / 2))
      return { e, c: e.a === lo ? c : [...c].reverse(), bow }
    })
  }
  for (const [key, es] of groups) {
    const [lo, hi] = key.split(' ')
    const [p, q] = [at.get(lo)!, at.get(hi)!]
    const length = len(sub(q, p))
    const nrm = length > 0 ? perp(unit(sub(q, p))) : ([0, -1] as Vec)
    const spread = Math.min(ARC_GAP, (0.7 * length) / Math.max(1, es.length - 1))
    let shapes = es.map((e, i) => {
      // How far this arc's middle sits off the straight line: the quadratic's control point is twice as far.
      const bow = (i - (es.length - 1) / 2) * spread
      const ctrl = add(mul(add(p, q), 0.5), mul(nrm, 2 * bow))
      const [a, b] = [at.get(e.a)!, at.get(e.b)!]
      const c: Curve = Math.abs(bow) < 0.01 ? [a, b] : [a, ctrl, b]
      return { e, c, bow: mul(nrm, Math.sign(bow)) }
    })
    // Too close for one of them to show: a one-way edge needs its arrowhead, at full size when a weight or another edge has to fit beside it.
    const need = (e: Edge) => (e.direction === 'both' ? 1 : es.length > 1 || e.weight.trim() ? HEAD_LEN : HEAD_MIN)
    if (shapes.some(({ e, c }) => showing(n.circles ? betweenCircles(c, R) : c, inset) < need(e))) shapes = arches(lo, hi, es)
    for (const { e, c, bow } of shapes) {
      const [a, b] = [c[0], c[c.length - 1]]
      curves.set(e.id, c)
      bows.set(e.id, bow)
      leaving.get(e.a)!.push(unit(sub(c[1], a)))
      leaving.get(e.b)!.push(unit(sub(c[c.length - 2], b)))
    }
  }
  // Start states' arrows, each on the side with the most room (the left, when that has enough), clear of the rest.
  const starts: { id: string; from: Vec; to: Vec }[] = []
  for (const v of n.circles ? n.vertices.filter((v) => v.start) : []) {
    const p = at.get(v.id)!
    const others = [...curves.values()].map((c) => Array.from({ length: 13 }, (_, k) => pointAt(c, k / 12)))
    let best: { d: Vec; cost: number } | null = null
    // From the left, then a little up or down from there, and so on round to the right.
    for (let k = 0; k < 24; k++) {
      const d = turn([-1, 0], (Math.ceil(k / 2) * (k % 2 ? 1 : -1) * Math.PI) / 12)
      const [near, far] = [add(p, mul(d, R + 3)), add(p, mul(d, R + START_LEN))]
      const clear = Math.min(Math.PI, ...leaving.get(v.id)!.filter((e) => len(e) > 0).map((e) => angleBetween(d, e)))
      const box = { x0: Math.min(near[0], far[0]) - 6, y0: Math.min(near[1], far[1]) - 6, x1: Math.max(near[0], far[0]) + 6, y1: Math.max(near[1], far[1]) + 6 }
      const crossed = others.filter((pts) => pts.some((q, i) => i > 0 && segmentHitsRect(pts[i - 1], q, box))).length
      const onOther = n.vertices.filter((u) => u.id !== v.id && segmentToPoint(near, far, [u.x, u.y]) < R + 6).length
      const off = far[0] < 0 || far[1] < 0 || far[0] > BOARD.w || far[1] > BOARD.h
      const cost = (crossed + onOther) * 10 + (off ? 5 : 0) + Math.max(0, Math.PI / 4 - clear) * 20 + k * 0.05
      if (!best || cost < best.cost - 1e-9) best = { d, cost }
    }
    starts.push({ id: v.id, from: add(p, mul(best!.d, R + START_LEN)), to: add(p, mul(best!.d, R)) })
    leaving.get(v.id)!.push(best!.d)
  }

  /** Where each loop points, out from its vertex. */
  const loopDirs = new Map<string, Vec>()
  for (const v of n.vertices) {
    const loops = n.edges.filter((e) => e.a === v.id && e.b === v.id)
    if (!loops.length) continue
    const p = at.get(v.id)!
    // The gaps between its other edges, as a start angle and a width (clockwise on the page);
    // with no other edges, one gap all the way round, starting straight up.
    const sides = leaving.get(v.id)!.filter((d) => len(d) > 0)
    const angles = sides.map((d) => Math.atan2(d[1], d[0])).sort((x, y) => x - y)
    const gaps = angles.length
      ? angles.map((t, i) => ({ start: t, width: i + 1 < angles.length ? angles[i + 1] - t : angles[0] + 2 * Math.PI - t, loops: 0 }))
      : [{ start: -Math.PI / 2, width: 2 * Math.PI, loops: 0 }]
    const around = !angles.length
    /** Where the k-th of c loops in a gap points. */
    const slot = (g: (typeof gaps)[number], k: number, c: number) =>
      g.start + (around ? (k * g.width) / c : ((k + 0.5) * g.width) / c)
    const dirAt = (t: number): Vec => [Math.cos(t), Math.sin(t)]
    const offBoard = (t: number) => {
      const far = add(p, mul(dirAt(t), loopReach * 0.8))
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
    // A circle's one loop goes straight up, or else down, when there's room there.
    const upright = n.circles && loops.length === 1
      ? [-Math.PI / 2, Math.PI / 2].find((t) => !offBoard(t) && sides.every((d) => angleBetween(d, dirAt(t)) > LOOP_OPEN + LOOP_MARGIN))
      : undefined
    if (upright !== undefined) gaps.splice(0, gaps.length, { start: upright - Math.PI, width: 2 * Math.PI, loops: 1 })
    let next = 0
    for (const g of gaps) {
      // Narrower when sharing a tight gap, so it keeps off the edges and loops beside it.
      const open = Math.max(LOOP_OPEN_MIN, Math.min(LOOP_OPEN, g.width / g.loops / 2 - LOOP_MARGIN))
      for (let i = 0; i < g.loops; i++) {
        const e = loops[next++]
        const d = dirAt(upright ?? slot(g, i, g.loops))
        loopDirs.set(e.id, d)
        // Out on the left of d and back on its right, so 'forward' runs clockwise on the page.
        const [l, r] = [turn(d, -open), turn(d, open)]
        curves.set(e.id, e.direction === 'back'
          ? [p, add(p, mul(r, loopReach)), add(p, mul(l, loopReach)), p]
          : [p, add(p, mul(l, loopReach)), add(p, mul(r, loopReach)), p])
        leaving.get(v.id)!.push(l, r, d)
      }
    }
  }

  // Edges stop at the circles' edges.
  if (n.circles) for (const [id, c] of curves) curves.set(id, betweenCircles(c, R))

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
    if (e.direction !== 'both') {
      // Smaller when there isn't room for all of it on a straight edge between two close vertices.
      const room = run.length === 2 ? showing(run, inset) : HEAD_LEN
      const scale = room < HEAD_LEN ? room / HEAD_LEN : e.highlight ? 1.3 : 1
      const tTip = tAwayFromEnd(run, inset)
      const tBack = tAwayFromEnd(run, inset + HEAD_LEN * scale)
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
  const startLines = starts.map(({ id, from, to }) => {
    const d = unit(sub(to, from))
    const back = sub(to, mul(d, HEAD_LEN))
    const side = mul(perp(d), HEAD_HALF)
    heads.push([to, add(back, side), sub(back, side)])
    lines.push({ p: from, q: to, half: HEAD_HALF })
    return { id, d: pathOf([from, add(back, mul(d, 2))]) }
  })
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
    for (const v of near.dots) if (pointToRect(v, r) < R + 2) k++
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
    const p: Vec = [v.x, v.y]
    if (n.circles) {
      const box = nameScale < 1 ? plainText(v.name, fs * nameScale) : names.get(v.id)
      // Capitals and digits stand on the baseline, so that's what is centered.
      if (box) labels.push({ key: `v:${v.id}`, of: { kind: 'vertex', id: v.id }, box, x: p[0] - box.w / 2, y: p[1] + box.asc / 2, rect: rectAt(box, p) })
      continue
    }
    const box = layoutMath(v.name.trim(), fs, { upright: true })
    if (!box) continue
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
    const box = weightText(n, e.weight, fs)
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
    for (const v of n.vertices) take({ x0: v.x - R, y0: v.y - R, x1: v.x + R, y1: v.y + R })
    for (const { from: [x, y] } of starts) take({ x0: x - LINE_W, y0: y - LINE_W, x1: x + LINE_W, y1: y + LINE_W })
    for (const l of labels) take(l.rect)
    for (const h of heads) for (const [x, y] of h) take({ x0: x - 1, y0: y - 1, x1: x + 1, y1: y + 1 })
    for (const e of edges) for (const [x, y] of e.pts) take({ x0: x - e.width / 2, y0: y - e.width / 2, x1: x + e.width / 2, y1: y + e.width / 2 })
    const x = Math.floor(box.x0 - EDGE)
    const y = Math.floor(box.y0 - EDGE)
    crop = { x, y, w: Math.ceil(box.x1 + EDGE) - x, h: Math.ceil(box.y1 + EDGE) - y }
  }

  const drawn: Drawn = { edges, heads, dots: n.vertices.map((v) => ({ id: v.id, at: [v.x, v.y] as Vec })), labels, crop }
  if (n.circles) drawn.circles = { r: R, double: new Set(n.vertices.filter((v) => v.accept).map((v) => v.id)), starts: startLines }
  return drawn
}
