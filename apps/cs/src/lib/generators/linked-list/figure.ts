// Works out the Linked Lists figure: the boxes and arrows, the marks for a
// change, and the pointer table. No drawing here.
//
// What a click can blank, by key. A node is 0 to 7 (items), a to d (free
// nodes) or n (the node being inserted).
//   d0        the item in node 0
//   p0, q0    its next and previous pointers, each with its arrow; ps and pf
//             are the start and free pointers
//   np0, nq0  the pointer's new value when a change is marked
//   td0, tp0, tq0, ts, tf    the same in the table
// name-s and name-f are the pointers' names, which are changed, not blanked.

import type { Spot } from '$lib/shared/Spots.svelte'
import { cellSpots, layoutTable, type TableLayout } from '$lib/shared/table'
import { INK, r2, textWidth } from '$lib/shared/text'
import { LABEL_SCALE, LABEL_SIZES, type LabelSize } from '$shared/labelSize'
import { NULLS, type Null, type Settings } from './settings'
import { freeIds, itemIds, readChange, readItems, storeList } from './store'

/** The change's color; its lines are heavier too, for a photocopy. */
export const CHANGE = '#c2410c'
const OLD = '#666'

type Point = [number, number]
export interface Rect { x: number; y: number; w: number; h: number }
/** A box, or a whole deleted node: dashed, with lines at `splits` between its parts. */
export interface Box extends Rect { splits?: number[] }
export interface Label { text: string; x: number; y: number; size: number; anchor: 'start' | 'middle' | 'end'; fill: string; bold?: boolean }
export interface Line { key: string; points: Point[]; d: string; head: string; color: string; width: number; dashed: boolean }
export interface Figure {
  width: number
  height: number
  /** how far to move the drawing so it starts at (0, 0) */
  dx: number
  dy: number
  label: string
  boxes: Box[]
  labels: Label[]
  lines: Line[]
  dots: { x: number; y: number }[]
  /** an X on an old arrow, or with `flat` a line through an old null sign, which an X would hide */
  crosses: { x: number; y: number; r: number; flat?: boolean }[]
  table?: { layout: TableLayout; x: number; y: number }
  spots: Spot[]
  /** the keys that hold a null sign, which a click can change, and the sign they show */
  nulls: Record<string, Null>
}

/** How many nodes go on each row: as few rows as `per` allows, evenly filled,
 *  never splitting at a place in `whole` (where a change is drawn). */
export function splitRows(count: number, per: number, whole: number[] = []): number[] {
  if (!count) return [0]
  let best: number[] = []
  let least = Infinity
  for (let mask = 0; mask < 1 << (count - 1); mask++) {
    const rows = [1]
    for (let i = 1; i < count; i++) {
      if (mask & (1 << (i - 1))) rows.push(1)
      else rows[rows.length - 1]++
    }
    if (Math.max(...rows) > per || whole.some((i) => i > 0 && i < count && mask & (1 << (i - 1)))) continue
    // Fewest rows, then the most even, then the longer rows first.
    const cost = rows.length * 1e6 + rows.reduce((a, n) => a + n * n, 0) * 1e3 + rows.reduce((a, n, i) => a + n * i, 0)
    if (cost < least) [best, least] = [rows, cost]
  }
  return best
}

const n2 = (p: Point) => `${r2(p[0])} ${r2(p[1])}`
const rectPath = (r: Rect) => `M${r2(r.x)} ${r2(r.y)}h${r2(r.w)}v${r2(r.h)}h${r2(-r.w)}Z`

/** How big the text prints, on a figure that's shrunk to 7.5 inches if it's wider. */
const printed = (f: Figure, labelSize: LabelSize) => LABEL_SCALE[labelSize] * Math.min(1, 720 / f.width)

export function buildFigure(s: Settings): Figure {
  let f = drawFigure(s)
  const sizes = Object.keys(LABEL_SIZES) as LabelSize[]
  const smaller = sizes[sizes.indexOf(s.labelSize) - 1]
  if (!smaller) return f
  // Bigger text makes a wider figure, which can shrink it past the size below.
  // Fewer nodes on each row keep it from printing smaller.
  const least = printed(buildFigure({ ...s, labelSize: smaller }), smaller)
  for (let most = readItems(s.items).items.length - 1; most >= 3 && printed(f, s.labelSize) < least; most--) f = drawFigure(s, most)
  return f
}

