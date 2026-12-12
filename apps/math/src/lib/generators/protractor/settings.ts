// The Protractor Generator's settings, as they appear in the page address.
//
// The figure is a 180° protractor with its center on the vertex of an angle.
// Directions are measured counterclockwise from the protractor's right-hand
// 0, so a ray's direction is also its reading on the inner scale; the outer
// scale reads 180 minus it. The first ray sits on the right-hand 0, the
// left-hand 0 or any reading; the angle opens from it away from that 0 (or
// counterclockwise, from any reading), and a second angle can open on past
// the second ray, sharing it.

import { figureTextFields } from '$shared/figureText'
import { LABEL_SIZES, type LabelSize } from '$shared/labelSize'
import { bool, choice, defineSettings, number, text } from '$shared/settings'
import { CAPS, type Cap } from '../parallel-lines/settings.js'

/** Measure: every ray is drawn. Draw: only the first, for students to draw the angle. */
export const MODES = ['measure', 'draw'] as const
export type Mode = (typeof MODES)[number]
export const MODE_NAMES: Record<Mode, string> = { measure: 'Measure', draw: 'Draw' }

/** Where the first ray lies: on the right-hand 0, the left-hand 0, or any reading. */
export const STARTS = ['right', 'left', 'any'] as const
export type Start = (typeof STARTS)[number]
export const START_NAMES: Record<Start, string> = { right: 'Right 0', left: 'Left 0', any: 'Any reading' }

/** Two rows of numbers (inner 0 on the right, outer 0 on the left), or one. */
export const SCALES = ['two', 'one'] as const
export type Scales = (typeof SCALES)[number]
export const SCALE_NAMES: Record<Scales, string> = { two: 'Two scales', one: 'One scale' }

/** Degrees between the smallest marks, and between numbers. */
export const MARKS = ['1', '5', '10'] as const
export type Marks = (typeof MARKS)[number]
export const NUMBERS = ['10', '30', '90'] as const
export type Numbers = (typeof NUMBERS)[number]

/** What's written in each angle: nothing, its measure or typed text. */
export const ANGLE_LABELS = ['none', 'measure', 'text'] as const
export type AngleLabel = (typeof ANGLE_LABELS)[number]

/** The second angle's arc and label: its own, or the same as the first's
 *  (as every angle had before each could be set apart, so old links keep
 *  their look). */
const ARCS2 = ['same', 'on', 'off'] as const
const LABELS2 = ['same', ...ANGLE_LABELS] as const

export const protractorSettings = defineSettings(
  {
    mode: choice(MODES, 'measure'),
    /** the angle, in whole degrees */
    angle: number({ min: 1, max: 179, fallback: 65 }),
    start: choice(STARTS, 'right'),
    /** the first ray's reading on the inner scale, when it starts at any reading */
    from: number({ min: 0, max: 178, fallback: 30 }),
    /** a second angle beside the first, sharing its second ray; 0 for none */
    next: number({ min: 0, max: 178, fallback: 0 }),
    /** the whole figure turned counterclockwise, in degrees */
    turn: number({ min: -180, max: 180, fallback: 0 }),
    scales: choice(SCALES, 'two'),
    marks: choice(MARKS, '1'),
    numbers: choice(NUMBERS, '10'),
    /** rays run on past the protractor's edge; otherwise they stop at it */
    past: bool(true),
    cap: choice(Object.keys(CAPS) as Cap[], 'triangle'),
    /** a lettered point on each ray and at the vertex */
    points: bool(false),
    p1: text('A', 3),
    vertex: text('B', 3),
    p2: text('C', 3),
    p3: text('D', 3),
    /** the first angle's arc and label */
    arc: bool(true),
    label: choice(ANGLE_LABELS, 'none'),
    text1: text('x', 12),
    /** the second angle's, `same` as the first's until it's set apart */
    arc2: choice(ARCS2, 'same'),
    label2: choice(LABELS2, 'same'),
    text2: text('y', 12),
    labelSize: choice(Object.keys(LABEL_SIZES) as LabelSize[], 'medium'),
    ...figureTextFields(),
  },
  (s) => {
    const angle = Math.round(s.angle)
    const next = Math.min(Math.round(s.next), 180 - angle)
    // Only a first ray at any reading has to leave room for the angles after it.
    const from = s.start === 'any' ? Math.min(Math.round(s.from), 180 - angle - next) : Math.round(s.from)
    return { ...s, angle, next, from, turn: Math.round(s.turn) }
  },
)

