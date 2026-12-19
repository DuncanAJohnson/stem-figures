// The science behind the Seasons figures, kept apart from the drawing: which
// season each hemisphere has at each place on the orbit, where the direct
// ray falls for a tilt and date, day length and the noon Sun's height at a
// latitude, and reading the teacher's lettered latitudes.

import { DEG } from '$lib/shared/geom'
import { EIGHT_DATES, SEASON_DATES, leanTowardSun } from '$lib/astro/ring'
import { formatLat } from '$lib/astro/sphere'
import { letter } from '$lib/shared/placement'
import type { DateId, Hemispheres } from './settings'

export type Season = 'spring' | 'summer' | 'fall' | 'winter'
const SEASONS: Season[] = ['spring', 'summer', 'fall', 'winter']
const OPPOSITE: Record<Season, Season> = { spring: 'fall', summer: 'winter', fall: 'spring', winter: 'summer' }

/** The solstice and equinox names as each hemisphere uses them. */
const EVENT_NAMES: Record<DateId, { north: string; south: string }> = {
  mar: { north: 'Vernal equinox', south: 'Autumnal equinox' },
  jun: { north: 'Summer solstice', south: 'Winter solstice' },
  sep: { north: 'Autumnal equinox', south: 'Vernal equinox' },
  dec: { north: 'Winter solstice', south: 'Summer solstice' },
}

export interface OrbitPosition {
  /** 0 at the March equinox, counting counterclockwise (the way Earth goes). */
  index: number
  date: string
  /** the solstice or equinox at this place, or null for a date between them */
  event: DateId | null
  north: Season
  south: Season
}

/** Earth's 4 or 8 places on its orbit, from the March equinox round. */
export function orbitPositions(count: 4 | 8): OrbitPosition[] {
  return Array.from({ length: count }, (_, index) => {
    const quarter = count === 4 ? index : Math.floor(index / 2)
    const event = count === 4 || index % 2 === 0 ? SEASON_DATES[quarter].id : null
    const north = SEASONS[quarter]
    return { index, date: count === 4 ? SEASON_DATES[quarter].date : EIGHT_DATES[index], event, north, south: OPPOSITE[north] }
  })
}

/** Where a date's position sits in a ring of `count`: Mar 0, Jun 1 (or 2 of 8)… */
export const positionOf = (date: DateId, count: 4 | 8) => SEASON_DATES.findIndex((d) => d.id === date) * (count / 4)

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** A position's label in the season-names mode: one line, or two for both hemispheres. */
export function seasonLabel(p: OrbitPosition, names: Hemispheres): string[] {
  if (p.event) {
    if (names === 'both') return [`North: ${p.north}`, `South: ${p.south}`]
    return [EVENT_NAMES[p.event][names]]
  }
  if (names === 'both') return [`North: ${p.north}`, `South: ${p.south}`]
  return [cap(names === 'north' ? p.north : p.south)]
}

/** The season a hemisphere has on one of the four dates. */
export function seasonOn(date: DateId, hemisphere: 'north' | 'south'): Season {
  const p = orbitPositions(4)[positionOf(date, 4)]
  return p[hemisphere]
}

/**
 * The Sun's declination: the latitude where the noon Sun is straight
 * overhead (the direct ray). + tilt in June, − tilt in December, 0 at the
 * equinoxes.
 */
export function directRayLatitude(date: DateId, tilt: number): number {
  const v = tilt * leanTowardSun(positionOf(date, 4), 4)
  return Math.abs(v) < 1e-9 ? 0 : Number(v.toFixed(6))
}

/** Hours of daylight at a latitude when the direct ray is at `decl` (a plain sphere, no refraction). */
export function dayLength(lat: number, decl: number): number {
  if (Math.abs(decl) < 1e-9) return 12
  if (Math.abs(lat) >= 90) return Math.sign(lat) === Math.sign(decl) ? 24 : 0
  const x = -Math.tan(lat * DEG) * Math.tan(decl * DEG)
  if (x <= -1) return 24
  if (x >= 1) return 0
  return (24 / Math.PI) * Math.acos(x)
}

/** The noon Sun's height above the horizon, in degrees (0 when it doesn't rise). */
export const noonAltitude = (lat: number, decl: number) => Math.max(0, 90 - Math.abs(lat - decl))

export interface LetteredLatitude {
  letter: string
  lat: number
}

/**
 * Reads "A 66.5N, B 23.5N, C 0, D 40S" (or "66.5 N; 40° S", lettered A, B …
 * in turn). Latitudes past 90 are left out; at most 8.
 */
export function parseLatitudes(textIn: string): LetteredLatitude[] {
  const out: LetteredLatitude[] = []
  for (const part of textIn.split(/[,;\n]+/)) {
    const m = part.trim().match(/^(?:([A-Za-z]{1,2})\s*[:.)-]?\s+)?(-?\d+(?:\.\d+)?)\s*°?\s*([NSns])?$/)
    if (!m) continue
    let lat = Number(m[2])
    if (m[3]?.toLowerCase() === 's') lat = -Math.abs(lat)
    if (Math.abs(lat) > 90) continue
    out.push({ letter: m[1]?.toUpperCase() ?? letter(out.length), lat })
    if (out.length === 8) break
  }
  return out
}

/** "12 h", "14.6 h": day length to a tenth of an hour. */
export const hours = (h: number) => `${Number(h.toFixed(1))} h`

/** "23.5° N", "at the Equator". */
export const latText = (lat: number) => (lat === 0 ? 'the Equator' : formatLat(lat))
