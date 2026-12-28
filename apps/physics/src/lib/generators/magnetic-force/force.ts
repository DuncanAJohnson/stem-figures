// The physics of the Magnetic Force on a Wire figure: which way the current,
// the field and the force point in each setup, and the answer key. The force
// is always worked out as F = I ℓ × B with conventional current, from the
// current and the field the teacher picked, never set (ADR 0006). A reversed
// arrow is drawn the wrong way on purpose (./figure.ts); the directions here
// are always the true ones.
//
// Directions are in figure space: x to the right, y up the page, z out of the
// page toward the viewer, so a right-handed cross product gives the force.

import type { MagneticSettings, Setup, Shown } from './settings'

export interface Vec3 {
  x: number
  y: number
  z: number
}

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const neg = (a: Vec3): Vec3 => v(-a.x, -a.y, -a.z)

export function cross(a: Vec3, b: Vec3): Vec3 {
  return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
}

const round = (n: number) => {
  const r = Math.round(n * 1e9) / 1e9
  return r === 0 ? 0 : r
}
const tidy = (a: Vec3): Vec3 => v(round(a.x), round(a.y), round(a.z))
const length = (a: Vec3) => Math.hypot(a.x, a.y, a.z)
const unitOf = (a: Vec3): Vec3 => {
  const n = length(a)
  return n < 1e-9 ? v(0, 0, 0) : tidy(v(a.x / n, a.y / n, a.z / n))
}

const rad = (deg: number) => (deg * Math.PI) / 180
/** A direction along the page, `deg` counterclockwise from the right. */
export const along = (deg: number): Vec3 => tidy(v(Math.cos(rad(deg)), Math.sin(rad(deg)), 0))

const OUT = v(0, 0, 1)
const IN = v(0, 0, -1)
const through = (d: 'in' | 'out') => (d === 'out' ? OUT : IN)

/** Up the inclined rails' slope, and at right angles to it away from the rails. */
export const upSlope = (slope: number) => along(slope)
export const awayFromSlope = (slope: number) => along(slope + 90)

/** The current's direction: along the wire, or along the rod. */
export function currentOf(s: MagneticSettings): Vec3 {
  switch (s.setup) {
    case 'straight':
      return { right: v(1, 0, 0), left: v(-1, 0, 0), up: v(0, 1, 0), down: v(0, -1, 0) }[s.wireCurrent]
    case 'poles':
      return s.polesCurrent === 'toward' ? OUT : IN
    case 'rails':
      // Out of the + terminal, along its rail to the rod and across the rod to the other rail.
      return s.batteryPlus === 'top' ? v(0, -1, 0) : v(0, 1, 0)
    case 'incline':
      return through(s.inclineCurrent)
    case 'hanging':
      return through(s.hangCurrent)
  }
}

/** The field's direction. Between poles it runs from N to S. */
export function fieldOf(s: MagneticSettings): Vec3 {
  switch (s.setup) {
    case 'straight':
      return s.wireField === 'plane' ? along(s.fieldAngle) : through(s.wireField)
    case 'poles':
      return s.northOn === 'left' ? v(1, 0, 0) : v(-1, 0, 0)
    case 'rails':
      return through(s.railsField)
    case 'incline':
      return {
        up: v(0, 1, 0),
        down: v(0, -1, 0),
        awayFromRails: awayFromSlope(s.slope),
        intoRails: neg(awayFromSlope(s.slope)),
      }[s.inclineField]
    case 'hanging':
      return s.hangField === 'up' ? v(0, 1, 0) : v(0, -1, 0)
  }
}

/** The force's direction, I ℓ × B made a unit vector: (0, 0, 0) when the current runs along the field. */
export const forceOf = (s: MagneticSettings): Vec3 => unitOf(cross(currentOf(s), fieldOf(s)))

/** A direction as drawn: the true one, or turned round for a reversed arrow. */
export const drawn = (d: Vec3, shown: Shown): Vec3 => (shown === 'reverse' ? tidy(neg(d)) : d)

/** The angle between the current and a field along the page, 0° to 180°, as the straight wire's α mark shows it. */
export function angleBetween(a: Vec3, b: Vec3): number {
  const c = (a.x * b.x + a.y * b.y + a.z * b.z) / (length(a) * length(b) || 1)
  return Math.round((Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI)
}

const close = (a: number, b: number) => Math.abs(a - b) < 1e-6
const same = (a: Vec3, b: Vec3) => close(a.x, b.x) && close(a.y, b.y) && close(a.z, b.z)

/** A direction in words, the way the setup's figure shows it. */
export function words(d: Vec3, setup: Setup, slope = 0): string {
  if (length(d) < 1e-9) return 'none'
  if (close(Math.abs(d.z), 1)) {
    if (setup === 'poles') return d.z > 0 ? 'toward you, out of the page' : 'away from you, into the page'
    return d.z > 0 ? 'out of the page' : 'into the page'
  }
  if (setup === 'incline') {
    if (same(d, upSlope(slope))) return 'up the slope, along the rails'
    if (same(d, neg(upSlope(slope)))) return 'down the slope, along the rails'
    if (same(d, awayFromSlope(slope))) return 'at right angles to the rails, away from them'
    if (same(d, neg(awayFromSlope(slope)))) return 'at right angles to the rails, into them'
  }
  if (same(d, v(1, 0, 0))) return 'to the right'
  if (same(d, v(-1, 0, 0))) return 'to the left'
  // Seen from above, up and down are along the page, not the vertical.
  const onPage = setup === 'rails' ? ' the page' : ''
  if (same(d, v(0, 1, 0))) return `up${onPage}`
  if (same(d, v(0, -1, 0))) return `down${onPage}`
  const deg = (Math.round((Math.atan2(d.y, d.x) * 180) / Math.PI) + 360) % 360
  return `${deg}° counterclockwise from the right`
}

/** How a hidden or reversed quantity is noted in the answer key. */
const NOTE: Record<Shown, string> = { show: '', hide: '', reverse: ' (shown reversed)' }

/**
 * The answer key: the true direction of each quantity that's hidden or
 * reversed, and of the poles when their letters are off. With nothing to
 * find, it gives the force.
 */
export function answerLines(s: MagneticSettings): string[] {
  const slope = s.slope
  const lines: string[] = []
  const quantity = (name: string, d: Vec3, shown: Shown) => {
    if (shown !== 'show') lines.push(`${name}: ${words(d, s.setup, slope)}${NOTE[shown]}`)
  }
  const force = forceOf(s)
  quantity('Current', currentOf(s), s.currentShown)
  if (s.setup === 'poles' && !s.poleLabels) lines.push(`Poles: N on the ${s.northOn}, S on the ${s.northOn === 'left' ? 'right' : 'left'}`)
  quantity('Field', fieldOf(s), s.fieldShown)
  if (length(force) < 1e-9) {
    if (s.forceShown !== 'show' || !lines.length) lines.push('Force: none, the current runs along the field')
  } else if (s.forceShown !== 'show' || !lines.length) {
    lines.push(`Force: ${words(force, s.setup, slope)}${NOTE[s.forceShown]}`)
  }
  return lines
}
