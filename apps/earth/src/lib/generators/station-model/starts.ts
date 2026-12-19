// Starting points: the figures from the approved plan, grouped by view. Each
// is a set of settings over the defaults; picking one keeps the teacher's
// chart title and answer key choice.

import type { StationSettings, View } from './settings'

export interface Start {
  id: string
  name: string
  view: View
  settings: Partial<StationSettings>
}

/** The plan's sample: 28 °F, 1019.6 mb rising 1.9, SW at 15 knots, snow. */
const SAMPLE: Partial<StationSettings> = {
  key: 'esrt2011', temp1: 28, dew1: 27, mb1: 1019.6, change1: 1.9, dir1: 'SW', speed1: 15, cover1: 75, wx1: 'snow', vis1: '1/2', precip1: 0.25,
}

const ALL_OFF: Partial<StationSettings> = {
  temp: 'off', dew: 'off', weather: 'off', visibility: 'off', pressure: 'off', trend: 'off', precipitation: 'off',
}

export const STARTS: Start[] = [
  { id: 'decode', name: 'Decode a station model', view: 'one', settings: { ...SAMPLE } },
  { id: 'blanks', name: 'Values left blank', view: 'one', settings: { ...SAMPLE, pressure: 'blank', dew: 'blank', trend: 'blank' } },
  { id: 'bare', name: 'Bare circle to draw on', view: 'one', settings: { ...ALL_OFF, speed1: 0, cover1: 0 } },
  { id: 'anatomy', name: 'Labeled anatomy', view: 'labeled', settings: { ...SAMPLE, labels: 'names' } },
  {
    id: 'choices',
    name: 'Four choices',
    view: 'side',
    settings: { ...SAMPLE, row: 'choices', models: 4, differ: 'direction', correct: 1, itemLabels: 'parens', weather: 'off', visibility: 'off', precipitation: 'off', trend: 'off' },
  },
  {
    id: 'front',
    name: 'A front passing, three hours apart',
    view: 'side',
    settings: {
      row: 'series', models: 3, weather: 'shown', visibility: 'off', precipitation: 'off',
      temp1: 74, dew1: 66, mb1: 1009.8, change1: -1.2, dir1: 'S', speed1: 15, cover1: 75, wx1: 'none', time1: '1 p.m.',
      temp2: 71, dew2: 68, mb2: 1008.2, change2: -1.6, dir2: 'SSW', speed2: 20, cover2: 100, wx2: 'thunderstorms', time2: '4 p.m.',
      temp3: 58, dew3: 49, mb3: 1010.6, change3: 2.4, dir3: 'WNW', speed3: 25, cover3: 50, wx3: 'none', time3: '7 p.m.',
    },
  },
]
