// Everything the Flowcharts figure draws: the laid-out program as paths and
// text, or an empty frame with START and END. Pure layout, so it runs on the
// server too.

import { r2, textWidth } from '$lib/shared/text'
import type { Spot } from '$lib/shared/Spots.svelte'
import { LABEL_SCALE } from '$shared/labelSize'
import { BASE_SIZE, layoutProgram, slantOf, type Box, type Label, type Line, type Point } from './layout'
import { readProgram, type Program } from './program'
import type { Settings } from './settings'

export interface Text { key: string; text: string; x: number; y: number; anchor: 'middle' | 'start' }

export interface Figure {
  width: number
  height: number
  label: string
  size: number
  /** the empty area around START and END, when that's all there is */
  frame: string | null
  boxes: (Box & { d: string })[]
  lines: (Line & { d: string; tip: string | null })[]
  labels: Label[]
  texts: Text[]
  spots: Spot[]
  problems: string[]
  notes: string[]
}

const HEAD = 9
const HOP = 5
const EDGE = 2

/** A box's outline, with a call's side bars. */
function outline(b: Box): string {
  const [x0, x1, y0, y1] = [b.x - b.w / 2, b.x + b.w / 2, b.y - b.h / 2, b.y + b.h / 2].map(r2)
  if (b.shape === 'decision') return `M${r2(b.x)},${y0}L${x1},${r2(b.y)}L${r2(b.x)},${y1}L${x0},${r2(b.y)}Z`
  if (b.shape === 'io') return `M${r2(x0 + slantOf(b))},${y0}H${x1}L${r2(x1 - slantOf(b))},${y1}H${x0}Z`
  if (b.shape === 'terminal') {
    const r = r2(b.h / 2)
    return `M${r2(x0 + r)},${y0}H${r2(x1 - r)}A${r},${r} 0 0 1 ${r2(x1 - r)},${y1}H${r2(x0 + r)}A${r},${r} 0 0 1 ${r2(x0 + r)},${y0}Z`
  }
  const bars = b.shape === 'call' ? `M${r2(x0 + 9)},${y0}V${y1}M${r2(x1 - 9)},${y0}V${y1}` : ''
  return `M${x0},${y0}H${x1}V${y1}H${x0}Z${bars}`
}

function draw(line: Line) {
  const pts = line.points
  const [from, to] = [pts.at(-2)!, pts.at(-1)!]
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const [ux, uy] = [(to.x - from.x) / length, (to.y - from.y) / length]
  const back = (l: number, side = 0) => `${r2(to.x - ux * l - uy * side)},${r2(to.y - uy * l + ux * side)}`
  let d = `M${r2(pts[0].x)},${r2(pts[0].y)}`
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]]
    if (p.y === q.y) {
      const dir = Math.sign(q.x - p.x)
      const hops = line.hops.filter((h) => Math.abs(h.y - p.y) < 0.01 && (h.x - p.x) * dir > 0 && (q.x - h.x) * dir > 0)
      for (const h of hops.sort((a, b) => (a.x - b.x) * dir)) {
        d += `H${r2(h.x - dir * HOP)}A${HOP},${HOP} 0 0 ${dir > 0 ? 1 : 0} ${r2(h.x + dir * HOP)},${r2(h.y)}`
      }
    }
    d += i === pts.length - 1 && line.head ? `L${back(6)}` : `L${r2(q.x)},${r2(q.y)}`
  }
  return { ...line, d, tip: line.head ? `M${r2(to.x)},${r2(to.y)}L${back(HEAD, 3.8)}L${back(HEAD, -3.8)}Z` : null }
}

const written = (b: Box) => b.lines.join(' ')

/** What a box is, for a screen reader. */
const NAMES: Record<Box['shape'], string> = {
  io: 'Input or output', process: 'Process', call: 'Subprogram', decision: 'Decision', terminal: 'Terminal',
}

