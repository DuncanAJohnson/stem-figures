// Moon Orbit and Phases' settings, as they appear in the page address. Two
// views: the orbit seen from above the North Pole, and the same orbit with an
// outer ring of the faces we see from Earth. Positions are stored by phase id
// (new, waxingCrescent …), so "which position is A" and the highlighted Moon
// stay put when the sunlight moves.

import { figureTextFields } from '$shared/figureText'
import { bool, choice, defineSettings } from '$shared/settings'
import { PHASES, type PhaseId } from '$lib/astro/lighting'
import { defineViews } from '$lib/shared/views'

export const VIEWS = defineViews(
  {
    orbit: { name: 'Orbit', what: 'Earth in the middle, the Moon at 8 (or 4) places around it' },
    ring: { name: 'Orbit and view from Earth', what: 'Adds an outer ring showing what each Moon looks like from Earth' },
  },
  { hemisphere: ['ring'], faces: ['ring'] },
)
export type View = (typeof VIEWS.ids)[number]

export const SUN_SIDES = ['left', 'right', 'top', 'bottom'] as const
export const POSITION_COUNTS = ['8', '4'] as const
/** Phase names, letters A–H, numbers 1–8, blank lines to write on, or nothing. */
export const POSITION_LABELS = ['names', 'letters', 'numbers', 'blank', 'none'] as const
export type PositionLabels = (typeof POSITION_LABELS)[number]
/** Each Moon half lit, an empty circle for students to shade, or left off (a dot marks the place). */
export const MOON_STYLES = ['lit', 'blank', 'hidden'] as const
/** The outer ring's faces drawn, or empty circles for students to shade. */
export const FACE_STYLES = ['drawn', 'blank'] as const
export const ORBIT_LINES = ['dotted', 'solid'] as const
export const ECLIPSES = ['none', 'lunar', 'solar'] as const

export const PHASE_IDS = PHASES.map((p) => p.id) as PhaseId[]
/** The four main phases, the only positions when there are four. */
export const MAIN_PHASES = PHASES.filter((p) => p.angle % 90 === 0).map((p) => p.id) as PhaseId[]

export const moonOrbitSettings = defineSettings(
  {
    view: VIEWS.field,
    sun: choice(SUN_SIDES, 'left'),
    positions: choice(POSITION_COUNTS, '8'),
    labels: choice(POSITION_LABELS, 'names'),
    /** the position lettered A (or numbered 1); the rest go counterclockwise */
    first: choice(PHASE_IDS, 'new'),
    moons: choice(MOON_STYLES, 'lit'),
    faces: choice(FACE_STYLES, 'drawn'),
    hemisphere: choice(['northern', 'southern'] as const, 'northern'),
    highlight: choice(['none', ...PHASE_IDS] as const, 'none'),
    dayNight: bool(true),
    north: bool(true),
    rotation: bool(true),
    times: bool(false),
    orbitLine: choice(ORBIT_LINES, 'dotted'),
    orbitArrows: bool(true),
    sunLabel: bool(true),
    tides: bool(false),
    eclipse: choice(ECLIPSES, 'none'),
    notToScale: bool(true),
    ...figureTextFields(),
  },
  (s) => {
    if (s.positions === '8') return s
    // Four positions are the quarters: a crescent or gibbous can't be A or be highlighted.
    const main = (id: PhaseId) => MAIN_PHASES.includes(id)
    return {
      ...s,
      first: main(s.first) ? s.first : PHASES[PHASE_IDS.indexOf(s.first) - 1].id,
      highlight: s.highlight === 'none' || main(s.highlight) ? s.highlight : 'none',
    }
  },
)

export type MoonOrbitSettings = typeof moonOrbitSettings.defaults

/** Settings from a partial set, the rest left at their defaults. */
export const settingsFrom = (partial: Partial<MoonOrbitSettings>) => moonOrbitSettings.tidy({ ...moonOrbitSettings.defaults, ...partial })
