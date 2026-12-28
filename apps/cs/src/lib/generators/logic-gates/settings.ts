import { keys, labelSizeField } from '$lib/shared/fields'
import { choice, defineSettings, text, type Field } from '$shared/settings'

export const SHOW_NAMES = { circuit: 'Circuit', boxed: 'In a box', empty: 'Empty box' }
export const SYMBOL_NAMES = { curved: 'Curved', rect: 'Rectangular' }
export const LABEL_NAMES = { none: 'None', numbers: 'G₁, G₂…', names: 'Gate names' }

export type Show = keyof typeof SHOW_NAMES
export type Symbols = keyof typeof SYMBOL_NAMES
export type GateLabels = keyof typeof LABEL_NAMES

const options = <T extends string>(names: Record<T, string>) => Object.keys(names) as T[]

/** A 0 or 1 for each input from the top, as in "101", or nothing when wire values are off. */
function bits(): Field<string> {
  const accept = (v: unknown) => (typeof v === 'string' && /^[01]{0,4}$/.test(v) ? v : undefined)
  return { fallback: '', accept, parse: accept, format: (v) => v }
}

export const settings = defineSettings({
  text: text('X = (A AND B) OR NOT C', 400),
  show: choice(options(SHOW_NAMES), 'circuit'),
  symbols: choice(options(SYMBOL_NAMES), 'curved'),
  labels: choice(options(LABEL_NAMES), 'none'),
  values: bits(),
  /** gates hidden behind a "?" (g1, g2…) and wire values left blank (i1 for an input's, w1 for a gate's) */
  blank: keys(),
  labelSize: labelSizeField(),
})
export type Settings = typeof settings.defaults
