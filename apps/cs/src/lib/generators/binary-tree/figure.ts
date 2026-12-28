// Works out the Binary Trees figure: where each node and line goes, and the
// pointer table or array beside the tree. No drawing here.

import type { Spot } from '$lib/shared/Spots.svelte'
import { cellSpots, layoutTable, type TableLayout } from '$lib/shared/table'
import { r2, textWidth } from '$lib/shared/text'
import { LABEL_SCALE } from '$shared/labelSize'
import { placeTree } from './layout'
import { readTree, type Node } from './read'
import type { Settings } from './settings'

/** The most boxes an array is drawn with. */
export const MAX_BOXES = 31

export interface DrawnNode {
  key: string
  text: string
  x: number
  y: number
  shaded: boolean
  blank: boolean
  /** "Node 45" */
  name: string
}
export interface DrawnBox {
  key: string
  text: string
  blank: boolean
  index: number
  x: number
}
export interface Figure {
  width: number
  height: number
  label: string
  size: number
  rx: number
  ry: number
  nodes: DrawnNode[]
  /** `path`: both its nodes are shaded */
  lines: { x1: number; y1: number; x2: number; y2: number; path: boolean }[]
  table?: { x: number; y: number; layout: TableLayout }
  array?: { y: number; w: number; h: number; small: number; boxes: DrawnBox[] }
  spots: Spot[]
  /** why the array isn't there */
  problem?: string
}

/** Room for the thicker outline of a shaded node on the figure's edge. */
const EDGE = 1.5

