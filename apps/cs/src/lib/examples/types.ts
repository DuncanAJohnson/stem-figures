// What an example figure is: one generator's settings, with the words a
// teacher would search for it by. The settings types are imported as types
// only, so the gallery on a generator page doesn't pull in every generator.
// Each generator writes its own in its folder's examples.ts.

import type { Settings as TruthTable } from '$lib/generators/truth-table/settings'
import type { Settings as LogicGates } from '$lib/generators/logic-gates/settings'
import type { Settings as BinaryHex } from '$lib/generators/binary-hex/settings'
import type { Settings as Arrays } from '$lib/generators/arrays/settings'
import type { Settings as Flowchart } from '$lib/generators/flowchart/settings'
import type { Settings as LinkedList } from '$lib/generators/linked-list/settings'
import type { Settings as BinaryTree } from '$lib/generators/binary-tree/settings'

/** Each generator's settings, by generator id. */
export interface SettingsById {
  'truth-table': TruthTable
  'logic-gates': LogicGates
  'binary-hex': BinaryHex
  arrays: Arrays
  flowchart: Flowchart
  'linked-list': LinkedList
  'binary-tree': BinaryTree
}

export type ExampleGeneratorId = keyof SettingsById

/** One example as written in a generator's examples.ts. */
export interface ExampleSpec<G extends ExampleGeneratorId = ExampleGeneratorId> {
  /** the page's and the image's name, in keywords: "xor-gate-truth-table-blank" */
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
  /** the example's page, e.g. "/truth-table/examples/<slug>" */
  path: string
  /** the image, in static/, e.g. "/examples/truth-table/<slug>.png" */
  image: string
  /** the image's size in pixels, from scripts/snapshot-examples.mjs (0 until it has run) */
  width: number
  height: number
}
