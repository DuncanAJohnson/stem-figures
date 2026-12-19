// Station Model's settings, as they appear in the page address: the view, the
// reference tables to follow, each value shown, blank or left off, and the
// readings for up to four models (model 1 is the one drawn alone; models 2–4
// are only for a series over time). Pressure and the trend are typed in mb
// and coded on the figure; the dew point is kept at or below the temperature.

import { figureTextFields } from '$shared/figureText'
import { choice, defineSettings, number, text, type Field } from '$shared/settings'
import { defineViews } from '$lib/shared/views'
import { ITEM_LABELS, type ItemLabels } from '$lib/shared/row'
import { COMPASS, KEYS, PRESENT_WEATHER, VISIBILITY, type KeyId, type PresentWeather } from '$lib/wx/station'

export const VIEWS = defineViews(
  {
    one: { name: 'One model', what: 'One station model, large, to decode or fill in' },
    labeled: { name: 'Labeled diagram', what: 'One model with leader lines naming each value' },
    side: { name: 'Side by side', what: '2 to 4 models: answer choices or the same station over time' },
  },
  { labels: ['labeled'], decode: ['labeled'], models: ['side'], row: ['side'], differ: ['side'], correct: ['side'], itemLabels: ['side'] },
)
export type View = (typeof VIEWS.ids)[number]

export const KEY_IDS = Object.keys(KEYS) as KeyId[]

/** The values written round the circle, each shown, left as a blank line, or left off. */
export const TEXT_VALUES = ['temp', 'dew', 'weather', 'visibility', 'pressure', 'trend', 'precipitation'] as const
export type TextValue = (typeof TEXT_VALUES)[number]
export const MODES = ['shown', 'blank', 'off'] as const
export type Mode = (typeof MODES)[number]

/** The wind barb and the sky cover are drawn, or left for students to draw. */
export const DRAWN = ['shown', 'off'] as const
export type Drawn = (typeof DRAWN)[number]

export const VALUE_NAMES: Record<TextValue | 'wind' | 'cover', string> = {
  temp: 'Temperature',
  dew: 'Dew point',
  weather: 'Present weather',
  visibility: 'Visibility',
  pressure: 'Air pressure',
  trend: 'Pressure trend',
  precipitation: 'Precipitation',
  wind: 'Wind',
  cover: 'Sky cover',
}

/** Leader-line labels: the value's name, a letter to match, or a blank line to write the name on. */
export const LABEL_STYLES = ['names', 'letters', 'blank'] as const
export type LabelStyle = (typeof LABEL_STYLES)[number]

/** Side by side: answer choices that differ in one value, or one station over time. */
export const ROWS = ['choices', 'series'] as const
export type Row = (typeof ROWS)[number]

/** What the wrong answer choices change. */
export const DIFFERS = ['direction', 'speed', 'pressure', 'cover'] as const
export type Differ = (typeof DIFFERS)[number]

export const UNITS = ['knots', 'mph'] as const

export const MODEL_SLOTS = [1, 2, 3, 4] as const
export type Slot = (typeof MODEL_SLOTS)[number]

/** Sky cover in percent; −1 is obscured. Each key offers its own steps. */
export const OBSCURED = -1
export const COVER_STEPS: Record<KeyId, readonly number[]> = {
  esrt2011: [0, 10, 25, 50, 75, 90, 100, OBSCURED],
  rtess2024: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, OBSCURED],
}

/** The nearest step this key offers; a tie goes to the larger. */
export function snapCover(key: KeyId, cover: number) {
  if (cover < 0) return OBSCURED
  const steps = COVER_STEPS[key].filter((c) => c >= 0)
  return steps.reduce((best, c) => (Math.abs(c - cover) <= Math.abs(best - cover) ? c : best), steps[0])
}

export const MIN_MB = 960
export const MAX_MB = 1050
export const MAX_KNOTS = 150
export const MAX_MPH = 175

interface Reading {
  temp: number
  dew: number
  mb: number
  change: number
  dir: (typeof COMPASS)[number]
  speed: number
  cover: number
  wx: PresentWeather
  vis: (typeof VISIBILITY)[number]
  precip: number
  time: string
}

const WX_IDS = Object.keys(PRESENT_WEATHER) as PresentWeather[]