export function buildFigure(s: Settings): Figure {
  const k = LABEL_SCALE[s.labelSize]
  const size = 16 * k
  const { root, nodes } = readTree(s)

  // Every node is the same size, wide enough for the longest value.
  const ry = 6 + 13 * k
  const widest = Math.max(0, ...nodes.map((n) => textWidth(n.text, size)))
  const rx = r2(Math.max(ry, (widest / 2 + 4 * k) / Math.sqrt(1 - ((0.36 * size) / ry) ** 2)))
  if (!root) {
    // Nothing typed yet: one empty node keeps the page from going blank.
    return {
      width: r2(2 * (rx + EDGE)), height: r2(2 * (ry + EDGE)), label: 'Empty tree', size, rx, ry, lines: [], spots: [],
      nodes: [{ key: 'none', text: '', x: r2(rx + EDGE), y: r2(ry + EDGE), shaded: false, blank: true, name: 'Empty node' }],
    }
  }
  const tree = placeTree(root, { rx, ry, gap: 6 + 7 * k, drop: 2 * ry + 14 + 9 * k })
  const flipped = (key: string) => s.flip.includes(key)

  let table: Figure['table']
  let array: Figure['array']
  let problem: string | undefined
  let [left, width, height] = [0, tree.width, tree.height]

  if (s.beside === 'table') {
    const row = new Map(nodes.map((n, i) => [n, i]))
    const pointer = (n?: Node) => (n ? String(row.get(n)) : '−1')
    const layout = layoutTable({
      head: [[{ text: 'Data' }, { text: 'Left' }, { text: 'Right' }]],
      rows: nodes.map((n, i) =>
        ([['d', 'Data', n.text], ['l', 'Left', pointer(n.left)], ['r', 'Right', pointer(n.right)]] as const).map(([c, column, text]) => {
          const key = `t${i}${c}`
          const blank = flipped(key)
          return { key, text, blank, name: `Row ${i}, ${column}: ${blank ? 'blank' : text}` }
        }),
      ),
      sideLabels: nodes.map((_, i) => `[${i}]`),
      size: 15 * k,
      minWidth: 46 * k,
      rowHeight: 9 + 18 * k,
    })
    table = { x: r2(tree.width + 22 + 14 * k), y: 0, layout }
    width = table.x + layout.width
    height = Math.max(height, layout.height)
  } else if (s.beside === 'array') {
    const count = Math.max(...nodes.map((n) => n.at)) + 1
    if (count > MAX_BOXES) {
      problem = `The array isn’t drawn. This tree is so deep that it would need ${count.toLocaleString('en-US')} boxes, and ${MAX_BOXES} is the most.`
    } else {
      const at = new Map(nodes.map((n) => [n.at, n]))
      const w = r2(Math.max(16 + 24 * k, widest + 14))
      const h = 12 + 20 * k
      const small = 13 * k
      const from = (tree.width - count * w) / 2
      left = Math.min(0, from)
      const y = tree.height + 18 + 8 * k
      array = {
        y, w, h, small,
        boxes: Array.from({ length: count }, (_, i) => ({ key: `a${i}`, text: at.get(i)?.text ?? '', blank: flipped(`a${i}`), index: i, x: from + i * w })),
      }
      width = Math.max(tree.width, count * w)
      height = y + h + 5 + small
    }
  }

  const x = (n: number) => r2(n - left + EDGE)
  const y = (n: number) => r2(n + EDGE)
  const place = (n: Node) => tree.places.get(n.key)!
  const shaded = (n: Node) => s.shade.includes(n.key)
  const drawn = nodes.map((n): DrawnNode => ({
    key: n.key, text: n.text, x: x(place(n).x), y: y(place(n).y), shaded: shaded(n), blank: (s.nodes === 'blank') !== flipped(n.key), name: `Node ${n.text}`,
  }))
  if (table) table = { ...table, x: x(table.x), y: y(table.y) }
  if (array) array = { ...array, y: y(array.y), boxes: array.boxes.map((b) => ({ ...b, x: x(b.x) })) }

  const spots: Spot[] = drawn.map((n, i) => {
    const { parent } = nodes[i]
    const where = parent ? `${parent.left === nodes[i] ? 'left' : 'right'} child of ${parent.text}` : 'root'
    return {
      key: n.key, name: `${n.name}, ${where}${n.blank ? ', blank' : ''}${n.shaded ? ', shaded' : ''}`, on: n.shaded || n.blank,
      x: n.x - rx, y: n.y - ry, w: 2 * rx, h: 2 * ry, d: `M${r2(n.x - rx)} ${n.y}a${rx} ${ry} 0 1 0 ${r2(2 * rx)} 0a${rx} ${ry} 0 1 0 ${r2(-2 * rx)} 0Z`,
    }
  })
  if (table) spots.push(...cellSpots(table.layout, table.x, table.y))
  if (array) {
    const { y: top, w, h } = array
    // An empty box has nothing to blank.
    spots.push(...array.boxes.filter((b) => b.text).map((b) => ({ key: b.key, name: `Array index ${b.index}: ${b.blank ? 'blank' : b.text}`, on: b.blank, x: b.x, y: top, w, h })))
  }

  return {
    width: r2(width + 2 * EDGE),
    height: r2(height + 2 * EDGE),
    label: describe(s, nodes, drawn, table, array),
    size, rx, ry,
    nodes: drawn,
    lines: nodes.flatMap((n) =>
      n.parent ? [{ x1: x(place(n.parent).x), y1: y(place(n.parent).y), x2: x(place(n).x), y2: y(place(n).y), path: shaded(n) && shaded(n.parent) }] : [],
    ),
    table, array, spots, problem,
  }
}

function describe(s: Settings, nodes: Node[], drawn: DrawnNode[], table: Figure['table'], array: Figure['array']) {
  const say = new Map(nodes.map((n, i) => [n, drawn[i].blank ? 'blank' : n.text]))
  const count = `Binary tree with ${nodes.length} ${nodes.length === 1 ? 'node' : 'nodes'}`
  const parts = [count]
  if (drawn.every((n) => n.blank)) parts[0] += ', all blank'
  else {
    parts.push(`The root is ${say.get(nodes[0])}`)
    for (const n of nodes) {
      const kids = [n.left && `left child ${say.get(n.left)}`, n.right && `right child ${say.get(n.right)}`].filter(Boolean)
      if (kids.length) parts.push(`${say.get(n)} has ${kids.join(' and ')}`)
    }
  }
  const shaded = nodes.filter((_, i) => drawn[i].shaded).map((n) => say.get(n))
  if (shaded.length) parts.push(`Shaded: ${shaded.join(', ')}`)
  if (table) parts.push('Beside it, a pointer table with columns Data, Left and Right')
  if (array) parts.push(`Under it, an array: ${array.boxes.map((b) => (!b.text ? 'empty' : b.blank ? 'blank' : b.text)).join(', ')}`)
  return `${parts.join('. ')}.`
}