export type ProtractorSettings = typeof protractorSettings.defaults

/** Whether a second angle is drawn beside the first. */
export const hasNext = (s: ProtractorSettings) => s.mode === 'measure' && s.next > 0

/** How an angle (0 the first, 1 the second) is drawn: whether it has an
 *  arc, what's written in it, and the text when that's typed. A label is
 *  written in the arc, so it's only drawn with one. */
export function angleStyle(s: ProtractorSettings, i: number): { arc: boolean; label: AngleLabel; text: string } {
  if (i === 0) return { arc: s.arc, label: s.label, text: s.text1 }
  return {
    arc: s.arc2 === 'same' ? s.arc : s.arc2 === 'on',
    label: s.label2 === 'same' ? s.label : s.label2,
    text: s.text2,
  }
}

/** The settings that give an angle this arc, label or text. A label brings
 *  its arc, and taking the arc away takes the label with it. Setting the
 *  first angle sets a second one apart first, so it keeps its look. */
export function styleAngle(s: ProtractorSettings, i: number, change: Partial<ReturnType<typeof angleStyle>>): Partial<ProtractorSettings> {
  const patch = { ...change }
  if (patch.label && patch.label !== 'none') patch.arc = true
  if (patch.arc === false) patch.label = 'none'
  if (i === 0) {
    const out: Partial<ProtractorSettings> = {}
    if (patch.arc !== undefined) out.arc = patch.arc
    if (patch.label !== undefined) out.label = patch.label
    if (patch.text !== undefined) out.text1 = patch.text
    // Without a second angle there's nothing to keep: one added later starts out like the first.
    if ((patch.arc === undefined && patch.label === undefined) || !hasNext(s)) return out
    const second = angleStyle(s, 1)
    return { arc2: second.arc ? 'on' : 'off', label2: second.label, ...out }
  }
  const out: Partial<ProtractorSettings> = {}
  if (patch.arc !== undefined) out.arc2 = patch.arc ? 'on' : 'off'
  if (patch.label !== undefined) out.label2 = patch.label
  if (patch.text !== undefined) out.text2 = patch.text
  return out
}

/** Each ray's direction, counterclockwise from the right-hand 0: the first
 *  ray, the second (only in measure mode), then the third of a second angle. */
export function rayDirections(s: ProtractorSettings): number[] {
  const [first, way] = s.start === 'left' ? [180, -1] : [s.start === 'any' ? s.from : 0, 1]
  const rays = [first]
  if (s.mode === 'measure') rays.push(first + way * s.angle)
  if (hasNext(s)) rays.push(first + way * (s.angle + s.next))
  return rays
}

/** A single scale is numbered from the 0 the first ray lies on. */
export const singleFromLeft = (s: ProtractorSettings) => s.start === 'left'

/** What a ray in this direction reads on the inner and outer scales, or the single one. */
export const innerReading = (direction: number) => direction
export const outerReading = (direction: number) => 180 - direction
export const singleReading = (s: ProtractorSettings, direction: number) => (singleFromLeft(s) ? 180 - direction : direction)

/** The scale an angle from the first ray is read on. */
export function scaleName(s: ProtractorSettings) {
  if (s.scales === 'one') return 'scale'
  return s.start === 'left' ? 'outer scale' : 'inner scale'
}

export const deg = (n: number) => `${n}°`
const listed = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)

