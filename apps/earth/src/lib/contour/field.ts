// A surface to draw contour lines on: land elevation for the Topographic Map,
// air pressure or temperature for the Weather Map. A field is a grid of values;
// the presets build correct-looking land and weather from a few smooth shapes,
// jittered by the figure's seed so "New map" gives a new one.
//
// Grid coordinates run from (0, 0) at the top left to (nx − 1, ny − 1); the
// caller scales them to the figure.

import { seededRandom } from '$shared/particles/random'
import type { Point } from '../shared/geom'

export interface Field {
  nx: number
  ny: number
  values: Float64Array
}

export const valueAt = (f: Field, i: number, j: number) => f.values[j * f.nx + i]

/** A field from a function of grid position. */
export function fieldFrom(nx: number, ny: number, z: (x: number, y: number) => number): Field {
  const values = new Float64Array(nx * ny)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) values[j * nx + i] = z(i, j)
  return { nx, ny, values }
}

/** The value anywhere on the grid, blended from the four grid points around it. */
export function sample(f: Field, x: number, y: number): number {
  const cx = Math.min(f.nx - 1, Math.max(0, x))
  const cy = Math.min(f.ny - 1, Math.max(0, y))
  const i = Math.min(f.nx - 2, Math.floor(cx))
  const j = Math.min(f.ny - 2, Math.floor(cy))
  const tx = cx - i
  const ty = cy - j
  const top = valueAt(f, i, j) * (1 - tx) + valueAt(f, i + 1, j) * tx
  const bottom = valueAt(f, i, j + 1) * (1 - tx) + valueAt(f, i + 1, j + 1) * tx
  return top * (1 - ty) + bottom * ty
}

/** Values along the line from a to b, for a profile: distance along the line (grid units) and value. */
export function profile(f: Field, a: Point, b: Point, steps = 120): { at: number; value: number }[] {
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  return Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps
    return { at: t * len, value: sample(f, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t) }
  })
}

export function range(f: Field): { min: number; max: number } {
  let min = Infinity
  let max = -Infinity
  for (const v of f.values) {
    if (v < min) min = v
    if (v > max) max = v
  }
  return { min, max }
}

/** A smooth bump: height h at (x, y), spread sx across and sy down, turned by `turn` radians. */
export interface Bump {
  x: number
  y: number
  sx: number
  sy: number
  h: number
  turn?: number
  /** Spread on the +x side instead of sx: one steep side and one gentle side. */
  sxPlus?: number
}

export function bumpAt(b: Bump, x: number, y: number): number {
  const c = Math.cos(b.turn ?? 0)
  const s = Math.sin(b.turn ?? 0)
  const dx = (x - b.x) * c + (y - b.y) * s
  const dy = -(x - b.x) * s + (y - b.y) * c
  const sx = dx > 0 && b.sxPlus ? b.sxPlus : b.sx
  return b.h * Math.exp(-((dx / sx) ** 2 + (dy / b.sy) ** 2))
}

export const bumpsField = (nx: number, ny: number, bumps: Bump[], base = 0) =>
  fieldFrom(nx, ny, (x, y) => bumps.reduce((z, b) => z + bumpAt(b, x, y), base))

// ---- Land ----

export const TERRAINS = {
  hill: 'One hill',
  twoPeaks: 'Two peaks with a saddle',
  ridge: 'Ridge',
  valley: 'Stream valley',
  depression: 'Hill with a depression',
  steep: 'Steep side and gentle side',
} as const
export type Terrain = keyof typeof TERRAINS

export type Side = 'north' | 'east' | 'south' | 'west'

export interface Land {
  field: Field
  /** The hilltop(s), for the × mark. */
  peaks: Point[]
  /** The stream's course, upstream first, for the Stream valley. */
  stream?: Point[]
  /** The depression's center. */
  depression?: Point
}

/**
 * Land of the chosen kind, with heights from `base` up to about `top` (in the
 * map's units). The seed nudges positions and spreads so each map differs.
 */
