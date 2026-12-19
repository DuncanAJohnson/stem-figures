// Contour lines through a field: isolines of equal elevation, pressure
// (isobars) or temperature (isotherms). Lines are traced with marching
// squares, joined into whole lines that either close or end at the map's
// edge, and smoothed. Lines of different levels never cross, because each is
// traced from the same field.
//
// Also here: which levels to draw, index contours, where a line's label goes
// (and the gap cut for it), hachures on a depression, and plotted values for
// students to draw their own lines through.

import { seededRandom } from '$shared/particles/random'
import type { Point } from '../shared/geom'
import { sample, valueAt, type Field } from './field'

export interface Isoline {
  level: number
  /** Grid coordinates, in order along the line. */
  points: Point[]
  /** Comes back round to its start (a ring round a hill); otherwise it ends at the edge. */
  closed: boolean
}

/** The levels to draw: every multiple of `interval` strictly between the field's lowest and highest values. */
export function levelsBetween(min: number, max: number, interval: number): number[] {
  const out: number[] = []
  for (let k = Math.floor(min / interval) + 1; k * interval < max; k++) out.push(Number((k * interval).toFixed(6)))
  return out
}

/** Index contours are every `every`th line, counted from zero, drawn bold and labeled: 100, 200 … for a 20 m interval. */
export const isIndex = (level: number, interval: number, every: number) => every > 0 && Math.abs(Math.round(level / interval) % every) === 0

/** Lines of one level through the field. */
export function isolines(f: Field, level: number, smoothing = 2): Isoline[] {
  // A value exactly on the level would touch the line at a grid point; nudge it.
  const v = (i: number, j: number) => {
    const z = valueAt(f, i, j)
    return z === level ? z + 1e-9 : z
  }
  const t = (a: number, b: number) => (level - a) / (b - a)
  // Each cell gives 0, 1 or 2 segments, as pairs of edge ids so pieces join exactly.
  type End = { key: string; p: Point }
  const hEdge = (i: number, j: number): End => ({ key: `h${i},${j}`, p: { x: i + t(v(i, j), v(i + 1, j)), y: j } })
  const vEdge = (i: number, j: number): End => ({ key: `v${i},${j}`, p: { x: i, y: j + t(v(i, j), v(i, j + 1)) } })
  const segs: [End, End][] = []
  for (let j = 0; j < f.ny - 1; j++)
    for (let i = 0; i < f.nx - 1; i++) {
      const a = v(i, j) > level
      const b = v(i + 1, j) > level
      const c = v(i + 1, j + 1) > level
      const d = v(i, j + 1) > level
      const crossings: End[] = []
      if (a !== b) crossings.push(hEdge(i, j))
      if (b !== c) crossings.push(vEdge(i + 1, j))
      if (d !== c) crossings.push(hEdge(i, j + 1))
      if (a !== d) crossings.push(vEdge(i, j))
      if (crossings.length === 2) segs.push([crossings[0], crossings[1]])
      else if (crossings.length === 4) {
        // A saddle: the cell's middle decides which corners join.
        const mid = (v(i, j) + v(i + 1, j) + v(i + 1, j + 1) + v(i, j + 1)) / 4 > level
        const [top, right, bottom, left] = crossings
        if (mid === a) segs.push([top, right], [bottom, left])
        else segs.push([top, left], [right, bottom])
      }
    }
  return chain(segs).map(({ points, closed }) => ({ level, closed, points: smooth(points, closed, smoothing) }))
}

/** Every line of every level. */
export const allIsolines = (f: Field, levels: number[], smoothing = 2) => levels.flatMap((level) => isolines(f, level, smoothing))

function chain(segs: [{ key: string; p: Point }, { key: string; p: Point }][]) {
  const byEnd = new Map<string, number[]>()
  segs.forEach(([a, b], i) => {
    for (const e of [a, b]) byEnd.set(e.key, [...(byEnd.get(e.key) ?? []), i])
  })
  const used = new Uint8Array(segs.length)
  const lines: { points: Point[]; closed: boolean }[] = []
  for (let s = 0; s < segs.length; s++) {
    if (used[s]) continue
    used[s] = 1
    const keys = [segs[s][0].key, segs[s][1].key]
    const pts = [segs[s][0].p, segs[s][1].p]
    // Grow from the tail, then from the head.
    for (const atTail of [true, false]) {
      for (;;) {
        const endKey = atTail ? keys.at(-1)! : keys[0]
        const next = (byEnd.get(endKey) ?? []).find((k) => !used[k])
        if (next === undefined) break
        used[next] = 1
        const [a, b] = segs[next]
        const other = a.key === endKey ? b : a
        if (atTail) {
          keys.push(other.key)
          pts.push(other.p)
        } else {
          keys.unshift(other.key)
          pts.unshift(other.p)
        }
      }
    }
    const closed = keys.length > 2 && keys[0] === keys.at(-1)
    lines.push({ points: closed ? pts.slice(0, -1) : pts, closed })
  }
  return lines
}

/** Chaikin corner cutting: rounder lines, open lines keep their end points on the edge. */
export function smooth(points: Point[], closed: boolean, rounds: number): Point[] {
  let pts = points
  for (let r = 0; r < rounds && pts.length > 2; r++) {
    const out: Point[] = closed ? [] : [pts[0]]
    const n = pts.length
    const last = closed ? n : n - 1
    for (let i = 0; i < last; i++) {
      const p = pts[i]
      const q = pts[(i + 1) % n]
      out.push({ x: 0.75 * p.x + 0.25 * q.x, y: 0.75 * p.y + 0.25 * q.y }, { x: 0.25 * p.x + 0.75 * q.x, y: 0.25 * p.y + 0.75 * q.y })
    }
    if (!closed) out.push(pts[n - 1])
    pts = out
  }
  return pts
}

