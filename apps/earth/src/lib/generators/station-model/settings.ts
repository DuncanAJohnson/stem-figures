// Station Model's settings, as they appear in the page address: the view, the
// reference tables to follow, each value shown, blank or left off, and the
// readings for up to six times (reading 1 is the model drawn alone; 2–6 are
// only for one station over time). Pressure and the trend are typed in mb
// and coded on the figure; the dew point is kept at or below the temperature.

import { figureTextFields } from '$shared/figureText'
import { choice, defineSettings, number, type Field } from '$shared/settings'
import { defineViews } from '$lib/shared/views'
import { COMPASS, KEYS, PRESENT_WEATHER, VISIBILITY, type KeyId, type PresentWeather } from '$lib/wx/station'

export const VIEWS = defineViews(
  {
    one: { name: 'One model', what: 'One station model, large, to decode or fill in' },
    labeled: { name: 'Labeled diagram', what: 'One model with leader lines naming each value' },
    time: { name: 'Over time', what: 'One station at 2 to 6 times, a few hours apart' },
  },
  { labels: ['labeled'], decode: ['labeled'], stations: ['time'], hours: ['time'], start: ['time'] },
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

export const UNITS = ['knots', 'mph'] as const

export const MODEL_SLOTS = [1, 2, 3, 4, 5, 6] as const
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

/** Over time: the hours between one model and the next. */
export const HOUR_STEPS = [1, 3, 6, 12] as const
/** Over time: no clock time, so the times read Hour 0, Hour 3… */
export const NO_CLOCK = -1

/** The time under model i (0-based): 3 PM, or Hour 6 with no clock time. A time on a later day says so. */
export function timeLabel(start: number, hours: number, i: number): string {
  const h = i * hours
  if (start === NO_CLOCK) return `Hour ${h}`
  const at = start + h
  const clock = at % 24
  const day = Math.floor(at / 24)
  const text = `${clock % 12 === 0 ? 12 : clock % 12} ${clock < 12 ? 'AM' : 'PM'}`
  return day ? `${text}, day ${day + 1}` : text
}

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
}

const WX_IDS = Object.keys(PRESENT_WEATHER) as PresentWeather[]

/** One model's fields, numbered 1–6 in the address: temp1, dew1, mb1… */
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
  } as Record<`temp${N}` | `dew${N}` | `mb${N}` | `change${N}` | `speed${N}` | `cover${N}` | `precip${N}`, Field<number>> &
    Record<`dir${N}`, Field<(typeof COMPASS)[number]>> &
    Record<`wx${N}`, Field<PresentWeather>> &
    Record<`vis${N}`, Field<(typeof VISIBILITY)[number]>>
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
    /** over time: how many models, how many hours apart, and the first one's clock hour (0–23, or −1 for none) */
    stations: number({ min: 2, max: 6, fallback: 4 }),
    hours: number({ min: 1, max: 12, fallback: 3 }),
    start: number({ min: NO_CLOCK, max: 23, fallback: 12 }),
    // A cold front passing, 3 hours apart: humid and hazy in the warm air,
    // then storms as the pressure bottoms out, then cooler, drier air on a
    // northwest wind as the pressure climbs. Reading 1 is also the one model.
    ...reading(1, { temp: 74, dew: 66, mb: 1009.8, change: -1.2, dir: 'S', speed: 15, cover: 80, wx: 'haze', vis: '5', precip: 0 }),
    ...reading(2, { temp: 76, dew: 68, mb: 1007.9, change: -1.9, dir: 'SSW', speed: 20, cover: 90, wx: 'rainShowers', vis: '5', precip: 0.1 }),
    ...reading(3, { temp: 70, dew: 67, mb: 1006.1, change: -1.8, dir: 'SW', speed: 25, cover: 100, wx: 'thunderstorms', vis: '2', precip: 0.6 }),
    ...reading(4, { temp: 60, dew: 52, mb: 1009.0, change: 2.9, dir: 'WNW', speed: 20, cover: 60, wx: 'none', vis: '10', precip: 0.2 }),
    ...reading(5, { temp: 54, dew: 43, mb: 1011.6, change: 2.6, dir: 'NW', speed: 15, cover: 20, wx: 'none', vis: '10', precip: 0 }),
    ...reading(6, { temp: 49, dew: 36, mb: 1013.8, change: 2.2, dir: 'NW', speed: 10, cover: 0, wx: 'none', vis: '10', precip: 0 }),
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
    out.stations = Math.round(out.stations)
    out.hours = HOUR_STEPS.reduce((best, h) => (Math.abs(h - out.hours) < Math.abs(best - out.hours) ? h : best), HOUR_STEPS[0])
    out.start = Math.round(out.start)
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
