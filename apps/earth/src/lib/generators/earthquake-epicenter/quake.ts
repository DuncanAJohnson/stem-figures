// One earthquake from a seed: where its epicenter is on the map, where the
// stations are, and each station's distance, S − P gap and arrival times.
// Distances are picked so the S − P gap lands on the rounding step (20 s,
// say) and the distance on a round 100 km, so a student reading the
// reference-table graph gets the table's numbers back. The stations are
// spread round the epicenter so every pair of circles crosses at a clear
// angle and no other point looks like a meeting of three circles.

import { seededRandom } from '$shared/particles/random'
import type { Point } from '$lib/shared/geom'
import { DEG } from '$lib/shared/geom'
import { MAX_KM, kmFromSP, pSeconds, roundTo, spSeconds } from '$lib/quake/travelTime'

/** The map, in px: 10 by 7 grid squares. */
export const SQUARE_PX = 48
export const MAP_W = SQUARE_PX * 10
export const MAP_H = SQUARE_PX * 7

/** Stations stay this far inside the map's edge, so their labels fit. */
const EDGE = 22
/** No station closer to the epicenter than this, px. */
const MIN_RADIUS = 56
/** Stations at least this far apart, px. */
const MIN_APART = 70
/** Every pair of circles crosses at no less than this angle, degrees. */
const MIN_CROSSING = 32
/** A pair's other crossing point stays this far from every other circle, px. */
const CLEAR_OF_OTHERS = 18

export interface Station {
  at: Point
  /** distance to the epicenter, km (a multiple of 100) */
  km: number
  /** circle radius, px */
  r: number
  /** S − P, seconds, on the rounding step */
  sp: number
  /** P travel time, seconds, on the rounding step */
  p: number
}

export interface Quake {
  epicenter: Point
  stations: Station[]
  kmPerPx: number
  /** Points where only two circles cross: decoys for the lettered choices. */
  pairPoints: Point[]
  /** false when the fallback layout had to be used */
  wellConditioned: boolean
}

/** Distances (km) whose S − P lands on a multiple of `step` seconds, rounded to 100 km. */
export function readableDistances(step: number): number[] {
  const out: number[] = []
  for (let k = 1; ; k++) {
    if (k * step > spSeconds(MAX_KM * 0.95)) break
    const km = Math.round(kmFromSP(k * step) / 100) * 100
    if (km > 0 && !out.includes(km)) out.push(km)
  }
  return out
}

/** How far (px) from `p` along `deg` before leaving the map, less the edge margin. */
function roomAlong(p: Point, deg: number): number {
  const dx = Math.cos(deg * DEG)
  const dy = -Math.sin(deg * DEG)
  const limits = [
    dx > 0 ? (MAP_W - EDGE - p.x) / dx : dx < 0 ? (EDGE - p.x) / dx : Infinity,
    dy > 0 ? (MAP_H - EDGE - p.y) / dy : dy < 0 ? (EDGE - p.y) / dy : Infinity,
  ]
  return Math.min(...limits)
}

/** The other point where two circles through `e` cross: `e` reflected across the line between their centers. */
export function otherCrossing(a: Point, b: Point, e: Point): Point {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const t = ((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy)
  const foot = { x: a.x + t * dx, y: a.y + t * dy }
  return { x: 2 * foot.x - e.x, y: 2 * foot.y - e.y }
}

/** The angle (0–90°) two circles cross at, at the epicenter: the angle between their radii there. */
export function crossingAngle(a: Point, b: Point, e: Point): number {
  const ua = Math.atan2(a.y - e.y, a.x - e.x)
  const ub = Math.atan2(b.y - e.y, b.x - e.x)
  const d = Math.abs(((ua - ub) / DEG) % 180)
  return Math.min(d, 180 - d)
}

/** Does the layout give circles that cross cleanly at one point? */
export function wellConditioned(e: Point, stations: { at: Point; r: number }[]): boolean {
  for (let i = 0; i < stations.length; i++) {
    for (let j = i + 1; j < stations.length; j++) {
      const a = stations[i]
      const b = stations[j]
      if (Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y) < MIN_APART) return false
      if (crossingAngle(a.at, b.at, e) < MIN_CROSSING) return false
      const q = otherCrossing(a.at, b.at, e)
      for (const [k, c] of stations.entries()) {
        if (k === i || k === j) continue
        if (Math.abs(Math.hypot(q.x - c.at.x, q.y - c.at.y) - c.r) < CLEAR_OF_OTHERS) return false
      }
    }
  }
  return true
}

