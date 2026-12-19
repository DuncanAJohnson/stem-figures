// Orbit and Eccentricity's starting points: the figures teachers make most,
// each a set of settings over the defaults. Picking one keeps the teacher's
// chart title.

import type { OrbitSettings } from './settings'

export interface Start {
  id: string
  name: string
  settings: Partial<OrbitSettings>
}

export const STARTS: Start[] = [
  { id: 'measure', name: 'Measure d and L', settings: {} },
  { id: 'key', name: 'Answer key with d and L marked', settings: { measure: 'values', answerKey: true } },
  { id: 'positions', name: 'Lettered planet positions', settings: { e: 0.5, positions: 4 } },
  { id: 'kepler', name: 'Equal areas in equal times', settings: { e: 0.55, wedges: true } },
  {
    id: 'parts',
    name: 'Parts to label',
    settings: { e: 0.35, axis: true, periMode: 'text', aphMode: 'text', fociMode: 'text', axisMode: 'text' },
  },
  { id: 'earth', name: 'Earth’s orbit, nearly a circle', settings: { planet: 'earth', e: 0.017 } },
]

/** The settings a starting point makes: the defaults, the teacher's chart title, and its own. */
export function settingsFor(start: Start, defaults: OrbitSettings, current: OrbitSettings): OrbitSettings {
  return { ...defaults, titleMode: current.titleMode, title: current.title, ...start.settings }
}

/** The starting point the figure still is, or '' once a setting it sets has changed. */
export function startOf(s: OrbitSettings, defaults: OrbitSettings): string {
  const keys = [...new Set(STARTS.flatMap((x) => Object.keys(x.settings)))] as (keyof OrbitSettings)[]
  return STARTS.find((x) => {
    const m = { ...defaults, ...x.settings }
    return keys.every((k) => m[k] === s[k])
  })?.id ?? ''
}
