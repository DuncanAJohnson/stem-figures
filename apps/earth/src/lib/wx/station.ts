// A station model: one weather station's readings arranged round a circle.
// The circle's fill is the sky cover, the barb shows the wind, and the
// numbers sit in fixed places: temperature upper left, dew point lower left,
// present weather and visibility left, coded pressure upper right, pressure
// trend right, precipitation lower right. Used by Station Model and, later,
// Weather Map.

import { DEG, r1, type Point } from '../shared/geom'

// ---- Which reference tables ----

/**
 * New York has two sets of reference tables that draw the station model a
 * little differently. The generator offers both; 2024 is the default.
 * Before building, check each flag against the printed tables.
 */
export const KEYS = {
  esrt2011: { name: '2011 Earth Science Reference Tables', coverIn: 'percent', precipitation: true },
  rtess2024: { name: '2024 Reference Tables for Earth and Space Sciences', coverIn: 'tenths', precipitation: false },
} as const
export type KeyId = keyof typeof KEYS

// ---- Pressure ----

/** Air pressure in mb as the station model writes it: the last three digits of the tenths. 1019.6 → "196", 998.2 → "982". */
export function codePressure(mb: number): string {
  const tenths = Math.round(mb * 10) % 1000
  return String(tenths).padStart(3, '0')
}

/** The coded pressure back as mb: below 500 put a 10 in front, otherwise a 9. "196" → 1019.6, "982" → 998.2. */
export function decodePressure(code: string): number {
  const n = Number(code)
  return n < 500 ? 1000 + n / 10 : 900 + n / 10
}

export type Trend = 'rising' | 'falling' | 'steady'

/** The pressure trend: the change in tenths of a mb, signed, and a mark for the way it went. +1.9 rising → "+19/". */
export function codeTrend(changeMb: number, trend: Trend): string {
  const tenths = Math.round(Math.abs(changeMb) * 10)
  const sign = changeMb < 0 ? '−' : '+'
  const mark = trend === 'rising' ? '/' : trend === 'falling' ? '\\' : '—'
  return `${sign}${tenths}${mark}`
}

// ---- Sky cover ----

/** Sky cover choices: the fraction of the circle filled, or obscured (an X). */
export const COVER_PERCENT = [
  { id: 'clear', name: 'Clear', fill: 0 },
  { id: '10', name: '10%', fill: 0.1 },
  { id: '25', name: '25%', fill: 0.25 },
  { id: '50', name: '50%', fill: 0.5 },
  { id: '75', name: '75%', fill: 0.75 },
  { id: '90', name: '90%', fill: 0.9 },
  { id: 'overcast', name: 'Overcast', fill: 1 },
  { id: 'obscured', name: 'Obscured', fill: -1 },
] as const

export const COVER_TENTHS = [
  ...Array.from({ length: 11 }, (_, k) => ({ id: `${k}/10`, name: k === 0 ? 'Clear (0/10)' : k === 10 ? 'Overcast (10/10)' : `${k}/10`, fill: k / 10 })),
  { id: 'obscured', name: 'Obscured', fill: -1 },
] as const

/**
 * The filled part of the circle for a sky cover fraction: a wedge clockwise
 * from the top. 0.1 is drawn as a vertical bar, 0.9 as a full circle with a
 * white bar, as the reference tables show them.
 */
export function coverShape(c: Point, r: number, fill: number): { kind: 'none' | 'wedge' | 'full' | 'bar' | 'fullWithGap' | 'x'; d?: string } {
  if (fill < 0) {
    const k = r * 0.7
    return { kind: 'x', d: `M${r1(c.x - k)} ${r1(c.y - k)}L${r1(c.x + k)} ${r1(c.y + k)}M${r1(c.x + k)} ${r1(c.y - k)}L${r1(c.x - k)} ${r1(c.y + k)}` }
  }
  if (fill <= 0.001) return { kind: 'none' }
  if (fill >= 0.999) return { kind: 'full' }
  if (Math.abs(fill - 0.1) < 0.01) return { kind: 'bar', d: `M${r1(c.x)} ${r1(c.y - r)}L${r1(c.x)} ${r1(c.y + r)}` }
  if (Math.abs(fill - 0.9) < 0.01) return { kind: 'fullWithGap', d: `M${r1(c.x)} ${r1(c.y - r)}L${r1(c.x)} ${r1(c.y + r)}` }
  const a = fill * 2 * Math.PI
  const end = { x: c.x + r * Math.sin(a), y: c.y - r * Math.cos(a) }
  return { kind: 'wedge', d: `M${r1(c.x)} ${r1(c.y)}L${r1(c.x)} ${r1(c.y - r)}A${r1(r)} ${r1(r)} 0 ${fill > 0.5 ? 1 : 0} 1 ${r1(end.x)} ${r1(end.y)}Z` }
}

// ---- Wind ----

/** 16 compass points, with the direction the wind comes FROM in degrees (0 = north). */
export const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'] as const
export const compassDegrees = (point: (typeof COMPASS)[number]) => COMPASS.indexOf(point) * 22.5

