// Ready-made starting points, grouped by view. Each lists only the settings
// that differ from the defaults.

import type { EpicenterSettings, View } from './settings'

export interface Starter {
  name: string
  view: View
  settings: Partial<EpicenterSettings>
}

export const STARTERS: Starter[] = [
  { name: 'Circles and the epicenter', view: 'map', settings: { circles: 'all', mark: 'labeled', radiusLabels: true, answerKey: true } },
  { name: 'Stations only', view: 'map', settings: {} },
  { name: 'Which letter is the epicenter?', view: 'map', settings: { circles: 'all', mark: 'candidates', naming: 'numbers', answerKey: true } },
  { name: 'Only one station', view: 'map', settings: { count: 1, circles: 'all', radiusLabels: true } },
  { name: 'S − P data table', view: 'table', settings: { view: 'table', kmCol: 'blank', answerKey: true } },
]
