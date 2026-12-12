// What the teacher can click on a pair of similar figures, for
// $lib/labeling/PickLayer.svelte: every side, angle and point a layout names
// (see parts.ts), on either figure, where the drawing put it. A part's key is
// its id, the one its settings are kept under.

import type { Part, Pickable } from '$lib/labeling/pick.js'
import { sectorPath } from '$lib/labeling/marks.js'
import { roundTo } from '$lib/shapes/parts.js'
import { add, cross, len, mul, sub, unit, type Vec } from '$lib/shapes/vec.js'
import type { SimilarLayout } from './layout.js'
import type { AnglePart, LengthPart, Parts } from './parts.js'

const WEDGE = 34 // how far out from its corner an angle is clicked, at most

/** The figure's parts, placed: `angles` are their measures, `names` what a screen reader calls each part. */
export function pickableOf(
  drawing: SimilarLayout, parts: Parts, angles: Record<string, number>, round: number, name: (part: Part) => string,
  frame: SimilarLayout['frame'] = drawing.frame,
): Pickable {
  // Each point and length where its piece is drawn.
  const where: Record<string, Vec> = {}
  const hits: Record<string, [Vec, Vec]> = {}
  for (const { dx, dy, piece } of drawing.pieces) {
    const at = (p: Vec): Vec => [p[0] + dx, p[1] + dy]
    for (const [id, p] of Object.entries(piece.points)) where[id] = at(p)
    for (const [id, [p, q]] of Object.entries(piece.hits)) hits[id] = [at(p), at(q)]
  }
  const segments = parts.lengths
    .filter((l) => hits[l.id])
    .map((l: LengthPart) => {
      const [from, to] = hits[l.id]
      return { id: l.id, kind: 'side', from, to, name: name({ kind: 'line', key: l.id }) }
    })

  const wedges = parts.angles
    .filter((a) => where[a.at] && where[a.from] && where[a.to])
    .map((a: AnglePart) => {
      const v = where[a.at]
      let [e1, e2] = [unit(sub(where[a.from], v)), unit(sub(where[a.to], v))]
      // Clockwise on the page from e1 to e2, the way sectorPath draws.
      if (cross(e1, e2) < 0) [e1, e2] = [e2, e1]
      const r = Math.min(WEDGE, 0.45 * Math.min(len(sub(where[a.from], v)), len(sub(where[a.to], v))))
      const mid = unit(add(e1, e2))
      const anchor = add(v, mul(mid, r))
      const measure = angles[a.id] ?? 0
      return {
        key: a.id, wedge: sectorPath(v, e1, e2, r, true, false), anchor, measure,
        ghost: { at: add(v, mul(mid, r + 16)), text: `${roundTo(measure, round)}°` },
      }
    })

  const spots = parts.points
    .filter((p) => where[p.id])
    .map((p) => ({ key: p.id, at: where[p.id], line: null, name: name({ kind: 'point', key: p.id }) }))

  const angleIds = new Set(parts.angles.map((a) => a.id))
  const labels = drawing.pieces.flatMap(({ piece }) => piece.labels.map((l) => ({ part: angleIds.has(l.part) ? `angle:${l.part}` : l.part })))
  return { frame, segments, angles: wedges, spots, labels }
}

/** The part a placed label belongs to: a side's or angle's by its id, a point's name by `v` and the point's. */
export function partOfLabel(label: string, parts: Parts): Part | null {
  if (parts.lengths.some((l) => l.id === label)) return { kind: 'line', key: label }
  if (parts.angles.some((a) => a.id === label)) return { kind: 'angle', key: label }
  if (label.startsWith('v') && parts.points.some((p) => p.id === label.slice(1))) return { kind: 'point', key: label.slice(1) }
  return null
}
