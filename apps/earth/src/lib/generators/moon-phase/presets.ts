// Ready-made starting points for common classroom uses, grouped by view and
// offered at the top of the settings. Each lists only the settings that
// differ from the defaults.

import type { MoonPhaseSettings, View } from './settings'

export interface Starter {
  name: string
  view: View
  settings: Partial<MoonPhaseSettings>
}

const EIGHT: Partial<MoonPhaseSettings> = {
  f1: 'new', f2: 'waxingCrescent', f3: 'firstQuarter', f4: 'waxingGibbous',
  f5: 'full', f6: 'waningGibbous', f7: 'thirdQuarter', f8: 'waningCrescent',
}

// A week of waxing Moon, a few days past first quarter: percent lit each night.
const WEEK = [43, 54, 64, 74, 83, 90, 95]
const week = Object.fromEntries(WEEK.flatMap((p, i) => [[`f${i + 1}`, 'percent'], [`p${i + 1}`, p]])) as Partial<MoonPhaseSettings>

export const STARTERS: Starter[] = [
  {
    name: 'One face from a percent',
    view: 'one',
    settings: { view: 'one', setBy: 'percent', percent: 1, waxing: 'waning', caption: 'both' },
  },
  {
    name: 'Northern vs. Southern view',
    view: 'one',
    settings: { view: 'one', setBy: 'percent', percent: 30, hemisphere: 'both' },
  },
  { name: 'Answer choices (1)–(4)', view: 'row', settings: { view: 'row' } },
  {
    name: 'All eight phases in order',
    view: 'row',
    settings: { view: 'row', count: 8, ...EIGHT, itemLabels: 'names', rows: '2' },
  },
  {
    name: 'Circles for students to shade',
    view: 'row',
    settings: { view: 'row', count: 3, f1: 'waxingGibbous', f2: 'thirdQuarter', f3: 'waningCrescent', itemLabels: 'names', dark: 'outline' },
  },
  {
    name: 'Tide-table icons',
    view: 'row',
    settings: { view: 'row', count: 7, ...week, itemLabels: 'days', size: 'small' },
  },
]
