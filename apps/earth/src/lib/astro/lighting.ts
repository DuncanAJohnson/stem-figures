// How sunlight falls on a ball: the Moon's phase as seen from Earth, and the
// lit and dark halves of any body seen from above. Both Moon generators store
// the phase as one number, the angle E around the orbit (0° new, 90° first
// quarter, 180° full, 270° third quarter), so "the face at position C" always
// matches the orbit picture. Seasons uses the dark half for Earth's night side.

import { DEG, r1, type Point } from '../shared/geom'

/** One synodic month, new moon to new moon, in days. */
export const SYNODIC_DAYS = 29.53

export const PHASES = [
  { id: 'new', name: 'New moon', angle: 0 },
  { id: 'waxingCrescent', name: 'Waxing crescent', angle: 45 },
  { id: 'firstQuarter', name: 'First quarter', angle: 90 },
  { id: 'waxingGibbous', name: 'Waxing gibbous', angle: 135 },
  { id: 'full', name: 'Full moon', angle: 180 },
  { id: 'waningGibbous', name: 'Waning gibbous', angle: 225 },
  { id: 'thirdQuarter', name: 'Third quarter', angle: 270 },
  { id: 'waningCrescent', name: 'Waning crescent', angle: 315 },
] as const
export type PhaseId = (typeof PHASES)[number]['id']

/** The angle into 0 up to 360. */
export const normalize = (deg: number) => ((deg % 360) + 360) % 360

/** The fraction of the face that is lit, 0 to 1: (1 − cos E) / 2. */
export const fractionLit = (angle: number) => (1 - Math.cos(normalize(angle) * DEG)) / 2

/** Waxing from new to full (the lit part grows), waning after. New and full count as waxing. */
export const isWaxing = (angle: number) => normalize(angle) <= 180

/** The angle for a percent lit (0–100), waxing or waning: "1% illuminated, waning" → about 349°. */
export function angleFromPercent(percent: number, waxing: boolean): number {
  const f = Math.min(1, Math.max(0, percent / 100))
  const e = Math.acos(1 - 2 * f) / DEG
  return waxing ? e : normalize(360 - e)
}

/** The angle a number of days after new moon. */
export const angleFromDays = (days: number) => normalize((days / SYNODIC_DAYS) * 360)

export const angleOf = (id: PhaseId) => PHASES.find((p) => p.id === id)!.angle

/**
 * The phase name for an angle. The four main phases are moments, so they get
 * a narrow window (± `exactWithin` degrees); everything between is a crescent
 * or gibbous.
 */
export function phaseAt(angle: number, exactWithin = 6): (typeof PHASES)[number] {
  const e = normalize(angle)
  for (const main of [0, 90, 180, 270]) {
    const gap = Math.min(Math.abs(e - main), 360 - Math.abs(e - main))
    if (gap <= exactWithin) return PHASES.find((p) => p.angle === main)!
  }
  return PHASES[Math.floor(e / 90) * 2 + 1]
}

export type Hemisphere = 'northern' | 'southern'

/**
 * The lit part of the Moon's face as seen from Earth, as an SVG path; the
 * rest of the disc is dark. From the Northern Hemisphere a waxing Moon is lit
 * on the right; from the Southern Hemisphere the picture is mirrored. The
 * terminator is a half-ellipse whose width is r·|cos E|. Returns '' for new
 * moon and null for full (the whole disc is lit).
 */
export function litFacePath(c: Point, r: number, angle: number, hemisphere: Hemisphere = 'northern'): string | null {
  const f = fractionLit(angle)
  if (f < 0.001) return ''
  if (f > 0.999) return null
  const waxing = isWaxing(angle)
  const litRight = hemisphere === 'northern' ? waxing : !waxing
  const crescent = f < 0.5
  const rx = r * Math.abs(Math.cos(normalize(angle) * DEG))
  const top = `${r1(c.x)} ${r1(c.y - r)}`
  const bottom = `${r1(c.x)} ${r1(c.y + r)}`
  // The limb: top to bottom round the lit side. The terminator: bottom back to
  // top, bulging toward the lit side for a crescent, away from it for a gibbous.
  const limbSweep = litRight ? 1 : 0
  const terminatorOnRight = crescent ? litRight : !litRight
  const terminatorSweep = terminatorOnRight ? 0 : 1
  return `M${top}A${r1(r)} ${r1(r)} 0 0 ${limbSweep} ${bottom}A${r1(rx)} ${r1(r)} 0 0 ${terminatorSweep} ${top}Z`
}

/**
 * The dark half of a ball lit from one side, seen from above (the Moon on
 * its orbit, an Earth on the Seasons orbit): the half-disc facing away from
 * the Sun. `toSun` is the direction of the sunlight's source from the ball,
 * as a screen angle in radians (0 = right, y down). Every Moon on the orbit
 * view is half lit, whatever its phase.
 */
export function darkHalfPath(c: Point, r: number, toSun: number): string {
  const ux = Math.cos(toSun)
  const uy = Math.sin(toSun)
  const a = { x: c.x - uy * r, y: c.y + ux * r }
  const b = { x: c.x + uy * r, y: c.y - ux * r }
  return `M${r1(a.x)} ${r1(a.y)}A${r1(r)} ${r1(r)} 0 0 1 ${r1(b.x)} ${r1(b.y)}Z`
}

/** Where sunlight comes from on the orbit view, as a screen angle in radians (the direction toward the Sun). */
export const SUNLIGHT_FROM = { left: Math.PI, right: 0, top: -Math.PI / 2, bottom: Math.PI / 2 } as const
export type SunSide = keyof typeof SUNLIGHT_FROM

/** How the dark part is drawn: gray or black for a picture, hatched to photocopy well, or outline only for students to shade. */
export const DARK_FILLS = { gray: 'Dark gray', black: 'Black', hatched: 'Hatched', outline: 'Outline only' } as const
export type DarkFill = keyof typeof DARK_FILLS
export const DARK_GRAY = '#3a3a3a'
