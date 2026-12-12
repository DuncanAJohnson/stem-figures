// Lays out a figure made of points joined by lines, where triangles share
// corners and sides run on through other points (nested triangles, a bowtie,
// shadows on the ground), as plain pieces for SimilarFigure.svelte to draw. It
// marks and labels them the way the shape layer marks a single shape
// ($lib/shapes/layout.ts): the same arcs, right-angle squares, congruence
// ticks, parallel arrows, label sizes and line weights, so the figures look
// like the Triangle Generator's.
//
// A length can be labeled as a whole side running through other points: its
// label then sits beyond a dimension line, out past the labels of the pieces
// it's made of, so it's clear which one a number belongs to.

import { LABEL_SCALE, type LabelSize } from '$shared/labelSize'
import { parallelArrows, tickMarks } from '$lib/labeling/marks.js'
import type { PlacedLabel } from '$lib/shapes/layout.js'
import type { LineStyle } from '$lib/shapes/parts.js'
import { labelPlacer } from '$lib/shapes/placeLabels.js'
import { layoutMath, type MathBox } from '$lib/shared/mathSvg.js'
import { add, cross, dot, len, mul, perp, r1, reach, sub, unit, type Vec } from '$lib/shapes/vec.js'

const BASE_FS = 20 // as in $lib/shapes/layout.ts
const BASE_NAME_FS = 21
const PAD = 12
const ARC = 24
const ARC_GAP = 4.5
const SQUARE = 14
const TICK = 7
const TICK_GAP = 5
const ARROW = 4.5
const ARROW_W = 5
const ARROW_GAP = 6
const BAR = 5 // half a dimension line's end bar
const RIGHT = 1e-6

/** What's written at a part, as math (and plain text after it, like " cm" or "°"), or null for nothing. */
export type Text = { math: string; suffix?: string } | null

export type CompositeSpec = {
  /** Every point, y up, in the figure's own units. */
  points: Record<string, Vec>
  /** The lines drawn, point to point. `thin` for a ground line or a marking's line. */
  lines: { from: string; to: string; style?: LineStyle }[]
  /** Lengths that can be labeled and marked; the label goes on the side away from `away` (a point, y up). `whole` for a label beyond a dimension line. */
  lengths: { id: string; from: string; to: string; text: Text; ticks: number; arrows: number; away: Vec; whole?: boolean }[]
  /** Angles that can be labeled and marked, at a point between the rays to two others; `square` draws a right-angle square instead of arcs. */
  angles: { id: string; at: string; from: string; to: string; text: Text; arcs: number; square: boolean }[]
  /** Right-angle squares that aren't a labeled angle's, at a point between the rays to two others. */
  squares: { at: string; from: string; to: string }[]
  names: { id: string; name: string }[]
  dots: string[]
  /** Figure units per unit of length; fitted to the usual box when not given. */
  scale?: number
  fit: { w: number; h: number }
  moved: string
  labelSize: LabelSize
}

/** A piece of a figure laid out, ready to draw. Side by side, each figure is a piece. */
export type Piece = {
  frame: { x: number; y: number; w: number; h: number }
  polygons: Vec[][]
  lines: { part: string; from: Vec; to: Vec; style: LineStyle }[]
  /** Thin dashed lines, where a height runs on past a side. */
  extensions: [Vec, Vec][]
  arcs: string[]
  squares: Vec[][]
  ticks: [Vec, Vec][]
  arrows: Vec[][]
  /** Dimension lines, each with a bar across each end. */
  dims: [Vec, Vec][]
  dots: Vec[]
  labels: PlacedLabel[]
  /** Where the figure's lowest point sits, for standing pieces side by side. */
  bottom: number
  /** Where each named point is, by its id, for clicking it on the figure. */
  points: Record<string, Vec>
  /**
   * Where each length is clicked on the figure, by its id: along it, or for a
   * whole side that runs through other points, out beside it where its
   * dimension line goes, so it isn't on top of its pieces.
   */
  hits: Record<string, [Vec, Vec]>
}