/** One model's fields, numbered 1–4 in the address: temp1, dew1, mb1… */
function reading<N extends Slot>(n: N, d: Reading) {
  return {
    [`temp${n}`]: number({ min: -40, max: 110, fallback: d.temp }),
    [`dew${n}`]: number({ min: -40, max: 110, fallback: d.dew }),
    [`mb${n}`]: number({ min: MIN_MB, max: MAX_MB, fallback: d.mb }),
    [`change${n}`]: number({ min: -9.9, max: 9.9, fallback: d.change }),
    [`dir${n}`]: choice(COMPASS, d.dir),
    [`speed${n}`]: number({ min: 0, max: MAX_MPH, fallback: d.speed }),
    [`cover${n}`]: number({ min: -1, max: 100, fallback: d.cover }),
    [`wx${n}`]: choice(WX_IDS, d.wx),
    [`vis${n}`]: choice(VISIBILITY, d.vis),
    [`precip${n}`]: number({ min: 0, max: 5, fallback: d.precip }),
    [`time${n}`]: text(d.time, 20),
  } as Record<`temp${N}` | `dew${N}` | `mb${N}` | `change${N}` | `speed${N}` | `cover${N}` | `precip${N}`, Field<number>> &
    Record<`dir${N}`, Field<(typeof COMPASS)[number]>> &
    Record<`wx${N}`, Field<PresentWeather>> &
    Record<`vis${N}`, Field<(typeof VISIBILITY)[number]>> &
    Record<`time${N}`, Field<string>>
}

const modeField = (fallback: Mode = 'shown') => choice(MODES, fallback)

export const stationSettings = defineSettings(
  {
    view: VIEWS.field,
    key: choice(KEY_IDS, 'rtess2024'),
    units: choice(UNITS, 'knots'),
    temp: modeField(),
    dew: modeField(),
    weather: modeField(),
    visibility: modeField(),
    pressure: modeField(),
    trend: modeField(),
    precipitation: modeField(),
    wind: choice(DRAWN, 'shown'),
    cover: choice(DRAWN, 'shown'),
    labels: choice(LABEL_STYLES, 'names'),
    /** labeled view: write each value's reading after its name */
    decode: choice(['no', 'yes'] as const, 'no'),
    row: choice(ROWS, 'choices'),
    models: number({ min: 2, max: 4, fallback: 4 }),
    differ: choice(DIFFERS, 'direction'),
    /** which answer choice (1–4) is the model as typed */
    correct: number({ min: 1, max: 4, fallback: 1 }),
    itemLabels: choice(Object.keys(ITEM_LABELS) as ItemLabels[], 'parens'),
    // Model 1 starts as the spec's; 2–4 carry on as a cold front passes.
    ...reading(1, { temp: 57, dew: 56, mb: 1010.7, change: -4.5, dir: 'SW', speed: 15, cover: 75, wx: 'fog', vis: '1/2', precip: 0.25, time: '1 p.m.' }),
    ...reading(2, { temp: 71, dew: 68, mb: 1008.2, change: -1.6, dir: 'SSW', speed: 20, cover: 100, wx: 'thunderstorms', vis: '3', precip: 0.4, time: '4 p.m.' }),
    ...reading(3, { temp: 58, dew: 49, mb: 1010.6, change: 2.4, dir: 'WNW', speed: 25, cover: 50, wx: 'none', vis: '10', precip: 0, time: '7 p.m.' }),
    ...reading(4, { temp: 52, dew: 40, mb: 1013.9, change: 3.3, dir: 'NW', speed: 15, cover: 10, wx: 'none', vis: '10', precip: 0, time: '10 p.m.' }),
    ...figureTextFields(),
  },
  (s) => {
    const out = { ...s }
    for (const n of MODEL_SLOTS) {
      out[`temp${n}`] = Math.round(out[`temp${n}`])
      out[`dew${n}`] = Math.min(out[`temp${n}`], Math.round(out[`dew${n}`]))
      out[`mb${n}`] = Math.round(out[`mb${n}`] * 10) / 10
      out[`change${n}`] = Math.round(out[`change${n}`] * 10) / 10
      out[`speed${n}`] = Math.round(out[`speed${n}`])
      out[`cover${n}`] = snapCover(out.key, out[`cover${n}`])
      out[`precip${n}`] = Math.round(out[`precip${n}`] * 100) / 100
    }
    out.models = Math.round(out.models)
    out.correct = Math.min(out.models, Math.round(out.correct))
    return out
  },
)

export type StationSettings = typeof stationSettings.defaults

/** One model's readings, by slot. */
export function readingOf(s: StationSettings, n: Slot) {
  return {
    temp: s[`temp${n}`],
    dew: s[`dew${n}`],
    mb: s[`mb${n}`],
    change: s[`change${n}`],
    dir: s[`dir${n}`],
    speed: s[`speed${n}`],
    cover: s[`cover${n}`],
    wx: s[`wx${n}`],
    vis: s[`vis${n}`],
    precip: s[`precip${n}`],
    time: s[`time${n}`],
  }
}
export type Readings = ReturnType<typeof readingOf>

/** The modes the figure uses: precipitation is off under a key without it. */
export function modesOf(s: StationSettings): Record<TextValue, Mode> & { wind: Drawn; cover: Drawn } {
  return {
    temp: s.temp,
    dew: s.dew,
    weather: s.weather,
    visibility: s.visibility,
    pressure: s.pressure,
    trend: s.trend,
    precipitation: KEYS[s.key].precipitation ? s.precipitation : 'off',
    wind: s.wind,
    cover: s.cover,
  }
}
