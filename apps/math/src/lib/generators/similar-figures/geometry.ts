// Where each layout's points go, worked out from its first figure and a
// scale factor, and the measure of every length and angle part read off them.
// The same function places the points twice: at the true scale factor, for
// the measures, and at the one the figure is drawn at (the same, unless the
// figure is not drawn to scale), for the drawing. Points are in the figure's
// own units, y up.

import type { Vec } from '$lib/shapes/vec.js'
import { add, dot, len, mul, sub, unit } from '$lib/shapes/vec.js'
import { partsOf, type LayoutId, type ShapeId } from './parts.js'
import type { Base } from './settings.js'

const RAD = Math.PI / 180

/**
 * The scale factor a figure is drawn at: the true one when drawn to scale.
 * Not to scale, the copy is still drawn bigger or smaller as it is, but by
 * enough to see and not so much that either figure gets tiny.
 */
export function drawnFactor(k: number, toScale: boolean): number {
  if (toScale || Math.abs(k - 1) < 1e-9) return k
  return k > 1 ? Math.min(2, Math.max(1.25, k)) : Math.min(0.8, Math.max(0.5, k))
}

/** A triangle's corners, standing on `base` (AB or BC) with its third corner above. */
export function triangleCorners(t: Extract<Base, { kind: 'triangle' }>['triangle'], base: 'AB' | 'BC'): Record<'A' | 'B' | 'C', Vec> {
  const { angles: a, sides: s } = t
  if (base === 'AB') return { A: [0, 0], B: [s.AB, 0], C: [s.CA * Math.cos(a.A * RAD), s.CA * Math.sin(a.A * RAD)] }
  return { B: [0, 0], C: [s.BC, 0], A: [s.AB * Math.cos(a.B * RAD), s.AB * Math.sin(a.B * RAD)] }
}

/**
 * Every point of a layout, with the copy at scale factor k. Side by side, the
 * copy's corners are the first figure's times k (where they stand is the
 * layout's job). `shared`: shadows end at the same point.
 */
export function pointsOf(layout: LayoutId, base: Base, k: number, { shared = false, notToScale = false } = {}): Record<string, Vec> {
  if (layout === 'side') {
    const first: Record<string, Vec> = base.kind === 'triangle' ? triangleCorners(base.triangle, 'AB') : base.kind === 'quadrilateral' ? { ...base.corners } : {}
    const copy = Object.fromEntries(Object.entries(first).map(([v, p]) => [String.fromCharCode(v.charCodeAt(0) + 15), mul(p, k)])) // A → P
    return { ...first, ...copy }
  }
  if (layout === 'nested' || layout === 'bowtie') {
    if (base.kind !== 'triangle') return {}
    const { A, B, C } = triangleCorners(base.triangle, 'BC')
    // The copy's corners on lines AB and AC, past A for a bowtie.
    const f = layout === 'nested' ? k : -k
    return { A, B, C, D: add(A, mul(sub(B, A), f)), E: add(A, mul(sub(C, A), f)) }
  }
  if (base.kind !== 'pair') return {}
  if (layout === 'altitude') {
    // The hypotenuse along the bottom, split at D into AD and DB. Not to scale,
    // neither part is more than two and a half times the other.
    let [p, q] = [base.a, base.b]
    if (notToScale) [p, q] = [Math.min(p, 2.5 * q), Math.min(q, 2.5 * p)]
    return { A: [0, 0], D: [p, 0], B: [p + q, 0], C: [p, Math.sqrt(p * q)] }
  }
  const [h, d] = [base.a, base.b]
  if (layout === 'shadow') {
    if (shared) {
      // The second object at the left, the tip of both shadows at the right.
      return { S: [0, 0], T: [0, k * h], R: [k * d, 0], P: [k * d - d, 0], Q: [k * d - d, h] }
    }
    const gap = 0.35 * Math.max(d + k * d, h, k * h)
    const x = d + gap
    return { P: [0, 0], Q: [0, h], R: [d, 0], S: [x, 0], T: [x, k * h], U: [x + k * d, 0] }
  }
  // A mirror at M, the first object to its left and the second to its right.
  return { P: [-d, 0], Q: [-d, h], M: [0, 0], S: [k * d, 0], T: [k * d, k * h] }
}

/** The angle at v between the rays to p and q, in degrees. */
export function angleAt(v: Vec, p: Vec, q: Vec): number {
  const c = dot(unit(sub(p, v)), unit(sub(q, v)))
  return Math.acos(Math.max(-1, Math.min(1, c))) / RAD
}

/** Every length and angle part's measure, read off the points placed at the true scale factor. */
export function measuresOf(layout: LayoutId, shape: ShapeId, base: Base, k: number, shared = false) {
  const pts = pointsOf(layout, base, k, { shared })
  const parts = partsOf(layout, shape, shared)
  const lengths = Object.fromEntries(parts.lengths.map((l) => [l.id, len(sub(pts[l.to], pts[l.from]))])) as Record<string, number>
  const angles = Object.fromEntries(parts.angles.map((a) => [a.id, angleAt(pts[a.at], pts[a.from], pts[a.to])])) as Record<string, number>
  // Side by side the triangle's angles are the solved ones (they add to 180° exactly).
  if (base.kind === 'triangle' && layout === 'side') for (const v of ['A', 'B', 'C'] as const) angles[v] = angles[String.fromCharCode(v.charCodeAt(0) + 15)] = base.triangle.angles[v]
  return { lengths, angles, sized: base.kind !== 'triangle' || base.triangle.sized }
}
