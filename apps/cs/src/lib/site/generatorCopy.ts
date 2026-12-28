// The words in each generator's About drawer: what its figures show and how
// teachers use them, what can be set, and frequently asked questions, for
// GeneratorAbout and the page's structured data. Everything here should be
// true of the generator's code; check it when a generator changes.
// Plain text only: the same strings go into JSON-LD.

import { copy as TruthTable } from '$lib/generators/truth-table/copy'
import { copy as LogicGates } from '$lib/generators/logic-gates/copy'
import { copy as BinaryHex } from '$lib/generators/binary-hex/copy'
import { copy as Arrays } from '$lib/generators/arrays/copy'
import { copy as Flowchart } from '$lib/generators/flowchart/copy'
import { copy as LinkedList } from '$lib/generators/linked-list/copy'
import { copy as BinaryTree } from '$lib/generators/binary-tree/copy'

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
  'truth-table': TruthTable,
  'logic-gates': LogicGates,
  'binary-hex': BinaryHex,
  arrays: Arrays,
  flowchart: Flowchart,
  'linked-list': LinkedList,
  'binary-tree': BinaryTree,
}

export function copyFor(id: string): GeneratorCopy {
  const copy = COPY[id]
  if (!copy) throw new Error(`No page copy for the ${id} generator`)
  return copy
}
