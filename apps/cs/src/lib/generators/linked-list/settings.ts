// Linked Lists' settings, as they appear in the page address: the items as
// typed, how the list is shown, the change marked on it, the order its nodes
// are stored in, and what the clicks changed.

import { keys, labelSizeField } from '$lib/shared/fields'
import { choice, defineSettings, number, text, type Field } from '$shared/settings'

export const VIEWS = { boxes: 'Boxes and arrows', table: 'Table', both: 'Both' }
export const LINKS = { one: 'One way', both: 'Both ways' }
export const FREES = { '0': '0', '1': '1', '2': '2', '3': '3', '4': '4' }
export const CHANGES = { none: 'None', insert: 'Insert', delete: 'Delete' }
export const NULLS = { empty: 'Ø', slash: '/', minus: '−1', word: 'null' }
export type Null = keyof typeof NULLS

const names = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[]

export const MAX_TEXT = 400
export const MAX_ITEMS = 8
/** letters in an item or a pointer's name */
export const MAX_WORD = 16

/** The nodes in the order they're stored, one character each: 0 to 7 for the
 *  items in list order and a to d for the free nodes. '' is list order. Nodes
 *  the list doesn't have are ignored and missing ones go last (see store.ts). */
function orderField(): Field<string> {
  const accept = (v: unknown) => (typeof v === 'string' ? [...new Set(v.replace(/[^0-7a-d]/g, ''))].join('') : undefined)
  return { fallback: '', accept, parse: accept, format: (v) => v }
}

export const settings = defineSettings(
  {
    items: text('12, 25, 31', MAX_TEXT),
    view: choice(names(VIEWS), 'boxes'),
    links: choice(names(LINKS), 'one'),
    free: choice(names(FREES), '0'),
    change: choice(names(CHANGES), 'none'),
    /** the item being inserted */
    value: text('18', MAX_WORD),
    /** which item the change is at, from 1: insert after it, or delete it. 0 inserts at the front. */
    at: number({ min: 0, max: MAX_ITEMS, fallback: 1 }),
    order: orderField(),
    start: text('head', MAX_WORD),
    freeName: text('Free', MAX_WORD),
    /** auto is Ø in the boxes and −1 in the table; a chosen sign is used in both */
    nul: choice(['auto', ...names(NULLS)], 'auto'),
    /** parts clicked blank (keys are explained in figure.ts) */
    blank: keys(),
    labelSize: labelSizeField(),
  },
  (s) => ({ ...s, at: Math.round(s.at) }),
)
export type Settings = typeof settings.defaults
