// Where a circuit's gates and wires go. Gates stand in columns by depth,
// inputs before the first and outputs after the last. A wire that skips a
// column passes through it in a row of its own, so every wire only ever runs
// from one column to the next, in the gap between them. In a gap each wire
// has one upright run, in a lane that no other wire's run overlaps.
//
// There are three steps, each a search for the lowest cost:
//   1. the order down each column, for the fewest crossings
//   2. the heights, for straight wires, in that order
//   3. the lanes in each gap, for the fewest crossings, such that no two
//      wires share a stretch of line
// Nothing is random from one run to the next: the same circuit always gets
// the same drawing, on the server and in the browser.

import type { Circuit } from './circuit'

/** Sizes the layout works with, which depend on the label size and settings. */
export interface Metrics {
  /** from a gate's middle to each of its two input wires */
  pin: number
  /** half a gate's height */
  half: number
  /** half the height an input's or output's label takes */
  label: number
  /** room over a NOT gate's middle, more when its label sits on top */
  notUp: number
}

/** A place in a column: a node, or a wire passing through (node -1). */
export interface Slot {
  node: number
  /** the wire leaving it to the right (an output's own number), one of a kind in its column */
  wire: number
  column: number
  /** the wires it takes from the left, top to bottom, and how far each is from its middle */
  ins: number[]
  offsets: number[]
  up: number
  down: number
  y: number
}

/** A wire's stretch across the gap after a column. */
export interface Run {
  wire: number
  /** the height it comes in at */
  from: number
  /** the heights it leaves at, to a gate, an output or the next column */
  to: number[]
  /** its upright run's lane, from 0 at the left, or -1 for a straight wire */
  lane: number
}

export interface Gap {
  runs: Run[]
  lanes: number
}

export interface Layout {
  columns: Slot[][]
  gaps: Gap[]
  /** a wire had to share a stretch of line; never true for a circuit that can be typed (the tests check) */
  clash: boolean
}

const CLASH = 1000
/** Closer than this, two level wires read as one. */
const NEAR = 7
/** Two upright runs in one lane must be at least this far apart. */
const LANE_GAP = 16

/** Numbers that look random and are the same every time. */
function sequence(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }
}

