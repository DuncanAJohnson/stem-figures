// Example figures: real figures from each generator, each with its own page
// (/<generator>/examples/<slug>) and a PNG in static/examples/, so search
// engines can index them as images. Each is the generator's own settings, so
// "Edit this figure" opens exactly the figure shown. They are written in each
// generator's folder (examples.ts) and gathered here, in catalog order.
//
// After adding or changing one, redo the pictures with
//   node scripts/snapshot-examples.mjs --app=earth <site URL>
// The first example of each generator is also its social card (static/og/<generator>.png).

import { CATALOG } from '$shared/catalog/index'
import { SITE_ID } from '$lib/site/config'
import sizes from './sizes.json'
import type { Example, ExampleGeneratorId, ExampleSpec } from './types'
import { EXAMPLES as seasons } from '$lib/generators/seasons/examples'
import { EXAMPLES as moonPhase } from '$lib/generators/moon-phase/examples'
import { EXAMPLES as moonOrbit } from '$lib/generators/moon-orbit/examples'
import { EXAMPLES as stationModel } from '$lib/generators/station-model/examples'
import { EXAMPLES as latitudeLongitude } from '$lib/generators/latitude-longitude/examples'
import { EXAMPLES as earthquakeEpicenter } from '$lib/generators/earthquake-epicenter/examples'
import { EXAMPLES as seismogram } from '$lib/generators/seismogram/examples'
import { EXAMPLES as weatherMap } from '$lib/generators/weather-map/examples'
import { EXAMPLES as topographicMap } from '$lib/generators/topographic-map/examples'
import { EXAMPLES as orbitEccentricity } from '$lib/generators/orbit-eccentricity/examples'

const SIZES = sizes as Record<string, number[]>

/** A generator's examples, or none while it is turned off (see $shared/catalog). */
function examplesOf<G extends ExampleGeneratorId>(generator: G, specs: ExampleSpec<G>[]): Example[] {
  if (!CATALOG.some((g) => g.site === SITE_ID && g.id === generator)) return []
  return specs.map((spec) => {
    const image = `/examples/${generator}/${spec.slug}.png`
    const [width, height] = SIZES[image] ?? [0, 0]
    return { ...spec, generator, settings: spec.settings as Record<string, unknown>, path: `/${generator}/examples/${spec.slug}`, image, width, height }
  })
}

export const EXAMPLES: Example[] = [
  ...examplesOf('seasons', seasons),
  ...examplesOf('moon-phase', moonPhase),
  ...examplesOf('moon-orbit', moonOrbit),
  ...examplesOf('station-model', stationModel),
  ...examplesOf('latitude-longitude', latitudeLongitude),
  ...examplesOf('earthquake-epicenter', earthquakeEpicenter),
  ...examplesOf('seismogram', seismogram),
  ...examplesOf('weather-map', weatherMap),
  ...examplesOf('topographic-map', topographicMap),
  ...examplesOf('orbit-eccentricity', orbitEccentricity),
]

export const examplesFor = (generator: string) => EXAMPLES.filter((e) => e.generator === generator)

export const findExample = (generator: string, slug: string) => EXAMPLES.find((e) => e.generator === generator && e.slug === slug)

export const EXAMPLE_GENERATORS = [...new Set(EXAMPLES.map((e) => e.generator))]

export const ogImage = (generator: string) => `/og/${generator}.png`
