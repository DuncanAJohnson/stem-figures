// Binary Trees' settings, as they appear in the page address: the values as
// typed, how the tree is built from them, what's beside it, and the parts
// shaded, blanked or renamed by clicking.

import { keys, labelSizeField } from '$lib/shared/fields'
import { choice, defineSettings, text, type Field } from '$shared/settings'

export const BUILDS = { order: 'Add in order', level: 'Level by level' }
export const NODES = { filled: 'Filled', blank: 'Blank' }
export const BESIDES = { none: 'Nothing', table: 'Pointer table', array: 'Array' }

const names = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[]

export const MAX_TEXT = 1500
/** the longest value drawn, and the longest new name */
export const MAX_VALUE = 20

/** New names for nodes, by key. In the address: names=n0.x~n3.y, with each name percent-encoded. */
function renames(): Field<Record<string, string>> {
  const tidy = (pairs: [string, unknown][]) =>
    Object.fromEntries(
      pairs
        .filter((p): p is [string, string] => /^n\d{1,2}$/.test(p[0]) && typeof p[1] === 'string' && p[1].trim() !== '')
        .map(([k, v]) => [k, v.slice(0, MAX_VALUE)] as [string, string])
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
    )
  const decode = (t: string) => {
    try {
      return decodeURIComponent(t)
    } catch {
      return ''
    }
  }
  return {
    fallback: {},
    accept: (v) => (v && typeof v === 'object' && !Array.isArray(v) ? tidy(Object.entries(v)) : undefined),
    parse: (t) => tidy(t.split('~').filter((p) => p.includes('.')).map((p) => [p.split('.')[0], decode(p.slice(p.indexOf('.') + 1))])),
    format: (v) => Object.entries(v).map(([k, name]) => `${k}.${encodeURIComponent(name).replace(/~/g, '%7E')}`).join('~'),
  }
}

export const settings = defineSettings({
  /** see read.ts */
  values: text('45, 20, 60, 10, 30, 75, 25', MAX_TEXT),
  build: choice(names(BUILDS), 'order'),
  nodes: choice(names(NODES), 'filled'),
  beside: choice(names(BESIDES), 'none'),
  /** nodes shaded: n0 is the first value typed */
  shade: keys(),
  /** parts clicked the other way from how they start: nodes (n0) from the
   *  Nodes setting, table cells (t0l: row 0, Left) and array boxes (a0) from filled */
  flip: keys(),
  names: renames(),
  labelSize: labelSizeField(),
})
export type Settings = typeof settings.defaults