export function layoutCircuit({ nodes }: Circuit, m: Metrics): Layout {
  // ---- Columns
  const column = nodes.map(() => 0)
  nodes.forEach((n, i) => { if (n.kind === 'gate') column[i] = 1 + Math.max(...n.ins.map((j) => column[j])) })
  const last = 1 + Math.max(0, ...column)
  nodes.forEach((n, i) => { if (n.kind === 'output') column[i] = last })
  // A constant stands just before the gate that takes it.
  nodes.forEach((n, i) => {
    if (n.kind === 'const') column[i] = Math.min(...nodes.flatMap((to, j) => (to.ins.includes(i) ? [column[j]] : []))) - 1
  })

  const start: Slot[][] = Array.from({ length: last + 1 }, () => [])
  nodes.forEach((n, i) => {
    const two = n.ins.length === 2
    const half = n.kind === 'gate' ? m.half : m.label
    start[column[i]].push({
      node: i, wire: i, column: column[i], ins: n.ins, offsets: two ? [-m.pin, m.pin] : n.ins.map(() => 0),
      up: n.gate === 'not' ? m.notUp : half, down: half, y: 0,
    })
    const reach = Math.max(...nodes.flatMap((to, j) => (to.ins.includes(i) ? [column[j]] : [])))
    for (let c = column[i] + 1; c < reach; c++) start[c].push({ node: -1, wire: i, column: c, ins: [i], offsets: [0], up: 0, down: 0, y: 0 })
  })

  const isWire = (s: Slot) => s.node < 0
  const isGate = (s: Slot) => s.node >= 0 && nodes[s.node].kind === 'gate'
  /** How far apart the middles of two neighbors in a column must be. */
  const apart = (a: Slot, b: Slot) => a.down + b.up + (isWire(a) && isWire(b) ? 14 : isWire(a) || isWire(b) ? 11 : isGate(a) || isGate(b) ? 16 : 0)

  // ---- 1. Order
  const size = start.reduce((sum, c) => sum + c.length, 0)
  const copy = (cols: Slot[][]) => cols.map((c) => c.map((s) => ({ ...s })))

  function crossings(left: Slot[], right: Slot[]) {
    const place = new Map(left.map((s, i) => [s.wire, i]))
    const ends: [number, number][] = []
    right.forEach((s, i) => s.ins.forEach((w, j) => ends.push([w, i * 2 + j])))
    let n = 0
    for (let i = 0; i < ends.length; i++) {
      for (let j = i + 1; j < ends.length; j++) if (ends[i][0] !== ends[j][0] && place.get(ends[i][0])! > place.get(ends[j][0])!) n++
    }
    return n
  }
  /** Turning things from the order they were typed in costs a little, so it's only done to save a crossing. */
  function disorder(slots: Slot[]) {
    let n = 0
    slots.forEach((a, i) => {
      if (isGate(a) && a.ins[0] !== nodes[a.node].ins[0]) n += 0.4
      if (a.node < 0) return
      for (const b of slots.slice(i + 1)) {
        if (b.node < 0 || b.node > a.node) continue
        const kinds = nodes[a.node].kind + nodes[b.node].kind
        n += kinds === 'inputinput' ? 1000 : kinds === 'outputoutput' ? 1.5 : 0.01
      }
    })
    return n
  }
  const orderCost = (cols: Slot[][], c: number) =>
    (c > 0 ? crossings(cols[c - 1], cols[c]) : 0) + (c < last ? crossings(cols[c], cols[c + 1]) : 0) + disorder(cols[c])
  const wholeOrder = (cols: Slot[][]) => cols.reduce((sum, col, c) => sum + disorder(col) + (c < last ? crossings(col, cols[c + 1]) : 0), 0)

  function untangle(cols: Slot[][]) {
    for (let pass = 0, better = true; better && pass < 12; pass++) {
      better = false
      for (let c = 0; c <= last; c++) {
        let cost = orderCost(cols, c)
        const keep = (next: Slot[]) => {
          const before = cols[c]
          cols[c] = next
          const now = orderCost(cols, c)
          if (now < cost - 1e-9) { cost = now; better = true } else cols[c] = before
        }
        for (const wire of cols[c].map((s) => s.wire)) {
          const is = (s: Slot) => s.wire === wire
          for (let to = 0; to < cols[c].length; to++) {
            const slot = cols[c].find(is)!
            const rest = cols[c].filter((s) => s !== slot)
            keep([...rest.slice(0, to), slot, ...rest.slice(to)])
          }
          const slot = cols[c].find(is)!
          if (slot.ins.length === 2 && slot.ins[0] !== slot.ins[1]) keep(cols[c].map((s) => (s === slot ? { ...s, ins: [s.ins[1], s.ins[0]] } : s)))
        }
      }
    }
    return cols
  }

  const random = sequence(7)
  const orders = new Map<string, { cols: Slot[][]; cost: number }>()
  for (let t = 0; t < (size < 25 ? 24 : 10); t++) {
    const cols = copy(start)
    if (t) for (let c = 1; c < last; c++) cols[c] = cols[c].map((s) => [random(), s] as const).sort((a, b) => a[0] - b[0]).map(([, s]) => s)
    untangle(cols)
    orders.set(cols.map((col) => col.map((s) => `${s.node},${s.wire},${s.ins}`).join(';')).join('|'), { cols, cost: wholeOrder(cols) })
  }
  const best = [...orders.values()].sort((a, b) => a.cost - b.cost).slice(0, size < 25 ? 5 : 3)

  // ---- 3. Lanes (needed by step 2 to know what a set of heights costs)
  function gap(left: Slot[], right: Slot[]): { gap: Gap; cost: number } {
    const runs = left.map((s): Run => ({ wire: s.wire, from: s.y, to: [], lane: -1 }))
    const byWire = new Map(runs.map((r) => [r.wire, r]))
    for (const s of right) s.ins.forEach((w, j) => byWire.get(w)!.to.push(s.y + s.offsets[j]))
    const ends = runs.map((r) => [Math.min(r.from, ...r.to), Math.max(r.from, ...r.to)])
    const inside = (y: number, i: number) => y > ends[i][0] && y < ends[i][1]
    /** What it costs for run i's lane to be left of run j's. */
    const pair = (i: number, j: number) => {
      let n = inside(runs[j].from, i) ? 1 : 0
      for (const y of runs[i].to) {
        if (inside(y, j)) n++
        if (Math.abs(y - runs[j].from) < NEAR) n += CLASH
      }
      return n
    }
    const bent = runs.map((_, i) => i).filter((i) => ends[i][1] > ends[i][0])
    let cost = 0
    for (const i of bent) {
      const tall = ends[i][1] - ends[i][0]
      cost += 2 + tall * 0.03 + tall * tall * 0.00002 + (tall < 10 ? 6 : 0)
      runs.forEach((r, j) => {
        if (j === i) return
        if (ends[j][0] === ends[j][1] && inside(r.from, i)) cost += 10
        // Level with another wire's end across the gap: allowed, but it reads better apart.
        if (bent.includes(j) && r.to.some((y) => Math.abs(y - runs[i].from) < NEAR)) cost += 3
      })
    }
    const table = runs.map((_, i) => runs.map((_, j) => (i === j ? 0 : pair(i, j))))
    let order: number[] = []
    for (const i of bent) order = insert(order, i)
    for (let pass = 0; pass < 3; pass++) for (const i of bent) order = insert(order.filter((j) => j !== i), i)
    function insert(list: number[], i: number) {
      let now = list.reduce((sum, j) => sum + table[i][j], 0)
      let [at, least] = [0, now]
      list.forEach((j, k) => {
        now += table[j][i] - table[i][j]
        if (now < least) [at, least] = [k + 1, now]
      })
      return [...list.slice(0, at), i, ...list.slice(at)]
    }
    order.forEach((i, k) => {
      let lane = 0
      for (const j of order.slice(0, k)) {
        cost += table[j][i] >= CLASH ? table[j][i] : table[j][i] * 10
        if (ends[i][0] - ends[j][1] < LANE_GAP && ends[j][0] - ends[i][1] < LANE_GAP) lane = Math.max(lane, runs[j].lane + 1)
      }
      runs[i].lane = lane
    })
    return { gap: { runs, lanes: Math.max(0, ...runs.map((r) => r.lane + 1)) }, cost }
  }

  // ---- 2. Heights
  const extent = (cols: Slot[][]) => {
    const all = cols.flat()
    return Math.max(...all.map((s) => s.y + s.down)) - Math.min(...all.map((s) => s.y - s.up))
  }

  /** Heights as near the wanted ones as the spacing allows. Neighbors that
   *  would be too close move as one block, to the middle of what they want,
   *  so at least one of them gets exactly what it wants. */
  function settle(col: Slot[], wants: number[][]) {
    let sum = 0
    const at = col.map((s, i) => (sum += i ? apart(col[i - 1], s) : 0))
    const blocks: { from: number; wants: number[]; y: number }[] = []
    const middle = (list: number[]) => [...list].sort((a, b) => a - b)[(list.length - 1) >> 1]
    col.forEach((s, i) => {
      const mine = (wants[i].length ? wants[i] : [s.y]).map((y) => y - at[i])
      let block = { from: i, wants: mine, y: middle(mine) }
      while (blocks.length && blocks.at(-1)!.y > block.y) {
        const before = blocks.pop()!
        const both = [...before.wants, ...block.wants]
        block = { from: before.from, wants: both, y: middle(both) }
      }
      blocks.push(block)
    })
    blocks.forEach((b, k) => { for (let i = b.from; i < (blocks[k + 1]?.from ?? col.length); i++) col[i].y = b.y + at[i] })
  }

  function place(cols: Slot[][]) {
    for (const col of cols) {
      settle(col, col.map(() => [0]))
      const middle = Math.round((col[0].y + col.at(-1)!.y) / 2)
      for (const s of col) s.y -= middle
    }
    const fromLeft = (c: number) => cols[c].map((s) => (c ? s.ins.map((w, j) => cols[c - 1].find((l) => l.wire === w)!.y - s.offsets[j]) : []))
    const fromRight = (c: number) =>
      cols[c].map((s) => (c < last ? cols[c + 1].flatMap((r) => r.ins.flatMap((w, j) => (w === s.wire ? [r.y + r.offsets[j]] : []))) : []))
    for (let i = 0; i < 6; i++) {
      for (let c = 1; c <= last; c++) settle(cols[c], fromLeft(c))
      for (let c = last - 1; c >= 0; c--) settle(cols[c], fromRight(c))
    }

    // Then try every place that would make some wire straight, clear of
    // another, or snug against a neighbor, pushing neighbors along, and keep
    // whatever costs less. A wire passing through several columns level also
    // moves as one.
    const gapCost = (c: number) => (c < last ? gap(cols[c], cols[c + 1]).cost : 0)
    const costs = cols.map((_, c) => gapCost(c))
    let tall = extent(cols)
    let tries = size < 40 ? 2500 : 1200
    const push = (col: Slot[], i: number, y: number) => {
      col[i].y = y
      for (let k = i + 1; k < col.length; k++) col[k].y = Math.max(col[k].y, col[k - 1].y + apart(col[k - 1], col[k]))
      for (let k = i - 1; k >= 0; k--) col[k].y = Math.min(col[k].y, col[k + 1].y - apart(col[k], col[k + 1]))
    }
    /** Move these slots, [column, place], to a height if it costs less. */
    const attempt = (moving: [number, number][], y: number) => {
      tries--
      const [first, end] = [moving[0][0], moving.at(-1)![0]]
      const before = cols.slice(first, end + 1).map((col) => col.map((s) => s.y))
      for (const [c, i] of moving) push(cols[c], i, y)
      const from = Math.max(0, first - 1)
      const now = costs.slice(from, end + 1).map((_, k) => gapCost(from + k))
      const t = extent(cols)
      const change = now.reduce((sum, n, k) => sum + n - costs[from + k], 0) + (t - tall) * 0.06
      if (change < -1e-6) {
        now.forEach((n, k) => (costs[from + k] = n))
        tall = t
        return true
      }
      before.forEach((ys, k) => ys.forEach((was, i) => (cols[first + k][i].y = was)))
      return false
    }
    for (let pass = 0, better = true; better && pass < 10; pass++) {
      better = false
      for (let c = 0; c <= last; c++) {
        const [lefts, rights] = [fromLeft(c), fromRight(c)]
        for (let i = 0; i < cols[c].length; i++) {
          const col = cols[c]
          const wants = new Set([...lefts[i], ...rights[i]].flatMap((y) => [y, y - 9, y + 9, y - 18, y + 18]))
          if (i) wants.add(col[i - 1].y + apart(col[i - 1], col[i]))
          if (i < col.length - 1) wants.add(col[i + 1].y - apart(col[i], col[i + 1]))
          const level: [number, number][] = [[c, i]]
          for (let k = c + 1; k <= last; k++) {
            const next = cols[k].findIndex((s) => s.y === col[i].y && s.ins[0] === col[i].wire && !isGate(s))
            if (next < 0) break
            level.push([k, next])
          }
          for (const y of wants) {
            if (tries < 0) return
            if (y === col[i].y) continue
            if (attempt([[c, i]], y) || (level.length > 1 && level.every(([k, n]) => cols[k][n].y === col[i].y) && attempt(level, y))) better = true
          }
        }
      }
    }
  }

  let chosen: { cols: Slot[][]; gaps: Gap[]; cost: number } | undefined
  for (const { cols } of best) {
    place(cols)
    const gaps = cols.slice(0, -1).map((col, c) => gap(col, cols[c + 1]))
    const cost = gaps.reduce((sum, g) => sum + g.cost, 0) + extent(cols) * 0.06 + cols.reduce((sum, col) => sum + disorder(col), 0) * 10
    if (!chosen || cost < chosen.cost) chosen = { cols, gaps: gaps.map((g) => g.gap), cost }
  }
  const { cols, gaps, cost } = chosen!
  const top = Math.min(...cols.flat().map((s) => s.y - s.up))
  for (const s of cols.flat()) s.y -= top
  for (const g of gaps) for (const r of g.runs) { r.from -= top; r.to = r.to.map((y) => y - top) }
  return { columns: cols, gaps, clash: cost >= CLASH }
}
