// Example figures: real figures from each generator, each with its own page
// (/<generator>/examples/<slug>) and a PNG in static/examples/, so search
// engines can index them as images. Each is the generator's own settings, so
// "Edit this figure" opens exactly the figure shown. They are written in each
// generator's folder (examples.ts) and gathered here, in catalog order.
//
// After adding or changing one, redo the pictures with
//   node scripts/snapshot-examples.mjs --app=cs <site URL>
// The first example of each generator is also its social card (static/og/<generator>.png).

import { CATALOG } from '$shared/catalog/index'
import { SITE_ID } from '$lib/site/config'
import sizes from './sizes.json'
import type { Example, ExampleGeneratorId, ExampleSpec } from './types'
import { EXAMPLES as truthTable } from '$lib/generators/truth-table/examples'
import { EXAMPLES as logicGates } from '$lib/generators/logic-gates/examples'
import { EXAMPLES as binaryHex } from '$lib/generators/binary-hex/examples'
import { EXAMPLES as arrays } from '$lib/generators/arrays/examples'
import { EXAMPLES as flowchart } from '$lib/generators/flowchart/examples'
import { EXAMPLES as linkedList } from '$lib/generators/linked-list/examples'
import { EXAMPLES as binaryTree } from '$lib/generators/binary-tree/examples'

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
  ...examplesOf('truth-table', truthTable),
  ...examplesOf('logic-gates', logicGates),
  ...examplesOf('binary-hex', binaryHex),
  ...examplesOf('arrays', arrays),
  ...examplesOf('flowchart', flowchart),
  ...examplesOf('linked-list', linkedList),
  ...examplesOf('binary-tree', binaryTree),
]

export const examplesFor = (generator: string) => EXAMPLES.filter((e) => e.generator === generator)

export const findExample = (generator: string, slug: string) => EXAMPLES.find((e) => e.generator === generator && e.slug === slug)

export const EXAMPLE_GENERATORS = [...new Set(EXAMPLES.map((e) => e.generator))]

export const ogImage = (generator: string) => `/og/${generator}.png`
