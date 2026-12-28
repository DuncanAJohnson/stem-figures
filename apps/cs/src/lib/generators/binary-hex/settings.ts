// Binary and Hex's settings, as they appear in the page address: the numbers
// as typed and the base plain ones are in, the layout, how many bits, how
// negative numbers work, and the headings over boxes or carries over a sum.

import { keys, labelSizeField } from '$lib/shared/fields'
import { choice, defineSettings, text } from '$shared/settings'

export const BASES = { bin: 'Binary', dec: 'Decimal', hex: 'Hex' }
export const LAYOUTS = { boxes: 'Boxes', sum: 'Sum', table: 'Table' }
export const BITS = { '4': '4', '8': '8', '16': '16' }
export const NEGATIVES = { off: 'Off', twos: 'Two’s complement' }
export const HEADS = { show: 'Show', blank: 'Blank', hide: 'Hide' }

const names = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[]

export const MAX_TEXT = 400

/** The numbers each layout opens with, all decimal. Changing the layout swaps
 *  one for another, but never anything the teacher typed. */
export const STARTERS: Record<keyof typeof LAYOUTS, string> = { boxes: '178', sum: '91\n46', table: '45\n90\n171\n255' }

export const settings = defineSettings({
  /** one number a line, with an optional label, point or | between groups */
  numbers: text(STARTERS.boxes, MAX_TEXT),
  /** the base of a number typed without 0b or 0x */
  base: choice(names(BASES), 'dec'),
  layout: choice(names(LAYOUTS), 'boxes'),
  bits: choice(names(BITS), '8'),
  neg: choice(names(NEGATIVES), 'off'),
  /** place values over boxes, or carries over a sum */
  head: choice(names(HEADS), 'show'),
  /** parts clicked, each the opposite of how it starts (see figure.ts for the keys) */
  flip: keys(400),
  labelSize: labelSizeField(),
})
export type Settings = typeof settings.defaults
