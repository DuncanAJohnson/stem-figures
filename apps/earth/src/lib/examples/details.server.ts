// What an example page says about its figure beyond the caption: the
// generator address that draws it and, where the generator works one out,
// its answer key, both from the generator's own code, so they can't drift
// from the figure. Server-only, so example pages don't ship every generator
// to the browser.
//
// It also checks each example: a setting the generator doesn't take as
// written (a misspelled choice, a number out of range) fails the build.
// A generator with an answer key exports exampleAnswer from its folder's
// answer.ts; the rest show none.

import { seasonsSettings } from '$lib/generators/seasons/settings'
import { moonPhaseSettings } from '$lib/generators/moon-phase/settings'
import { moonOrbitSettings } from '$lib/generators/moon-orbit/settings'
import { stationSettings } from '$lib/generators/station-model/settings'
import { latLonSettings } from '$lib/generators/latitude-longitude/settings'
import { epicenterSettings } from '$lib/generators/earthquake-epicenter/settings'
import { seismogramSettings } from '$lib/generators/seismogram/settings'
import { weatherSettings } from '$lib/generators/weather-map/settings'
import { topoSettings } from '$lib/generators/topographic-map/settings'
import { orbitSettings } from '$lib/generators/orbit-eccentricity/settings'
import type { Example, ExampleGeneratorId, SettingsById } from './types'

export interface ExampleDetails {
  /** the generator page drawing this figure, e.g. "/station-model?view=labeled" */
  editPath: string
  /** the answer key's heading and lines, for a generator that works one out */
  answer: { heading: string; lines: string[] } | null
}

interface Definition<S> {
  defaults: S
  tidy(stored: unknown): S
  toQuery(s: S): string
  fromParams(params: URLSearchParams): S
  keyOf(s: S): string
}

type Answer<S> = (s: S) => ExampleDetails['answer']

/** Figures a generator draws but doesn't work out an answer for. */
const none = () => null

/** JSON with every object's keys sorted, so a setting compares alike however its example writes it. */
const canonical = (value: unknown) =>
  JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v,
  )

const GENERATORS: { [G in ExampleGeneratorId]: { definition: Definition<SettingsById[G]>; answer: Answer<SettingsById[G]> } } = {
  seasons: { definition: seasonsSettings, answer: none },
  'moon-phase': { definition: moonPhaseSettings, answer: none },
  'moon-orbit': { definition: moonOrbitSettings, answer: none },
  'station-model': { definition: stationSettings, answer: none },
  'latitude-longitude': { definition: latLonSettings, answer: none },
  'earthquake-epicenter': { definition: epicenterSettings, answer: none },
  seismogram: { definition: seismogramSettings, answer: none },
  'weather-map': { definition: weatherSettings, answer: none },
  'topographic-map': { definition: topoSettings, answer: none },
  'orbit-eccentricity': { definition: orbitSettings, answer: none },
}

function detailsOf<G extends ExampleGeneratorId>(generator: G, example: Example): ExampleDetails {
  const { definition, answer } = GENERATORS[generator]
  const s = definition.tidy({ ...definition.defaults, ...example.settings })
  // Every setting as written, or the figure isn't the one described.
  for (const [name, value] of Object.entries(example.settings)) {
    const kept = (s as Record<string, unknown>)[name]
    if (canonical(kept) !== canonical(value)) {
      throw new Error(`Example ${example.path}: ${name} is ${JSON.stringify(kept)}, not ${JSON.stringify(value)}`)
    }
  }
  const query = definition.toQuery(s)
  if (definition.keyOf(definition.fromParams(new URLSearchParams(query))) !== definition.keyOf(s)) {
    throw new Error(`Example ${example.path}: its address doesn't draw the same figure`)
  }
  return { editPath: `/${generator}${query ? `?${query}` : ''}`, answer: answer(s) }
}

export const exampleDetails = (example: Example) => detailsOf(example.generator, example)
