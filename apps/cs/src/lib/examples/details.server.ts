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

import { settings as truthTable } from '$lib/generators/truth-table/settings'
import { settings as logicGates } from '$lib/generators/logic-gates/settings'
import { settings as binaryHex } from '$lib/generators/binary-hex/settings'
import { settings as arrays } from '$lib/generators/arrays/settings'
import { settings as flowchart } from '$lib/generators/flowchart/settings'
import { settings as linkedList } from '$lib/generators/linked-list/settings'
import { settings as binaryTree } from '$lib/generators/binary-tree/settings'
import type { Example, ExampleGeneratorId, SettingsById } from './types'

export interface ExampleDetails {
  /** the generator page drawing this figure, e.g. "/truth-table?values=tf" */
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
  'truth-table': { definition: truthTable, answer: none },
  'logic-gates': { definition: logicGates, answer: none },
  'binary-hex': { definition: binaryHex, answer: none },
  arrays: { definition: arrays, answer: none },
  flowchart: { definition: flowchart, answer: none },
  'linked-list': { definition: linkedList, answer: none },
  'binary-tree': { definition: binaryTree, answer: none },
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