/** `most` is a limit on the nodes in a row, on top of what fits. */
function drawFigure(s: Settings, most = Infinity): Figure {
  const k = LABEL_SCALE[s.labelSize]
  const { items } = readItems(s.items)
  const change = s.view === 'table' ? undefined : readChange(s, items.length)
  const boxes: Box[] = []
  const labels: Label[] = []
  const lines: Line[] = []
  const dots: Figure['dots'] = []
  const crosses: Figure['crosses'] = []
  const spots: Spot[] = []
  const nulls: Figure['nulls'] = {}
  const isBlank = (key: string) => s.blank.includes(key)
  const inserted = s.value.trim()

  const boxNull: Null = s.nul === 'auto' ? 'empty' : s.nul
  const tableNull: Null = s.nul === 'auto' ? 'minus' : s.nul

  // Boxes and arrows. Every node in the figure is the same size.
  const two = s.links === 'both'
  const size = 16 * k
  const small = 14 * k
  const h = two ? 14 + 28 * k : 10 + 25 * k
  const pointerW = Math.max(8 + 16 * k, textWidth(NULLS[boxNull], size) + 8)
  const startW = Math.max(12 + 16 * k, pointerW)
  const values = change?.kind === 'insert' ? [...items, inserted] : items
  const dataW = Math.max(16 + 28 * k, ...values.map((v) => textWidth(v, size) + 16))
  const nodeW = dataW + pointerW * (two ? 2 : 1)
  const gap = 26 + 8 * k
  const nodesX = startW + gap
  /** the room under a row for the arrow that goes round a deleted node */
  const around = 18
  // A full row, printed 7.5 inches wide, keeps its text at 9 points or more.
  // Three always share a row, so a change is never split across two.
  const per = Math.max(3, Math.min(most, Math.floor((size * 60 - startW) / (nodeW + gap))))

  /** A pointer box, and where its arrow starts when nothing else shares it. */
  interface Cell extends Rect { dotY: number; side: 'p' | 'q' }
  interface Aim { key: string; name: string; to: Point[] | null }

  function drawLine(key: string, points: Point[], style: 'plain' | 'old' | 'new') {
    const [a, b] = points.slice(-2)
    const [ux, uy] = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])]
    const old = style === 'old'
    const end: Point = old ? b : [b[0] - 6 * ux, b[1] - 6 * uy]
    const wing = (n: number): Point => [b[0] - 9 * ux + n * uy, b[1] - 9 * uy + n * ux]
    lines.push({
      key, points, color: old ? OLD : style === 'new' ? CHANGE : INK, width: style === 'new' ? 2.2 : 1.6, dashed: old,
      d: `M${[...points.slice(0, -1), end].map(n2).join('L')}`, head: old ? '' : `M${n2(b)}L${n2(wing(4.2))}L${n2(wing(-4.2))}Z`,
    })
  }

  /** The strips to click along an arrow, from the edge of its pointer box. */
  function strips(points: Point[], cell: Rect): string {
    return points.slice(1).map((b, i) => {
      let [x, y] = points[i]
      if (i === 0) {
        if (b[1] === y) x = b[0] > x ? cell.x + cell.w : cell.x
        else y = b[1] > y ? cell.y + cell.h : cell.y
      }
      const flat = b[1] === y
      const [px, py] = flat ? [0, 6] : [6, 0]
      return rectPath({ x: Math.min(x, b[0]) - px, y: Math.min(y, b[1]) - py, w: Math.abs(b[0] - x) + 2 * px, h: Math.abs(b[1] - y) + 2 * py })
    }).join('')
  }

  /** Writes a pointer into its box: an arrow or a null sign, and with a
   *  change marked, the old one crossed out beside the new one. `to` is where
   *  the arrow goes after its dot. */
  function drawPointer(cell: Cell, aim: Aim, next?: Aim) {
    const cx = cell.x + cell.w / 2
    // An arrow and a null sign can't both be in the middle, so each takes half
    // the box. An arrow that leaves downward gets the lower half, clear of the sign.
    const split = !!next && !aim.to !== !next.to
    const oldLow = split && !!aim.to && cell.side === 'q'
    const draw = (a: Aim, style: 'plain' | 'old' | 'new', low: boolean) => {
      const area: Rect = split ? { x: cell.x, y: cell.y + (low ? cell.h / 2 : 0), w: cell.w, h: cell.h / 2 } : cell
      const blank = isBlank(a.key)
      const cy = area.y + area.h / 2
      if (!a.to) {
        nulls[a.key] = boxNull
        spots.push({ key: a.key, name: `${a.name}: null`, ...area, on: blank })
        if (blank) return
        labels.push({ text: NULLS[boxNull], x: cx, y: cy, size: split ? size * 0.78 : size, anchor: 'middle', fill: style === 'new' ? CHANGE : style === 'old' ? '#444' : INK, bold: style === 'new' })
        if (style === 'old') crosses.push({ x: cx, y: cy, r: Math.min(cell.w / 2 - 2, textWidth(NULLS[boxNull], size * 0.78) / 2 + 3), flat: true })
        return
      }
      const dotY = split ? cy : cell.dotY
      const first = a.to[0]
      // A first point with no y of its own runs level with the dot.
      const points: Point[] = [[cx, dotY], ...(Number.isNaN(first[1]) ? [[first[0], dotY] as Point, ...a.to.slice(1)] : a.to)]
      const shared = !!next && !split && style === 'new'
      spots.push({ key: a.key, name: a.name, x: 0, y: 0, w: 0, h: 0, d: (shared ? '' : rectPath(area)) + strips(points, cell), on: blank })
      if (blank) return
      dots.push({ x: cx, y: dotY })
      drawLine(a.key, points, style)
      if (style === 'old') {
        const edge = points[1][0] > cx ? cell.x + cell.w : cell.x
        crosses.push({ x: (edge + points[1][0]) / 2, y: dotY, r: 5.5 })
      }
    }
    draw(aim, next ? 'old' : 'plain', oldLow)
    if (next) draw(next, 'new', split && !oldLow)
  }

  interface Node { id: string; value: string; name: string; x: number; y: number }
  const cellOf = (n: Node, side: 'p' | 'q'): Cell => ({
    x: side === 'q' ? n.x : n.x + nodeW - pointerW, y: n.y, w: pointerW, h, side, dotY: n.y + h * (!two ? 0.5 : side === 'p' ? 0.28 : 0.72),
  })
  const dataMid = (n: Node) => n.x + (two ? pointerW : 0) + dataW / 2

  function drawNode(n: Node, dashed = false) {
    const dataX = n.x + (two ? pointerW : 0)
    if (dashed) boxes.push({ x: n.x, y: n.y, w: nodeW, h, splits: two ? [dataX, dataX + dataW] : [dataX + dataW] })
    else {
      boxes.push({ x: dataX, y: n.y, w: dataW, h }, pick(cellOf(n, 'p')))
      if (two) boxes.push(pick(cellOf(n, 'q')))
    }
    if (!n.value) return
    const key = `d${n.id}`
    spots.push({ key, name: `Item ${n.value}`, x: dataX, y: n.y, w: dataW, h, on: isBlank(key) })
    if (!isBlank(key)) labels.push({ text: n.value, x: dataX + dataW / 2, y: n.y + h / 2, size, anchor: 'middle', fill: INK })
  }

  /** A pointer's name over its box, or beside it in the table. */
  function drawName(which: 's' | 'f', text: string, x: number, y: number) {
    labels.push({ text, x, y, size: small, anchor: 'start', fill: INK })
    // An empty name leaves a place to click, to bring it back.
    spots.push({ key: `name-${which}`, name: `Pointer name: ${text || 'none'}`, x: x - 3, y: y - small * 0.65, w: Math.max(textWidth(text, small), 28) + 6, h: small * 1.3 })
  }

  /** One list from its named pointer, with its top at y. Returns its bottom. */
  function drawChain(which: 's' | 'f', name: string, list: { id: string; value: string; name: string }[], y: number, edit?: typeof change): number {
    const n = list.length
    const insert = edit?.kind === 'insert' ? edit.at : -1
    const gone = edit?.kind === 'delete' ? edit.at - 1 : -1
    const rows = splitRows(n, per, insert >= 0 ? [insert] : gone >= 0 ? [gone, gone + 1] : [])
    const nodes: Node[] = []
    const text = name.trim()

    // The next pointer goes over a deleted node and the previous one under
    // it, so they don't cross. The start pointer always goes under, clear of its name.
    const over = two && gone > 0 && gone < n - 1
    const under = gone >= 0 && gone < n - 1
    const editRow = (() => {
      const node = insert >= 0 ? Math.min(insert, n - 1) : gone
      let sum = 0
      return Math.max(0, rows.findIndex((r) => (sum += r) > node))
    })()
    const drop = 34 + 8 * k
    const below = insert >= 0 ? drop + h : under ? around : 0

    const nameH = small + 6
    const pointerTop = y + nameH
    let top = pointerTop
    let nameY = y + small / 2
    if (over && editRow === 0) {
      // Room for the arrow above the row, and a long name goes above that.
      const from = nodesX + (gone - 1) * (nodeW + gap) + nodeW - pointerW / 2
      const lift = textWidth(text, small) > from - 10
      top = lift ? y + nameH + around : y + Math.max(nameH, around + 2)
      nameY = lift ? y + small / 2 : top - 6 - small / 2
    }
    const firstTop = top
    const tops: number[] = []
    rows.forEach((count, r) => {
      if (r > 0) top += h + (editRow === r - 1 ? below : 0) + (two ? 46 : 36) + (over && editRow === r ? around : 0)
      tops.push(top)
      for (let i = 0; i < count; i++) nodes.push({ ...list[nodes.length], x: nodesX + i * (nodeW + gap), y: top })
    })
    const rowOf = (i: number) => tops.indexOf(nodes[i].y)

    drawName(which, text, 0, nameY)
    const start: Cell = { x: 0, y: firstTop, w: startW, h, side: 'p', dotY: firstTop + h / 2 }
    boxes.push(pick(start))

    // The node being inserted, under the gap it goes into.
    let fresh: Node | undefined
    if (insert >= 0) {
      const before = insert ? cellOf(nodes[insert - 1], 'p') : start
      const right = before.x + before.w
      // One way, the arrow down lands on its item. Both ways, it sits evenly
      // under the gap and takes an arrow from each neighbor.
      fresh = { id: 'n', value: inserted, name: inserted || 'the new node', y: before.y + h + drop, x: two ? right + gap / 2 - nodeW / 2 : before.x + before.w / 2 - 10 * k }
    }

    nodes.forEach((node, i) => drawNode(node, i === gone))
    if (fresh) drawNode(fresh)

    const LEVEL = NaN
    /** The way from node i's right side to node i + 1, after the dot. */
    const forward = (i: number): Point[] => {
      const [a, b] = [nodes[i], nodes[i + 1]]
      if (a.y === b.y) return [[b.x, LEVEL]]
      const x = a.x + nodeW + (two ? 24 : 14)
      const lane = a.y + h + (editRow === rowOf(i) ? below : 0) + (two ? 27 : 18)
      return [[x, LEVEL], [x, lane], [nodesX - 14, lane], [nodesX - 14, cellOf(b, 'p').dotY], [b.x, cellOf(b, 'p').dotY]]
    }
    const backward = (i: number): Point[] => {
      const [a, b] = [nodes[i], nodes[i - 1]]
      if (a.y === b.y) return [[b.x + nodeW, LEVEL]]
      const x = b.x + nodeW + 12
      const lane = b.y + h + (editRow === rowOf(i - 1) ? below : 0) + 15
      return [[nodesX - 26, LEVEL], [nodesX - 26, lane], [x, lane], [x, cellOf(b, 'q').dotY], [b.x + nodeW, cellOf(b, 'q').dotY]]
    }

    // The start pointer, then each node's. i is -1 for the start pointer.
    for (let i = -1; i < n; i++) {
      const cell = i < 0 ? start : cellOf(nodes[i], 'p')
      const id = i < 0 ? which : nodes[i].id
      const from = i < 0 ? `${text || 'Start'} pointer` : `Pointer from ${nodes[i].name}`
      const aim: Aim = { key: `p${id}`, name: i + 1 < n ? `${from} to ${nodes[i + 1].name}` : from, to: i + 1 >= n ? null : i < 0 ? [[nodesX, LEVEL]] : forward(i) }
      const cx = cell.x + cell.w / 2
      let next: Aim | undefined
      if (fresh && i === insert - 1) next = { key: `np${id}`, name: `New ${lower(from)} to ${fresh.name}`, to: [[cx, fresh.y]] }
      if (gone >= 0 && i === gone - 1) {
        const target = nodes[gone + 1]
        const lane = over ? cell.y - around + 4 : cell.y + h + around - 2
        next = {
          key: `np${id}`, name: `New ${lower(from)}${target ? ` to ${target.name}` : ''}`,
          to: target ? [[cx, lane], [dataMid(target), lane], [dataMid(target), over ? target.y : target.y + h]] : null,
        }
      }
      drawPointer(cell, aim, next)
    }
    if (two) {
      nodes.forEach((node, i) => {
        const cell = cellOf(node, 'q')
        const cx = cell.x + cell.w / 2
        const from = `Previous pointer from ${node.name}`
        const aim: Aim = { key: `q${node.id}`, name: i ? `${from} to ${nodes[i - 1].name}` : from, to: i ? backward(i) : null }
        let next: Aim | undefined
        if (fresh && i === insert) next = { key: `nq${node.id}`, name: `New ${lower(from)} to ${fresh.name}`, to: [[cx, fresh.y]] }
        if (gone >= 0 && i === gone + 1) {
          const target = nodes[gone - 1]
          const lane = cell.y + h + around - 2
          next = { key: `nq${node.id}`, name: `New ${lower(from)}${target ? ` to ${target.name}` : ''}`, to: target ? [[cx, lane], [dataMid(target), lane], [dataMid(target), target.y + h]] : null }
        }
        drawPointer(cell, aim, next)
      })
    }
    if (fresh) {
      const [before, after] = [nodes[insert - 1], nodes[insert]]
      // The new node's own pointers. They're part of the change, so they're in color.
      const own = (side: 'p' | 'q', target: Node | undefined) => {
        const out = side === 'p' ? fresh!.x + nodeW + 14 : fresh!.x - 14
        const cell = { ...cellOf(fresh!, side), dotY: fresh!.y + h / 2 }
        const from = `${side === 'q' ? 'Previous pointer' : 'Pointer'} from ${fresh!.name}`
        const aim: Aim = { key: `${side}n`, name: target ? `${from} to ${target.name}` : from, to: target ? [[out, LEVEL], [out, target.y + h]] : null }
        drawPointer(cell, aim)
        for (const l of lines) if (l.key === aim.key) Object.assign(l, { color: CHANGE, width: 2.2 })
      }
      own('p', after)
      if (two) own('q', before)
    }
    const last = tops.length - 1
    return tops[last] + h + (editRow === last ? below : 0)
  }

  let bottom = 0
  if (s.view !== 'table') {
    bottom = drawChain('s', s.start, itemIds(items.length).map((id, i) => ({ id, value: items[i], name: items[i] })), 0, change)
    const free = freeIds(s)
    if (free.length) bottom = drawChain('f', s.freeName, free.map((id, i) => ({ id, value: '', name: `free node ${i + 1}` })), bottom + 22)
  }

  // The table, with each pointer's box over it and the index numbers beside it.
  const store = storeList(s, items)
  let table: Figure['table']
  if (s.view !== 'boxes') {
    const textSize = 15 * k
    const row = 14 + 14 * k
    let y = bottom ? bottom + 30 : 0
    const pointers = [{ which: 's' as const, name: s.start.trim(), at: store.start }, ...(s.free === '0' ? [] : [{ which: 'f' as const, name: s.freeName.trim(), at: store.free }])]
    const indexW = textWidth('Index', textSize, true) + 16
    const boxX = Math.max(indexW, ...pointers.map((p) => textWidth(p.name, small) + 12))
    const signW = textWidth(NULLS[tableNull], textSize) + 14
    const written = (at: number | undefined) => (at === undefined ? NULLS[tableNull] : String(at))
    for (const p of pointers) {
      const key = `t${p.which}`
      const box: Rect = { x: boxX, y, w: Math.max(24 + 18 * k, signW), h: row }
      drawName(p.which === 's' ? 's' : 'f', p.name, 0, y + row / 2)
      // With both views on, the name is already over the boxes; this one is a second place to click it.
      if (s.view === 'both') spots.at(-1)!.key = `name-${p.which}-t`
      boxes.push(box)
      spots.push({ key, name: `${p.name || 'Start'} in the table: ${written(p.at)}`, ...box, on: isBlank(key) })
      if (p.at === undefined) nulls[key] = tableNull
      if (!isBlank(key)) labels.push({ text: written(p.at), x: box.x + box.w / 2, y: y + row / 2, size: textSize, anchor: 'middle', fill: INK })
      y += row + 8
    }
    y += 6
    const cell = (key: string, name: string, at: number | undefined) => {
      if (at === undefined) nulls[key] = tableNull
      return { text: written(at), key, name: `${name}: ${written(at)}`, blank: isBlank(key) }
    }
    const layout = layoutTable({
      head: [two ? [{ text: 'Data' }, { text: 'Previous pointer' }, { text: 'Next pointer' }] : [{ text: 'Data' }, { text: 'Pointer' }]],
      rows: store.rows.map((r, i) => [
        r.data ? { text: r.data, key: `td${r.id}`, name: `Data at index ${i}: ${r.data}`, blank: isBlank(`td${r.id}`) } : { text: '' },
        ...(two ? [cell(`tq${r.id}`, `Previous pointer at index ${i}`, r.prev)] : []),
        cell(`tp${r.id}`, `${two ? 'Next pointer' : 'Pointer'} at index ${i}`, r.next),
      ]),
      size: textSize, rowHeight: row, minWidth: 40 + 55 * k,
    })
    table = { layout, x: indexW, y }
    labels.push({ text: 'Index', x: indexW - 8, y: y + row / 2, size: textSize, anchor: 'end', fill: INK, bold: true })
    store.rows.forEach((_, i) => labels.push({ text: String(i), x: indexW - 8 - textWidth('Index', textSize, true) / 2, y: y + row * (i + 1.5), size: textSize, anchor: 'middle', fill: '#444' }))
    spots.push(...cellSpots(layout, table.x, table.y))
  }

  // The space the drawing covers, blanked parts and all, so blanking never moves it.
  const edges: Rect[] = [
    ...boxes,
    ...labels.map((l) => {
      const w = textWidth(l.text, l.size, l.bold)
      return { x: l.anchor === 'start' ? l.x : l.anchor === 'end' ? l.x - w : l.x - w / 2, y: l.y - l.size / 2, w, h: l.size }
    }),
    ...spots.filter((p) => !p.d).map(pick),
    ...spots.filter((p) => p.d).flatMap((p) => [...p.d!.matchAll(/M(\S+) (\S+?)h(\S+?)v(\S+?)h/g)].map((m) => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4] }))),
    ...(table ? [{ x: table.x, y: table.y, w: table.layout.width, h: table.layout.height }] : []),
  ]
  const x0 = Math.min(...edges.map((e) => e.x)) - 1
  const y0 = Math.min(...edges.map((e) => e.y)) - 1
  return {
    width: r2(Math.max(...edges.map((e) => e.x + e.w)) + 1 - x0),
    height: r2(Math.max(...edges.map((e) => e.y + e.h)) + 1 - y0),
    dx: r2(-x0), dy: r2(-y0),
    label: describe(), boxes, labels, lines, dots, crosses, table, spots, nulls,
  }

  function describe() {
    const shown = (key: string, text: string) => (isBlank(key) ? 'blank' : text)
    const out: string[] = []
    if (s.view !== 'table') {
      const list = items.map((v, i) => shown(`d${i}`, v))
      out.push(`${two ? 'Doubly linked list' : 'Linked list'}. ${s.start.trim() || 'The start pointer'} ${items.length ? `points to ${list.join(', then ')}, then null` : 'is null'}`)
      if (s.free !== '0') out.push(`${s.freeName.trim() || 'The free pointer'} points to a list of ${s.free} free node${s.free === '1' ? '' : 's'}`)
      if (change?.kind === 'insert') out.push(`${isBlank('dn') || !inserted ? 'A new node' : inserted} is inserted ${change.at ? `after ${list[change.at - 1]}` : 'at the front'}, with the old links crossed out and the new ones in color`)
      if (change?.kind === 'delete') out.push(`${list[change.at - 1]} is deleted, with the old links crossed out and the new ones in color`)
    }
    if (table) {
      const at = (key: string, i: number | undefined) => shown(key, i === undefined ? NULLS[tableNull] : String(i))
      out.push(`Linked list stored as a table. ${s.start.trim() || 'Start pointer'}: ${at('ts', store.start)}`)
      if (s.free !== '0') out.push(`${s.freeName.trim() || 'Free pointer'}: ${at('tf', store.free)}`)
      store.rows.forEach((r, i) => out.push(`Index ${i}: ${r.data ? shown(`td${r.id}`, r.data) : 'empty'}, ${two ? `previous pointer ${at(`tq${r.id}`, r.prev)}, next pointer` : 'pointer'} ${at(`tp${r.id}`, r.next)}`))
    }
    return `${out.join('. ')}.`
  }
}

const pick = ({ x, y, w, h }: Rect): Rect => ({ x, y, w, h })
const lower = (t: string) => (/^P(ointer|revious)/.test(t) ? t[0].toLowerCase() + t.slice(1) : t)
