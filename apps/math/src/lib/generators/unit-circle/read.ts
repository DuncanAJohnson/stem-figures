// What a unit circle's settings mean, for the drawing, the settings panel and
// the answer key alike: the chart's angles and what each label says, or the
// one angle's rotation, terminal side, point and reference angle, with
// anything the teacher should fix.

import { parseNumber } from '$lib/shared/math.js'
import { cleanDegrees, degreesMath, isSpecial, radiansMath, surdOf, trigOf, valueMath } from './exact.js'
import { labelKey, type Kind, type Settings, type Show } from './settings.js'

// ——— The chart ———

const STEP = { both: 15, sixths: 30, fourths: 45, fifteen: 15 } as const

/**
 * The chart's angles in degrees, counterclockwise: every angle of its family
 * in the quadrant shown, both ends included (quadrant IV ends at 360°, written
 * 360° and 2π), or all the way round from 0°.
 */
export function chartAngles(s: Pick<Settings, 'family' | 'quadrant'>): number[] {
  const step = STEP[s.family]
  const [from, to] = s.quadrant === 'all' ? [0, 345] : [(Number(s.quadrant) - 1) * 90, Number(s.quadrant) * 90]
  const out: number[] = []
  for (let d = from; d <= to; d += step) if (s.family !== 'both' || isSpecial(d)) out.push(d)
  return out
}

/** Whether the chart writes coordinates and tan at an angle: only at the special angles, multiples of 30° and 45°. */
export const hasValues = (deg: number) => isSpecial(deg)

/** How a chart label is drawn: written, a blank, or not at all. */
export type LabelState = 'show' | 'blank' | 'hide'

/** A chart label's state: its kind's, or the other of written and blank when it's been clicked. */
export function labelState(s: Settings, kind: Kind, deg: number): LabelState {
  const show: Show = s[({ d: 'degrees', r: 'radians', c: 'coords', t: 'tan' } as const)[kind]]
  if (show === 'hide' || ((kind === 'c' || kind === 't') && !hasValues(deg))) return 'hide'
  return s.switched.includes(labelKey(kind, deg)) ? (show === 'show' ? 'blank' : 'show') : show
}

/** What each kind of chart label says at an angle, as math text. */
export function chartValues(deg: number) {
  const { cos, sin, tan } = trigOf(deg)
  return {
    degrees: degreesMath(deg),
    radians: radiansMath(deg),
    coords: `(${valueMath(cos)},${valueMath(sin)})`,
    tan: tan === null ? null : valueMath(tan),
  }
}

// ——— One angle ———

/** Within three turns either way. */
export const MOST_DEGREES = 1080
const MOST_RADIUS = 1000

export type ReadAngle = {
  problems: Partial<Record<'theta' | 'radius' | 'x' | 'y', string>>
  /** whether there's an angle to draw */
  ok: boolean
  /** the rotation from the initial side, in degrees: negative is clockwise */
  degrees: number
  /** whether its measures are written in radians (it was typed with π) */
  radians: boolean
  /** the terminal side's direction, from 0° up to 360° */
  final: number
  /** its quadrant, 1 to 4, or 0 on an axis */
  quadrant: number
  /** the reference angle in degrees, or null on an axis */
  reference: number | null
  /** the circle's radius and the point on the terminal side, and each as math text */
  r: number
  x: number
  y: number
  rMath: string
  xMath: string
  yMath: string
}

/** A measure in degrees, written the way the angle was typed: "30°" (with its suffix) or "π/6". */
export function measureMath(deg: number, radians: boolean): { math: string; suffix: string } {
  return radians ? { math: radiansMath(deg), suffix: '' } : { math: degreesMath(deg), suffix: '°' }
}

/** Typed math tidied for a label: as typed, with a ° dropped. */
const typedMath = (t: string) => t.replace(/°/g, '').trim()

function readTheta(typed: string): number | string {
  if (!typed.trim()) return 'Type an angle, like 150 or 5π/6.'
  const v = parseNumber(typed)
  if (v === null) return 'Type degrees, like 150 or −120, or radians with π, like 5π/6.'
  const deg = cleanDegrees(/pi|π/i.test(typed) ? (v * 180) / Math.PI : v)
  if (Math.abs(deg) > MOST_DEGREES) return 'Keep the angle within three turns, −1080° to 1080°.'
  return deg
}

export function readAngle(s: Settings): ReadAngle {
  const problems: ReadAngle['problems'] = {}
  const bad = { problems, ok: false, degrees: 0, radians: false, final: 0, quadrant: 0, reference: null, r: 1, x: 1, y: 0, rMath: '1', xMath: '1', yMath: '0' }
  let degrees: number
  let radians = false
  let r: number, x: number, y: number
  let rMath: string, xMath: string, yMath: string

  if (s.from === 'point') {
    const px = parseNumber(s.x)
    const py = parseNumber(s.y)
    if (px === null) problems.x = s.x.trim() ? 'Type a number for x, like −3 or √3/2.' : 'Type the point’s x.'
    if (py === null) problems.y = s.y.trim() ? 'Type a number for y, like 4 or 1/2.' : 'Type the point’s y.'
    if (px === null || py === null) return { ...bad, problems }
    if (px === 0 && py === 0) return { ...bad, problems: { x: 'The point can’t be the origin: it has no angle.' } }
    if (Math.max(Math.abs(px), Math.abs(py)) > MOST_RADIUS) return { ...bad, problems: { x: `Keep the point within ${MOST_RADIUS} of the origin.` } }
    ;[x, y] = [px, py]
    r = Math.hypot(x, y)
    degrees = cleanDegrees((((Math.atan2(y, x) * 180) / Math.PI) % 360 + 360) % 360)
    xMath = typedMath(s.x)
    yMath = typedMath(s.y)
    rMath = valueMath(r)
  } else {
    const t = readTheta(s.theta)
    const rv = parseNumber(s.radius)
    if (typeof t === 'string') problems.theta = t
    if (rv === null || rv <= 0) problems.radius = !s.radius.trim() ? 'Type the circle’s radius, like 1 or 5.' : rv === null ? 'Type a number for the radius, like 1 or 5.' : 'The radius has to be more than 0.'
    else if (rv > MOST_RADIUS) problems.radius = `Keep the radius up to ${MOST_RADIUS}.`
    if (typeof t === 'string' || problems.radius) return { ...bad, problems }
    degrees = t
    radians = /pi|π/i.test(s.theta)
    r = rv!
    const { cos, sin } = trigOf(degrees)
    ;[x, y] = [r * cos, r * sin]
    rMath = surdOf(r) ? valueMath(r) : typedMath(s.radius)
    xMath = valueMath(x)
    yMath = valueMath(y)
  }

  const final = cleanDegrees(((degrees % 360) + 360) % 360)
  const onAxis = Math.abs(final % 90) < 1e-6 || Math.abs((final % 90) - 90) < 1e-6
  const quadrant = onAxis ? 0 : Math.floor(final / 90) + 1
  const reference = onAxis ? null : cleanDegrees([final, 180 - final, final - 180, 360 - final][quadrant - 1])
  return { problems, ok: true, degrees, radians, final, quadrant, reference, r, x, y, rMath, xMath, yMath }
}