export function land(kind: Terrain, nx: number, ny: number, base: number, top: number, seed: number, steepSide: Side = 'east'): Land {
  const rnd = seededRandom(seed)
  const j = (amount: number) => (rnd() - 0.5) * 2 * amount
  const h = top - base
  const cx = nx * (0.5 + j(0.06))
  const cy = ny * (0.5 + j(0.06))
  const spread = Math.min(nx, ny) * (0.3 + j(0.04))
  switch (kind) {
    case 'hill': {
      const b = { x: cx, y: cy, sx: spread * 1.2, sy: spread, h, turn: j(0.6) }
      return { field: bumpsField(nx, ny, [b], base), peaks: [{ x: cx, y: cy }] }
    }
    case 'twoPeaks': {
      const a = { x: nx * (0.32 + j(0.04)), y: cy, sx: spread * 0.7, sy: spread * 0.8, h }
      const b = { x: nx * (0.68 + j(0.04)), y: cy + j(ny * 0.06), sx: spread * 0.7, sy: spread * 0.8, h: h * (0.8 + j(0.1)) }
      return { field: bumpsField(nx, ny, [a, b], base), peaks: [a, b].map(({ x, y }) => ({ x, y })) }
    }
    case 'ridge': {
      const b = { x: cx, y: cy, sx: nx * 0.42, sy: spread * 0.55, h, turn: j(0.5) }
      return { field: bumpsField(nx, ny, [b], base), peaks: [{ x: cx, y: cy }] }
    }
    case 'steep': {
      // Spread on the steep side is a third of the other side's.
      const turn = { east: 0, south: Math.PI / 2, west: Math.PI, north: -Math.PI / 2 }[steepSide]
      const b = { x: cx, y: cy, sx: spread * 1.3, sxPlus: spread * 0.45, sy: spread, h, turn }
      return { field: bumpsField(nx, ny, [b], base), peaks: [{ x: cx, y: cy }] }
    }
    case 'depression': {
      const hill = { x: cx, y: cy, sx: spread * 1.2, sy: spread, h }
      const pit = { x: cx + j(spread * 0.15), y: cy + j(spread * 0.15), sx: spread * 0.28, sy: spread * 0.24, h: -h * 0.45 }
      return { field: bumpsField(nx, ny, [hill, pit], base), peaks: [], depression: { x: pit.x, y: pit.y } }
    }
    case 'valley': {
      // Land sloping down to the south with a stream cut into it; contours
      // bend into V's that point upstream (north).
      const wiggle = nx * 0.08
      // Drawn once, so the course is one smooth curve (not fresh jitter at every call).
      const mid = nx * (0.5 + j(0.02))
      const phase = rnd()
      const course = (y: number) => mid + wiggle * Math.sin((y / ny) * Math.PI * 1.6 + phase)
      const width = nx * 0.12
      const field = fieldFrom(nx, ny, (x, y) => {
        const slope = base + h * (1 - y / (ny - 1))
        const cut = h * 0.35 * Math.exp(-Math.abs(x - course(y)) / width) * (0.4 + (0.6 * y) / ny)
        return slope - cut
      })
      const stream: Point[] = []
      for (let y = 0; y < ny; y += 0.5) stream.push({ x: course(y), y })
      return { field, peaks: [], stream }
    }
  }
}

// ---- Weather ----

export const WEATHER_SETUPS = { lowWithFronts: 'Low with fronts', highAndLow: 'High and low', lowOnly: 'Low only' } as const
export type WeatherSetup = keyof typeof WEATHER_SETUPS

export interface Weather {
  pressure: Field
  temperature: Field
  lows: Point[]
  highs: Point[]
  /** Front lines from the low outward, in grid coordinates. */
  coldFront?: Point[]
  warmFront?: Point[]
  /** Where each air mass label goes. */
  airMasses: { id: 'cP' | 'mT' | 'cA' | 'mP' | 'cT'; at: Point }[]
}

