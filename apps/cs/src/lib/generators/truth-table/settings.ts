// Truth Tables' settings, as they appear in the page address: the expressions
// as typed, the columns between the inputs and the answers, how values are
// written, what is left blank, and whether it's a table or a Karnaugh map.

import { keys, labelSizeField } from '$lib/shared/fields'
import { choice, defineSettings, text } from '$shared/settings'

export const MIDDLES = { none: 'None', steps: 'Each step', color: 'Each step, in color', space: 'One blank space' }
export const VALUES = { bits: '0 and 1', tf: 'T and F' }
export const BLANKS = { none: 'Nothing', answers: 'Answers', most: 'Everything but the inputs', all: 'Everything' }
export const VIEWS = { table: 'Table', map: 'Karnaugh map' }

const names = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[]

/** the one color on a Karnaugh map */
export const LOOP_COLOR = '#c2410c'

export const MAX_TEXT = 300

export const settings = defineSettings({
  /** one expression a line, up to 3 */
  expr: text('Z = (A NAND B) XOR C', MAX_TEXT),
  middle: choice(names(MIDDLES), 'steps'),
  values: choice(names(VALUES), 'bits'),
  blank: choice(names(BLANKS), 'none'),
  view: choice(names(VIEWS), 'table'),
  /** cells clicked, each the opposite of what Leave blank makes it */
  flip: keys(400),
  /** groups looped on the Karnaugh map, such as c3r0w2h1 (see figure.ts) */
  loops: keys(24),
  labelSize: labelSizeField(),
})
export type Settings = typeof settings.defaults
