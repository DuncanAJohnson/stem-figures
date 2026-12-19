// Where a label goes: next to its point, clear of lines, other labels and the
// figure's edge. The box tests are copied from Physics (lib/shared/overlap.ts),
// not shared, so the two sites can change them separately.

import type { Point } from './geom'

export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

export interface Segment {
  x1: number
  y1: number
  x2: number
  y2: number
}

export const boxAround = (p: Point, halfWidth: number, halfHeight: number): Box => ({
  left: p.x - halfWidth,
  top: p.y - halfHeight,
  right: p.x + halfWidth,
  bottom: p.y + halfHeight,
})

export const boxesMeet = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

export const boxInside = (inner: Box, outer: Box) =>
  inner.left >= outer.left && inner.right <= outer.right && inner.top >= outer.top && inner.bottom <= outer.bottom

/** Does the segment cross the box, or lie in it? (Liang–Barsky clipping.) */
export function segmentHits(b: Box, s: Segment): boolean {
  const dx = s.x2 - s.x1
  const dy = s.y2 - s.y1
  let t0 = 0
  let t1 = 1
  for (const [p, q] of [
    [-dx, s.x1 - b.left],
    [dx, b.right - s.x1],
    [-dy, s.y1 - b.top],
    [dy, b.bottom - s.y1],
  ]) {
    if (p === 0) {
      if (q < 0) return false
    } else {
      const t = q / p
      if (p < 0) t0 = Math.max(t0, t)
      else t1 = Math.min(t1, t)
      if (t0 > t1) return false
    }
  }
  return true
}

/** A polyline as segments, for testing labels against contour lines, orbits and fronts. */
export const segmentsOf = (points: Point[]): Segment[] =>
  points.slice(1).map((p, i) => ({ x1: points[i].x, y1: points[i].y, x2: p.x, y2: p.y }))

/** Rough text size for Arial at `size` px: good enough to keep labels apart. */
export const textBox = (text: string, size: number) => ({ halfWidth: (text.length * size * 0.56) / 2 + 1, halfHeight: size * 0.6 })

export interface Obstacles {
  segments?: Segment[]
  boxes?: Box[]
  /** Labels must stay inside this box (the figure, or the map's frame). */
  within?: Box
}

/** The eight spots around a point, tried in this order: right, above, left, below, then the corners. */
const SPOTS: [number, number][] = [
  [1, 0],
  [0, -1],
  [-1, 0],
  [0, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
  [1, 1],
]

/**
 * The middle of a label beside `anchor`: the first of the eight spots around
 * it that hits nothing, or the first spot if every one does (a label is never
 * dropped). `prefer` puts one direction first, such as outward from a ring.
 */
export function placeLabel(anchor: Point, text: string, size: number, gap: number, obstacles: Obstacles, prefer?: [number, number]): { at: Point; box: Box } {
  const { halfWidth, halfHeight } = textBox(text, size)
  const spots = prefer ? [prefer, ...SPOTS] : SPOTS
  let first: { at: Point; box: Box } | undefined
  for (const [dx, dy] of spots) {
    const at = { x: anchor.x + dx * (halfWidth + gap), y: anchor.y + dy * (halfHeight + gap) }
    const box = boxAround(at, halfWidth, halfHeight)
    first ??= { at, box }
    if (obstacles.within && !boxInside(box, obstacles.within)) continue
    if (obstacles.boxes?.some((b) => boxesMeet(b, box))) continue
    if (obstacles.segments?.some((s) => segmentHits(box, s))) continue
    return { at, box }
  }
  return first!
}

/** Places several labels in turn, each one also kept clear of the ones before it. */
export function placeLabels(items: { anchor: Point; text: string }[], size: number, gap: number, obstacles: Obstacles) {
  const boxes = [...(obstacles.boxes ?? [])]
  return items.map((item) => {
    const placed = placeLabel(item.anchor, item.text, size, gap, { ...obstacles, boxes })
    boxes.push(placed.box)
    return { ...item, ...placed }
  })
}

/** Letters for lettered points and positions: A, B, C … Z, then AA, AB … */
export function letter(i: number): string {
  let s = ''
  let n = i
  do {
    s = String.fromCharCode(65 + (n % 26)) + s
    n = Math.floor(n / 26) - 1
  } while (n >= 0)
  return s
}

export const letters = (count: number, from = 0) => Array.from({ length: count }, (_, i) => letter(from + i))

/**
 * Chooses `count` points from candidates so no two are closer than `minGap`,
 * for lettered points on a map. Candidates come in the caller's order (already
 * shuffled with the figure's seed), so the same seed picks the same points.
 */
export function spreadPoints(candidates: Point[], count: number, minGap: number): Point[] {
  const chosen: Point[] = []
  for (const p of candidates) {
    if (chosen.length === count) break
    if (chosen.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= minGap)) chosen.push(p)
  }
  return chosen
}
