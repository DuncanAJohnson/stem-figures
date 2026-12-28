// A logic circuit ready to draw: the gates' outlines, the wires as level and
// upright stretches, the dots where a wire branches, and every label. Nothing
// here touches the page, so it runs on the server too.

import { r2, textWidth } from '$lib/shared/text'
import { LABEL_SCALE } from '$shared/labelSize'
import { MAX_GATES, buildCircuit, type Circuit, type GateKind } from './circuit'
import { layoutCircuit, type Layout, type Metrics } from './layout'
import type { Settings } from './settings'

export { MAX_GATES }

/** A name with its subscript split off: C_in, G₁. */
export interface Label {
  text: string
  sub: string
  x: number
  y: number
  size: number
  anchor: 'start' | 'middle' | 'end'
}

/** One straight stretch of a wire, level or upright. */
export interface Segment {
  wire: number
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface Gate {
  key: string
  kind: GateKind
  hidden: boolean
  /** the whole symbol, its bubble and an XOR's extra curve included */
  box: { x: number; y: number; w: number; h: number }
  /** outlines filled white, in order */
  shapes: string[]
  /** lines with no fill */
  lines: string[]
  bubble: { x: number; y: number; r: number } | null
  labels: Label[]
  /** what it takes, for the click's name: "A and B" */
  name: string
}

export interface ValueBox {
  key: string
  x: number
  y: number
  w: number
  h: number
  text: string
  blank: boolean
  size: number
  name: string
}

export interface Figure {
  width: number
  height: number
  /** nothing could be read, so there's no circuit */
  none: boolean
  frame: { x: number; y: number; w: number; h: number } | null
  segments: Segment[]
  /** where a wire branches, or an empty box's inputs and outputs */
  dots: { x: number; y: number; wire: number }[]
  gates: Gate[]
  values: ValueBox[]
  labels: Label[]
  label: string
  problems: string[]
  /** how anything that could be read two ways was read */
  notes: string[]
  inputs: string[]
  arrows: Circuit['arrows']
  /** a layout rule was broken (see layout.ts) */
  clash: boolean
}

const BUBBLE = 4.5
const MARGIN = 15
const LANE = 13
const IEC: Record<GateKind, string> = { and: '&', nand: '&', or: '≥1', nor: '≥1', xor: '=1', xnor: '=1', not: '1' }
const inverts = (kind: GateKind) => kind === 'not' || kind === 'nand' || kind === 'nor' || kind === 'xnor'
const exclusive = (kind: GateKind) => kind === 'xor' || kind === 'xnor'

function splitName(name: string): { text: string; sub: string } {
  const [, text, sub] = /^(.*?)_\{?([^{}]*)\}?$/.exec(name) ?? [, name, '']
  return text!.length > 18 ? { text: `${text!.slice(0, 17)}…`, sub: '' } : { text: text!, sub: sub!.length > 10 ? `${sub!.slice(0, 9)}…` : sub! }
}
const SUB = 0.72
export const labelWidth = (l: { text: string; sub: string }, size: number) => textWidth(l.text, size, true) + textWidth(l.sub, size * SUB, true)

const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)
const plain = (name: string) => { const { text, sub } = splitName(name); return text + sub }

// Working out a layout is the slow part, and clicks and symbols don't change
// it, so the last few are kept.
const layouts = new Map<string, Layout>()
function layoutFor(circuit: Circuit, m: Metrics) {
  const key = JSON.stringify([circuit.nodes.map((n) => [n.kind, n.gate, n.ins]), m])
  let layout = layouts.get(key)
  if (!layout) {
    layout = layoutCircuit(circuit, m)
    layouts.set(key, layout)
    if (layouts.size > 40) layouts.delete(layouts.keys().next().value!)
  }
  return layout
}

