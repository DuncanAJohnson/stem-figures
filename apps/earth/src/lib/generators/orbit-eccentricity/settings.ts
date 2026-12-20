// Orbit and Eccentricity's settings, as they appear in the page address: one
// orbit's eccentricity (typed, or a planet's from the reference tables), how
// long its major axis prints, where the Sun sits, what is marked and
// measured, lettered positions, Kepler's equal-area wedges and the labels.

import { figureTextFields } from '$shared/figureText'
import { bool, choice, defineSettings, number, text } from '$shared/settings'
import { ORBIT_PRESETS } from '$lib/astro/ellipse'

/** A planet's (or Halley's comet's) eccentricity from the reference tables, or one typed in. */
export const PLANETS = ['custom', ...(Object.keys(ORBIT_PRESETS) as (keyof typeof ORBIT_PRESETS)[])] as const
export type Planet = (typeof PLANETS)[number]

export const MAX_E = 0.967
export const MIN_CM = 6
export const MAX_CM = 16

/** The Sun at the left focus, the right one, or at neither (just two marks). */
export const SUN_AT = ['left', 'right', 'none'] as const
export type SunAt = (typeof SUN_AT)[number]
export const SUN_AT_NAMES: Record<SunAt, string> = { left: 'Left focus', right: 'Right focus', none: 'Neither' }

export const FOCUS_MARKS = ['dot', 'x', 'plus'] as const
export type FocusMark = (typeof FOCUS_MARKS)[number]
export const FOCUS_MARK_NAMES: Record<FocusMark, string> = { dot: 'Dot', x: '×', plus: '+' }

/** Arrows for d and L under the orbit, with or without their lengths. */
export const MEASURES = ['none', 'arrows', 'values'] as const
export type Measure = (typeof MEASURES)[number]
export const MEASURE_NAMES: Record<Measure, string> = { none: 'None', arrows: 'd and L', values: 'With lengths' }

/** Positions lettered A, B, C…, or perihelion and aphelion named (the rest lettered). */
export const POSITION_LABELS = ['letters', 'names'] as const
export type PositionLabels = (typeof POSITION_LABELS)[number]

export const WEDGE_COUNTS = ['2', '3'] as const

export const ORIENTATIONS = ['horizontal', 'vertical', 'tilted'] as const
export type Orientation = (typeof ORIENTATIONS)[number]
export const ORIENTATION_NAMES: Record<Orientation, string> = { horizontal: 'Horizontal', vertical: 'Vertical', tilted: 'Tilted' }

export const LABEL_MODES = ['text', 'blank', 'none'] as const
export type LabelMode = (typeof LABEL_MODES)[number]

/** The parts that can carry a label, each with its words, blank line or nothing. */
export const PARTS = ['sun', 'peri', 'aph', 'foci', 'axis'] as const
export type Part = (typeof PARTS)[number]
export const PART_NAMES: Record<Part, string> = { sun: 'Sun', peri: 'Perihelion', aph: 'Aphelion', foci: 'Foci', axis: 'Major axis' }
export const PART_WORDS: Record<Part, string> = { sun: 'Sun', peri: 'Perihelion', aph: 'Aphelion', foci: 'Focus', axis: 'Major axis' }

export const orbitSettings = defineSettings(
  {
    planet: choice(PLANETS, 'custom'),
    /** the eccentricity, to the thousandth */
    e: number({ min: 0, max: MAX_E, fallback: 0.4 }),
    /** the major axis's printed length, cm */
    cm: number({ min: MIN_CM, max: MAX_CM, fallback: 10 }),
    sunAt: choice(SUN_AT, 'left'),
    focus: choice(FOCUS_MARKS, 'dot'),
    /** the major axis drawn as a dashed line */
    axis: bool(false),
    measure: choice(MEASURES, 'none'),
    /** planet positions around the orbit, 0 for none */
    positions: number({ min: 0, max: 8, fallback: 0 }),
    positionLabels: choice(POSITION_LABELS, 'letters'),
    wedges: bool(false),
    wedgeCount: choice(WEDGE_COUNTS, '2'),
    wedgeLabels: bool(true),
    orientation: choice(ORIENTATIONS, 'horizontal'),
    /** a 1 cm bar to check the printed size with a ruler */
    checkBar: bool(true),
    sunMode: choice(LABEL_MODES, 'text'),
    sunText: text(PART_WORDS.sun, 30),
    periMode: choice(LABEL_MODES, 'none'),
    periText: text(PART_WORDS.peri, 30),
    aphMode: choice(LABEL_MODES, 'none'),
    aphText: text(PART_WORDS.aph, 30),
    fociMode: choice(LABEL_MODES, 'none'),
    fociText: text(PART_WORDS.foci, 30),
    axisMode: choice(LABEL_MODES, 'none'),
    axisText: text(PART_WORDS.axis, 30),
    ...figureTextFields(),
  },
  (s) => ({
    ...s,
    // a planet's eccentricity is the table's; typing one makes it custom
    e: s.planet === 'custom' ? Math.round(s.e * 1000) / 1000 : ORBIT_PRESETS[s.planet].e,
    cm: Math.round(s.cm * 10) / 10,
    // One position alone shows nothing about speed: none, or at least two.
    positions: Math.round(s.positions) === 1 ? 2 : Math.round(s.positions),
  }),
)

export type OrbitSettings = typeof orbitSettings.defaults

/** A part's label as it prints: its words, null for a blank line, or '' for none. */
export function partLabel(s: OrbitSettings, part: Part): string | null {
  const mode = s[`${part}Mode`]
  if (mode === 'none') return ''
  if (mode === 'blank') return null
  return s[`${part}Text`].trim() || PART_WORDS[part]
}

/** The planet's name, or '' for a typed eccentricity. */
export const planetName = (s: OrbitSettings) => (s.planet === 'custom' ? '' : ORBIT_PRESETS[s.planet].name)
