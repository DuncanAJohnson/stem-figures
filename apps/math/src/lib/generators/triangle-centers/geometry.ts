// The points a triangle's centers and special segments are built from, worked
// out exactly from its three corners. Pure geometry, in any coordinates.

import { add, cross, dot, len, mul, sub, type Vec } from '$lib/shapes/vec.js'

export const midpoint = (p: Vec, q: Vec): Vec => mul(add(p, q), 0.5)

/** Where the line through p at right angles to the line ab meets it, and how far along ab that is (0 at a, 1 at b). */
export function footOn(p: Vec, a: Vec, b: Vec): { at: Vec; t: number } {
  const d = sub(b, a)
  const t = dot(sub(p, a), d) / dot(d, d)
  return { at: add(a, mul(d, t)), t }
}

/** The point the same distance from all three corners: where the perpendicular bisectors meet. */
export function circumcenter(a: Vec, b: Vec, c: Vec): Vec {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]))
  const [qa, qb, qc] = [dot(a, a), dot(b, b), dot(c, c)]
  return [
    (qa * (b[1] - c[1]) + qb * (c[1] - a[1]) + qc * (a[1] - b[1])) / d,
    (qa * (c[0] - b[0]) + qb * (a[0] - c[0]) + qc * (b[0] - a[0])) / d,
  ]
}

/** The point the same distance from all three sides: where the angle bisectors meet. */
export function incenter(a: Vec, b: Vec, c: Vec): Vec {
  // Each corner weighted by the length of the side across from it.
  const [wa, wb, wc] = [len(sub(b, c)), len(sub(c, a)), len(sub(a, b))]
  return mul(add(add(mul(a, wa), mul(b, wb)), mul(c, wc)), 1 / (wa + wb + wc))
}

/** Where the medians meet, two thirds of the way from each corner to the middle of the side across. */
export const centroid = (a: Vec, b: Vec, c: Vec): Vec => mul(add(add(a, b), c), 1 / 3)

/** Where the altitudes (or the lines through them) meet: A + B + C − 2 × the circumcenter. */
export const orthocenter = (a: Vec, b: Vec, c: Vec): Vec => sub(add(add(a, b), c), mul(circumcenter(a, b, c), 2))

/** Where the bisector of the angle at v meets the side pq: it splits pq in the ratio of the sides next to v. */
export function bisectorFoot(v: Vec, p: Vec, q: Vec): Vec {
  const [vp, vq] = [len(sub(p, v)), len(sub(q, v))]
  return add(p, mul(sub(q, p), vp / (vp + vq)))
}

/**
 * How far a ray from `from` (on or inside the triangle) in direction `d`
 * runs before it leaves the triangle, in multiples of d.
 */
export function exitAlong(from: Vec, d: Vec, corners: Vec[]): number {
  let best = Infinity
  corners.forEach((p, i) => {
    const q = corners[(i + 1) % corners.length]
    const e = sub(q, p)
    const k = cross(d, e)
    if (Math.abs(k) < 1e-12) return
    const w = sub(p, from)
    const t = cross(w, e) / k // along the ray
    const u = cross(w, d) / k // along the side
    if (t > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.min(best, t)
  })
  return best === Infinity ? 0 : best
}