export function buildFigure(s: Settings, program: Program = readProgram(s.steps)): Figure {
  const scale = LABEL_SCALE[s.labelSize]
  const size = BASE_SIZE * scale
  const { problems, notes } = program
  if (s.show === 'ends') return emptyFrame(size, scale)

  const words = s.words === 'true' ? { yes: 'True', no: 'False' } : { yes: 'Yes', no: 'No' }
  const plan = layoutProgram(program.steps, program.ends, { scale, words })
  const dx = r2(plan.left + EDGE)
  const move = <T extends Point>(p: T): T => ({ ...p, x: p.x + dx, y: p.y + EDGE })
  const boxes = plan.boxes.map(move).map((b) => ({ ...b, d: outline(b) }))
  const lines = plan.lines.map((l) => draw({ ...l, points: l.points.map(move), hops: l.hops.map(move) }))
  const labels = plan.labels.map(move)

  const blank = new Set(s.blank)
  const texts: Text[] = [
    ...boxes.filter((b) => !blank.has(b.key)).flatMap((b) => boxTexts(b, size)),
    ...labels.filter((l) => !blank.has(l.key)).map((l) => ({ key: l.key, text: l.text, x: l.x, y: l.y, anchor: 'start' as const })),
  ]
  const spots: Spot[] = [
    ...boxes.map((b) => {
      const what = b.shape === 'terminal' ? written(b) : `${NAMES[b.shape]}: ${written(b)}`
      return { key: b.key, name: what, x: b.x - b.w / 2, y: b.y - b.h / 2, w: b.w, h: b.h, d: b.d, on: blank.has(b.key) }
    }),
    ...labels.map((l) => {
      const box = boxes.find((b) => b.key === `b${l.key.slice(1)}`)
      return { key: l.key, name: `Arrow label: ${l.text}${box ? `, from ${written(box)}` : ''}`, x: l.x - 3, y: l.y - size * 0.75 - 4, w: l.w + 6, h: size + 5, on: blank.has(l.key) }
    }),
  ]
  const inOrder = [...plan.boxes].sort((a, b) => Number(a.key.slice(1)) - Number(b.key.slice(1))).filter((b) => b.shape !== 'terminal')
  const list = inOrder.map((b) => (blank.has(b.key) ? `blank ${b.shape === 'decision' ? 'decision' : 'box'}` : written(b)))
  const label = `Flowchart from Start${program.ends ? ' to End' : ''}${list.length ? `. Steps: ${list.join('; ')}` : ''}`
  return {
    width: Math.ceil(dx + plan.right + EDGE), height: Math.ceil(plan.height + 2 * EDGE), label, size, frame: null,
    boxes, lines, labels, texts, spots, problems, notes,
  }
}

function boxTexts(b: Box, size: number): Text[] {
  const gap = size * 1.22
  return b.lines.map((text, i) => ({
    key: b.key, text, x: b.x, y: b.y + (i - (b.lines.length - 1) / 2) * gap + size * 0.35, anchor: 'middle' as const,
  }))
}

/** A bordered space with START and its arrow at the top and END at the bottom. */
function emptyFrame(size: number, scale: number): Figure {
  const [width, height] = [480, 460]
  const w = Math.max(90, textWidth('START', size) + 40)
  const h = 30 * Math.max(1, scale)
  const x = 144
  const terminal = (key: string, text: string, y: number): Box => ({ key, shape: 'terminal', x, y, w, h, lines: [text] })
  const boxes = [terminal('start', 'START', 22 + h / 2), terminal('end', 'END', height - 22 - h / 2)].map((b) => ({ ...b, d: outline(b) }))
  const foot = 22 + h
  return {
    width, height, label: 'Empty flowchart space with START and an arrow at the top and END at the bottom', size, frame: `M1,1H${width - 1}V${height - 1}H1Z`,
    boxes, lines: [draw({ points: [{ x, y: foot }, { x, y: foot + 32 }], head: true, hops: [] })], labels: [],
    texts: boxes.flatMap((b) => boxTexts(b, size)), spots: [], problems: [], notes: [],
  }
}