/** Directions from the epicenter, spread so no two stations line up through it. */
function bearings(count: number, base: number, rand: () => number): number[] {
  if (count === 1) return [base]
  if (count === 2) return [base, base + 90 + (rand() - 0.5) * 40]
  // Spread evenly over a half turn (so no two radii are near parallel),
  // then every other one flipped to the far side.
  const jitter = count === 3 ? 20 : 10
  return Array.from({ length: count }, (_, i) => base + (i * 180) / count + (i % 2 ? 180 : 0) + (rand() - 0.5) * jitter)
}

function tryLayout(rand: () => number, count: number, kmPerPx: number, choices: number[]) {
  const e = { x: MAP_W * (0.25 + 0.5 * rand()), y: MAP_H * (0.25 + 0.5 * rand()) }
  const stations: Station[] = []
  for (const deg of bearings(count, rand() * 360, rand)) {
    const room = roomAlong(e, deg)
    const fits = choices.filter((km) => km / kmPerPx >= MIN_RADIUS && km / kmPerPx <= room)
    if (!fits.length) return null
    // Favor the farther half, so circles are big enough to draw with a compass.
    const km = fits[Math.min(fits.length - 1, Math.floor(fits.length * (0.35 + 0.65 * rand())))]
    const r = km / kmPerPx
    stations.push({ at: { x: e.x + r * Math.cos(deg * DEG), y: e.y - r * Math.sin(deg * DEG) }, km, r, sp: 0, p: 0 })
  }
  return { e, stations }
}

/**
 * The earthquake for a seed: its epicenter and `count` stations on a map of
 * `squareKm` grid squares, with times rounded to `step` seconds.
 */
export function makeQuake(seed: number, count: number, squareKm: number, step: number): Quake {
  const kmPerPx = squareKm / SQUARE_PX
  const choices = readableDistances(step)
  const rand = seededRandom(seed * 2654435761)
  let found: { e: Point; stations: Station[] } | null = null
  let good = false
  for (let attempt = 0; attempt < 500 && !good; attempt++) {
    const tried = tryLayout(rand, count, kmPerPx, choices)
    if (!tried) continue
    found ??= tried
    if (wellConditioned(tried.e, tried.stations)) {
      found = tried
      good = true
    }
  }
  // Never reached in practice (the tests try many seeds); a centered epicenter
  // with evenly spread stations keeps the figure drawable regardless.
  if (!found) {
    const e = { x: MAP_W / 2, y: MAP_H / 2 }
    const km = choices.filter((k) => k / kmPerPx <= MAP_H / 2 - EDGE).at(-1) ?? choices[0]
    found = {
      e,
      stations: Array.from({ length: count }, (_, i) => {
        const deg = 90 + (i * 360) / count
        const r = km / kmPerPx
        return { at: { x: e.x + r * Math.cos(deg * DEG), y: e.y - r * Math.sin(deg * DEG) }, km, r, sp: 0, p: 0 }
      }),
    }
  }
  const stations = found.stations.map((st) => ({ ...st, sp: roundTo(spSeconds(st.km), step), p: roundTo(pSeconds(st.km), step) }))
  const pairPoints: Point[] = []
  for (let i = 0; i < stations.length; i++)
    for (let j = i + 1; j < stations.length; j++) pairPoints.push(otherCrossing(stations[i].at, stations[j].at, found.e))
  return { epicenter: found.e, stations, kmPerPx, pairPoints, wellConditioned: good }
}
