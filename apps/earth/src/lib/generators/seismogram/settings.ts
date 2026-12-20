// Seismogram's settings, as they appear in the page address: one trace or 2
// to 4 stacked on one time axis, each station's name and distance from the
// epicenter, the earthquake's origin time, how the time axis reads, and which
// arrivals are labeled. Arrival times are never typed: they come from the
// distance through the travel-time table ($lib/quake/travelTime).

import { figureTextFields } from '$shared/figureText'
import { bool, choice, defineSettings, number, text, type Field } from '$shared/settings'
import { MAX_KM } from '$lib/quake/travelTime'
import { defineViews } from '$lib/shared/views'

export const VIEWS = defineViews(
  {
    one: { name: 'One trace', what: 'One station’s seismogram on a time axis' },
    stacked: { name: 'Stacked traces', what: '2 to 4 stations on one shared time axis' },
  },
  { count: ['stacked'] },
)
export type View = (typeof VIEWS.ids)[number]

/** Clock time (with the origin time) or minutes since the earthquake. */
export const AXES = ['clock', 'elapsed'] as const
export type Axis = (typeof AXES)[number]

/** Seconds between the small ticks; the big ticks are every minute. */
export const MINOR_TICKS = ['10', '20', '30'] as const

/** How many minutes the axis shows, or enough for every arrival. */
export const SPANS = ['auto', '5', '10', '15', '20', '25', '30', '40'] as const

/** Arrows over the arrivals: none, P and S, P, S and surface waves, or blank lines for students to label. */
export const ARRIVAL_LABELS = ['none', 'ps', 'pss', 'blank'] as const
export type ArrivalLabels = (typeof ARRIVAL_LABELS)[number]

/** The S − P bracket under each trace: off, with its time, or with a blank for students. */
export const GAP_MODES = ['none', 'text', 'blank'] as const
export type GapMode = (typeof GAP_MODES)[number]

export const NOISES = ['low', 'medium'] as const

export const MAX_STATIONS = 4
export const STATION_SLOTS = [0, 1, 2, 3] as const
export type StationIndex = (typeof STATION_SLOTS)[number]
export const MAX_NAME = 24
export const MAX_SEED = 999999

/** One station's fields, numbered from 1 in the address: name1, km1… */
function station<N extends 1 | 2 | 3 | 4>(n: N, name: string, km: number) {
  return {
    [`name${n}`]: text(name, MAX_NAME),
    [`km${n}`]: number({ min: 0, max: MAX_KM, fallback: km }),
  } as Record<`name${N}`, Field<string>> & Record<`km${N}`, Field<number>>
}

export const seismogramSettings = defineSettings(
  {
    view: VIEWS.field,
    /** stations in the stacked view */
    count: number({ min: 2, max: MAX_STATIONS, fallback: 3 }),
    ...station(1, 'Station A', 2600),
    ...station(2, 'Station B', 1600),
    ...station(3, 'Station C', 4400),
    ...station(4, 'Station D', 6000),
    /** the earthquake's origin time, "hh:mm:ss" */
    origin: text('10:00:00', 8),
    axis: choice(AXES, 'clock'),
    /** a time zone written after the axis title, like "EST" */
    zone: text('', 12),
    minor: choice(MINOR_TICKS, '20'),
    span: choice(SPANS, 'auto'),
    /** draw each arrival on the nearest small tick, so it can be read exactly */
    snap: bool(true),
    surface: bool(true),
    arrivals: choice(ARRIVAL_LABELS, 'none'),
    gap: choice(GAP_MODES, 'none'),
    noise: choice(NOISES, 'low'),
    /** light lines up from every minute tick */
    grid: bool(false),
    seed: number({ min: 1, max: MAX_SEED, fallback: 7 }),
    ...figureTextFields(),
  },
  // Surface-wave arrows need surface waves; without them, P and S.
  (s) => ({ ...s, arrivals: !s.surface && s.arrivals === 'pss' ? 'ps' : s.arrivals, count: Math.round(s.count), km1: Math.round(s.km1), km2: Math.round(s.km2), km3: Math.round(s.km3), km4: Math.round(s.km4), seed: Math.round(s.seed) }),
)

export type SeismogramSettings = typeof seismogramSettings.defaults

/** A seed for new wiggles. */
export const newSeed = () => 1 + Math.floor(Math.random() * MAX_SEED)

/** The stations drawn in the settings' view: the first one, or the first `count`. */
export function stationsOf(s: SeismogramSettings) {
  const n = s.view === 'one' ? 1 : s.count
  return STATION_SLOTS.slice(0, n).map((i) => {
    const k = (i + 1) as 1 | 2 | 3 | 4
    return { index: i, name: s[`name${k}`].trim(), km: s[`km${k}`] }
  })
}

/** Full settings from the ones that differ from the defaults. */
export const startSettings = (partial: Partial<SeismogramSettings>) => seismogramSettings.tidy({ ...seismogramSettings.defaults, ...partial })
