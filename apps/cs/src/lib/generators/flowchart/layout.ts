// Lays a program out as a flowchart, one block inside another. A block's own
// drawing starts at (0, 0), where its line comes in, and goes on from
// (0, height), so blocks stack down one center line. The lanes:
//
// - An if puts one answer to the left and the other to the right, or its only
//   branch beside the line going straight down. The branches come back to the
//   center line under both.
// - A loop goes back up on its right, outside everything in it, and joins the
//   line above its first box.
// - Leaving a loop part of the way down goes left, to a lane down the loop's
//   left side that comes back to the center line under the loop. So a branch
//   with a way out goes on the left. When both branches have one, the right
//   one's has to cross the left branch once, drawn as a small hop.
// - A stop part of the way through gets an End of its own, where it is.

import { textWidth } from '$lib/shared/text'
import { idOf, type Shape, type Step } from './program'

export interface Point { x: number; y: number }

export interface Box {
  key: string
  shape: Shape | 'decision' | 'terminal'
  /** its center */
  x: number
  y: number
  w: number
  h: number
  lines: string[]
}

export interface Line {
  points: Point[]
  /** an arrowhead at the end */
  head: boolean
  /** where it hops over another line */
  hops: Point[]
}

export interface Label {
  key: string
  text: string
  /** the left end of its baseline */
  x: number
  y: number
  w: number
}

interface Parts { boxes: Box[]; lines: Line[]; labels: Label[] }

interface Block extends Parts {
  /** how far it reaches either side of the center line */
  left: number
  right: number
  height: number
  /** the length of arrow it needs before and after it */
  before: number
  after: number
  /** its line comes in at a box, so gets an arrowhead */
  box: boolean
  /** the next step is reached from its foot */
  falls: boolean
  /** lines on their way out of the loop around this block, each free to go on to the left */
  exits: Line[]
}

export const BASE_SIZE = 14
const LINE_HEIGHT = 1.22
/** The least room between a line and anything beside it. */
const GAP = 20
/** How much room a decision's text leaves inside it: 1 would touch the edge. */
const SNUG = 0.9

/** Text over as many lines as it needs, words longer than a line broken up. */
export function wrap(text: string, max: number, size: number): string[] {
  const out: string[] = []
  let now = ''
  for (let word of text.split(' ')) {
    const longer = now ? `${now} ${word}` : word
    if (textWidth(longer, size) <= max) { now = longer; continue }
    if (now) out.push(now)
    while (textWidth(word, size) > max) {
      let n = 1
      while (textWidth(word.slice(0, n + 1), size) <= max) n++
      out.push(word.slice(0, n))
      word = word.slice(n)
    }
    now = word
  }
  if (now || !out.length) out.push(now)
  return out
}

/** How far a parallelogram's top is slid along from its foot. */
export const slantOf = (box: { h: number }) => Math.min(16, box.h * 0.4)

export interface Look {
  /** how much text is scaled */
  scale: number
  words: { yes: string; no: string }
}

