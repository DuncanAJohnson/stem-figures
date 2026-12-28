// Checks a drawn flowchart against the layout rules, and its arrows against
// the steps. Shared by the tests.

import { expect } from 'vitest'
import { textWidth } from '$lib/shared/text'
import { buildFigure, type Figure } from './figure'
import { slantOf, type Point } from './layout'
import { idOf, readProgram, type Step } from './program'
import { settings, type Settings } from './settings'

export const make = (more: Partial<Settings>) => buildFigure(settings.tidy({ ...settings.defaults, ...more }))
export const read = (steps: string) => readProgram(steps)

interface Seg { line: number; a: Point; b: Point; level: boolean; x1: number; x2: number; y1: number; y2: number }
const segments = (f: Figure): Seg[] => f.lines.flatMap((l, line) => l.points.slice(1).flatMap((b, i) => {
  const a = l.points[i]
  if (Math.hypot(a.x - b.x, a.y - b.y) < 0.01) return []
  return [{ line, a, b, level: Math.abs(a.y - b.y) < 0.01, x1: Math.min(a.x, b.x), x2: Math.max(a.x, b.x), y1: Math.min(a.y, b.y), y2: Math.max(a.y, b.y) }]
}))
const near = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y) < 0.05
const onSegment = (p: Point, s: Seg) => p.x > s.x1 - 0.05 && p.x < s.x2 + 0.05 && p.y > s.y1 - 0.05 && p.y < s.y2 + 0.05
/** Whether a point is on or inside a box's own outline, or between a call's bars. */
function inBox(p: Point, b: Figure['boxes'][number], slack = 0, bars = false) {
  const [x, y] = [p.x - b.x, p.y - b.y]
  if (b.shape === 'decision') return Math.abs(x) / (b.w / 2) + Math.abs(y) / (b.h / 2) <= 1 + slack
  const slide = b.shape === 'io' ? (-y / b.h) * slantOf(b) : 0
  const half = b.shape === 'io' ? (b.w - slantOf(b)) / 2 : b.shape === 'call' && bars ? b.w / 2 - 9 : b.w / 2
  return Math.abs(x - slide) <= half + slack && Math.abs(y) <= b.h / 2 + slack
}

/** Every layout rule the figure breaks, in words, and how many lines cross. */
export function check(f: Figure) {
  const out: string[] = []
  let crossings = 0
  const segs = segments(f)
  const labels = f.labels.map((l) => ({ what: `label ${l.key}`, x1: l.x, x2: l.x + l.w, y1: l.y - f.size * 0.73, y2: l.y + f.size * 0.05 }))
  const boxes = f.boxes.map((b) => ({ what: `box ${b.key}`, x1: b.x - b.w / 2, x2: b.x + b.w / 2, y1: b.y - b.h / 2, y2: b.y + b.h / 2 }))
  for (const s of segs) {
    if (!s.level && Math.abs(s.a.x - s.b.x) > 0.01) out.push('slanted line')
    // A line may touch a box only with its end, and stays off everything else.
    for (const b of boxes) if (s.x2 > b.x1 + 0.1 && s.x1 < b.x2 - 0.1 && s.y2 > b.y1 + 0.1 && s.y1 < b.y2 - 0.1) {
      const io = f.boxes.find((x) => `box ${x.key}` === b.what)!.shape === 'io'
      const pokes = Math.min(s.x2 - b.x1, b.x2 - s.x1)
      if (!(io && s.level && pokes <= 8.1)) out.push(`line through ${b.what}`)
    }
    for (const l of labels) if (s.x2 > l.x1 - 2 && s.x1 < l.x2 + 2 && s.y2 > l.y1 - 2 && s.y1 < l.y2 + 2) out.push(`line through ${l.what}`)
  }
  segs.forEach((a, i) => segs.slice(i + 1).forEach((b) => {
    if (a.level === b.level) {
      const [gap, overlap] = a.level ? [Math.abs(a.a.y - b.a.y), Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)] : [Math.abs(a.a.x - b.a.x), Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1)]
      if (gap < 9 && overlap > 0.1) out.push(`lines ${a.line} and ${b.line} share a stretch`)
      return
    }
    const [h, v] = a.level ? [a, b] : [b, a]
    const p = { x: v.a.x, y: h.a.y }
    if (!onSegment(p, h) || !onSegment(p, v)) return
    const inside = [h, v].map((s) => !near(p, s.a) && !near(p, s.b))
    if (inside[0] && inside[1]) {
      crossings++
      if (!f.lines[h.line].hops.some((x) => near(x, p))) out.push('a crossing without its hop')
    } else if (a.line !== b.line) {
      // Where one line meets another, one of them ends or starts there.
      const ends = [f.lines[a.line], f.lines[b.line]].some((l) => near(l.points[0], p) || near(l.points.at(-1)!, p))
      if (!ends) out.push(`lines ${a.line} and ${b.line} touch at a corner`)
    }
  }))
  const all = [...boxes, ...labels]
  all.forEach((a, i) => {
    if (a.x1 < -0.5 || a.y1 < -0.5 || a.x2 > f.width + 0.5 || a.y2 > f.height + 0.5) out.push(`${a.what} cut off`)
    for (const b of all.slice(i + 1)) if (a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2) out.push(`${a.what} over ${b.what}`)
  })
  for (const s of segs) if (s.x1 < 0 || s.y1 < 0 || s.x2 > f.width || s.y2 > f.height) out.push('line cut off')
  for (const t of f.texts) {
    const b = f.boxes.find((x) => x.key === t.key)
    if (!b) continue
    const half = textWidth(t.text, f.size) / 2
    for (const x of [t.x - half, t.x + half]) for (const y of [t.y - f.size * 0.72, t.y + f.size * 0.1]) if (!inBox({ x, y }, b, 0, true)) out.push(`text out of ${b.key}`)
  }
  return { faults: out, crossings }
}

