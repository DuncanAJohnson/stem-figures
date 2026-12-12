// Lays out a unit circle figure for UnitCircle.svelte to draw: the chart, or
// one angle in standard position. Everything is worked out with the origin at
// (0, 0) in SVG's y-down units; the frame grows to hold the labels.
//
// The chart puts each angle's degrees and radians inside the circle along its
// spoke, nearest the rim, and its coordinates and tan outside, so each label
// sits beside its own point. Labels at an angle on an axis go beside the axis
// (above the x-axis, right of the y-axis) rather than on it. When any labels
// would overlap, each other, a spoke or an axis, the circle is drawn larger and
// laid out again, rather than the text shrinking, so a dense chart stays
// legible.

import { LABEL_SCALE } from '$shared/labelSize'
import { SHADES } from '$lib/labeling/options.js'
import { sectorPath } from '$lib/labeling/marks.js'
import { layoutMath, type MathBox } from '$lib/shared/mathSvg.js'
import type { PlacedLabel } from '$lib/shapes/layout.js'
import { add, cross, dot, len, mul, perp, r1, reach, sub, unit, type Vec } from '$lib/shapes/vec.js'
import { degreesText, radiansText, valueMath } from './exact.js'
import { chartAngles, chartValues, labelState, measureMath, readAngle, type ReadAngle } from './read.js'
import { labelKey, type Kind, type Settings } from './settings.js'

export type { PlacedLabel, Vec }

const BASE_FS = 20 // label font size, at medium labels
const PAD = 12
const RAD = Math.PI / 180
export const DOT = 3.5
const HEAD = 12 // an axis arrowhead's length, and
const HEAD_W = 5.5 // half its width
const SQUARE = 11 // right-angle square

/** The chart's smallest circle, how much bigger it gets each time labels clash, and how many times. */
const CHART_R = 150
const GROW = 1.07
const TRIES = 24
/** One angle's circle, or its terminal side with no circle. */
const ANGLE_R = 150

/** A direction on the page for an angle in degrees, counterclockwise from the right. */
export const toward = (deg: number): Vec => [Math.cos(deg * RAD), -Math.sin(deg * RAD)]

type Rect = { l: number; r: number; t: number; b: number }
const rectOf = (box: MathBox, [cx, cy]: Vec, m = 0): Rect => ({
  l: cx - box.w / 2 - m,
  r: cx + box.w / 2 + m,
  t: cy - (box.asc + box.desc) / 2 - m,
  b: cy + (box.asc + box.desc) / 2 + m,
})
const meets = (a: Rect, b: Rect) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b
/** Whether a segment passes through a rectangle (sampled finely enough for a figure). */
function crosses([p, q]: [Vec, Vec], rect: Rect) {
  const steps = Math.max(8, Math.ceil(len(sub(q, p)) / 3))
  for (let i = 0; i <= steps; i++) {
    const [x, y] = add(p, mul(sub(q, p), i / steps))
    if (x > rect.l && x < rect.r && y > rect.t && y < rect.b) return true
  }
  return false
}
const corners = (r: Rect): Vec[] => [[r.l, r.t], [r.r, r.t], [r.r, r.b], [r.l, r.b]]
/** Whether a point is inside the triangle abc (either way round). */
function inTriangle(p: Vec, a: Vec, b: Vec, c: Vec) {
  const [d1, d2, d3] = [cross(sub(b, a), sub(p, a)), cross(sub(c, b), sub(p, b)), cross(sub(a, c), sub(p, c))]
  return (d1 >= 0 && d2 >= 0 && d3 >= 0) || (d1 <= 0 && d2 <= 0 && d3 <= 0)
}
/** How far a rectangle's nearest point is from the origin. */
const nearest = (r: Rect) => Math.hypot(Math.max(r.l, 0, -r.r), Math.max(r.t, 0, -r.b))
const farthest = (r: Rect) => Math.max(...corners(r).map((c) => len(c)))

// ——— Labels as boxes ———

