// Weather Map's settings, as they appear in the page address. The view (a
// map with its lines drawn, or plotted values for students to connect), the
// weather setup and its seed, isobars or isotherms, which pieces show, and
// how many lettered points to ask about.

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

/** Isobars every 4 mb, or isotherms every 10 °F. */
export const LINES = ['isobars', 'isotherms'] as const
export type Lines = (typeof LINES)[number]
export const LINE_NAMES: Record<Lines, string> = { isobars: 'Isobars (4 mb)', isotherms: 'Isotherms (10 °F)' }
export const INTERVAL: Record<Lines, number> = { isobars: 4, isotherms: 10 }

export const MAX_POINTS = 4
export const MAX_SEED = 999999

export const weatherSettings = defineSettings(
  {
    view: VIEWS.field,
    setup: choice(SETUPS, 'lowWithFronts'),
    seed: number({ min: 1, max: MAX_SEED, fallback: 3 }),
    lines: choice(LINES, 'isobars'),
    /** H and L at the pressure centers */
    centers: bool(true),
    fronts: bool(true),
    airMasses: bool(false),
    /** numbers on the lines, and the central pressure under H and L */
    lineLabels: bool(true),
    points: number({ min: 0, max: MAX_POINTS, fallback: 0 }),
    ...figureTextFields(),
  },
  (s) => ({ ...s, seed: Math.round(s.seed), points: Math.round(s.points) }),
)

export type WeatherSettings = typeof weatherSettings.defaults

/** Only the low with fronts has fronts and air masses. */
export const hasFronts = (s: WeatherSettings) => s.setup === 'lowWithFronts'

export const newSeed = () => 1 + Math.floor(Math.random() * MAX_SEED)
