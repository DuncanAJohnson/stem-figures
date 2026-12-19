// The words in each generator's About drawer: what its figures show and how
// teachers use them, what can be set, and frequently asked questions, for
// GeneratorAbout and the page's structured data. Everything here should be
// true of the generator's code; check it when a generator changes.
// Plain text only: the same strings go into JSON-LD.

import { copy as Seasons } from '$lib/generators/seasons/copy'
import { copy as MoonPhase } from '$lib/generators/moon-phase/copy'
import { copy as MoonOrbit } from '$lib/generators/moon-orbit/copy'
import { copy as StationModel } from '$lib/generators/station-model/copy'
import { copy as LatitudeLongitude } from '$lib/generators/latitude-longitude/copy'
import { copy as EarthquakeEpicenter } from '$lib/generators/earthquake-epicenter/copy'
import { copy as Seismogram } from '$lib/generators/seismogram/copy'
import { copy as WeatherMap } from '$lib/generators/weather-map/copy'
import { copy as TopographicMap } from '$lib/generators/topographic-map/copy'
import { copy as OrbitEccentricity } from '$lib/generators/orbit-eccentricity/copy'

export interface Faq {
  q: string
  a: string
}

export interface GeneratorCopy {
  /** the drawer's visible heading */
  heading: string
  /** one or two short paragraphs */
  intro: string[]
  /** "What you can set", one line each */
  settings: string[]
  faqs: Faq[]
  /** what the generator's social card image (/og/<id>.png) shows */
  imageAlt: string
  /** schema.org educationalLevel */
  educationalLevel: string[]
}

// Each generator keeps its own words in its folder's copy.ts.
export const COPY: Record<string, GeneratorCopy> = {
  seasons: Seasons,
  'moon-phase': MoonPhase,
  'moon-orbit': MoonOrbit,
  'station-model': StationModel,
  'latitude-longitude': LatitudeLongitude,
  'earthquake-epicenter': EarthquakeEpicenter,
  seismogram: Seismogram,
  'weather-map': WeatherMap,
  'topographic-map': TopographicMap,
  'orbit-eccentricity': OrbitEccentricity,
}

export function copyFor(id: string): GeneratorCopy {
  const copy = COPY[id]
  if (!copy) throw new Error(`No page copy for the ${id} generator`)
  return copy
}