/** Boxes side by side on one baseline. */
export function join(...parts: (MathBox | null)[]): MathBox {
  const out: MathBox = { w: 0, asc: 0, desc: 0, items: [] }
  for (const part of parts) {
    if (!part) continue
    for (const it of part.items) {
      if (it.kind === 'text') out.items.push({ ...it, x: it.x + out.w })
      else if (it.kind === 'line') out.items.push({ ...it, x1: it.x1 + out.w, x2: it.x2 + out.w })
      else out.items.push({ ...it, points: it.points.map(([x, y]) => [x + out.w, y] as [number, number]) })
    }
    out.w += part.w
    out.asc = Math.max(out.asc, part.asc)
    out.desc = Math.max(out.desc, part.desc)
  }
  return out
}
/** Words, upright. */
export const words = (t: string, fs: number) => layoutMath('', fs, { suffix: t })!
/** A blank line for students to write on, with room above it as tall as a fraction when `tall`. */
export function blank(fs: number, w = 2.4, tall = true): MathBox {
  return { w: fs * w, asc: tall ? fs * 1.25 : fs * 0.72, desc: fs * 0.2, items: [{ kind: 'line', x1: 0, y1: 0, x2: fs * w, y2: 0, width: 1.4 }] }
}
/** ( ___ , ___ ): a point's coordinates left for students. */
export const blankPair = (fs: number) => join(words('(', fs), blank(fs, 2.2), words(', ', fs), blank(fs, 2.2), words(')', fs))

const placed = (part: string, box: MathBox, [cx, cy]: Vec, out: Vec = [1, 0]): PlacedLabel => ({
  part, box, cx, cy, x: cx - box.w / 2, y: cy + (box.asc - box.desc) / 2, along: out, across: perp(out), offset: [0, 0],
})

/** A place the teacher can click on the figure, to switch a chart label between written and blank. */
export type Pick = { key: string; d: string; anchor: Vec; name: string }

export type Drawing = {
  frame: { x: number; y: number; w: number; h: number }
  /** the circle, or a quarter of it, as a path */
  circle: string | null
  axes: [Vec, Vec][]
  heads: Vec[][]
  ticks: [Vec, Vec][]
  spokes: [Vec, Vec][]
  /** heavier lines: the terminal side and the reference triangle's sides */
  strong: [Vec, Vec][]
  dashed: [Vec, Vec][]
  shades: { d: string; fill: string }[]
  /** angle marks, as paths */
  arcs: string[]
  squares: Vec[][]
  /** the turn arrow from the initial side to the terminal side, and its arrowhead */
  turn: { points: Vec[]; head: Vec[] } | null
  dots: Vec[]
  labels: PlacedLabel[]
  picks: Pick[]
  /** a sentence for screen readers */
  alt: string
}

const arrowHead = (tip: Vec, d: Vec, head = HEAD, w = HEAD_W): Vec[] => {
  const base = add(tip, mul(d, -head))
  return [add(base, mul(perp(d), w)), tip, add(base, mul(perp(d), -w))]
}

/** The small arc between directions a and b at v (the angle under 180°). */
function arcBetween(v: Vec, a: Vec, b: Vec, r: number) {
  return cross(a, b) > 0 ? sectorPath(v, a, b, r, false, false) : sectorPath(v, b, a, r, false, false)
}

/** The frame round everything drawn and every label. */
function frameOf(points: Vec[], labels: PlacedLabel[]) {
  const all = [...points]
  for (const l of labels) all.push([l.cx - l.box.w / 2, l.y - l.box.asc], [l.cx + l.box.w / 2, l.y + l.box.desc])
  const minX = Math.min(...all.map((p) => p[0])) - PAD
  const minY = Math.min(...all.map((p) => p[1])) - PAD
  const maxX = Math.max(...all.map((p) => p[0])) + PAD
  const maxY = Math.max(...all.map((p) => p[1])) + PAD
  return { x: r1(minX), y: r1(minY), w: r1(maxX - minX), h: r1(maxY - minY) }
}

export function buildUnitCircle(s: Settings): Drawing {
  return s.view === 'angle' ? buildAngle(s) : buildChart(s)
}

// ——— The chart ———

const KIND_NAMES: Record<Kind, string> = { d: 'Degrees', r: 'Radians', c: 'Coordinates', t: 'tan θ' }