/** The points' letters as typed, or null while any is blank or they're off. */
function letters(s: ProtractorSettings) {
  const names = [s.p1, s.vertex, s.p2, s.p3].map((n) => n.trim())
  if (!s.points || names.slice(0, hasNext(s) ? 4 : 3).some((n) => !n)) return null
  return names
}

/** The names the angles go by on the figure, first, second and both
 *  together: ∠ABC from its points or x from its label (`own`), or else what
 *  they are. */
export function angleNames(s: ProtractorSettings): { names: [string, string, string]; own: boolean } {
  const l = letters(s)
  if (l) return { names: [`∠${l[0]}${l[1]}${l[2]}`, `∠${l[2]}${l[1]}${l[3]}`, `∠${l[0]}${l[1]}${l[3]}`], own: true }
  const [a, b] = [angleStyle(s, 0), angleStyle(s, 1)]
  const [t1, t2] = [a.text.trim(), b.text.trim()]
  if (a.arc && a.label === 'text' && t1 && (!hasNext(s) || (b.arc && b.label === 'text' && t2))) return { names: [t1, t2, `${t1} + ${t2}`], own: true }
  return { names: [hasNext(s) ? 'First angle' : 'Angle', 'Second angle', 'Both together'], own: false }
}

/** The answer key line, its parts joined by " · ": each angle (and both
 *  together), with the readings it's worked out from when neither ray is on
 *  0. In draw mode, where the second ray goes. */
export function answerLine(s: ProtractorSettings) {
  const scale = scaleName(s)
  if (s.mode === 'draw') {
    // From either 0 the angle is read straight off its scale; from any reading, added on.
    const through = s.start === 'any' ? `${deg(s.from + s.angle)} on the ${scale} (${deg(s.from)} + ${deg(s.angle)})` : `${deg(s.angle)} on the ${scale}`
    return `Angle: ${deg(s.angle)} · Second ray through ${through}`
  }
  const { names, own } = angleNames(s)
  const named = (name: string, value: number) => (own ? `${name} = ${deg(value)}` : `${name}: ${deg(value)}`)
  const parts: string[] = []
  if (s.start === 'any') parts.push(`Readings${s.scales === 'two' ? ' on the inner scale' : ''}: ${listed(rayDirections(s).map((d) => deg(innerReading(d))))}`)
  parts.push(named(names[0], s.angle) + (s.scales === 'two' && s.start !== 'any' ? `, on the ${scale}` : ''))
  if (hasNext(s)) parts.push(named(names[1], s.next), named(names[2], s.angle + s.next))
  return parts.join(' · ')
}

/** The figure described for a screen reader. */
export function figureLabel(s: ProtractorSettings) {
  const rays = rayDirections(s)
  const protractor = `A protractor with ${s.scales === 'two' ? 'two scales' : 'one scale'}`
  const first = rays[0] === 0 ? 'the right-hand 0' : rays[0] === 180 ? 'the left-hand 0' : `${deg(rays[0])} on the inner scale`
  if (s.mode === 'draw') return `${protractor}, its center on the end of a ray that lies along ${first}, for drawing an angle of ${deg(s.angle)}`
  const angles = hasNext(s) ? `two angles side by side, of ${deg(s.angle)} and ${deg(s.next)},` : `an angle of ${deg(s.angle)}`
  return `${protractor}, its center on the vertex of ${angles} with its first ray along ${first}`
}

/** A random angle for practice, at least 10° from either 0 and on a mark
 *  unless marks are 1°, leaving room for the first ray and a second angle. */
export function randomAngle(s: ProtractorSettings, random = Math.random) {
  const step = Number(s.marks)
  const room = 180 - (s.start === 'any' ? s.from : 0) - (hasNext(s) ? s.next : 0) - 20
  const steps = Math.max(0, Math.floor(room / step))
  return Math.max(1, Math.min(179, 10 + step * Math.floor(random() * (steps + 1))))
}