export function layoutProgram(steps: Step[], ends: boolean, look: Look): Parts & { left: number; right: number; height: number } {
  const size = BASE_SIZE * look.scale
  const lineHeight = size * LINE_HEIGHT
  const wordWidth = Math.max(textWidth(look.words.yes, size), textWidth(look.words.no, size))
  /** the plain arrow, and the one with a word beside it */
  const ARROW = 14 + 9 * look.scale
  const LABELED = 14 + 17 * look.scale
  const at = (x: number, y: number): Point => ({ x, y })
  const line = (points: Point[], head = false): Line => ({ points, head, hops: [] })
  const parts = (): Parts => ({ boxes: [], lines: [], labels: [] })

  /** Puts a block's drawing into another, moved over. Lines on their way out move with it, but stay with the block. */
  function place(into: Parts, block: Block, dx: number, dy: number) {
    const move = (p: Point) => { p.x += dx; p.y += dy }
    block.boxes.forEach(move)
    block.labels.forEach(move)
    for (const l of [...block.lines, ...block.exits]) { l.points.forEach(move); l.hops.forEach(move) }
    into.boxes.push(...block.boxes)
    into.labels.push(...block.labels)
    into.lines.push(...block.lines)
  }

  /** Gathers lines going left into one lane down to `foot`, returned still open there. */
  function gather(into: Parts, exits: Line[], x: number, foot: number): Line {
    const [first, ...others] = [...exits].sort((a, b) => a.points.at(-1)!.y - b.points.at(-1)!.y)
    for (const l of others) { l.points.push(at(x, l.points.at(-1)!.y)); l.head = true; into.lines.push(l) }
    first.points.push(at(x, first.points.at(-1)!.y), at(x, foot))
    return first
  }

  function boxFor(key: string, shape: Box['shape'], text: string): Box {
    const box = (w: number, h: number, lines: string[]): Box => ({ key, shape, x: 0, y: h / 2, w, h, lines })
    if (shape === 'decision') {
      // The roundest diamond that holds the text, trying it over 1 to 4 lines or so.
      let best: Box | null = null
      for (const max of [70, 95, 120, 150, 180]) {
        const lines = wrap(text, max * look.scale, size)
        const half = Math.max(33, 16 + 14 * look.scale) + (lines.length - 1) * lineHeight * 0.75
        const reach = Math.max(...lines.map((t, i) => {
          const y = Math.abs(i - (lines.length - 1) / 2) * lineHeight + size * 0.45
          return textWidth(t, size) / 2 / (SNUG - y / half)
        }))
        const b = box(2 * Math.max(65, reach), 2 * half, lines)
        if (!best || b.w * b.h < best.w * best.h - 1) best = b
      }
      return best!
    }
    const lines = wrap(text, 150 * look.scale, size)
    if (shape === 'terminal') return box(Math.max(84, Math.max(...lines.map((t) => textWidth(t, size))) + 44), 30 * Math.max(1, look.scale) + (lines.length - 1) * lineHeight, lines)
    const h = Math.max(38, lines.length * lineHeight + 16)
    const sides = shape === 'io' ? 2 * slantOf({ h }) + 12 : shape === 'call' ? 40 : 24
    return box(Math.max(shape === 'io' ? 132 : 124, Math.max(...lines.map((t) => textWidth(t, size))) + sides), h, lines)
  }

  const boxBlock = (box: Box): Block => ({
    boxes: [box], lines: [], labels: [], left: box.w / 2, right: box.w / 2, height: box.h, before: ARROW, after: ARROW, box: true, falls: true, exits: [],
  })

  /** The word on a decision's arrow, beside its left or right corner or under it. */
  function answer(step: Step, which: 'yes' | 'no', box: Box, side: 'left' | 'right' | 'under'): Label {
    const text = look.words[which]
    const w = textWidth(text, size)
    const x = side === 'under' ? 8 : side === 'right' ? box.w / 2 + 7 : -box.w / 2 - 7 - w
    return { key: `${which[0]}${idOf(step)}`, text, w, x, y: side === 'under' ? box.h + 5 + size * 0.75 : box.y - 7 }
  }
  /** How far out from a decision's corner its word needs before the line turns. */
  const REACH = wordWidth + 16
  const other = (which: 'yes' | 'no') => (which === 'yes' ? 'no' : 'yes')

  /** A break: its line turns left, out of the loop. */
  const turnOff = (): Block => ({
    ...parts(), left: 0, right: 0, height: 0, before: ARROW, after: ARROW, box: false, falls: false, exits: [line([at(0, 0)])],
  })

  function stack(steps: Step[]): Block {
    const out: Block = { ...parts(), left: 0, right: 0, height: 0, before: 0, after: 0, box: false, falls: true, exits: [] }
    steps.forEach((step, i) => {
      const block = step.kind === 'box' ? boxBlock(boxFor(`b${idOf(step)}`, step.shape, step.text))
        : step.kind === 'if' ? branch(step)
        : step.kind === 'loop' ? loop(step)
        : step.kind === 'stop' ? { ...boxBlock(boxFor(`b${idOf(step)}`, 'terminal', step.text)), falls: false }
        : step.kind === 'break' ? turnOff()
        : leave(step)
      if (i === 0) { out.before = block.before; out.box = block.box }
      else {
        const gap = Math.max(out.after, block.before)
        out.lines.push(line([at(0, out.height), at(0, out.height + gap)], block.box))
        out.height += gap
      }
      place(out, block, 0, out.height)
      out.exits.push(...block.exits)
      out.left = Math.max(out.left, block.left)
      out.right = Math.max(out.right, block.right)
      out.height += block.height
      out.after = block.after
      out.falls = block.falls
    })
    return out
  }

  /** A way out part of the way down a loop: out to the left, or on down. */
  function leave(step: Step & { kind: 'exit' }): Block {
    const box = boxFor(`b${idOf(step)}`, 'decision', step.text)
    const block = boxBlock(box)
    block.labels.push(answer(step, step.leaveOn, box, 'left'), answer(step, other(step.leaveOn), box, 'under'))
    block.exits.push(line([at(-box.w / 2, box.y)]))
    return { ...block, left: box.w / 2 + REACH, after: LABELED }
  }

  function branch(step: Step & { kind: 'if' }): Block {
    const box = boxFor(`b${idOf(step)}`, 'decision', step.text)
    const out = boxBlock(box)
    const sides = { yes: stack(step.yes), no: stack(step.no) }
    const top = box.h + 18
    const corner = box.w / 2

    if (!step.yes.length !== !step.no.length) {
      // One branch, beside the line going straight down.
      const which = step.yes.length ? 'yes' : 'no'
      const block = sides[which]
      const dir = block.exits.length ? -1 : 1
      const inner = dir > 0 ? block.left : block.right
      const x = dir * Math.max(corner + REACH, inner + wordWidth + 8 + GAP)
      out.labels.push(answer(step, which, box, dir > 0 ? 'right' : 'left'), answer(step, other(which), box, 'under'))
      out.lines.push(line([at(dir * corner, box.y), at(x, box.y), at(x, top)], block.box))
      place(out, block, x, top)
      out.exits = block.exits
      const foot = top + block.height + (block.falls ? block.after : 0)
      if (block.falls) out.lines.push(line([at(x, top + block.height), at(x, foot), at(0, foot)]))
      out.lines.push(line([at(0, box.h), at(0, foot)]))
      out.left = Math.max(corner, wordWidth, dir < 0 ? block.left - x : 0)
      out.right = Math.max(corner, wordWidth + 8, dir > 0 ? block.right + x : 0)
      return { ...out, height: foot, after: ARROW }
    }

    // Two branches. The one with a way out of the loop goes on the left, or Yes when both or neither have one.
    const swap = sides.no.exits.length > 0 && !sides.yes.exits.length
    const [l, r] = swap ? (['no', 'yes'] as const) : (['yes', 'no'] as const)
    const [a, b] = [sides[l], sides[r]]
    const crossed = b.exits.length > 0
    const xa = -Math.max(corner + REACH, a.right + GAP / 2)
    const xb = Math.max(corner + REACH, b.left + GAP / 2 + (crossed ? GAP : 0))
    out.labels.push(answer(step, l, box, 'left'), answer(step, r, box, 'right'))
    out.lines.push(line([at(-corner, box.y), at(xa, box.y), at(xa, top)], a.box), line([at(corner, box.y), at(xb, box.y), at(xb, top)], b.box))
    place(out, a, xa, top)
    place(out, b, xb, top)
    out.exits = a.exits

    const [footA, footB] = [top + a.height, top + b.height]
    let foot = Math.max(a.falls ? footA + a.after : footA, b.falls ? footB + b.after : footB)
    if (crossed) {
      const y = Math.max(footA + a.after, footB + 12)
      const lane = gather(out, b.exits, xb - b.left - GAP, y)
      if (a.falls) lane.hops.push(at(xa, y))
      out.exits = [...out.exits, lane]
      foot = Math.max(foot, y + 16)
    }
    if (a.falls) out.lines.push(line([at(xa, footA), at(xa, foot), at(0, foot)]))
    if (b.falls) out.lines.push(line([at(xb, footB), at(xb, foot), at(0, foot)]))
    return { ...out, left: a.left - xa, right: b.right + xb, height: foot, after: ARROW, falls: a.falls || b.falls }
  }

  function loop(step: Step & { kind: 'loop' }): Block {
    const out: Block = { ...parts(), left: 0, right: 0, height: 0, before: 14, after: ARROW, box: false, falls: true, exits: [] }
    const body = step.body
    const last = body.at(-1)!
    const nearLast = body.at(-2)
    // How the last decision that leaves the loop is drawn: at the bottom, or with the one box after it beside it.
    const form = last.kind === 'exit' ? 'bottom' : nearLast?.kind === 'exit' && last.kind === 'box' ? 'beside' : 'lane'
    const exit = (form === 'bottom' ? last : nearLast) as Step & { kind: 'exit' }
    const main = stack(form === 'bottom' ? body.slice(0, -1) : form === 'beside' ? body.slice(0, -2) : body)

    /** Joins the loop's line back to the center, above its first box. */
    const back = (...points: Point[]) => out.lines.push(line([...points, at(0, 0)], true))

    if (form === 'lane') {
      const top = main.box ? ARROW : 14
      out.lines.push(line([at(0, 0), at(0, top)], main.box))
      place(out, main, 0, top)
      Object.assign(out, { left: main.left, right: main.right, height: top + main.height })
      if (main.falls) {
        const x = main.right + GAP
        const y = out.height + main.after
        back(at(0, out.height), at(0, y), at(x, y), at(x, 0))
        out.right = x
        out.height = y
      }
      out.falls = main.exits.length > 0
      if (out.falls) {
        const x = -(main.left + GAP)
        const foot = out.height + 16
        const lane = gather(out, main.exits, x, foot)
        lane.points.push(at(0, foot))
        out.lines.push(lane)
        out.left = -x
        out.height = foot
      }
      return out
    }

    const box = boxFor(`b${idOf(exit)}`, 'decision', exit.text)
    const corner = box.w / 2
    const whole = main.boxes.length ? main : boxBlock(box)
    const top = whole.box ? ARROW : 14
    out.lines.push(line([at(0, 0), at(0, top)], whole.box))
    let y = top
    if (main.boxes.length) {
      place(out, main, 0, top)
      const gap = Math.max(main.after, ARROW)
      out.lines.push(line([at(0, top + main.height), at(0, top + main.height + gap)], true))
      y += main.height + gap
    }
    const decision = boxBlock(box)
    decision.labels.push(answer(exit, exit.leaveOn, box, 'under'), answer(exit, other(exit.leaveOn), box, 'right'))
    place(out, decision, 0, y)
    out.left = Math.max(main.left, corner)
    out.height = y + box.h
    out.after = LABELED
    let foot = out.height

    if (form === 'bottom') {
      const x = Math.max(main.right + GAP, corner + REACH)
      back(at(corner, box.y), at(x, box.y), at(x, 0))
      out.right = x
    } else {
      const side = boxFor(`b${idOf(last)}`, (last as Step & { kind: 'box' }).shape, (last as Step & { kind: 'box' }).text)
      side.y = box.y
      // A box taller than the decision has to clear what's above too.
      const from = Math.max(corner + REACH + 14, side.h > box.h ? main.right + GAP : 0)
      side.x = Math.max(from + side.w / 2, main.right + GAP)
      const slide = side.shape === 'io' ? slantOf(side) / 2 : 0
      out.boxes.push(side)
      out.lines.push(line([at(corner, box.y), at(side.x - side.w / 2 + slide, box.y)], true))
      back(at(side.x, side.y - side.h / 2), at(side.x, 0))
      out.right = side.x + side.w / 2
      foot = Math.max(foot, side.y + side.h / 2)
    }
    if (main.exits.length) {
      // Other ways out come back in under the decision.
      const x = -(out.left + GAP)
      const end = Math.max(out.height + LABELED, foot + 12)
      const lane = gather(out, main.exits, x, end)
      lane.points.push(at(0, end))
      out.lines.push(lane, line([at(0, out.height), at(0, end)]))
      Object.assign(out, { left: -x, height: end, after: ARROW })
    } else out.after = Math.max(LABELED, foot - out.height + 10)
    return out
  }

  const chart: Block = { ...parts(), left: 0, right: 0, height: 0, before: 0, after: 0, box: true, falls: true, exits: [] }
  const start = boxBlock(boxFor('start', 'terminal', 'Start'))
  place(chart, start, 0, 0)
  chart.height = start.height
  const middle = stack(steps)
  if (steps.length) {
    const gap = Math.max(ARROW, middle.before)
    chart.lines.push(line([at(0, chart.height), at(0, chart.height + gap)], middle.box))
    chart.height += gap
    place(chart, middle, 0, chart.height)
    chart.height += middle.height
  }
  if (ends) {
    const end = boxBlock(boxFor('end', 'terminal', 'End'))
    const gap = Math.max(ARROW, middle.after)
    chart.lines.push(line([at(0, chart.height), at(0, chart.height + gap)], true))
    chart.height += gap
    place(chart, end, 0, chart.height)
    chart.height += end.height
  }
  return { ...chart, left: Math.max(start.left, middle.left), right: Math.max(start.right, middle.right) }
}
