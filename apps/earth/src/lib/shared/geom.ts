// Small geometry shared by every Earth Science figure: points, rounding for
// SVG output, paths through points, arcs and arrowheads. Figures are drawn
// in black and white, so the ink color lives here too.

import type { Point } from '$shared/graph/grid'

export type { Point }
export { INK, SANS } from '$shared/graph/grid'

export const DEG = Math.PI / 180

/** Rounded to a tenth of a pixel, so SVG output stays short and stable. */
export const r1 = (n: number) => Math.round(n * 10) / 10

export const pt = (x: number, y: number): Point => ({ x, y })

export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)

/** An open path through the points; `closed` adds Z. */
export function pathThrough(points: Point[], closed = false): string {
  if (points.length === 0) return ''
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${r1(p.x)} ${r1(p.y)}`).join('')
  return closed ? d + 'Z' : d
}

/** The point at angle `deg` (0 = right, counterclockwise, as on paper with y down) on a circle. */
export function onCircle(c: Point, r: number, deg: number): Point {
  return { x: c.x + r * Math.cos(deg * DEG), y: c.y - r * Math.sin(deg * DEG) }
}

/** A solid triangular arrowhead with its point at `tip`, pointing along `angleRad` (screen angle, y down). */
export function arrowHead(tip: Point, angleRad: number, size = 7): string {
  const side = (d: number) => ({ x: tip.x + size * Math.cos(angleRad + d), y: tip.y + size * Math.sin(angleRad + d) })
  return pathThrough([tip, side(Math.PI - 0.45), side(Math.PI + 0.45)], true)
}

/** A line from `from` to `to` with an arrowhead at `to`: the shaft path and the head path. */
export function arrow(from: Point, to: Point, head = 7): { shaft: string; head: string } {
  const a = Math.atan2(to.y - from.y, to.x - from.x)
  // The shaft stops inside the head so the point stays sharp.
  const end = { x: to.x - Math.cos(a) * head * 0.6, y: to.y - Math.sin(a) * head * 0.6 }
  return { shaft: pathThrough([from, end]), head: arrowHead(to, a, head) }
}

/** Points along a polyline at a steady spacing, with the direction there (radians, screen). */
export function alongLine(points: Point[], spacing: number, start = spacing / 2): { at: Point; angle: number }[] {
  const out: { at: Point; angle: number }[] = []
  let next = start
  let walked = 0
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    const len = distance(a, b)
    if (len === 0) continue
    while (next <= walked + len) {
      const t = (next - walked) / len
      out.push({ at: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, angle: Math.atan2(b.y - a.y, b.x - a.x) })
      next += spacing
    }
    walked += len
  }
  return out
}

/** A polyline's length. */
export const lengthOf = (points: Point[]) => points.reduce((sum, p, i) => (i ? sum + distance(points[i - 1], p) : 0), 0)
