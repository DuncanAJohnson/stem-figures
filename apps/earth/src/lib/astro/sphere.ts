// A globe on paper: latitude and longitude projected onto a circle, seen from
// any side (orthographic, like a photo of a globe), from straight above a
// pole, or unrolled flat. Used by the Latitude and Longitude Globe, Seasons
// (each Earth on its orbit) and Moon Phases (the Earth in the middle).
//
// Lines come back as runs of screen points: a parallel that goes round the
// back of the globe breaks into the parts you can see.

import { DEG, type Point } from '../shared/geom'

export interface GlobeView {
  /** The globe's middle and radius on the figure, in px. */
  cx: number
  cy: number
  r: number
  /** The meridian facing the viewer, in degrees east (west negative). */
  lon0: number
  /** How far the North Pole leans toward the viewer, in degrees (−90 to 90). 0 sees the Equator edge on. */
  tilt: number
  /** Turns the whole picture on the page, in degrees clockwise: how an axial tilt looks from the side. */
  roll: number
}

export interface Projected extends Point {
  /** On the side facing the viewer. */
  front: boolean
}

/** Where a latitude and longitude land on the globe's picture. */
export function project(lat: number, lon: number, v: GlobeView): Projected {
  const phi = lat * DEG
  const lam = (lon - v.lon0) * DEG
  const phi0 = v.tilt * DEG
  const x = Math.cos(phi) * Math.sin(lam)
  const y = Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(lam)
  const z = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lam)
  const rr = v.roll * DEG
  const X = x * Math.cos(rr) + y * Math.sin(rr)
  const Y = -x * Math.sin(rr) + y * Math.cos(rr)
  return { x: v.cx + v.r * X, y: v.cy - v.r * Y, front: z >= -1e-9 }
}

/** Splits projected points into the runs on the front of the globe. */
export function frontRuns(points: Projected[]): Point[][] {
  const runs: Point[][] = []
  let run: Point[] = []
  for (const p of points) {
    if (p.front) run.push({ x: p.x, y: p.y })
    else if (run.length) {
      runs.push(run)
      run = []
    }
  }
  if (run.length) runs.push(run)
  // A full circle seen from the front starts and ends at the same place: join it.
  if (runs.length > 1) {
    const first = runs[0][0]
    const last = runs[runs.length - 1].at(-1)!
    if (Math.hypot(first.x - last.x, first.y - last.y) < 1e-6) runs[0] = [...runs.pop()!, ...runs[0].slice(1)]
  }
  return runs.filter((r) => r.length > 1)
}

/** A parallel (line of latitude) as visible runs. */
export function parallel(lat: number, v: GlobeView, stepDeg = 2): Point[][] {
  const pts: Projected[] = []
  for (let lon = -180; lon <= 180; lon += stepDeg) pts.push(project(lat, lon, v))
  return frontRuns(pts)
}

/** A meridian (line of longitude) from pole to pole, as visible runs. */
export function meridian(lon: number, v: GlobeView, stepDeg = 2): Point[][] {
  const pts: Projected[] = []
  for (let lat = -90; lat <= 90; lat += stepDeg) pts.push(project(lat, lon, v))
  return frontRuns(pts)
}

/** The latitudes every `step` degrees between the poles, not counting the poles. */
export const latitudesEvery = (step: number) => {
  const out: number[] = []
  for (let lat = -90 + step; lat < 90 - 1e-9; lat += step) out.push(Number(lat.toFixed(6)))
  return out
}

/** The longitudes every `step` degrees, from 180° W up to but not including 180° E. */
export const longitudesEvery = (step: number) => {
  const out: number[] = []
  for (let lon = -180; lon < 180 - 1e-9; lon += step) out.push(Number(lon.toFixed(6)))
  return out
}

/**
 * The special parallels for an axial tilt: the Tropics at ± the tilt and the
 * polar circles at ± (90° − tilt). They move with the tilt, so a "what if the
 * tilt were 40°?" figure stays right.
 */
export function specialParallels(tilt: number) {
  return {
    tropicOfCancer: tilt,
    tropicOfCapricorn: -tilt,
    arcticCircle: 90 - tilt,
    antarcticCircle: -(90 - tilt),
  }
}

/** "40° N", "30° W", "0°". Latitude and longitude labels always name the hemisphere. */
export function formatLat(lat: number): string {
  const a = Math.abs(Number(lat.toFixed(4)))
  return a === 0 ? '0°' : `${a}° ${lat > 0 ? 'N' : 'S'}`
}
export function formatLon(lon: number): string {
  const l = ((((lon + 180) % 360) + 360) % 360) - 180
  const a = Math.abs(Number(l.toFixed(4)))
  if (a === 0) return '0°'
  if (a === 180) return '180°'
  return `${a}° ${l > 0 ? 'E' : 'W'}`
}

// ---- Looking down on a pole ----

export interface PoleView {
  cx: number
  cy: number
  r: number
  pole: 'north' | 'south'
  /** How far out the picture goes: 0 shows only the pole, 90 reaches the Equator. */
  reachDeg: number
}

/**
 * A point seen from straight above a pole (azimuthal equidistant): parallels
 * become circles, meridians spokes. Above the North Pole the Prime Meridian
 * points down the page and east runs counterclockwise, as Regents maps draw it.
 */
export function projectPolar(lat: number, lon: number, v: PoleView): Point & { inside: boolean } {
  const fromPole = v.pole === 'north' ? 90 - lat : 90 + lat
  const rho = (fromPole / v.reachDeg) * v.r
  // North: 0° at the bottom, east counterclockwise. South: east clockwise.
  const a = (v.pole === 'north' ? -90 + lon : -90 - lon) * DEG
  return { x: v.cx + rho * Math.cos(a), y: v.cy - rho * Math.sin(a), inside: fromPole <= v.reachDeg + 1e-9 }
}

// ---- Flat map ----

export interface FlatView {
  left: number
  top: number
  width: number
  height: number
  /** The edges, in degrees. */
  west: number
  east: number
  north: number
  south: number
}

/** Equirectangular: longitude across, latitude up, in straight lines. */
export function projectFlat(lat: number, lon: number, v: FlatView): Point {
  return {
    x: v.left + ((lon - v.west) / (v.east - v.west)) * v.width,
    y: v.top + ((v.north - lat) / (v.north - v.south)) * v.height,
  }
}

// ---- Polaris ----

/**
 * The Polaris figure: an observer on a circle at `lat`, their horizon (the
 * tangent there) and the line to Polaris (parallel to the axis). The angle
 * between them equals the latitude.
 */
export function polarisFigure(c: Point, r: number, lat: number, horizonHalf = r * 0.75) {
  const a = lat * DEG
  const observer = { x: c.x + r * Math.cos(a), y: c.y - r * Math.sin(a) }
  // The horizon is perpendicular to the radius at the observer.
  const tx = Math.sin(a)
  const ty = Math.cos(a)
  const horizon: [Point, Point] = [
    { x: observer.x - tx * horizonHalf, y: observer.y - ty * horizonHalf },
    { x: observer.x + tx * horizonHalf, y: observer.y + ty * horizonHalf },
  ]
  const toPolaris: [Point, Point] = [observer, { x: observer.x, y: observer.y - r * 0.8 }]
  return { observer, horizon, toPolaris, altitude: lat }
}
