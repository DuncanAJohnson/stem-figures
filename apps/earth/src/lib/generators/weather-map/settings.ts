// Weather Map's settings, as they appear in the page address. The view (a
// map with its lines drawn, or plotted values for students to connect), the
// weather setup and its seed, isobars or isotherms, the teacher's numbers
// (the L's and H's central pressures, the coldest and warmest temperatures,
// and how far apart the lines are), which pieces show, and how many lettered
// points to ask about.

import { figureTextFields } from '$shared/figureText'
import { bool, choice, defineSettings, number } from '$shared/settings'
import { WEATHER_SETUPS, type WeatherSetup } from '$lib/contour/field'
import { defineViews } from '$lib/shared/views'

export const VIEWS = defineViews(
  {
    lines: { name: 'Map with lines', what: 'Isobars or isotherms already drawn' },
    values: { name: 'Values to connect', what: 'Plotted numbers only, for students to draw the lines' },
  },
  { centers: ['lines'], fronts: ['lines'], airMasses: ['lines'], lineLabels: ['lines'] },
)
export type View = (typeof VIEWS.ids)[number]

export const SETUPS = Object.keys(WEATHER_SETUPS) as WeatherSetup[]

/** Isobars (air pressure in mb) or isotherms (temperature in °F). */
export const LINES = ['isobars', 'isotherms'] as const
export type Lines = (typeof LINES)[number]
export const LINE_NAMES: Record<Lines, string> = { isobars: 'Isobars', isotherms: 'Isotherms' }

/** How far apart the lines are: isobars every 2 or 4 mb, isotherms every 5 or 10 °F. */
export const ISOBAR_STEPS = ['2', '4'] as const
export const ISOTHERM_STEPS = ['5', '10'] as const

/** The teacher's numbers: the low's and high's central pressures, and the coldest and warmest temperatures. */
export const LOW_P = { min: 940, max: 1008 }
export const HIGH_P = { min: 1016, max: 1060 }
/** The pressure round the edge of a map with a low only. */
export const EDGE_P = 1016
export const TEMP = { min: -40, max: 120 }

export const MAX_POINTS = 4
export const MAX_SEED = 999999

export const weatherSettings = defineSettings(
  {
    view: VIEWS.field,
    setup: choice(SETUPS, 'lowWithFronts'),
    seed: number({ min: 1, max: MAX_SEED, fallback: 3 }),
    lines: choice(LINES, 'isobars'),
    /** central pressure of the L, in mb */
    lowP: number({ ...LOW_P, fallback: 990 }),
    /** central pressure of the H, in mb */
    highP: number({ ...HIGH_P, fallback: 1028 }),
    isobarStep: choice(ISOBAR_STEPS, '4'),
    /** the coldest and warmest temperatures on the map, in °F */
    coldT: number({ ...TEMP, fallback: 30 }),
    warmT: number({ ...TEMP, fallback: 80 }),
    isothermStep: choice(ISOTHERM_STEPS, '10'),
    /** H and L at the pressure centers */
    centers: bool(true),
    fronts: bool(true),
    airMasses: bool(false),
    /** numbers on the lines, and the central pressure under H and L */
    lineLabels: bool(true),
    points: number({ min: 0, max: MAX_POINTS, fallback: 0 }),
    ...figureTextFields(),
  },
  (s) => {
    const coldT = Math.round(Math.min(s.coldT, TEMP.max - 20))
    return {
      ...s,
      seed: Math.round(s.seed),
      points: Math.round(s.points),
      lowP: Math.round(s.lowP),
      highP: Math.round(s.highP),
      coldT,
      // At least 20 °F warmer than the coldest, so there is always a line to draw.
      warmT: Math.max(coldT + 20, Math.round(s.warmT)),
    }
  },
)

export type WeatherSettings = typeof weatherSettings.defaults

/** The gap between lines, in mb or °F. */
export const intervalOf = (s: WeatherSettings) => Number(s.lines === 'isobars' ? s.isobarStep : s.isothermStep)

/** The setup has an H. */
export const hasHigh = (s: WeatherSettings) => s.setup !== 'lowOnly'

/** Only the low with fronts has fronts and air masses. */
export const hasFronts = (s: WeatherSettings) => s.setup === 'lowWithFronts'

export const newSeed = () => 1 + Math.floor(Math.random() * MAX_SEED)