/** Each chart label's box, as written or as a blank, for one angle; null when it's hidden. */
function chartLabels(s: Settings, deg: number, fs: number) {
  const v = chartValues(deg)
  const make = (kind: Kind): MathBox | null => {
    const state = labelState(s, kind, deg)
    if (state === 'hide') return null
    const shown = state === 'show'
    if (kind === 'd') return shown ? layoutMath(v.degrees, fs, { suffix: '°' }) : blank(fs, 2.2, false)
    if (kind === 'r') return shown ? layoutMath(v.radians, fs) : blank(fs, 2)
    if (kind === 'c') return shown ? layoutMath(v.coords, fs) : blankPair(fs)
    if (shown && v.tan === null) return join(words('tan ', fs), layoutMath('θ', fs), words(' undefined', fs))
    return join(words('tan ', fs), layoutMath('θ=', fs), shown ? layoutMath(v.tan!, fs) : blank(fs, 2))
  }
  return { inside: (['d', 'r'] as const).map((k) => ({ kind: k, box: make(k) })), outside: (['c', 't'] as const).map((k) => ({ kind: k, box: make(k) })) }
}

/** Whether a chart point has a reference triangle: a special angle off the axes. */
const hasLeg = (deg: number) => deg % 90 !== 0 && (deg % 30 === 0 || deg % 45 === 0)