/** Wind under 3 knots is calm: no staff, a circle round the station instead. */
export const isCalm = (knots: number) => knots < 3

export const KNOTS_PER_MPH = 0.868976

/** The feathers for a speed, rounded to the nearest 5 knots: flags (50), full barbs (10) and a half barb (5). */
export function feathersFor(knots: number) {
  let rest = Math.round(knots / 5) * 5
  const flags = Math.floor(rest / 50)
  rest -= flags * 50
  const full = Math.floor(rest / 10)
  rest -= full * 10
  return { flags, full, half: rest >= 5 ? 1 : 0 }
}

/**
 * The wind barb's shapes: the staff from the circle's edge out toward where
 * the wind comes from, and the feathers at its outer end on the clockwise
 * side (Northern Hemisphere). Lines and flag triangles, in px.
 */
export function windBarb(c: Point, r: number, fromDeg: number, knots: number, staff = 46) {
  if (isCalm(knots)) return { calm: true as const, ring: { c, r: r + 5 } }
  const a = fromDeg * DEG
  const u = { x: Math.sin(a), y: -Math.cos(a) }
  const side = { x: -u.y, y: u.x }
  const start = { x: c.x + u.x * r, y: c.y + u.y * r }
  const end = { x: c.x + u.x * (r + staff), y: c.y + u.y * (r + staff) }
  const back = (d: number) => ({ x: end.x - u.x * d, y: end.y - u.y * d })
  const { flags, full, half } = feathersFor(knots)
  const lines: [Point, Point][] = []
  const triangles: Point[][] = []
  let pos = 0
  const len = 16
  for (let k = 0; k < flags; k++) {
    const p = back(pos)
    const q = back(pos + 9)
    triangles.push([p, { x: p.x + side.x * len - u.x * 2, y: p.y + side.y * len - u.y * 2 }, q])
    pos += 12
  }
  for (let k = 0; k < full; k++) {
    const p = back(pos)
    lines.push([p, { x: p.x + side.x * len + u.x * 5, y: p.y + side.y * len + u.y * 5 }])
    pos += 7
  }
  if (half) {
    // A half barb alone is set in from the end, so it isn't read as a full one.
    if (pos === 0) pos = 7
    const p = back(pos)
    lines.push([p, { x: p.x + side.x * len * 0.5 + u.x * 2.5, y: p.y + side.y * len * 0.5 + u.y * 2.5 }])
  }
  return { calm: false as const, staff: [start, end] as [Point, Point], lines, triangles }
}

// ---- Present weather and visibility ----

export const PRESENT_WEATHER = {
  none: 'None',
  rain: 'Rain',
  drizzle: 'Drizzle',
  snow: 'Snow',
  sleet: 'Sleet',
  freezingRain: 'Freezing rain',
  rainShowers: 'Rain showers',
  snowShowers: 'Snow showers',
  thunderstorms: 'Thunderstorms',
  fog: 'Fog',
  smog: 'Smog',
  haze: 'Haze',
  hail: 'Hail',
} as const
export type PresentWeather = keyof typeof PRESENT_WEATHER

/** Visibility in miles, written as the reference tables do. */
export const VISIBILITY = ['0', '1/8', '1/4', '1/2', '3/4', '1', '2', '3', '5', '7', '10'] as const
export const visibilityText = (v: (typeof VISIBILITY)[number]) => v.replace('1/2', '½').replace('1/4', '¼').replace('3/4', '¾').replace('1/8', '⅛')

// ---- Layout ----

/** The values that can be shown, left blank (a write-on line) or left off. */
export const VALUES = ['temp', 'dew', 'weather', 'visibility', 'pressure', 'trend', 'precipitation'] as const
export type ValueId = (typeof VALUES)[number]
export type ValueMode = 'shown' | 'blank' | 'off'

/**
 * Where each value sits round a circle of radius r at c: the text's anchor
 * point and which side it reads from. Scaled to the circle so a small model
 * in an answer-choice row keeps its shape.
 */
export function valueSpots(c: Point, r: number) {
  const k = r / 11
  return {
    temp: { at: { x: c.x - 18 * k, y: c.y - 12 * k }, anchor: 'end' },
    dew: { at: { x: c.x - 22 * k, y: c.y + 26 * k }, anchor: 'end' },
    weather: { at: { x: c.x - 30 * k, y: c.y }, anchor: 'middle' },
    visibility: { at: { x: c.x - 46 * k, y: c.y + 5 * k }, anchor: 'end' },
    pressure: { at: { x: c.x + 16 * k, y: c.y - 12 * k }, anchor: 'start' },
    trend: { at: { x: c.x + 18 * k, y: c.y + 6 * k }, anchor: 'start' },
    precipitation: { at: { x: c.x + 18 * k, y: c.y + 26 * k }, anchor: 'start' },
  } as const satisfies Record<ValueId, { at: Point; anchor: 'start' | 'middle' | 'end' }>
}

/** The dew point can't be above the temperature; this keeps it at or below. */
export const fixDewPoint = (temp: number, dew: number) => Math.min(temp, dew)
