// Every choice the teacher makes on the Magnetic Force on a Wire Generator,
// with its default: the straight wire, current to the right in a field into
// the page, so the force on it is up. One setup choice picks the figure; each
// setup has its own current and field directions, and the current, field and
// force are each shown, hidden for students to find, or reversed on purpose
// for a multiple-choice distractor. The force is never set: it is worked out
// from the current and the field (./force.ts, ADR 0006). The labels are
// Physics' own ($lib/shared/label), each written, a blank line, or none.

import { figureTextFields } from '$shared/figureText'
import { bool, choice, defineSettings, number, type Field } from '$shared/settings'
import { cleanLabel, decodeLabel, encodeLabel, type Label } from '$lib/shared/label'

/** The five setups, in the order the form lists them. */
export const SETUPS = ['straight', 'poles', 'rails', 'incline', 'hanging'] as const
export type Setup = (typeof SETUPS)[number]

export const SETUP_NAMES: Record<Setup, string> = {
  straight: 'Straight wire',
  poles: 'Wire between poles',
  rails: 'Laplace rails',
  incline: 'Inclined rails',
  hanging: 'Hanging rod',
}

/** How the current, the field and the force are each drawn: as they are, left off for students, or pointing the wrong way. */
export const SHOWN = ['show', 'hide', 'reverse'] as const
export type Shown = (typeof SHOWN)[number]

/** The straight wire's current, along the page. */
export const WIRE_CURRENTS = ['right', 'left', 'up', 'down'] as const
/** The straight wire's field: into the page, out of it, or along the page at an angle. */
export const WIRE_FIELDS = ['in', 'out', 'plane'] as const
/** Into or out of the page, for a rod seen end-on or a field drawn as × or •. */
export const THROUGH = ['in', 'out'] as const
/** The inclined rails' field: vertical, or at right angles to the rails. */
export const INCLINE_FIELDS = ['up', 'down', 'awayFromRails', 'intoRails'] as const

export const MIN_SLOPE = 10
export const MAX_SLOPE = 35
export const MIN_HANG = 5
export const MAX_HANG = 40

/** A label on the figure: written text, a blank line, or none. */
function label(fallback: Label): Field<Label> {
  return {
    fallback,
    accept: (v) => (v && typeof v === 'object' ? cleanLabel(v, fallback) : undefined),
    parse: (text) => decodeLabel(text, fallback),
    format: encodeLabel,
  }
}

const text = (t: string): Label => ({ mode: 'text', text: t })

export const magneticSettings = defineSettings(
  {
    setup: choice(SETUPS, 'straight'),

    // Straight wire
    wireCurrent: choice(WIRE_CURRENTS, 'right'),
    wireField: choice(WIRE_FIELDS, 'in'),
    /** the field's direction when it's along the page, in degrees counterclockwise from the right */
    fieldAngle: number({ min: 0, max: 359, fallback: 60 }),

    // Wire between poles: the wire runs front to back, the field from N to S across the gap.
    polesCurrent: choice(['toward', 'away'] as const, 'toward'),
    northOn: choice(['left', 'right'] as const, 'left'),
    /** N and S on the poles; off, both poles are drawn alike, for "which pole is N?" */
    poleLabels: bool(true),

    // Laplace rails, seen from above: the battery's + terminal sets the current.
    batteryPlus: choice(['top', 'bottom'] as const, 'top'),
    railsField: choice(THROUGH, 'in'),
    /** the rod's length between the rails */
    lengthMark: bool(true),

    // Inclined rails, seen from the side, the rod end-on
    slope: number({ min: MIN_SLOPE, max: MAX_SLOPE, fallback: 25 }),
    inclineField: choice(INCLINE_FIELDS, 'up'),
    inclineCurrent: choice(THROUGH, 'in'),
    normal: bool(true),

    // Hanging rod, seen end-on: it swings out the way the force pushes it.
    hangAngle: number({ min: MIN_HANG, max: MAX_HANG, fallback: 20 }),
    hangField: choice(['up', 'down'] as const, 'up'),
    hangCurrent: choice(THROUGH, 'out'),
    tension: bool(true),

    // On the inclined rails and the hanging rod
    weight: bool(true),

    // What students are given
    currentShown: choice(SHOWN, 'show'),
    fieldShown: choice(SHOWN, 'show'),
    forceShown: choice(SHOWN, 'show'),

    /** α between the wire and a field along the page, or the slope's angle; θ from the vertical on the hanging rod */
    angleMark: bool(true),

    currentLabel: label(text('I')),
    fieldLabel: label(text('B')),
    forceLabel: label(text('F')),
    lengthLabel: label(text('ℓ')),
    angleLabel: label(text('alpha')),
    hangAngleLabel: label(text('theta')),
    weightLabel: label(text('mg')),
    normalLabel: label(text('F_N')),
    tensionLabel: label(text('T')),
    /** How the field, force, weight, normal force and tension labels are set: as typed, with an arrow over them, or bold. */
    notation: choice(['none', 'arrow', 'bold'] as const, 'none'),

    color: bool(false),
    ...figureTextFields(),
  },
  // Whole degrees.
  (s) => ({ ...s, fieldAngle: Math.round(s.fieldAngle) % 360, slope: Math.round(s.slope), hangAngle: Math.round(s.hangAngle) }),
)

export type MagneticSettings = typeof magneticSettings.defaults