/** Grid coordinates to figure px. */
export const toPx = (points: Point[], scale: number, offset: Point = { x: 0, y: 0 }) => points.map((p) => ({ x: offset.x + p.x * scale, y: offset.y + p.y * scale }))

/**
 * Where a line's label sits: the straightest stretch near the middle of the
 * line, with the text turned along it (kept upright), and the line split
 * round it so the number reads on white. Points are in px. Lines too short
 * for the label get none.
 */
export function labelOnLine(points: Point[], closed: boolean, labelWidth: number) {
  const pts = closed ? [...points, points[0]] : points
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y))
  const total = cum.at(-1)!
  const half = labelWidth / 2 + 3
  if (total < labelWidth * 3) return null
  const at = (d: number) => {
    let i = cum.findIndex((c) => c >= d)
    if (i <= 0) i = 1
    const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)
    return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t, i }
  }
  // Score spots between 30% and 70% along by how straight the line is across the label.
  let best = { d: total / 2, bend: Infinity }
  for (let k = 0; k <= 20; k++) {
    const d = total * (0.3 + 0.4 * (k / 20))
    const a = at(d - half)
    const m = at(d)
    const b = at(d + half)
    const bend = Math.abs((b.x - a.x) * (m.y - a.y) - (b.y - a.y) * (m.x - a.x))
    if (bend < best.bend) best = { d, bend }
  }
  const a = at(best.d - half)
  const b = at(best.d + half)
  const mid = at(best.d)
  let angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  if (angle > 90) angle -= 180
  if (angle < -90) angle += 180
  // The line with the gap: the part before the label and the part after it.
  const before = [...pts.slice(0, a.i), { x: a.x, y: a.y }]
  const after = [{ x: b.x, y: b.y }, ...pts.slice(b.i)]
  return { at: { x: mid.x, y: mid.y }, angle, pieces: [before, after].filter((p) => p.length > 1) }
}

/**
 * Hachures for a depression: short ticks on the inside of a closed contour
 * that rings lower ground, pointing downhill. Returns null when the ring
 * holds higher ground (an ordinary hilltop). Points are in grid units.
 */
export function hachures(f: Field, line: Isoline, spacing = 1.2, length = 0.6): [Point, Point][] | null {
  if (!line.closed || line.points.length < 4) return null
  const inside = interiorPoint(line.points)
  if (sample(f, inside.x, inside.y) >= line.level) return null
  const pts = [...line.points, line.points[0]]
  const ticks: [Point, Point][] = []
  let carry = spacing / 2
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1]
    const q = pts[i]
    const len = Math.hypot(q.x - p.x, q.y - p.y)
    if (len === 0) continue
    const ux = (q.x - p.x) / len
    const uy = (q.y - p.y) / len
    let d = carry
    for (; d < len; d += spacing) {
      const base = { x: p.x + ux * d, y: p.y + uy * d }
      // Of the two normals, the one toward lower ground points inward.
      const n1 = { x: -uy, y: ux }
      const down = sample(f, base.x + n1.x * 0.3, base.y + n1.y * 0.3) < sample(f, base.x - n1.x * 0.3, base.y - n1.y * 0.3) ? 1 : -1
      ticks.push([base, { x: base.x + n1.x * length * down, y: base.y + n1.y * length * down }])
    }
    // How far into the next piece the next tick falls.
    carry = d - len
  }
  return ticks
}

/** A point inside a closed ring: the middle of the widest stretch across it, along the line through its centroid. */
function interiorPoint(ring: Point[]): Point {
  const c = ring.reduce((s, p) => ({ x: s.x + p.x / ring.length, y: s.y + p.y / ring.length }), { x: 0, y: 0 })
  const xs: number[] = []
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i]
    const q = ring[(i + 1) % ring.length]
    if ((p.y - c.y) * (q.y - c.y) < 0) xs.push(p.x + ((q.x - p.x) * (c.y - p.y)) / (q.y - p.y))
  }
  xs.sort((a, b) => a - b)
  let best = c
  let widest = -1
  for (let k = 0; k + 1 < xs.length; k += 2)
    if (xs[k + 1] - xs[k] > widest) {
      widest = xs[k + 1] - xs[k]
      best = { x: (xs[k] + xs[k + 1]) / 2, y: c.y }
    }
  return best
}

/**
 * Values plotted at spread-out points, for "draw the isobars" or "draw the
 * contour lines": points on a jittered grid, so they cover the map evenly,
 * each with the field's value rounded to `roundTo`.
 */
export function spotValues(f: Field, count: number, seed: number, roundTo = 1, margin = 1.5): { at: Point; value: number }[] {
  const rnd = seededRandom(seed)
  const w = f.nx - 1 - 2 * margin
  const h = f.ny - 1 - 2 * margin
  const cols = Math.max(1, Math.round(Math.sqrt((count * w) / h)))
  const rows = Math.max(1, Math.ceil(count / cols))
  const out: { at: Point; value: number }[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols && out.length < count; c++) {
      const at = { x: margin + ((c + 0.2 + 0.6 * rnd()) / cols) * w, y: margin + ((r + 0.2 + 0.6 * rnd()) / rows) * h }
      out.push({ at, value: Math.round(sample(f, at.x, at.y) / roundTo) * roundTo })
    }
  return out
}

/** The highest possible elevation of a hilltop: one interval above its highest contour, minus one unit. */
export const highestPossible = (topContour: number, interval: number) => topContour + interval - 1
