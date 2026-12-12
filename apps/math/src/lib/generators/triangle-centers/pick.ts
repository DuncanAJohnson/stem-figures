// What the teacher can click on a triangle centers figure, for PickLayer.svelte:
// each corner, angle, side, segment of the construction, point on a side and
// the center. Keys follow the settings' own names, so a popup knows what it
// changes:
//   line  AB          a whole side (when it isn't split into labeled parts)
//   line  ABa, cA…    a segment (see settings.ts)
//   angle A           the triangle's angle at A
//   point vA          corner A, for its name
//   point pAB         the point on AB, for its name
//   point o           the center, for its name
// A label on the figure opens the popup of the part it labels.

import { sectorPath } from '$lib/labeling/marks.js'
import type { Part, Pickable } from '$lib/labeling/pick.js'
import { add, cross, dot, len, mul, sub, unit, type Vec } from '$lib/shapes/vec.js'
import { OPPOSITE, type Side, type Vertex } from '../triangle/solve.js'
import type { CentersLayout, RightAngle } from './layout.js'
import { ANGLES, SEGMENTS, SIDES, sidesInParts, type Segment, type Settings } from './settings.js'

const ON = 0.5 // how close (in figure units) counts as the same place

/** The parts of the figure to click, with `name(id)` for what a screen reader hears. */
export function pickableOf(d: CentersLayout, s: Settings, name: (part: Part) => string): Pickable {
  const P = Object.fromEntries(ANGLES.map((v, i) => [v, d.corners[i]])) as Record<Vertex, Vec>
  const parts = sidesInParts(s)
  const line = (key: string) => name({ kind: 'line', key })
  const atCorner = (p: Vec) => d.corners.some((c) => len(sub(c, p)) < ON)

  const segments: Pickable['segments'] = [
    ...SIDES.filter((side) => !parts.includes(side)).map((side) => ({ id: side, kind: 'side', from: P[side[0] as Vertex], to: P[side[1] as Vertex], name: line(side) })),
    ...SEGMENTS.flatMap((id) => {
      const ends = d.ends[id]
      // An altitude that is a side (in a right triangle) is clicked as the side.
      if (!ends || len(sub(ends[1], ends[0])) <= 1 || (atCorner(ends[0]) && atCorner(ends[1]))) return []
      return [{ id, kind: 'segment', from: ends[0], to: ends[1], name: line(id) }]
    }),
  ]

  const angles: Pickable['angles'] = ANGLES.map((v) => {
    const [a, b] = ANGLES.filter((w) => w !== v)
    let [e1, e2] = [unit(sub(P[a], P[v])), unit(sub(P[b], P[v]))]
    if (cross(e1, e2) < 0) [e1, e2] = [e2, e1] // clockwise on the page, from e1 round to e2
    const r = Math.min(34, 0.45 * Math.min(len(sub(P[a], P[v])), len(sub(P[b], P[v]))))
    const measure = (Math.acos(Math.max(-1, Math.min(1, dot(e1, e2)))) * 180) / Math.PI
    return { key: v, wedge: sectorPath(P[v], e1, e2, r, true, false), anchor: add(P[v], mul(unit(add(e1, e2)), r * 0.7)), measure }
  })

  const center = d.center && !atCorner(d.center) ? d.center : null
  const spots: Pickable['spots'] = [
    ...ANGLES.map((v) => ({ key: `v${v}`, at: P[v], line: null, name: name({ kind: 'point', key: `v${v}` }) })),
    ...SIDES.flatMap((side) => {
      const at = d.points[side]
      if (!at || atCorner(at) || (center && len(sub(center, at)) < ON)) return []
      return [{ key: `p${side}`, at, line: null, name: name({ kind: 'point', key: `p${side}` }) }]
    }),
    ...(center ? [{ key: 'o', at: center, line: null, name: name({ kind: 'point', key: 'o' }) }] : []),
  ]

  return { frame: d.frame, segments, angles, spots, labels: d.labels }
}

/** A path through points, closed or not. */
const path = (pts: Vec[], closed: boolean) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') + (closed ? ' Z' : '')

/**
 * The right-angle squares where a line meets a side, to click on or off:
 * `hit` is where a click lands (the square, a little bigger, clear of the
 * corner so the point there is still clicked), and `outline` the square, to
 * light up. A right triangle's own corner square is set in its angle's popup.
 */
export function squaresToClick(d: Pick<CentersLayout, 'rightAngles'>): { id: Side; shown: boolean; hit: string; outline: string }[] {
  const at = (r: RightAngle, a: number, u: number) => add(r.corner, add(mul(r.along, a), mul(r.up, u)))
  return d.rightAngles
    .filter((r): r is RightAngle & { id: Side } => (SIDES as readonly string[]).includes(r.id))
    .map((r) => {
      const [lo, hi] = [Math.min(5, r.size / 2.5), r.size + 4]
      return {
        id: r.id,
        shown: r.shown,
        hit: path([at(r, lo, lo), at(r, hi, lo), at(r, hi, hi), at(r, lo, hi)], true),
        outline: path([at(r, r.size, 0), at(r, r.size, r.size), at(r, 0, r.size)], false),
      }
    })
}

/** The part a label on the figure belongs to, whose popup clicking it opens. */
export function partOfLabel(label: string): Part | null {
  if ((SIDES as readonly string[]).includes(label) || (SEGMENTS as readonly string[]).includes(label)) return { kind: 'line', key: label }
  if ((ANGLES as readonly string[]).includes(label)) return { kind: 'angle', key: label }
  if (/^v[ABC]$/.test(label) || /^p(AB|BC|CA)$/.test(label) || label === 'o') return { kind: 'point', key: label }
  if (/^f[ABC]$/.test(label)) return { kind: 'point', key: `p${OPPOSITE[label[1] as Vertex]}` } // an altitude's foot
  return null
}

/** Whether a part is still on the figure, so its popup can stay open. A whole side always is. */
export function stillThere(part: Part, pick: Pickable) {
  if (part.kind === 'line') return (SIDES as readonly string[]).includes(part.key) || pick.segments.some((g) => g.id === part.key)
  if (part.kind === 'angle') return true
  return pick.spots.some((p) => p.key === part.key) || /^v[ABC]$/.test(part.key)
}

export type { Segment, Side }
