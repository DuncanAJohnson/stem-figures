// An orbit as an ellipse with the Sun at one focus. Eccentricity is
// e = d / L: the distance between the foci over the length of the major axis.
// The Orbit generator prints at a true size so students can measure d and L
// with a ruler and get e back; Seasons uses only the flattened ring.

import { DEG, type Point } from '../shared/geom'

/** Eccentricities from the Solar System Data table in the NY reference tables. */
export const ORBIT_PRESETS = {
  mercury: { name: 'Mercury', e: 0.206 },
  venus: { name: 'Venus', e: 0.007 },
  earth: { name: 'Earth', e: 0.017 },
  mars: { name: 'Mars', e: 0.093 },
  jupiter: { name: 'Jupiter', e: 0.048 },
  saturn: { name: 'Saturn', e: 0.054 },
  uranus: { name: 'Uranus', e: 0.047 },
  neptune: { name: 'Neptune', e: 0.009 },
  halley: { name: 'Halley’s comet', e: 0.967 },
  circle: { name: 'Circle', e: 0 },
} as const

/** CSS pixels per centimeter: SVG and print both use 96 px to the inch. */
export const PX_PER_CM = 96 / 2.54

export interface Orbit {
  center: Point
  /** Half the major axis, px. */
  a: number
  /** Half the minor axis, px. */
  b: number
  /** Center to each focus, px. */
  c: number
  e: number
  /** The Sun's focus (left) and the empty one (right), for a horizontal orbit. */
  sun: Point
  emptyFocus: Point
  perihelion: Point
  aphelion: Point
}

/** An orbit with the major axis `majorAxisPx` long, lying horizontally, the Sun at the left focus. */
export function orbit(center: Point, majorAxisPx: number, e: number): Orbit {
  const a = majorAxisPx / 2
  const ec = Math.min(0.99, Math.max(0, e))
  const c = a * ec
  const b = a * Math.sqrt(1 - ec * ec)
  return {
    center,
    a,
    b,
    c,
    e: ec,
    sun: { x: center.x - c, y: center.y },
    emptyFocus: { x: center.x + c, y: center.y },
    perihelion: { x: center.x - a, y: center.y },
    aphelion: { x: center.x + a, y: center.y },
  }
}

/** The eccentricity a student gets from measuring: d / L, rounded to the thousandth as the reference tables do. */
export const eccentricityFrom = (d: number, L: number) => Math.round((d / L) * 1000) / 1000

/**
 * Where the planet is at a true anomaly ν (degrees from perihelion, going
 * counterclockwise on the page), measured from the Sun's focus:
 * r = a(1 − e²) / (1 + e cos ν).
 */
export function pointAt(o: Orbit, nuDeg: number): Point {
  const nu = nuDeg * DEG
  const r = (o.a * (1 - o.e * o.e)) / (1 + o.e * Math.cos(nu))
  // Perihelion is to the left of the Sun, so ν = 0 points left.
  return { x: o.sun.x - r * Math.cos(nu), y: o.sun.y + r * Math.sin(nu) }
}

/** The SVG path for the whole orbit. */
export const orbitPath = (o: Orbit) =>
  `M${o.center.x - o.a} ${o.center.y}A${o.a} ${o.b} 0 1 0 ${o.center.x + o.a} ${o.center.y}A${o.a} ${o.b} 0 1 0 ${o.center.x - o.a} ${o.center.y}Z`

/** The true anomaly (degrees) at mean anomaly M (degrees), solving Kepler's equation M = E − e sin E. */
export function trueAnomaly(e: number, meanDeg: number): number {
  const M = meanDeg * DEG
  let E = e < 0.8 ? M : Math.PI
  for (let k = 0; k < 50; k++) {
    const step = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
    E -= step
    if (Math.abs(step) < 1e-12) break
  }
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2))
  return nu / DEG
}

/**
 * Kepler's second law: wedges from the Sun swept in equal times, as polygons.
 * Each wedge covers `spanDeg` of mean anomaly (the same time), starting at
 * the given mean anomalies, so their areas really match.
 */
export function equalAreaWedges(o: Orbit, startsDeg: number[], spanDeg: number, steps = 40): Point[][] {
  return startsDeg.map((m0) => {
    const pts: Point[] = [o.sun]
    for (let k = 0; k <= steps; k++) pts.push(pointAt(o, trueAnomaly(o.e, m0 + (spanDeg * k) / steps)))
    return pts
  })
}

/** A polygon's area (shoelace), for checking wedges. */
export function polygonArea(pts: Point[]): number {
  let s = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % pts.length]
    s += p.x * q.y - q.x * p.y
  }
  return Math.abs(s) / 2
}

/**
 * A flattened ring for the Seasons orbit seen from the side: a near-circle in
 * perspective, the Sun at its middle. It is deliberately not an eccentric
 * orbit, so the picture doesn't suggest distance causes the seasons.
 */
export const perspectiveRing = (rx: number, squash = 0.45) => ({ rx, ry: rx * squash })
