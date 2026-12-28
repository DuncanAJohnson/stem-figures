// Settings fields several generators share, for defineSettings.

import { LABEL_SIZES, type LabelSize } from '$shared/labelSize'
import { choice, type Field } from '$shared/settings'

export const labelSizeField = () => choice(Object.keys(LABEL_SIZES) as LabelSize[], 'medium')

/** Which parts of the figure were clicked (blanked, say, or shaded), by key,
 *  such as "r2c3". In the address: blank=r2c3~r4c1. Keys hold letters,
 *  digits, - and . only; ones the figure no longer has are simply ignored. */
export function keys(max = 200): Field<string[]> {
  const tidy = (list: unknown[]) => [...new Set(list.filter((k): k is string => typeof k === 'string' && /^[\w.-]{1,24}$/.test(k)))].sort().slice(0, max)
  return {
    fallback: [],
    accept: (v) => (Array.isArray(v) ? tidy(v) : undefined),
    parse: (t) => tidy(t.split('~')),
    format: (v) => v.join('~'),
  }
}

/** The list with a key put in, or taken out if it's there. */
export const toggled = (list: readonly string[], key: string) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key].sort())
