// Example figures: real figures from each generator, each with its own page
// (/<generator>/examples/<slug>) and a PNG in static/examples/, so search
// engines can index them as images. Each is the generator's own settings, so
// "Edit this figure" opens exactly the figure shown. Biology Figures'
// examples.ts shows how they're written; Earth Science Figures has none yet.

import type { Example } from './types'

export const EXAMPLES: Example[] = []

export const examplesFor = (generator: string) => EXAMPLES.filter((e) => e.generator === generator)

export const findExample = (generator: string, slug: string) => EXAMPLES.find((e) => e.generator === generator && e.slug === slug)

export const EXAMPLE_GENERATORS = [...new Set(EXAMPLES.map((e) => e.generator))]

export const ogImage = (generator: string) => `/og/${generator}.png`