export function layoutComposite(spec: CompositeSpec): Piece {
  const FS = BASE_FS * LABEL_SCALE[spec.labelSize]
  const NAME_FS = BASE_NAME_FS * LABEL_SCALE[spec.labelSize]

  // In SVG's y-down coordinates, scaled to fit.
  const ids = Object.keys(spec.points)
  const raw = ids.map((id) => spec.points[id])
  const xs = raw.map((p) => p[0])
  const ys = raw.map((p) => -p[1])
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)]
  const scale = spec.scale ?? Math.min(spec.fit.w / (Math.max(...xs) - x0 || 1), spec.fit.h / (Math.max(...ys) - y0 || 1))
  const toSvg = ([x, y]: Vec): Vec => [(x - x0) * scale, (-y - y0) * scale]
  const pts: Record<string, Vec> = Object.fromEntries(ids.map((id) => [id, toSvg(spec.points[id])]))

  const { labels, overlaps, place } = labelPlacer(spec.moved)
  const box = (t: Text, size = FS) => (t ? layoutMath(t.math, size, { suffix: t.suffix ?? '' }) : null)

  // Rays out from a point along every line through it, for its name and for room.
  const raysAt = (id: string): Vec[] => {
    const v = pts[id]
    const out: Vec[] = []
    for (const l of spec.lines) {
      const [p, q] = [pts[l.from], pts[l.to]]
      if (l.from === id || len(sub(p, v)) < 1e-6) out.push(unit(sub(q, p)))
      else if (l.to === id || len(sub(q, v)) < 1e-6) out.push(unit(sub(p, q)))
      else {
        const d = sub(q, p)
        const t = dot(sub(v, p), d) / dot(d, d)
        if (t > 0 && t < 1 && Math.abs(cross(d, sub(v, p))) / len(d) < 1e-6) out.push(unit(d), unit(mul(d, -1)))
      }
    }
    return out
  }

  // Angles: a square at a right angle, else an arc (or congruence arcs) when labeled or marked; the label past it.
  const arcs: string[] = []
  const squares: Vec[][] = []
  const squareAt = (v: Vec, u1: Vec, u2: Vec, room: number) => {
    const q = Math.min(SQUARE, room)
    squares.push([add(v, mul(u1, q)), add(v, add(mul(u1, q), mul(u2, q))), add(v, mul(u2, q))])
    return q * Math.SQRT2
  }
  for (const a of spec.angles) {
    const v = pts[a.at]
    const u1 = unit(sub(pts[a.from], v))
    const u2 = unit(sub(pts[a.to], v))
    const room = 0.4 * Math.min(len(sub(pts[a.from], v)), len(sub(pts[a.to], v)))
    const content = box(a.text)
    let outer = 0
    if (a.square) outer = squareAt(v, u1, u2, room)
    else if (content || a.arcs) {
      const r0 = Math.min(ARC, room)
      const sweep = cross(u1, u2) > 0 ? 1 : 0
      for (let i = 0; i < Math.max(1, a.arcs); i++) {
        const r = r0 + i * ARC_GAP
        const [p, q] = [add(v, mul(u1, r)), add(v, mul(u2, r))]
        arcs.push(`M${r1(p[0])},${r1(p[1])} A${r1(r)},${r1(r)} 0 0 ${sweep} ${r1(q[0])},${r1(q[1])}`)
      }
      outer = r0 + (Math.max(1, a.arcs) - 1) * ARC_GAP
    }
    if (content) {
      const mid = unit(add(u1, u2))
      const half = Math.sin(Math.acos(Math.max(-1, Math.min(1, dot(u1, u2)))) / 2) || 1
      const toSide = Math.max(...[u1, u2].map((u) => (reach(content, perp(u)) + 3) / half))
      place(a.id, content, add(v, mul(mid, Math.max(outer + 5 + reach(content, mid), toSide))), mid, perp(mid))
    }
  }
  for (const sq of spec.squares) {
    const v = pts[sq.at]
    const [p, q] = [pts[sq.from], pts[sq.to]]
    squareAt(v, unit(sub(p, v)), unit(sub(q, v)), 0.4 * Math.min(len(sub(p, v)), len(sub(q, v))))
  }

  // Lengths: ticks and arrows across the middle, the label just outside, or
  // past a dimension line for a whole side.
  const ticks: [Vec, Vec][] = []
  const arrows: Vec[][] = []
  const dims: [Vec, Vec][] = []
  const wholes: { id: string; content: MathBox | null; p: Vec; q: Vec; t: Vec; nrm: Vec }[] = []
  const hits: Record<string, [Vec, Vec]> = {}
  for (const l of spec.lengths) {
    const [p, q] = [pts[l.from], pts[l.to]]
    const mid = mul(add(p, q), 0.5)
    const t = unit(sub(q, p))
    let nrm = perp(t)
    if (dot(nrm, sub(toSvg(l.away), mid)) > 0) nrm = mul(nrm, -1)
    hits[l.id] = [p, q]
    const both = l.ticks && l.arrows
    const tickMid = both ? add(mid, mul(t, -(l.ticks * TICK_GAP) / 2 - 4)) : mid
    const arrowMid = both ? add(mid, mul(t, (l.arrows * ARROW_GAP) / 2 + 4)) : mid
    ticks.push(...tickMarks(tickMid, t, nrm, l.ticks, TICK, TICK_GAP))
    // Every arrow points rightward on the page (or down, on an upright line), so arrows on parallel lines agree.
    const way = t[0] > 1e-9 || (Math.abs(t[0]) <= 1e-9 && t[1] > 0) ? t : mul(t, -1)
    arrows.push(...parallelArrows(arrowMid, way, nrm, l.arrows, ARROW, ARROW_W, ARROW_GAP))
    const content = box(l.text)
    if (l.whole) wholes.push({ id: l.id, content, p, q, t, nrm })
    else if (content) place(l.id, content, add(mid, mul(nrm, (l.ticks || l.arrows ? TICK + 6 : 6) + reach(content, nrm))), t, nrm, 0.3 * len(sub(q, p)))
  }
  // Whole sides last, out past every label on their side. One with no label
  // is still clicked there, where its dimension line would go.
  for (const w of wholes) {
    const clear = labels.reduce((most, lab) => {
      const rel = sub([lab.cx, lab.cy], w.p)
      const along = dot(rel, w.t)
      if (along < -4 || along > len(sub(w.q, w.p)) + 4) return most
      const out = dot(rel, w.nrm) + reach(lab.box, w.nrm)
      return out > 0 ? Math.max(most, out) : most
    }, TICK + 4)
    const off = clear + 8
    const [a, b] = [add(w.p, mul(w.nrm, off)), add(w.q, mul(w.nrm, off))]
    hits[w.id] = [a, b]
    if (!w.content) continue
    dims.push([a, b])
    place(w.id, w.content, add(mul(add(a, b), 0.5), mul(w.nrm, 6 + reach(w.content, w.nrm))), w.t, w.nrm)
  }

  // Names: out from each point, in the widest gap between the lines through it.
  for (const n of spec.names) {
    const name = n.name.trim()
    const content = name ? layoutMath(name, NAME_FS, { upright: false }) : null
    if (!content) continue
    const rays = raysAt(n.id)
    let dir: Vec = [0, 1]
    if (rays.length) {
      const angleOf = (u: Vec) => Math.atan2(u[1], u[0])
      const sorted = [...rays].sort((u, w) => angleOf(u) - angleOf(w))
      let widest = -1
      sorted.forEach((u, i) => {
        const w = sorted[(i + 1) % sorted.length]
        const gap = sorted.length === 1 ? 2 * Math.PI : (angleOf(w) - angleOf(u) + 4 * Math.PI) % (2 * Math.PI)
        const middle = sorted.length === 1 ? mul(u, -1) : mul(add(u, w), gap > Math.PI ? -1 : 1)
        if (gap > widest + 1e-9) [widest, dir] = [gap, len(middle) < 1e-6 ? perp(u) : unit(middle)]
      })
    }
    place(`v${n.id}`, content, add(pts[n.id], mul(dir, 7 + reach(content, dir))), dir, perp(dir))
  }

  const lines = spec.lines.map((l) => ({ part: `${l.from}${l.to}`, from: pts[l.from], to: pts[l.to], style: l.style ?? 'solid' }))
  return finish({ polygons: [], lines, extensions: [], arcs, squares, ticks, arrows, dims, dots: spec.dots.map((d) => pts[d]), labels, bottom: Math.max(...ids.map((id) => pts[id][1])),
    points: Object.fromEntries(spec.names.map((n) => [n.id, pts[n.id]])), hits,
  })
}

/** A piece's frame: everything in it, and every label, with room around. */
export function finish(piece: Omit<Piece, 'frame'>): Piece {
  const points: Vec[] = [...piece.polygons.flat(), ...piece.lines.flatMap((l) => [l.from, l.to]), ...piece.extensions.flat(), ...piece.dims.flat()]
  for (const l of piece.labels) points.push([l.cx - l.box.w / 2, l.y - l.box.asc], [l.cx + l.box.w / 2, l.y + l.box.desc])
  const minX = Math.min(...points.map((p) => p[0])) - PAD
  const minY = Math.min(...points.map((p) => p[1])) - PAD
  const maxX = Math.max(...points.map((p) => p[0])) + PAD
  const maxY = Math.max(...points.map((p) => p[1])) + PAD
  return { ...piece, frame: { x: r1(minX), y: r1(minY), w: r1(maxX - minX), h: r1(maxY - minY) } }
}

/** A dimension line's bars, one across each end. */
export function dimBars([a, b]: [Vec, Vec]): [Vec, Vec][] {
  const n = perp(unit(sub(b, a)))
  return [a, b].map((e) => [add(e, mul(n, BAR)), add(e, mul(n, -BAR))] as [Vec, Vec])
}