function buildChart(s: Settings): Drawing {
  const fs = BASE_FS * LABEL_SCALE[s.labelSize]
  const degs = chartAngles(s)
  const boxes = degs.map((deg) => ({ deg, ...chartLabels(s, deg, fs) }))
  const quarter = s.quadrant === 'all' ? null : Number(s.quadrant)

  function layOut(R: number) {
    const labels: { part: string; kind: Kind; deg: number; box: MathBox; at: Vec; rect: Rect }[] = []
    const spokes: [Vec, Vec][] = []
    for (const { deg, inside, outside } of boxes) {
      const u = toward(deg)
      const onAxis = deg % 90 === 0
      // Beside an axis rather than on it: right of the y-axis, one below the
      // other, or either side of the x-axis, the first above it.
      const flat = deg % 180 === 0
      const sideOf = (i: number): Vec => (!flat ? [1, 0] : i === 0 ? [0, -1] : [0, 1])
      const at = (box: MathBox, d: number, i: number): Vec => (onAxis ? add(mul(u, d), mul(sideOf(i), 5 + reach(box, sideOf(i)))) : mul(u, d))
      const mine: Rect[] = []
      /** Each label of a group out from the rim (`way` 1) or in from it (−1), nudged until clear of the rim and the labels before it. */
      const stack = (group: { kind: Kind; box: MathBox | null }[], way: 1 | -1) => {
        const rim = R + 6 * way
        let d = rim
        let i = 0
        for (const { kind, box } of group) {
          if (!box) continue
          if (flat && i === 1) d = rim // the other side of the x-axis, at the rim again
          d += way * reach(box, u)
          const clear = (c: Vec) => {
            const rect = rectOf(box, c, 2)
            const rimOk = onAxis
              ? way < 0 ? Math.abs(dot(c, u)) + reach(box, u) <= R - 6 : Math.abs(dot(c, u)) - reach(box, u) >= R + 4
              : way < 0 ? farthest(rect) <= R - 5 : nearest(rect) >= R + 5
            return rimOk && !mine.some((m) => meets(m, rect))
          }
          for (let n = 0; n < 200 && !clear(at(box, d, i)); n++) d += way
          const c = at(box, d, i)
          const rect = rectOf(box, c, 2)
          mine.push(rect)
          labels.push({ part: labelKey(kind, deg), kind, deg, box, at: c, rect })
          if (way < 0 && !onAxis) innermost = Math.min(innermost, Math.max(0, nearest(rect) - 2))
          d += way * (reach(box, u) + 3)
          i++
        }
      }
      let innermost = R
      stack(inside, -1)
      stack(outside, 1)
      // A reference triangle's hypotenuse is its spoke, so it's drawn even with spokes off.
      if ((s.spokes || (s.triangles && hasLeg(deg))) && !onAxis) spokes.push([[0, 0], mul(u, innermost)])
    }
    return { R, labels, spokes }
  }

  // The axes, through the whole circle or along the two edges of its quadrant.
  const axisDirs: Vec[] = quarter ? [toward((quarter - 1) * 90), toward(quarter * 90)] : [[1, 0], [0, -1], [-1, 0], [0, 1]]
  const clashes = (g: ReturnType<typeof layOut>) => {
    const far = g.R * 1.18 + 20
    const lines: [Vec, Vec][] = [...axisDirs.map((a) => [[0, 0], mul(a, far)] as [Vec, Vec]), ...g.spokes]
    for (let i = 0; i < g.labels.length; i++) {
      const a = g.labels[i]
      for (let j = i + 1; j < g.labels.length; j++) if (meets(a.rect, g.labels[j].rect)) return true
      // A label at an angle on an axis sits beside it, so only labels elsewhere are kept off the axes; none crosses another's spoke.
      if (a.deg % 90 !== 0 && lines.some((l) => crosses(l, rectOf(a.box, a.at, 1)))) return true
    }
    return false
  }
  let g = layOut(CHART_R)
  for (let i = 0; i < TRIES && clashes(g); i++) g = layOut(g.R * GROW)
  const R = g.R

  const labels: PlacedLabel[] = g.labels.map((l) => placed(l.part, l.box, l.at, toward(l.deg)))
  const dots = degs.map((deg) => mul(toward(deg), R))

  // Each axis runs past the circle and its labels beside the axis, to an arrowhead, with its name past the tip.
  const axes: [Vec, Vec][] = []
  const heads: Vec[][] = []
  const fixed: Rect[] = g.labels.map((l) => l.rect)
  for (const a of axisDirs) {
    const beside = g.labels.filter((l) => l.deg % 90 === 0 && dot(toward(l.deg), a) > 0.5)
    let tip = Math.max(R + 34, ...beside.map((l) => dot(l.at, a) + reach(l.box, a) + 14))
    const horizontal = Math.abs(a[1]) < 1e-9
    // Named at the tip: the positive end of each axis, or either end in one quadrant.
    if (s.axisLabels && (quarter || a[0] > 0.5 || a[1] < -0.5)) {
      const name = layoutMath(horizontal ? 'x' : 'y', fs)!
      const at = () => mul(a, tip + 6 + reach(name, a))
      for (let n = 0; n < 60 && fixed.some((r) => meets(r, rectOf(name, at(), 2))); n++) tip += 4
      labels.push(placed(horizontal ? 'axis:x' : 'axis:y', name, at(), a))
    }
    axes.push([[0, 0], mul(a, tip)])
    heads.push(arrowHead(mul(a, tip), a))
  }
  // All four quadrants: one line through the origin each way, not two from it.
  const lines = quarter ? axes : [[axes[2][1], axes[0][1]], [axes[1][1], axes[3][1]]] as [Vec, Vec][]

  // The circle, or the quarter of it in its quadrant.
  const circle = quarter
    ? (() => {
        const [a, b] = [mul(toward((quarter - 1) * 90), R), mul(toward(quarter * 90), R)]
        return `M${r1(a[0])},${r1(a[1])} A${r1(R)},${r1(R)} 0 0 0 ${r1(b[0])},${r1(b[1])}`
      })()
    : `M${r1(R)},0 A${r1(R)},${r1(R)} 0 1 0 ${r1(-R)},0 A${r1(R)},${r1(R)} 0 1 0 ${r1(R)},0`

  // Each special point's leg down (or up) to the x-axis, with its right angle.
  const dashed: [Vec, Vec][] = []
  const squares: Vec[][] = []
  if (s.triangles) {
    for (const deg of degs.filter(hasLeg)) {
      const p = mul(toward(deg), R)
      const foot: Vec = [p[0], 0]
      // The leg breaks off round any label it passes through.
      const gaps = g.labels
        .map((l) => l.rect)
        .filter((r) => r.l < p[0] && p[0] < r.r)
        .map((r) => [Math.max(r.t, Math.min(p[1], 0)), Math.min(r.b, Math.max(p[1], 0))])
        .filter(([t, b]) => t < b)
        .sort((x, y) => x[0] - y[0])
      let y = Math.min(p[1], 0)
      const bottom = Math.max(p[1], 0)
      for (const [t, b] of gaps) {
        if (t > y + 2) dashed.push([[p[0], y], [p[0], t]])
        y = Math.max(y, b)
      }
      if (bottom > y + 2) dashed.push([[p[0], y], [p[0], bottom]])
      const toO = unit(sub([0, 0], foot))
      const toP = unit(sub(p, foot))
      squares.push([add(foot, mul(toO, SQUARE)), add(foot, add(mul(toO, SQUARE), mul(toP, SQUARE))), add(foot, mul(toP, SQUARE))])
    }
  }

  // Every label of a kind that's shown or blank can be clicked to switch it.
  const picks: Pick[] = g.labels.map((l) => {
    const r = rectOf(l.box, l.at, 3)
    const state = labelState(s, l.kind, l.deg)
    return {
      key: l.part,
      d: `M${r1(r.l)} ${r1(r.t)}H${r1(r.r)}V${r1(r.b)}H${r1(r.l)}Z`,
      anchor: l.at,
      name: `${KIND_NAMES[l.kind]} at ${degreesText(l.deg)}: ${state === 'blank' ? 'blank, click to write it' : 'click to make it a blank'}`,
    }
  })

  const points: Vec[] = [...lines.flat(), ...heads.flat(), ...dots]
  const shownKinds = (['degrees', 'radians', 'coords', 'tan'] as const).filter((k) => s[k] !== 'hide')
  const alt = `A unit circle${quarter ? `, quadrant ${['I', 'II', 'III', 'IV'][quarter - 1]} only,` : ''} with points at ${degs.map(degreesText).join(', ')}${
    shownKinds.length ? `, labeled with ${shownKinds.map((k) => (k === 'coords' ? 'coordinates' : k === 'tan' ? 'tan θ' : k)).join(', ')}` : ''
  }`
  return {
    frame: frameOf(points, labels),
    circle,
    axes: lines,
    heads,
    ticks: [],
    spokes: g.spokes,
    strong: [],
    dashed,
    shades: [],
    arcs: [],
    squares,
    turn: null,
    dots,
    labels,
    picks,
    alt,
  }
}