export function buildFigure(s: Settings): Figure {
  const k = LABEL_SCALE[s.labelSize]
  const circuit = buildCircuit(s.text, s.values)
  const { nodes } = circuit
  const size = 16 * k
  const base: Figure = {
    width: 320, height: 120, none: true, frame: null, segments: [], dots: [], gates: [], values: [], labels: [],
    label: 'No circuit yet', problems: circuit.problems, notes: circuit.notes, inputs: circuit.inputs, arrows: circuit.arrows, clash: false,
  }
  if (!nodes.length) return base
  const ends = `${circuit.inputs.length === 1 ? 'input' : 'inputs'} ${list(circuit.inputs.map(plain)) || 'fixed at 0 or 1'} and ${circuit.outputs.length === 1 ? 'output' : 'outputs'} ${list(circuit.outputs.map(plain))}`
  if (s.show === 'empty') return emptyBox(base, circuit, size, `Empty box with ${ends}`)

  // ---- Sizes, then the layout
  const values = s.values !== ''
  const valueSize = 14 * k
  const valueH = Math.ceil(valueSize * 1.5)
  const valueW = Math.ceil(valueSize * 1.43)
  const gateSize = 13 * k
  const pitch = Math.max(20, Math.ceil(size * 1.15), values ? valueH + 5 : 0)
  const pin = Math.ceil(pitch / 2)
  // Labels under a "?" or a rectangular gate's sign need two lines of room.
  const half = Math.max(pin + 10, s.labels === 'none' ? 0 : Math.ceil(20 * k))
  const topped = s.labels !== 'none' && s.symbols === 'curved'
  const layout = layoutFor(circuit, { pin, half, label: pin, notUp: topped ? Math.max(half, Math.ceil(20 + gateSize)) : half })
  const { columns, gaps } = layout

  // ---- Gate names, numbered down each column from the left
  const number = new Map<number, number>()
  for (const slot of columns.flat()) if (slot.node >= 0 && nodes[slot.node].kind === 'gate') number.set(slot.node, number.size + 1)
  const gateLabel = (i: number, hidden: boolean) =>
    s.labels === 'numbers' ? { text: 'G', sub: String(number.get(i)) } : s.labels === 'names' && !hidden ? { text: nodes[i].gate!.toUpperCase(), sub: '' } : null

  /** The room a gate's symbol takes across, hidden or not, so a click never moves anything. */
  const symbolWidth = (i: number) => {
    const kind = nodes[i].gate!
    const label = gateLabel(i, false)
    const words = label ? labelWidth(label, gateSize) : 0
    const body =
      s.symbols === 'rect' ? Math.max(42, words + 12)
      : kind === 'not' ? 26
      : kind === 'and' || kind === 'nand' ? Math.max(46, half + 8, words + 18)
      : Math.max(50, half * 2.3, words + 28)
    return { body, before: s.symbols === 'curved' && exclusive(kind) ? 7 : 0, after: inverts(kind) ? BUBBLE * 2 : 0 }
  }
  const HIDDEN = Math.max(44, 30 * k)

  // ---- Columns across the page
  const valueRoom = values ? valueW + 12 : 0
  const labelSpace = (i: number) => labelWidth(splitName(nodes[i].name), size)
  const widths = columns.map((col, c) => {
    const across = col.map((slot) => {
      if (slot.node < 0) return 0
      const n = nodes[slot.node]
      if (n.kind !== 'gate') return labelSpace(slot.node) + 7
      const w = symbolWidth(slot.node)
      return Math.max(HIDDEN, w.before + w.body + w.after)
    })
    return Math.ceil(Math.max(0, ...across)) + (c < columns.length - 1 && col.some((slot) => slot.node >= 0 && nodes[slot.node].kind !== 'const') ? valueRoom : 0)
  })
  const boxed = s.show === 'boxed'
  const left: number[] = []
  let x = 0
  const laneX = gaps.map((g, c) => {
    left[c] = x
    x += widths[c]
    const room = Math.max(30, 2 * MARGIN + (g.lanes - 1) * LANE)
    const lead = boxed && c === 0 ? 16 : 0
    const tail = boxed && c === gaps.length - 1 ? 16 : 0
    const first = x + lead + (room - (g.lanes - 1) * LANE) / 2
    x += lead + room + tail
    return (lane: number) => r2(first + lane * LANE)
  })
  left[columns.length - 1] = x
  const width = x + widths.at(-1)!

  const top = boxed ? 16 : 0
  const height = Math.max(...columns.flat().map((slot) => slot.y + slot.down)) + top * 2

  // ---- Gates and labels
  const gates: Gate[] = []
  const segments: Segment[] = []
  const boxes: ValueBox[] = []
  const labels: Label[] = []
  /** Where a wire reaches each of a slot's input pins, and where the one leaving it starts. */
  const enter = new Map<string, number>()
  const leave = new Map<string, number>()
  const wireName = (i: number): string => {
    const named = nodes.find((n) => n.kind === 'output' && n.ins[0] === i)
    return nodes[i].kind !== 'gate' ? plain(nodes[i].name) : named ? plain(named.name) : `the ${nodes[i].gate!.toUpperCase()} gate`
  }
  columns.forEach((col, c) => {
    for (const slot of col) {
      const at = `${c} ${slot.wire}`
      const y = slot.y + top
      enter.set(at, left[c])
      leave.set(at, left[c])
      if (slot.node < 0) {
        // A wire passing through runs level across the column.
        const right = left[c] + widths[c]
        segments.push({ wire: slot.wire, x1: left[c], y1: y, x2: right, y2: y })
        leave.set(at, right)
        continue
      }
      const n = nodes[slot.node]
      const room = widths[c] - (c < columns.length - 1 && widths[c] > valueRoom ? valueRoom : 0)
      if (n.kind === 'output') {
        labels.push({ ...splitName(n.name), x: left[c] + 7, y, size, anchor: 'start' })
        continue
      }
      if (n.kind !== 'gate') {
        const right = n.kind === 'const' ? left[c] + widths[c] : left[c] + room
        labels.push({ ...splitName(n.name), x: r2(right - 7), y, size, anchor: 'end' })
        leave.set(at, values && n.kind === 'input' ? right + 6 : right)
      } else {
        const kind = n.gate!
        const hidden = s.blank.includes(n.key)
        const w = symbolWidth(slot.node)
        const wide = hidden ? HIDDEN : w.before + w.body + w.after
        const gx = r2(left[c] + (room - wide) / 2)
        const bx = gx + (hidden ? 0 : w.before)
        const label = gateLabel(slot.node, hidden)
        const g: Gate = {
          key: n.key, kind, hidden, box: { x: gx, y: r2(y - half), w: r2(wide), h: half * 2 }, shapes: [], lines: [], bubble: null, labels: [],
          name: `${kind.toUpperCase()} gate with ${n.ins.length === 1 ? 'input' : 'inputs'} ${list(n.ins.map(wireName))}`,
        }
        const put = (l: { text: string; sub: string }, lx: number, ly: number, ls: number) => g.labels.push({ ...l, x: r2(lx), y: r2(ly), size: ls, anchor: 'middle' })
        let mouth = bx
        if (hidden || s.symbols === 'rect') {
          const bw = hidden ? wide : w.body
          g.shapes.push(`M${bx},${y - half}h${r2(bw)}v${half * 2}h${r2(-bw)}Z`)
          put({ text: hidden ? '?' : IEC[kind], sub: '' }, bx + bw / 2, label ? y - gateSize * 0.62 : y, (hidden ? 18 : 15) * k)
          if (label) put(label, bx + bw / 2, y + gateSize * 0.75, gateSize)
        } else if (kind === 'not') {
          g.box = { ...g.box, y: y - 14, h: 28 }
          g.shapes.push(`M${bx},${y - 14}L${bx + 26},${y}L${bx},${y + 14}Z`)
          if (label) put(label, bx + w.body / 2 + 2, y - 17 - gateSize * 0.45, gateSize)
        } else if (kind === 'and' || kind === 'nand') {
          g.shapes.push(`M${bx},${y - half}H${r2(bx + w.body - half)}a${half},${half} 0 0 1 0,${half * 2}H${bx}Z`)
          if (label) put(label, bx + w.body / 2 - 1, y, gateSize)
        } else {
          const [right, side] = [r2(bx + w.body), r2(bx + w.body * 0.64)]
          g.shapes.push(`M${bx},${y - half}Q${side},${y - half} ${right},${y}Q${side},${y + half} ${bx},${y + half}Q${bx + 13},${y} ${bx},${y - half}Z`)
          if (exclusive(kind)) g.lines.push(`M${gx},${y - half}Q${gx + 13},${y} ${gx},${y + half}`)
          // The back curves in, so a wire has to reach past the corners to touch it.
          const t = (half - pin) / (2 * half)
          mouth = gx + 26 * t * (1 - t)
          if (label) put(label, bx + w.body / 2 + 1, y, gateSize)
        }
        if (!hidden && inverts(kind)) g.bubble = { x: r2(bx + w.body + BUBBLE), y, r: BUBBLE }
        gates.push(g)
        enter.set(at, r2(mouth))
        leave.set(at, r2(gx + wide))
      }
      if (values && n.kind !== 'const') {
        const key = n.kind === 'input' ? n.key : n.key.replace('g', 'w')
        const blank = s.blank.includes(key)
        const vx = left[c] + room + 6 - (n.kind === 'input' ? 4 : 0)
        boxes.push({
          key, x: r2(vx), y: r2(y - valueH / 2), w: valueW, h: valueH, text: blank ? '' : n.value ? '1' : '0', blank, size: valueSize,
          name: `Value on ${n.kind === 'gate' ? 'the wire from ' : 'input '}${wireName(slot.node)}: ${n.value ? 1 : 0}`,
        })
      }
    }
  })

  // ---- Wires, and a dot wherever one goes three ways
  const dots: Figure['dots'] = []
  gaps.forEach((g, c) => {
    for (const run of g.runs) {
      const from = run.from + top
      const begin = leave.get(`${c} ${run.wire}`)!
      const exits = columns[c + 1].flatMap((slot) => slot.ins.flatMap((w, j) => (w === run.wire ? [{ y: slot.y + slot.offsets[j] + top, x: enter.get(`${c + 1} ${slot.wire}`)! }] : [])))
      const level = (x1: number, x2: number, y: number) => { if (x2 > x1) segments.push({ wire: run.wire, x1, y1: y, x2, y2: y }) }
      if (run.lane < 0) {
        level(begin, exits[0].x, from)
        continue
      }
      const at = laneX[c](run.lane)
      level(begin, at, from)
      for (const e of exits) level(at, e.x, e.y)
      const ys = [...new Set([from, ...exits.map((e) => e.y)])].sort((a, b) => a - b)
      segments.push({ wire: run.wire, x1: at, y1: ys[0], x2: at, y2: ys.at(-1)! })
      ys.forEach((y, i) => {
        const ways = +(i > 0) + +(i < ys.length - 1) + +(y === from) + +exits.some((e) => e.y === y)
        if (ways > 2) dots.push({ x: at, y, wire: run.wire })
      })
    }
  })

  // Level stretches that follow on from each other are one line.
  const joined: Segment[] = []
  for (const seg of segments.sort((a, b) => a.x1 - b.x1)) {
    const before = seg.y1 === seg.y2 ? joined.find((j) => j.wire === seg.wire && j.y1 === j.y2 && j.y1 === seg.y1 && Math.abs(j.x2 - seg.x1) < 0.02) : undefined
    if (before) before.x2 = seg.x2
    else joined.push(seg)
  }

  const frame = boxed ? { x: widths[0] + 14, y: 1, w: left.at(-1)! - 14 - widths[0] - 14, h: height - 2 } : null
  const count = gates.length
  return {
    ...base, none: false, width: Math.ceil(width), height: Math.ceil(height), frame, segments: joined, dots, gates, values: boxes, labels, clash: layout.clash,
    label: `Logic circuit with ${count} ${count === 1 ? 'gate' : 'gates'}, ${ends}`,
  }
}

