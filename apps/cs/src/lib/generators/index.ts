// Every generator on the site. Their names, addresses and search words are
// in the STEM Figures catalog ($shared/catalog), with every other site's;
// here each gets the component drawing its directory preview. Page titles,
// the sitemap and the top bar read GENERATORS.

import type { Component } from 'svelte'
import { generatorsOn } from '$shared/catalog/index'
import { SITE_ID } from '$lib/site/config'
import TruthTablePreview from './truth-table/Preview.svelte'
import LogicGatesPreview from './logic-gates/Preview.svelte'
import BinaryHexPreview from './binary-hex/Preview.svelte'
import ArraysPreview from './arrays/Preview.svelte'
import FlowchartPreview from './flowchart/Preview.svelte'
import LinkedListPreview from './linked-list/Preview.svelte'
import BinaryTreePreview from './binary-tree/Preview.svelte'

/** Each generator's directory preview, by id. */
export const PREVIEWS: Record<string, Component> = {
  'truth-table': TruthTablePreview,
  'logic-gates': LogicGatesPreview,
  'binary-hex': BinaryHexPreview,
  arrays: ArraysPreview,
  flowchart: FlowchartPreview,
  'linked-list': LinkedListPreview,
  'binary-tree': BinaryTreePreview,
}

export const GENERATORS = generatorsOn(SITE_ID, PREVIEWS)

export type Generator = (typeof GENERATORS)[number]

export const findGenerator = (path: string) => GENERATORS.find((g) => g.path === path)
