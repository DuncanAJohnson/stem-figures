// Weather Map's starting points: the figures teachers ask for most, grouped
// by view. Picking one sets the view, the map and what shows, and keeps the
// teacher's chart title and answer key choice.

import { weatherSettings, type View, type WeatherSettings } from './settings'

export interface Start {
  id: string
  name: string
  view: View
  settings: Partial<WeatherSettings>
}

export const STARTS: Start[] = [
  {
    id: 'cyclone',
    name: 'Mid-latitude cyclone',
    view: 'lines',
    settings: { setup: 'lowWithFronts', lines: 'isobars', centers: true, fronts: true, airMasses: true, lineLabels: true, points: 0 },
  },
  {
    id: 'points',
    name: 'Isobars with lettered points',
    view: 'lines',
    settings: { setup: 'highAndLow', lines: 'isobars', centers: true, lineLabels: true, points: 4 },
  },
  {
    id: 'isotherms',
    name: 'Isotherms, dashed',
    view: 'lines',
    settings: { setup: 'lowWithFronts', lines: 'isotherms', centers: false, fronts: false, airMasses: false, lineLabels: true, points: 0 },
  },
  {
    id: 'values',
    name: 'Values to draw isobars through',
    view: 'values',
    settings: { setup: 'highAndLow', lines: 'isobars', points: 0 },
  },
]

/** The settings a starting point makes: the defaults, its own, and the teacher's title and answer key. */
export function settingsFor(start: Start, current: WeatherSettings): WeatherSettings {
  return weatherSettings.tidy({
    ...weatherSettings.defaults,
    seed: current.seed,
    titleMode: current.titleMode,
    title: current.title,
    answerKey: current.answerKey,
    view: start.view,
    ...start.settings,
  })
}

/** The starting point the figure still is, if any: every setting it sets still matches. */
export function startOf(s: WeatherSettings): string {
  return STARTS.find((x) => {
    const m = { ...weatherSettings.defaults, view: x.view, ...x.settings }
    return (Object.keys(m) as (keyof WeatherSettings)[])
      .filter((k) => !['seed', 'titleMode', 'title', 'answerKey'].includes(k))
      .every((k) => m[k] === s[k])
  })?.id ?? ''
}