function emptyBox(base: Figure, { inputs, outputs }: Circuit, size: number, label: string): Figure {
  const names = (side: string[]) => side.map(splitName)
  const wide = (side: string[]) => Math.ceil(Math.max(0, ...names(side).map((n) => labelWidth(n, size)))) + 12
  const row = Math.max(50, size * 2.2)
  const h = Math.max(166, row * Math.max(inputs.length, outputs.length) + 16)
  const w = 286
  const x = inputs.length ? wide(inputs) : 4
  const place = (count: number, i: number) => r2(h / 2 + (i - (count - 1) / 2) * row)
  return {
    ...base, none: false, width: x + w + wide(outputs), height: h + 2, frame: { x, y: 1, w, h }, label,
    dots: [...inputs.map((_, i) => ({ x, y: place(inputs.length, i) + 1, wire: i })), ...outputs.map((_, i) => ({ x: x + w, y: place(outputs.length, i) + 1, wire: 9 + i }))],
    labels: [
      ...names(inputs).map((n, i): Label => ({ ...n, x: x - 11, y: place(inputs.length, i) + 1, size, anchor: 'end' })),
      ...names(outputs).map((n, i): Label => ({ ...n, x: x + w + 11, y: place(outputs.length, i) + 1, size, anchor: 'start' })),
    ],
  }
}