/**
 * A mid-latitude weather map for the setup. Pressure: a low (about 992 mb)
 * and, where asked, a high (about 1028 mb) to its east. Temperature: warm to
 * the south, cold to the north, with warm air pushed north between the fronts.
 * The cold front trails south-west from the low and the warm front runs east,
 * both along troughs in the pressure.
 */
export function weather(setup: WeatherSetup, nx: number, ny: number, seed: number): Weather {
  const rnd = seededRandom(seed)
  const j = (amount: number) => (rnd() - 0.5) * 2 * amount
  const low = { x: nx * (0.35 + j(0.05)), y: ny * (0.35 + j(0.05)) }
  const high = { x: nx * (0.75 + j(0.04)), y: ny * (0.6 + j(0.06)) }
  const s = Math.min(nx, ny)
  const bumps: Bump[] = [{ ...low, sx: s * 0.42, sy: s * 0.38, h: -26 }]
  if (setup !== 'lowOnly') bumps.push({ ...high, sx: s * 0.4, sy: s * 0.36, h: 14 })
  let coldFront: Point[] | undefined
  let warmFront: Point[] | undefined
  if (setup === 'lowWithFronts') {
    coldFront = curveFrom(low, [
      { x: -s * 0.12, y: s * 0.2 },
      { x: -s * 0.2, y: s * 0.42 },
      { x: -s * 0.32, y: s * 0.62 },
    ])
    warmFront = curveFrom(low, [
      { x: s * 0.18, y: s * 0.05 },
      { x: s * 0.34, y: s * 0.14 },
    ])
    // Troughs along the fronts, so isobars kink where the fronts cross them.
    for (const line of [coldFront, warmFront])
      for (let k = 1; k < line.length; k++) bumps.push({ x: line[k].x, y: line[k].y, sx: s * 0.07, sy: s * 0.07, h: -2.2 })
  }
  const pressure = bumpsField(nx, ny, bumps, 1016)
  // The warm sector: east of the cold front and south of the warm front.
  const warmSector = (x: number, y: number) =>
    !!coldFront && !!warmFront && y > low.y && x > xOnLine(coldFront, y) && y > yOnLine(warmFront, x)
  const temperature = fieldFrom(nx, ny, (x, y) => 30 + 45 * (y / (ny - 1)) + (warmSector(x, y) ? 8 : 0) + 3 * Math.sin(x / 9))
  const airMasses: Weather['airMasses'] = []
  if (setup === 'lowWithFronts') {
    airMasses.push({ id: 'cP', at: { x: low.x - s * 0.3, y: low.y - s * 0.1 } })
    airMasses.push({ id: 'mT', at: { x: low.x + s * 0.18, y: low.y + s * 0.4 } })
  }
  return { pressure, temperature, lows: [low], highs: setup === 'lowOnly' ? [] : [high], coldFront, warmFront, airMasses }
}

const curveFrom = (start: Point, offsets: Point[]) => [start, ...offsets.map((o) => ({ x: start.x + o.x, y: start.y + o.y }))]

/** The line's x at height y (a line running mostly down the page), held at its ends. */
function xOnLine(line: Point[], y: number): number {
  for (let k = 1; k < line.length; k++) {
    const a = line[k - 1]
    const b = line[k]
    if ((y - a.y) * (y - b.y) <= 0 && a.y !== b.y) return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y)
  }
  return y < line[0].y ? line[0].x : line.at(-1)!.x
}

/** The line's y at x (a line running mostly across the page), held at its ends. */
function yOnLine(line: Point[], x: number): number {
  for (let k = 1; k < line.length; k++) {
    const a = line[k - 1]
    const b = line[k]
    if ((x - a.x) * (x - b.x) <= 0 && a.x !== b.x) return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)
  }
  return x < line[0].x ? line[0].y : line.at(-1)!.y
}
