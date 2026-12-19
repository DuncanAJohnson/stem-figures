// A row of small figures with a label under each: the (1)–(4) answer choices
// of a Regents item, all eight Moon phases in order, or a week of tide-table
// icons. Used by Moon Phase (face) and Station Model.

export const ITEM_LABELS = {
  none: 'None',
  parens: '(1), (2), (3), (4)',
  letters: 'A, B, C, D',
  numbers: '1, 2, 3, 4',
  names: 'Names',
  blank: 'Blank lines',
} as const
export type ItemLabels = keyof typeof ITEM_LABELS

/** The label under item `i` (from 0); `name` is used for the names style. Blank lines come back as null. */
export function itemLabel(style: ItemLabels, i: number, name = ''): string | null {
  switch (style) {
    case 'none':
      return ''
    case 'parens':
      return `(${i + 1})`
    case 'letters':
      return String.fromCharCode(65 + i)
    case 'numbers':
      return String(i + 1)
    case 'names':
      return name
    case 'blank':
      return null
  }
}

/**
 * Lays out `count` items of `itemWidth` in rows of at most `perRow`, centered:
 * each item's middle x and its row's index. Eight Moon phases go in two rows
 * of four when the figure is narrow.
 */
export function rowLayout(count: number, itemWidth: number, gap: number, perRow = count) {
  const rows = Math.ceil(count / perRow)
  const widest = Math.min(count, perRow)
  const width = widest * itemWidth + (widest - 1) * gap
  const items = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow)
    const inRow = row === rows - 1 ? count - row * perRow : perRow
    const rowWidth = inRow * itemWidth + (inRow - 1) * gap
    const offset = (width - rowWidth) / 2
    const col = i % perRow
    return { x: offset + col * (itemWidth + gap) + itemWidth / 2, row }
  })
  return { width, rows, items }
}
