// Ready-made starting points, one per example in the plan, grouped by the
// view they belong to. Each lists only the settings that differ from the defaults.

import type { MoonOrbitSettings, View } from './settings'

export interface Starter {
  name: string
  settings: Partial<MoonOrbitSettings>
}

export const STARTERS: Record<View, Starter[]> = {
  orbit: [
    { name: 'The classic eight positions', settings: {} },
    { name: 'Lettered positions, sunlight from the right', settings: { sun: 'right', labels: 'letters', rotation: false, answerKey: true } },
    { name: 'Blank ring for students to shade', settings: { moons: 'blank', labels: 'letters', sun: 'top' } },
    { name: 'Times of day on Earth', settings: { times: true, labels: 'none', north: false } },
    { name: 'Four positions for tides', settings: { positions: '4', labels: 'names' } },
  ],
  ring: [{ name: 'Double ring: orbit and the view from Earth', settings: { view: 'ring', labels: 'letters' } }],
}