/** Follows the drawn lines from every box to the next, reading the words beside them. */
export function drawnFlow(f: Figure): string[] {
  const segs = segments(f)
  const follow = (line: number, seen = new Set<number>()): string => {
    if (seen.has(line)) return 'nowhere'
    seen.add(line)
    const end = f.lines[line].points.at(-1)!
    const box = f.boxes.find((b) => inBox(end, b, 0.02))
    if (box) return f.lines[line].head ? box.key : `${box.key} without an arrowhead`
    const next = f.lines.findIndex((l, i) => i !== line && !near(l.points.at(-1)!, end) && segs.some((s) => s.line === i && onSegment(end, s)))
    return next < 0 ? 'nowhere' : follow(next, seen)
  }
  return f.lines.flatMap((l, i) => {
    const from = f.boxes.find((b) => inBox(l.points[0], b, 0.02))
    if (!from) return []
    // The word nearest the line's start is its own.
    const words = f.labels.filter((x) => x.key.slice(1) === from.key.slice(1))
    const far = (x: Figure['labels'][number]) => Math.hypot(Math.max(x.x - l.points[0].x, 0, l.points[0].x - x.x - x.w), x.y - f.size * 0.35 - l.points[0].y)
    const word = words.sort((a, b) => far(a) - far(b))[0]
    if (word && far(word) > f.size * 1.4) return [`${from.key} has no word by its line`]
    return [`${from.key}${word ? word.key[0] : ''} ${follow(i)}`]
  }).sort()
}

/** The same, worked out from the steps alone. */
function meantFlow(steps: Step[]): string[] {
  const out: string[] = []
  type Exit = string
  const go = (from: Exit[], to: string) => from.forEach((x) => out.push(`${x} ${to}`))
  const first = (list: Step[]): string => (list[0].kind === 'loop' ? first(list[0].body) : `b${idOf(list[0])}`)
  const run = (list: Step[], from: Exit[], leaving: Exit[]): Exit[] => {
    for (const s of list) {
      const me = `b${idOf(s)}`
      if (s.kind === 'break') { leaving.push(...from); return [] }
      if (s.kind === 'loop') {
        const ways: Exit[] = []
        go(run(s.body, from, ways), first(s.body))
        from = ways
        continue
      }
      go(from, me)
      if (s.kind === 'stop') return []
      if (s.kind === 'box') from = [me]
      else if (s.kind === 'exit') { leaving.push(`${me}${s.leaveOn[0]}`); from = [`${me}${s.leaveOn === 'yes' ? 'n' : 'y'}`] }
      else from = [...run(s.yes, [`${me}y`], leaving), ...run(s.no, [`${me}n`], leaving)]
    }
    return from
  }
  go(run(steps, ['start'], []), 'end')
  return out.sort()
}

/** How many lines have to cross: one for each if with a way out of the same loop in both branches. */
function mustCross(steps: Step[]): number {
  const leaves = (list: Step[]): boolean => list.some((s) => s.kind === 'exit' || s.kind === 'break' || (s.kind === 'if' && (leaves(s.yes) || leaves(s.no))))
  return steps.reduce((n, s) => n + (s.kind === 'loop' ? mustCross(s.body) : s.kind === 'if' ? mustCross(s.yes) + mustCross(s.no) + (leaves(s.yes) && leaves(s.no) ? 1 : 0) : 0), 0)
}

export function expectGood(more: Partial<Settings>) {
  const f = make(more)
  const { faults, crossings } = check(f)
  const why = `${more.steps}\n${JSON.stringify({ ...more, steps: '' })}`
  expect(faults, why).toEqual([])
  const { steps } = read(more.steps!)
  expect(crossings, why).toBeLessThanOrEqual(mustCross(steps))
  expect(drawnFlow(f), why).toEqual(meantFlow(steps))
}
