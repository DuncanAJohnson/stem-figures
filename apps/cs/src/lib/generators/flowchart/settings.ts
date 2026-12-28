// Flowcharts' settings, as they appear in the page address: the steps as
// typed, whether they're drawn or only START and END are, the words on a
// decision's two arrows, and the texts clicked away.

import { keys, labelSizeField } from '$lib/shared/fields'
import { choice, defineSettings, text } from '$shared/settings'

export const SHOWS = { chart: 'Flowchart', ends: 'START and END only' }
export const WORDS = { yes: 'Yes and No', true: 'True and False' }

const names = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[]

export const MAX_TEXT = 1500

export const settings = defineSettings({
  /** one step a line, nested by indenting */
  steps: text('input n\nloop\n  output n\n  n = n - 3\n  exit if n < 0', MAX_TEXT),
  show: choice(names(SHOWS), 'chart'),
  words: choice(names(WORDS), 'yes'),
  /** texts left out, by the line they were typed on: b3 a box, y5 and n5 a decision's arrows */
  blank: keys(150),
  labelSize: labelSizeField(),
})
export type Settings = typeof settings.defaults
