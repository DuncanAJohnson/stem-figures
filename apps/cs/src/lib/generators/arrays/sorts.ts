// "Fill in a sort": the rows a sort goes through, from the first line typed.

import { NUMBER } from '$lib/shared/typedList'
import { readRows, writeRow, type Row } from './read'
import { MAX_TEXT } from './settings'

export const SORTS = { bubble: 'Bubble', insertion: 'Insertion', selection: 'Selection', merge: 'Merge' }
export type Sort = keyof typeof SORTS

const asNumber = (v: string) => (NUMBER.test(v) ? Number(v.replace(/[−–]/, '-')) : NaN)

/** Numbers in number order when every value is one, otherwise alphabetical. */
export function comparer(values: string[]) {
  if (values.every((v) => !Number.isNaN(asNumber(v)))) return (a: string, b: string) => asNumber(a) - asNumber(b)
  return (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' })
}

type Compare = (a: string, b: string) => number

function swap(a: string[], i: number, j: number) {
  ;[a[i], a[j]] = [a[j], a[i]]
}

/** The list after each pass, stopping once it's in order. A list that starts
 *  in order still takes one pass, to find that nothing swaps. */
function bubble(a: string[], compare: Compare) {
  const steps: string[][] = []
  for (let end = a.length - 1; end > 0; end--) {
    for (let i = 0; i < end; i++) if (compare(a[i], a[i + 1]) > 0) swap(a, i, i + 1)
    steps.push([...a])
    if (a.every((v, i) => i === 0 || compare(a[i - 1], v) <= 0)) break
  }
  return steps
}

/** The list after each value from the second on is put in its place. */
function insertion(a: string[], compare: Compare) {
  return a.slice(1).map((_, n) => {
    for (let i = n + 1; i > 0 && compare(a[i - 1], a[i]) > 0; i--) swap(a, i - 1, i)
    return [...a]
  })
}

/** The list after each time the smallest value left is swapped to the front of the rest. */
function selection(a: string[], compare: Compare) {
  return a.slice(1).map((_, n) => {
    let least = n
    for (let i = n + 1; i < a.length; i++) if (compare(a[i], a[least]) < 0) least = i
    if (least !== n) swap(a, n, least)
    return [...a]
  })
}

/** The list split in half until every array holds one value, then the same
 *  arrays merged back. The left half gets the extra value of an odd length. */
function merge(a: string[], compare: Compare): string[][][] {
  const splits = [[a]]
  while (splits.at(-1)!.some((part) => part.length > 1)) {
    splits.push(splits.at(-1)!.flatMap((part) => (part.length > 1 ? [part.slice(0, Math.ceil(part.length / 2)), part.slice(Math.ceil(part.length / 2))] : [part])))
  }
  const merged = splits.slice(0, -1).reverse().map((row) => row.map((part) => [...part].sort(compare)))
  return [...splits, ...merged]
}

export function sortRows(values: string[], sort: Sort): Row[] {
  const compare = comparer(values)
  if (sort === 'merge') return merge(values, compare).map((arrays) => ({ label: '', arrays }))
  const steps = { bubble, insertion, selection }[sort]([...values], compare)
  return [{ label: 'Start', arrays: [values] }, ...steps.map((a, i) => ({ label: `Pass ${i + 1}`, arrays: [a] }))]
}

/** The text a sort writes, or why it can't. */
export function fillSort(text: string, sort: Sort): { text: string } | { problem: string } {
  const values = readRows(text).rows[0].arrays.flat()
  if (values.length < 2 || values.some((v) => !v)) return { problem: 'To fill in a sort, put at least two values on the first line and leave no box empty.' }
  const written = sortRows(values, sort).map(writeRow).join('\n')
  return written.length > MAX_TEXT ? { problem: 'These values are too long to write out every row of the sort.' } : { text: written }
}
