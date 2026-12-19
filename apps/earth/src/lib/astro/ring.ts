// Things placed around a center: the Moon at 8 (or 4) places around Earth,
// Earth at 4 or 8 places around the Sun. Orbits run counterclockwise as seen
// from above the North Pole. Angles here are screen angles in radians
// (0 = right, y down), so counterclockwise on the page is a falling angle.

import { DEG, type Point } from '../shared/geom'
import { letter } from '../shared/placement'
import { SUNLIGHT_FROM, normalize, type SunSide } from './lighting'

export interface RingSpot {
  /** The position's index around the ring, from 0 at the start, counterclockwise. */
  index: number
  /** Screen angle from the center, radians. */
  angle: number
  at: Point
}

/** `count` spots around a ring of radius (rx, ry), starting at `start` and going counterclockwise. */
export function ringSpots(center: Point, rx: number, ry: number, count: number, start: number): RingSpot[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = start - (index * 2 * Math.PI) / count
    return { index, angle, at: { x: center.x + rx * Math.cos(angle), y: center.y + ry * Math.sin(angle) } }
  })
}

/**
 * Where the Moon is on the orbit view for a phase angle: new moon sits
 * between Earth and the Sun, and the Moon moves counterclockwise from there.
 */
export function moonOrbitAngle(phaseAngle: number, sun: SunSide): number {
  return SUNLIGHT_FROM[sun] - normalize(phaseAngle) * DEG
}

/** The eight (or four) phase angles on the orbit view, from new moon round. */
export const orbitPhaseAngles = (count: 4 | 8) => Array.from({ length: count }, (_, i) => (i * 360) / count)

/**
 * Letters for the positions: `first` gets A, then B, C … going round in
 * `direction`. "Which position is A" is a setting so a test can't be learned
 * from last year's.
 */
export function positionLetters(count: number, first: number, direction: 'counterclockwise' | 'clockwise' = 'counterclockwise'): string[] {
  const out: string[] = Array(count)
  for (let k = 0; k < count; k++) {
    const i = direction === 'counterclockwise' ? (first + k) % count : (first - k + count) % count
    out[i] = letter(k)
  }
  return out
}

/** A label's anchor just outside a spot, pushed straight out from the center. */
export function outward(center: Point, spot: Point, by: number): Point {
  const dx = spot.x - center.x
  const dy = spot.y - center.y
  const len = Math.hypot(dx, dy) || 1
  return { x: spot.x + (dx / len) * by, y: spot.y + (dy / len) * by }
}

/**
 * Small arrows along the ring halfway between spots, pointing the way the
 * orbit goes: each is a short arc as points plus the direction at its end.
 */
export function orbitArrows(center: Point, rx: number, ry: number, count: number, start: number, arcDeg = 14) {
  return Array.from({ length: count }, (_, i) => {
    const mid = start - ((i + 0.5) * 2 * Math.PI) / count
    const half = (arcDeg / 2) * DEG
    const pts: Point[] = []
    for (let k = 0; k <= 6; k++) {
      const a = mid + half - (k / 6) * 2 * half
      pts.push({ x: center.x + rx * Math.cos(a), y: center.y + ry * Math.sin(a) })
    }
    const end = pts[pts.length - 1]
    const before = pts[pts.length - 2]
    return { points: pts, tip: end, angle: Math.atan2(end.y - before.y, end.x - before.x) }
  })
}

// ---- Seasons ----

/** The four dates in the order Earth reaches them going counterclockwise round the Sun. */
export const SEASON_DATES = [
  { id: 'mar', date: 'Mar 21', north: 'Spring', south: 'Fall', name: 'Vernal equinox' },
  { id: 'jun', date: 'Jun 21', north: 'Summer', south: 'Winter', name: 'Summer solstice' },
  { id: 'sep', date: 'Sep 23', north: 'Fall', south: 'Spring', name: 'Autumnal equinox' },
  { id: 'dec', date: 'Dec 21', north: 'Winter', south: 'Summer', name: 'Winter solstice' },
] as const
export type SeasonDate = (typeof SEASON_DATES)[number]['id']

/** The eight dates for eight positions: the four above with the months halfway between. */
export const EIGHT_DATES = ['Mar 21', 'May 6', 'Jun 21', 'Aug 7', 'Sep 23', 'Nov 7', 'Dec 21', 'Feb 4'] as const

/**
 * How the North Pole leans relative to the Sun at a date, for drawing one
 * Earth on its orbit. Axes stay parallel all year, so the lean is fixed in
 * space; seen from the Sun it is toward in June, away in December and
 * sideways at the equinoxes. Returns −1 (away) to 1 (toward).
 */
export function leanTowardSun(dateIndex: number, count: 4 | 8 = 4): number {
  // Index 0 is March: sideways. A quarter of the way round (June) is toward.
  return Math.sin((dateIndex / count) * 2 * Math.PI)
}