// ——— One angle ———

function buildAngle(s: Settings): Drawing {
  const fs = BASE_FS * LABEL_SCALE[s.labelSize]
  const a: ReadAngle = readAngle(s)
  const R = ANGLE_R
  const k = R / a.r // page units per unit of the figure
  const E = R * 1.32 // how far the axes run
  const O: Vec = [0, 0]
  const labels: PlacedLabel[] = []
  const rects: Rect[] = []
  const lines: [Vec, Vec][] = []
  const fits = (box: MathBox, c: Vec) => {
    const rect = rectOf(box, c, 2)
    const onCircle = s.circle && nearest(rect) < R + 1 && farthest(rect) > R - 1
    return !onCircle && !rects.some((r) => meets(r, rect)) && !lines.some((l) => crosses(l, rectOf(box, c, 1)))
  }
  const put = (part: string, box: MathBox | null, c: Vec, out: Vec = [1, 0]) => {
    if (!box) return
    labels.push(placed(part, box, c, out))
    rects.push(rectOf(box, c, 2))
  }
  /** Placed near `from`, out along `dir` turned by each of `turns` degrees in turn (the first that's clear wins), farther out if none is. */
  const putNear = (part: string, box: MathBox | null, from: Vec, dir: Vec, gap: number, turns: number[]) => {
    if (!box) return
    const turned = (deg: number): Vec => {
      const [c, n] = [Math.cos(deg * RAD), Math.sin(deg * RAD)]
      return [dir[0] * c - dir[1] * n, dir[0] * n + dir[1] * c]
    }
    // Of the places that are clear, the one whose edge comes nearest `from` (the first of them, on a tie).
    const gapTo = (c: Vec) => {
      const r = rectOf(box, c)
      return Math.hypot(Math.max(r.l - from[0], 0, from[0] - r.r), Math.max(r.t - from[1], 0, from[1] - r.b))
    }
    for (let extra = 0; extra <= 90; extra += 3) {
      const clear = turns.map((t) => turned(t)).map((d) => ({ d, c: add(from, mul(d, gap + reach(box, d) + extra)) })).filter(({ c }) => fits(box, c))
      if (clear.length) {
        const best = clear.reduce((a, b) => (gapTo(b.c) < gapTo(a.c) - 0.5 ? b : a))
        return put(part, box, best.c, best.d)
      }
    }
    put(part, box, add(from, mul(dir, gap + reach(box, dir))), dir)
  }
  /** Placed at `from + dir·d`, pushed out along dir until clear of the labels and lines so far. */
  const putOut = (part: string, box: MathBox | null, from: Vec, dir: Vec, d: number) => {
    if (!box) return
    let n = 0
    while (n++ < 60 && !fits(box, add(from, mul(dir, d)))) d += 3
    put(part, box, add(from, mul(dir, d)), dir)
  }

  // The axes, through the origin each way, with arrowheads and their names past the tips.
  const axes: [Vec, Vec][] = [[[-E, 0], [E, 0]], [[0, E], [0, -E]]]
  const heads = [arrowHead([E, 0], [1, 0]), arrowHead([-E, 0], [-1, 0]), arrowHead([0, -E], [0, -1]), arrowHead([0, E], [0, 1])]
  lines.push(...axes)
  if (s.axisLabels) {
    const x = layoutMath('x', fs)!
    const y = layoutMath('y', fs)!
    put('axis:x', x, [E + 6 + x.w / 2, 0])
    put('axis:y', y, [0, -E - 6 - (y.asc + y.desc) / 2])
  }
  // A tick at every whole number, while they're far enough apart to count.
  const ticks: [Vec, Vec][] = []
  if (s.ticks && k >= 7) {
    for (let i = 1; i * k < E - HEAD - 2; i++) {
      for (const sgn of [1, -1]) {
        ticks.push([[sgn * i * k, -5], [sgn * i * k, 5]], [[-5, sgn * i * k], [5, sgn * i * k]])
      }
    }
  }

  const circle = s.circle ? `M${r1(R)},0 A${r1(R)},${r1(R)} 0 1 0 ${r1(-R)},0 A${r1(R)},${r1(R)} 0 1 0 ${r1(R)},0` : null
  if (!a.ok) {
    const points: Vec[] = [[-E, -E], [E, E]]
    return { frame: frameOf(points, labels), circle, axes, heads, ticks, spokes: [], strong: [], dashed: [], shades: [], arcs: [], squares: [], turn: null, dots: [], labels, picks: [], alt: 'Axes for an angle in standard position' }
  }

  const u = toward(a.final)
  const P = mul(u, R) // the point: on the circle, or partway out a terminal side with no circle
  const strong: [Vec, Vec][] = []
  const dots: Vec[] = []
  const shades: Drawing['shades'] = []
  const arcs: string[] = []
  const squares: Vec[][] = []
  const dashed: [Vec, Vec][] = []
  // The side of the terminal side away from the turn, for words and a point's label beside it.
  const away: Vec = a.degrees >= 0 ? mul(perp(u), -1) : perp(u)

  // The terminal side: to the point on the circle, or a ray past it with an arrowhead.
  const end = s.circle ? P : mul(u, R * 1.18)
  strong.push([O, end])
  if (!s.circle) heads.push(arrowHead(end, u, 11, 5))
  lines.push([O, end])
  const pointShown = s.pointLabel !== 'none' || s.circle || s.triangle !== 'none'
  if (pointShown) dots.push(P)

  // The reference triangle: the point, the foot of its leg on the x-axis, and the origin.
  const triangle = s.triangle !== 'none' && a.reference !== null
  const F: Vec = [P[0], 0]
  if (triangle) {
    if (s.triangle === 'shaded') shades.push({ d: `M0,0 L${r1(P[0])},${r1(P[1])} L${r1(F[0])},0 Z`, fill: SHADES[1].fill })
    strong.push([P, F], [O, F])
    lines.push([P, F])
    const toO = unit(sub(O, F))
    const toP = unit(sub(P, F))
    if (Math.abs(P[1]) > SQUARE + 3 && Math.abs(P[0]) > SQUARE + 3) squares.push([add(F, mul(toO, SQUARE)), add(F, add(mul(toO, SQUARE), mul(toP, SQUARE))), add(F, mul(toP, SQUARE))])
  }

  // The turn arrow: an arc from the initial side round to the terminal side,
  // a spiral that opens out by a step each turn when it goes past a whole turn.
  const turns = Math.abs(a.degrees) / 360
  const START = turns > 1 ? 20 : 24
  const STEP = 15
  const radiusAt = (t: number) => START + (turns > 1 ? (STEP * Math.abs(t)) / 360 : 0)
  let turn: Drawing['turn'] = null
  let turnOut = START
  if (Math.abs(a.degrees) > 1e-9) {
    const n = Math.max(4, Math.ceil(Math.abs(a.degrees) / 3))
    const pts: Vec[] = Array.from({ length: n + 1 }, (_, i) => {
      const t = (a.degrees * i) / n
      return mul(toward(t), radiusAt(t))
    })
    const tip = pts[n]
    const back = mul(toward(a.degrees - Math.sign(a.degrees) * 6), radiusAt(a.degrees - Math.sign(a.degrees) * 6))
    const d = unit(sub(tip, back))
    const head = arrowHead(tip, d, 9, 4.2)
    pts[n] = add(tip, mul(d, -6))
    turn = { points: pts, head }
    turnOut = radiusAt(a.degrees)
  }

  // The reference angle's arc, outside the turn arrow, between the terminal side and the x-axis.
  const refR = Math.max(44, turnOut + 16)
  const axisSide = a.quadrant === 1 || a.quadrant === 4 ? 0 : 180
  const refMid = a.reference === null ? 0 : a.quadrant === 1 ? a.final / 2 : a.quadrant === 2 ? (a.final + 180) / 2 : a.quadrant === 3 ? (a.final + 180) / 2 : (a.final + 360) / 2
  // Under 90°, the turn arrow already marks the reference angle (it's θ itself), so it isn't marked twice.
  const refIsTheta = a.degrees > 0 && a.degrees < 90 && s.angleLabel !== 'none'
  const refShown = s.refLabel !== 'off' && a.reference !== null && !refIsTheta
  if (refShown) arcs.push(arcBetween(O, u, toward(axisSide), refR))

  // The triangle's other acute angle and its sides' labels, placed before the angle's own.
  const measure = (deg: number) => {
    const m = measureMath(deg, a.radians)
    return layoutMath(m.math, fs, { suffix: m.suffix })
  }
  if (triangle) {
    const lengthOf = (v: number) => (s.sides === 'values' ? layoutMath(valueMath(Math.abs(v)), fs) : null)
    const sideBox = (letter: string, v: number) => (s.sides === 'letters' ? layoutMath(letter, fs) : s.sides === 'blank' ? blank(fs, 2) : lengthOf(v))
    const below: Vec = [0, P[1] < 0 ? 1 : -1]
    const outward: Vec = [Math.sign(P[0]) || 1, 0]
    // The other acute angle, at the point: inside the triangle when there's room, else just outside it.
    if (s.otherAngle && a.reference !== null) {
      const [toO, toF] = [unit(sub(O, P)), unit(sub(F, P))]
      arcs.push(arcBetween(P, toO, toF, 18))
      const bis = unit(add(toO, toF))
      const box = measure(90 - a.reference)!
      const half = Math.sin(((90 - a.reference) * RAD) / 2)
      const d = Math.max(18 + 5 + reach(box, bis), ...[toO, toF].map((e) => (reach(box, perp(e)) + 3) / half))
      const c = add(P, mul(bis, d))
      if (corners(rectOf(box, c, 1)).every((q) => inTriangle(q, O, P, F)) && fits(box, c)) put('angle:other', box, c, bis)
      else putNear('angle:other', box, P, mul(bis, -1), 8, [0, 35, -35, 70, -70])
    }
    const legX = sideBox('x', a.x)
    const legY = sideBox('y', a.y)
    const hyp = sideBox('r', a.r)
    if (legX) putOut('side:x', legX, [F[0] / 2, 0], below, 5 + reach(legX, below))
    if (legY) {
      // Inside the triangle by its leg when it fits there, else outside it.
      const inside = add([F[0], P[1] / 2], mul(outward, -(6 + reach(legY, outward))))
      const within = corners(rectOf(legY, inside, 2)).every((c) => inTriangle(c, O, P, F))
      if (within && fits(legY, inside)) put('side:y', legY, inside, mul(outward, -1))
      else putOut('side:y', legY, [F[0], P[1] / 2], outward, 6 + reach(legY, outward))
    }
    const mid = mul(P, 0.5)
    const n = dot(perp(u), sub(F, mid)) > 0 ? mul(perp(u), -1) : perp(u)
    if (hyp) putOut('side:r', hyp, mid, n, 5 + reach(hyp, n))
  }

  // The point's label: past the point on the circle, or beside it on a ray.
  const name = s.pointName.trim()
  const named = (box: MathBox | null) => (name ? join(layoutMath(name, fs), box) : box)
  const pointBox =
    s.pointLabel === 'coords' ? layoutMath(`(${a.xMath},${a.yMath})`, fs)
    : s.pointLabel === 'both' ? layoutMath(`${name}(${a.xMath},${a.yMath})`, fs)
    : s.pointLabel === 'name' ? (name ? layoutMath(name, fs) : null)
    : s.pointLabel === 'letters' ? named(layoutMath('(x,y)', fs))
    : s.pointLabel === 'blank' ? named(blankPair(fs))
    : null
  // Straight out past the point, or turned a little either way to keep clear of the circle, the lines and other labels.
  if (pointBox) putNear('point', pointBox, P, s.circle ? u : away, 8, [0, 25, -25, 50, -50, 75, -75, 100, -100, 135, -135])

  // The angle's own label, by the middle of the turn arrow's last turn.
  const angleBox =
    s.angleLabel === 'measure' ? measure(a.degrees)
    : s.angleLabel === 'text' ? layoutMath(s.angleText.trim(), fs)
    : s.angleLabel === 'blank' ? blank(fs, 2)
    : null
  if (angleBox && turn) {
    // By the middle of the arrow's last turn, or as near it as there's room, clear of the axes.
    const whole = Math.floor((Math.abs(a.degrees) - 1e-9) / 360) * 360 * Math.sign(a.degrees)
    const mid = (whole + a.degrees) / 2
    const span = Math.abs(a.degrees - whole) / 2
    const tries = [0, ...Array.from({ length: 16 }, (_, i) => (Math.floor(i / 2) + 1) * 10 * (i % 2 ? -1 : 1))].filter((t) => Math.abs(t) <= Math.max(0, span - 6))
    const spot = (t: number, extra: number) => {
      const dir = toward(mid + t)
      return add(O, mul(dir, radiusAt(mid + t) + 6 + reach(angleBox, dir) + extra))
    }
    let at: Vec | null = null
    for (let extra = 0; extra <= 180 && !at; extra += 3) at = tries.map((t) => spot(t, extra)).find((c) => fits(angleBox, c)) ?? null
    put('angle', angleBox, at ?? spot(0, 0), toward(mid))
  }

  // The reference angle's label, out past its arc and far enough out to fit between its sides.
  if (refShown && a.reference !== null) {
    const box =
      s.refLabel === 'measure' ? measure(a.reference)
      : s.refLabel === 'text' ? layoutMath(s.refText.trim(), fs)
      : s.refLabel === 'blank' ? blank(fs, 2)
      : null
    if (box) {
      const dir = toward(refMid)
      const half = Math.sin((a.reference * RAD) / 2)
      const toSide = Math.max(...[u, toward(axisSide)].map((e) => (reach(box, perp(e)) + 3) / Math.max(half, 0.05)))
      putOut('angle:ref', box, O, dir, Math.max(refR + 5 + reach(box, dir), Math.min(toSide, R * 0.9)))
    }
  }

  // Words along the sides, and the quadrants' numerals in the corners.
  if (s.sideNames) {
    const wfs = fs * 0.8
    const initial = words('initial side', wfs)
    const terminal = words('terminal side', wfs)
    const under: Vec = [0, P[1] < 0 ? 1 : -1]
    const iStart: Vec = [Math.max(R * 0.55, refR + initial.w / 2 + 6), 0]
    let c = add(iStart, mul(under, 5 + reach(initial, under)))
    for (let n = 0; n < 40 && !fits(initial, c); n++) c = add(c, [4, 0])
    put('side:initial', initial, c)
    putNear('side:terminal', terminal, mul(u, R * (s.circle ? 0.62 : 0.75)), away, 6, [0, 20, -20, 40, -40])
  }
  if (s.quadrantNames) {
    ;['I', 'II', 'III', 'IV'].forEach((q, i) => {
      const box = words(q, fs)
      const dir = toward(45 + 90 * i)
      putOut(`quadrant:${q}`, box, O, dir, E * 0.95)
    })
  }

  const points: Vec[] = [[-E, 0], [E, 0], [0, -E], [0, E], ...heads.flat(), ...dots, end]
  if (turn) points.push(...turn.points, ...turn.head)
  const typed = measureMath(a.degrees, a.radians)
  const turnWords = a.degrees < 0 ? 'clockwise' : 'counterclockwise'
  const alt = `An angle of ${typed.math.replace(/pi/g, 'π').replace('-', '−')}${typed.suffix} in standard position, turning ${turnWords} from the positive x-axis${
    Math.abs(a.degrees) > 360 ? ' more than a full turn' : ''
  }, its terminal side ${a.quadrant ? `in quadrant ${['I', 'II', 'III', 'IV'][a.quadrant - 1]}` : 'on an axis'}${s.circle ? `, on a circle of radius ${a.rMath.replace(/sqrt\((\d+)\)/g, '√$1')}` : ''}${
    refShown && a.reference !== null ? `, with its reference angle of ${degreesText(a.reference)}${a.radians ? ` (${radiansText(a.reference)})` : ''} marked` : ''
  }${triangle ? ' and its reference triangle drawn' : ''}`
  return { frame: frameOf(points, labels), circle, axes, heads, ticks, spokes: [], strong, dashed, shades, arcs, squares, turn, dots, labels, picks: [], alt }
}
