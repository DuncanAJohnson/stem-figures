// Reads the typed items and works out how the list is stored as an array:
// which node is in each row, and the index every pointer holds.

import { MAX_ITEMS, MAX_WORD, type Settings } from './settings'

export function readItems(text: string): { items: string[]; problems: string[] } {
  const parts = text.split(/[,\n]/).map((p) => p.trim())
  const problems: string[] = []
  // A comma at the end is only someone still typing.
  if (parts.some(Boolean) && parts.slice(0, -1).some((p) => !p)) {
    problems.push('Two commas have nothing between them, so no node is drawn there. To leave an item blank, click it in the figure.')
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
export const freeIds = (s: Settings) => [...'abcd'].slice(0, Number(s.free))

/** Every node in stored order. */
export function storedOrder(s: Settings, count: number): string[] {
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
  const written = order.join('')
  return written === storedOrder({ ...s, order: '' }, count).join('') ? '' : written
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
