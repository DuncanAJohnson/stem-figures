// What an example figure is: one generator's settings, with the words a
// teacher would search for it by. The settings types are imported as types
// only, so the gallery on a generator page doesn't pull in every generator.
// Each generator writes its own in its folder's examples.ts.

import type { SeasonsSettings } from '$lib/generators/seasons/settings'
import type { MoonPhaseSettings } from '$lib/generators/moon-phase/settings'
import type { MoonOrbitSettings } from '$lib/generators/moon-orbit/settings'
import type { StationSettings } from '$lib/generators/station-model/settings'
import type { LatLonSettings } from '$lib/generators/latitude-longitude/settings'
import type { EpicenterSettings } from '$lib/generators/earthquake-epicenter/settings'
import type { SeismogramSettings } from '$lib/generators/seismogram/settings'
import type { WeatherSettings } from '$lib/generators/weather-map/settings'
import type { TopoSettings } from '$lib/generators/topographic-map/settings'
import type { OrbitSettings } from '$lib/generators/orbit-eccentricity/settings'

/** Each generator's settings, by generator id. */
export interface SettingsById {
  seasons: SeasonsSettings
  'moon-phase': MoonPhaseSettings
  'moon-orbit': MoonOrbitSettings
  'station-model': StationSettings
  'latitude-longitude': LatLonSettings
  'earthquake-epicenter': EpicenterSettings
  seismogram: SeismogramSettings
  'weather-map': WeatherSettings
  'topographic-map': TopoSettings
  'orbit-eccentricity': OrbitSettings
}

export type ExampleGeneratorId = keyof SettingsById

/** One example as written in a generator's examples.ts. */
export interface ExampleSpec<G extends ExampleGeneratorId = ExampleGeneratorId> {
  /** the page's and the image's name, in keywords: "station-model-cold-front-passing-over-time" */
  slug: string
  /** the page's heading, as a teacher would search for it */
  title: string
  /** the image's alt text: what it shows, labels included */
  alt: string
  /** two to four sentences saying exactly what the figure shows */
  caption: string
  /** the settings that differ from the generator's defaults */
  settings: Partial<SettingsById[G]>
}

/** An example with where it lives. */
export interface Example extends Omit<ExampleSpec, 'settings'> {
  generator: ExampleGeneratorId
  settings: Record<string, unknown>
  /** the example's page, e.g. "/station-model/examples/<slug>" */
  path: string
  /** the image, in static/, e.g. "/examples/station-model/<slug>.png" */
  image: string
  /** the image's size in pixels, from scripts/snapshot-examples.mjs (0 until it has run) */
  width: number
  height: number
}
