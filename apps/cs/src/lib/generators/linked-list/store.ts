// Reads the typed items and works out how the list is stored as an array:
// which node is in each row, and the index every pointer holds.

import { follow, numbersApart } from '$lib/shared/typedList'
import { MAX_ITEMS, MAX_WORD, type Settings } from './settings'

/** The text cut at commas, tabs and line breaks. With none of those it's cut
 *  at semicolons, or at the spaces between numbers. */
function cut(text: string): string[] {
  // A tab beside a comma only lines things up.
  const parts = text.trim().replace(/\s*,\s*/g, ',').split(/[,\t\n]/)
  if (parts.length > 1) return parts
  return text.includes(';') ? text.split(';') : numbersApart(text)
}

export function readItems(text: string): { items: string[]; problems: string[] } {
  const parts = cut(text).map((p) => p.trim())
  const problems: string[] = []
  // A comma at the end is only someone still typing.
  if (parts.some(Boolean) && parts.slice(0, -1).some((p) => !p)) {
    problems.push('There’s nothing typed between two of the items, so no node is drawn there. To leave an item blank, click it in the figure.')
  }
  const typed = parts.filter(Boolean)
  if (typed.length > MAX_ITEMS) problems.push(`Only the first ${MAX_ITEMS} items are drawn.`)
  const kept = typed.slice(0, MAX_ITEMS)
  if (kept.some((p) => [...p].length > MAX_WORD)) problems.push(`An item is cut off after ${MAX_WORD} characters.`)
  return { items: kept.map((p) => [...p].slice(0, MAX_WORD).join('')), problems }
}

/** The change that can be drawn: its place kept inside the list, and none if
 *  there's nothing to delete. `at` counts from 1, and 0 is the front. */
export function readChange(s: Settings, count: number): { kind: 'insert' | 'delete'; at: number } | undefined {
  if (s.change === 'insert') return { kind: 'insert', at: Math.min(s.at, count) }
  if (s.change === 'delete' && count) return { kind: 'delete', at: Math.min(Math.max(s.at, 1), count) }
}

export const itemIds = (count: number) => Array.from({ length: count }, (_, i) => String(i))
export const freeIds = (s: Pick<Settings, 'free'>) => [...'abcd'].slice(0, Number(s.free))

/** Every node in stored order. */
export function storedOrder(s: Pick<Settings, 'free' | 'order'>, count: number): string[] {
  const all = [...itemIds(count), ...freeIds(s)]
  const placed = [...s.order].filter((id) => all.includes(id))
  return [...placed, ...all.filter((id) => !placed.includes(id))]
}

/** The order with the row at `from` moved by one, as the setting is written. */
export function moveRow(s: Settings, count: number, from: number, by: 1 | -1): string {
  const order = storedOrder(s, count)
  const to = from + by
  if (from < 0 || from >= order.length || to < 0 || to >= order.length) return s.order
  ;[order[from], order[to]] = [order[to], order[from]]
  return written(s, count, order.join(''))
}

/** An order as the setting has it: '' when the nodes are in list order. */
const written = (s: Pick<Settings, 'free'>, count: number, order: string) =>
  storedOrder({ ...s, order }, count).join('') === storedOrder({ ...s, order: '' }, count).join('') ? '' : order

type Marks = Pick<Settings, 'blank' | 'order' | 'free' | 'change' | 'at'>

/** The marks after the items are edited. Blanks, stored rows and the change
 *  stay with their items. When an item goes, so do its blanks and its delete,
 *  and an insert after it moves to after the item before it. */
export function moveMarks(marks: Marks, before: string, after: string): Marks {
  const [a, b] = [readItems(before).items, readItems(after).items]
  const to = follow(a, b)
  const blank = marks.blank.flatMap((key) => {
    const m = /^([a-z]+)([0-7])$/.exec(key)
    if (!m) return [key]
    const at = to[Number(m[2])]
    return at === undefined ? [] : [`${m[1]}${at}`]
  }).sort()
  const order = marks.order && storedOrder(marks, a.length).map((id) => (/\d/.test(id) ? (to[Number(id)] ?? '') : id)).join('')

  let { change, at } = marks
  at = Math.min(change === 'delete' ? Math.max(at, 1) : at, a.length)
  if (at && to[at - 1] === undefined) {
    if (change === 'delete') change = 'none'
    while (at && to[at - 1] === undefined) at--
    // Nothing marked: the place a change starts at.
    if (change === 'none' && !at) at = 1
  }
  if (at && to[at - 1] !== undefined) at = to[at - 1]! + 1
  return { ...marks, blank, order: written(marks, b.length, order), change, at }
}

export interface StoredRow {
  id: string
  /** '' for a free node */
  data: string
  /** the index of the next and previous nodes; undefined is null */
  next?: number
  prev?: number
}

export function storeList(s: Settings, items: string[]) {
  const order = storedOrder(s, items.length)
  const where = (id: string | undefined) => (id === undefined ? undefined : order.indexOf(id))
  const lists = [itemIds(items.length), freeIds(s)]
  const rows = order.map((id): StoredRow => {
    const list = lists.find((l) => l.includes(id))!
    const i = list.indexOf(id)
    return { id, data: list === lists[0] ? items[i] : '', next: where(list[i + 1]), prev: where(list[i - 1]) }
  })
  return { rows, start: where(lists[0][0]), free: where(lists[1][0]) }
}
