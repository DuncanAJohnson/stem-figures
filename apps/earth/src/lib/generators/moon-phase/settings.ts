// Moon Phase's settings, as they appear in the page address. The view (one
// face, or a row of 2 to 8 faces), how the one face's phase is given (a
// phase name, a percent lit with waxing or waning, or days since new moon),
// each face of the row, and how the faces are drawn and labeled.

import { figureTextFields } from '$shared/figureText'
import { bool, choice, defineSettings, number, type Field } from '$shared/settings'
import { DARK_FILLS, PHASES, type DarkFill, type PhaseId } from '../../astro/lighting'
import { ITEM_LABELS, type ItemLabels } from '../../shared/row'
import { defineViews } from '../../shared/views'

export const VIEWS = defineViews(
  {
    one: { name: 'One face', what: 'A single Moon, set by phase name or percent lit' },
    row: { name: 'Row of faces', what: '2 to 8 Moons in a row: answer choices, all eight phases, a week of icons' },
  },
  {
    setBy: ['one'],
    phase: ['one'],
    percent: ['one'],
    waxing: ['one'],
    days: ['one'],
    caption: ['one'],
    count: ['row'],
    faces: ['row'],
    itemLabels: ['row'],
    rows: ['row'],
    showPercent: ['row'],
  },
)
export type View = (typeof VIEWS.ids)[number]

export const PHASE_IDS = PHASES.map((p) => p.id) as PhaseId[]

/** How the one face's phase is given. */
export const SET_BY = ['name', 'percent', 'days'] as const
export type SetBy = (typeof SET_BY)[number]
export const SET_BY_NAMES: Record<SetBy, string> = { name: 'Phase name', percent: 'Percent lit', days: 'Days since new' }

export const WAXING = ['waxing', 'waning'] as const
export type Waxing = (typeof WAXING)[number]

/** Whose view of the sky; "both" draws the same night from each hemisphere side by side (one face only). */
export const HEMISPHERES = ['northern', 'southern', 'both'] as const
export type HemisphereChoice = (typeof HEMISPHERES)[number]
export const HEMISPHERE_NAMES: Record<HemisphereChoice, string> = { northern: 'Northern', southern: 'Southern', both: 'Both' }

/** The words under the one face. */
export const CAPTIONS = ['none', 'name', 'percent', 'both', 'blank'] as const
export type Caption = (typeof CAPTIONS)[number]
export const CAPTION_NAMES: Record<Caption, string> = {
  none: 'None',
  name: 'Phase name',
  percent: 'Percent lit',
  both: 'Name and percent',
  blank: 'Blank line',
}

/** Labels under each face of the row: the row library's styles plus "Day 1, Day 2…" for a calendar. */
export const ITEM_LABEL_STYLES = ['none', 'parens', 'letters', 'numbers', 'names', 'blank', 'days'] as const
export type ItemLabelStyle = (typeof ITEM_LABEL_STYLES)[number]
export const ITEM_LABEL_NAMES: Record<ItemLabelStyle, string> = { ...ITEM_LABELS, names: 'Phase names', days: 'Day 1, Day 2…' } satisfies Record<
  ItemLabels | 'days',
  string
>

export const DARKS = Object.keys(DARK_FILLS) as DarkFill[]

export const SIZES = ['small', 'medium', 'large'] as const
export type Size = (typeof SIZES)[number]
export const SIZE_NAMES: Record<Size, string> = { small: 'Small', medium: 'Medium', large: 'Large' }

export const ROWS = ['1', '2'] as const

export const MAX_FACES = 8
export const FACE_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7] as const
export type FaceSlot = (typeof FACE_SLOTS)[number]
/** A row face is a phase by name, or a percent lit with waxing or waning. */
export const FACE_KINDS = [...PHASE_IDS, 'percent'] as const
export type FaceKind = PhaseId | 'percent'

interface FaceStart {
  kind: FaceKind
  percent?: number
  waxing?: Waxing
}

type N = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
/** One row face's fields, numbered from 1 in the address: f1, p1, w1… */
function face<K extends N>(n: K, d: FaceStart) {
  return {
    [`f${n}`]: choice(FACE_KINDS as readonly FaceKind[], d.kind),
    [`p${n}`]: number({ min: 0, max: 100, fallback: d.percent ?? 50 }),
    [`w${n}`]: choice(WAXING, d.waxing ?? 'waxing'),
  } as Record<`f${K}`, Field<FaceKind>> & Record<`p${K}`, Field<number>> & Record<`w${K}`, Field<Waxing>>
}

export const moonPhaseSettings = defineSettings(
  {
    view: VIEWS.field,
    setBy: choice(SET_BY, 'name'),
    phase: choice(PHASE_IDS, 'waxingCrescent'),
    percent: number({ min: 0, max: 100, fallback: 25 }),
    waxing: choice(WAXING, 'waxing'),
    days: number({ min: 0, max: 29.5, fallback: 4 }),
    caption: choice(CAPTIONS, 'none'),
    hemisphere: choice(HEMISPHERES, 'northern'),
    count: number({ min: 2, max: MAX_FACES, fallback: 4 }),
    // The usual four answer choices: each crescent and gibbous, lit on either side.
    ...face(1, { kind: 'waxingCrescent' }),
    ...face(2, { kind: 'waningCrescent' }),
    ...face(3, { kind: 'waxingGibbous' }),
    ...face(4, { kind: 'waningGibbous' }),
    ...face(5, { kind: 'new' }),
    ...face(6, { kind: 'firstQuarter' }),
    ...face(7, { kind: 'full' }),
    ...face(8, { kind: 'thirdQuarter' }),
    itemLabels: choice(ITEM_LABEL_STYLES, 'parens'),
    rows: choice(ROWS, '1'),
    showPercent: bool(false),
    dark: choice(DARKS, 'gray'),
    size: choice(SIZES, 'medium'),
    tilt: number({ min: -90, max: 90, fallback: 0 }),
    ...figureTextFields(),
  },
  (s) => ({
    ...s,
    count: Math.round(s.count),
    tilt: Math.round(s.tilt),
    // Both hemispheres side by side is a one-face picture; a row is one hemisphere.
    hemisphere: s.view === 'row' && s.hemisphere === 'both' ? 'northern' : s.hemisphere,
    // Two rows only once there are enough faces to split.
    rows: s.count < 4 ? '1' : s.rows,
  }),
)

export type MoonPhaseSettings = typeof moonPhaseSettings.defaults

/** One row face's settings, by its index (0 to 7). */
export function faceOf(s: MoonPhaseSettings, i: FaceSlot) {
  const n = (i + 1) as N
  return { kind: s[`f${n}`], percent: s[`p${n}`], waxing: s[`w${n}`] }
}

/** The settings keys of one row face, for the panel to bind to. */
export const faceKeys = (i: FaceSlot) => {
  const n = (i + 1) as N
  return { kind: `f${n}`, percent: `p${n}`, waxing: `w${n}` } as const
}
