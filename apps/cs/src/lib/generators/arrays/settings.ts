// Arrays, Stacks and Queues' settings, as they appear in the page address: the
// values as typed, how they're laid out, the index numbers, the pointers as
// typed, and the boxes shaded or blanked by clicking.

import { keys, labelSizeField } from '$lib/shared/fields'
import { choice, defineSettings, number, text } from '$shared/settings'

export const LAYOUTS = { row: 'Row', column: 'Column', grid: 'Grid' }
export const INDEXES = { zero: 'From 0', one: 'From 1', other: 'Another start', none: 'None' }

const names = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[]

export const MAX_TEXT = 4000
export const MAX_START = 99999

export const settings = defineSettings(
  {
    /** one row a line (see read.ts) */
    rows: text('4, 9, 15, 21, 28, 36, 44, 51', MAX_TEXT),
    layout: choice(names(LAYOUTS), 'row'),
    index: choice(names(INDEXES), 'zero'),
    /** the first index number, when index is 'other' */
    start: number({ min: 0, max: MAX_START, fallback: 400 }),
    /** names and indexes, such as Top 2, Front 3 */
    pointers: text('low 4, mid 5, high 7', 120),
    /** boxes clicked, such as r0c5: the line, then the box along it, both from 0 */
    shade: { ...keys(400), fallback: ['r0c5'] },
    blank: keys(400),
    labelSize: labelSizeField(),
  },
  (s) => ({ ...s, start: Math.round(s.start) }),
)
export type Settings = typeof settings.defaults
