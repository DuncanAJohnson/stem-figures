// Lays out a protractor figure for ProtractorFigure.svelte to draw: a 180°
// protractor with its center on an angle's vertex and its baseline along the
// right-hand 0, with the rays, arcs, points and labels over it.
//
// Everything is worked out with the vertex at (0, 0) in SVG's y-down
// coordinates, turned with the figure; `frame` is the box around it all, so
// the drawing is translated by −frame.x, −frame.y to sit at (0, 0). Each ray
// runs exactly along its direction from the vertex, so the angle between two
// rays is exactly the difference of their readings.
//
// The protractor's numbers turn with it, standing up along the radius as on a
// real one, and stay the same size at every label size, like a ruler's; the
// letters and angle labels follow the label size.

import { LABEL_SCALE } from '$shared/labelSize'
import { angleMark, sectorPath } from '$lib/labeling/marks.js'
import type { PlacedLabel } from '$lib/shapes/layout.js'
import { layoutMath, type MathBox } from '$lib/shared/mathSvg.js'
import { add, mul, perp, r1, reach, type Vec } from '$lib/shapes/vec.js'
import { angleStyle, hasNext, rayDirections, singleFromLeft, type ProtractorSettings } from './settings'

export type { Vec }

/** The protractor's radius, to its outer edge. */
export const R = 300
/** How far the protractor runs on below its baseline. */
export const STRIP = 18
/** Mark lengths in from the edge: every 10°, every 5° and every 1°. */
export const TICK = { 10: 18, 5: 12, 1: 7 } as const
export const NUMBER_FS = 14
const ROW_GAP = 1.4 // between the two rows' centers, in number heights
const PAST = 1.24 // how far a ray runs when it runs past the edge, in radii
const POINT = 1.1 // where its point goes then
const BASE_FS = 20 // an angle's label, at medium labels
const BASE_NAME_FS = 21 // a point's letter
const ARC = 34 // an angle arc's radius; a second angle's is bigger, so the two don't run together
const ARC_STEP = 12
const LINE_W = 2.2
const HEAD = 12 // an arrowhead's length, and
const HEAD_W = 5.5 // half its width
export const DOT = 3.5
const PAD = 12
const RAD = Math.PI / 180
const RAY_NAMES = ['first', 'second', 'third']

/** Where a number on the protractor goes: its center, how far it's turned
 *  (degrees clockwise, for SVG's rotate) and which row it's in. */
export type ProtractorNumber = { text: string; at: Vec; rotate: number; row: 'outer' | 'inner' }

/** The marks along the edge, each [direction, length] from 0° to 180°. */
export function protractorTicks(marks: number): [number, number][] {
  const out: [number, number][] = []
  for (let d = 0; d <= 180; d += marks) out.push([d, d % 10 === 0 ? TICK[10] : d % 5 === 0 ? TICK[5] : TICK[1]])
  return out
}

/** Each row's numbers as [direction, the number written there]: with two
 *  scales, the inner row from 0 on the right and the outer from 0 on the left;
 *  one scale is a single (outer) row from the first ray's 0. */
export function protractorRows(s: Pick<ProtractorSettings, 'scales' | 'numbers' | 'start'>) {
  const every = Number(s.numbers)
  const at: number[] = []
  for (let d = 0; d <= 180; d += every) at.push(d)
  if (s.scales === 'one') {
    const left = singleFromLeft(s as ProtractorSettings)
    return { outer: at.map((d) => [d, left ? 180 - d : d] as [number, number]), inner: [] as [number, number][] }
  }
  return { outer: at.map((d) => [d, 180 - d] as [number, number]), inner: at.map((d) => [d, d] as [number, number]) }
}

/** The figure laid out for ProtractorFigure.svelte. */
export type ProtractorLayout = ReturnType<typeof buildProtractor>

export function buildProtractor(s: ProtractorSettings) {
  const FS = BASE_FS * LABEL_SCALE[s.labelSize]
  const NAME_FS = BASE_NAME_FS * LABEL_SCALE[s.labelSize]
  const turn = s.turn * RAD
  const v: Vec = [0, 0]

  /** A point given in the protractor's own coordinates (x along the baseline, y up from it), on the page. */
  const loc = ([x, y]: Vec): Vec => [x * Math.cos(turn) - y * Math.sin(turn), -(x * Math.sin(turn) + y * Math.cos(turn))]
  /** The way a direction on the protractor points, on the page. */
  const toward = (deg: number): Vec => [Math.cos(deg * RAD + turn), -Math.sin(deg * RAD + turn)]
  const at = (deg: number, r: number) => mul(toward(deg), r)

  // The protractor: a half disc on a strip below its baseline, its outline
  // drawn as two quarter arcs so the turn can't flip which way it bends.
  const [right, top, left] = [loc([R, 0]), loc([0, R]), loc([-R, 0])]
  const [stripL, stripR] = [loc([-R, -STRIP]), loc([R, -STRIP])]
  const p = (q: Vec) => `${r1(q[0])},${r1(q[1])}`
  const body = `M${p(stripR)} L${p(right)} A${R},${R} 0 0 0 ${p(top)} A${R},${R} 0 0 0 ${p(left)} L${p(stripL)} Z`
  const baseline: [Vec, Vec] = [left, right]
  const centerMark: [Vec, Vec] = [loc([0, -STRIP]), loc([0, 14])]

  const ticks = protractorTicks(Number(s.marks)).map(([d, length]) => ({
    from: at(d, R),
    to: at(d, R - length),
    major: length === TICK[10],
  }))

  // The rows of numbers inside the marks, standing up along the radius. The
  // two at each end sit a little up from the baseline so it doesn't cross them.
  const rows = protractorRows(s)
  const outerR = R - TICK[10] - 4 - NUMBER_FS * 0.6
  const innerR = outerR - NUMBER_FS * ROW_GAP
  const numberAt = (d: number, text: string, r: number, row: 'outer' | 'inner'): ProtractorNumber => {
    const half = text.length * 0.556 * NUMBER_FS * 0.5 + 3
    const lift = Math.asin(Math.min(1, half / r)) / RAD
    const shown = d === 0 ? lift : d === 180 ? 180 - lift : d
    return { text, at: at(shown, r), rotate: r1(90 - shown - s.turn), row }
  }
  const numbers = [
    ...rows.outer.map(([d, n]) => numberAt(d, String(n), outerR, 'outer')),
    ...rows.inner.map(([d, n]) => numberAt(d, String(n), innerR, 'inner')),
  ]
  // The arc inside the numbers, as on a real protractor.
  const innerEdge = (rows.inner.length ? innerR : outerR) - NUMBER_FS * 0.75 - 4
  const [ie1, ie2, ie3] = [loc([innerEdge, 0]), loc([0, innerEdge]), loc([-innerEdge, 0])]
  const innerArc = `M${p(ie1)} A${r1(innerEdge)},${r1(innerEdge)} 0 0 0 ${p(ie2)} A${r1(innerEdge)},${r1(innerEdge)} 0 0 0 ${p(ie3)}`

  // The rays, out from the vertex. A ray stopping at the edge whose point is
  // shown ends in that point rather than a cap.
  const directions = rayDirections(s)
  const length = s.past ? R * PAST : R
  const pointR = s.past ? R * POINT : R
  const cap = s.points && !s.past ? 'none' : s.cap
  const heads: Vec[][] = []
  const openHeads: Vec[][] = []
  const dots: Vec[] = []
  const rays = directions.map((d) => {
    const tip = at(d, length)
    const dir = toward(d)
    const base = add(tip, mul(dir, -HEAD))
    const head = [add(base, mul(perp(dir), HEAD_W)), tip, add(base, mul(perp(dir), -HEAD_W))]
    if (cap === 'triangle') heads.push(head)
    else if (cap === 'line') openHeads.push(head)
    else if (cap === 'circle') dots.push(tip)
    const end = cap === 'triangle' ? add(tip, mul(dir, -HEAD * 0.6)) : cap === 'line' ? add(tip, mul(dir, -LINE_W / 2)) : tip
    return { direction: d, from: v, to: end, tip }
  })

  // The angles' arcs and labels: the first ray to the second, and the second to the third.
  const labels: PlacedLabel[] = []
  const place = (part: string, box: MathBox, [cx, cy]: Vec, out: Vec) => {
    labels.push({ part, box, cx, cy, x: cx - box.w / 2, y: cy + (box.asc - box.desc) / 2, along: out, across: perp(out), offset: [0, 0] })
  }
  const arcs: string[] = []
  const marks = { arcs, squares: [] as Vec[][] }
  const thin: { i: number; box: MathBox; outer: number }[] = []
  const angles = directions.slice(1).map((d, i) => {
    const [a, b] = [directions[i], d]
    const measure = Math.abs(b - a)
    const mid = toward((a + b) / 2)
    // Clockwise on the page, from the ray further counterclockwise.
    const [e1, e2] = [toward(Math.max(a, b)), toward(Math.min(a, b))]
    const style = angleStyle(s, i)
    const outer = style.arc ? angleMark(marks, v, e1, e2, '1', false, false, { arc: ARC + i * ARC_STEP, arcGap: 0, square: 0 }) : 0
    const text = style.label === 'text' ? style.text.trim() : style.label === 'measure' ? String(measure) : ''
    const box = style.arc && text ? layoutMath(text, FS, { suffix: style.label === 'measure' ? '°' : '' }) : null
    if (box) {
      // Out past the arc, and far enough to fit between the two rays, though
      // never out among the numbers: a very thin angle's label overlaps a ray.
      const half = Math.sin((measure * RAD) / 2)
      const toSide = Math.max(...[e1, e2].map((e) => (reach(box, perp(e)) + 3) / half))
      const most = innerEdge - 6 - reach(box, mid)
      if (toSide <= most) place(`angle:${i + 1}`, box, mul(mid, Math.max(outer + 6 + reach(box, mid), toSide)), mid)
      else thin.push({ i, box, outer })
    }
    return { from: a, to: b, measure, e1, e2, mid }
  })

  // An angle too thin to fit its label between its rays has it beside them
  // instead, at its arc's end, on the side with more room (past the next ray
  // or the protractor's straight edge). Two thin angles side by side share a
  // side, their labels one after another along the ray.
  const groups: (typeof thin)[] = []
  for (const t of thin) {
    const last = groups.at(-1)
    if (last && last.at(-1)!.i === t.i - 1) last.push(t)
    else groups.push([t])
  }
  for (const group of groups) {
    const rays = directions.slice(group[0].i, group.at(-1)!.i + 2)
    const [lo, hi] = [Math.min(...rays), Math.max(...rays)]
    const above = Math.min(180, ...directions.filter((d) => d > hi)) - hi
    const below = lo - Math.max(0, ...directions.filter((d) => d < lo))
    const ccw = above >= below
    const ray = toward(ccw ? hi : lo)
    const away = toward(ccw ? hi + 90 : lo - 90)
    let along = 0
    for (const { i, box, outer } of group) {
      const half = reach(box, ray)
      const t = Math.max(outer, along + half)
      place(`angle:${i + 1}`, box, add(mul(ray, t), mul(away, reach(box, away) + 5)), away)
      along = t + half + 6
    }
  }

  // The points: one on each ray, beyond the angle it bounds, and the vertex
  // under the protractor's strip.
  const pointSpots: Vec[] = []
  if (s.points) {
    const names = [s.p1, s.p2, s.p3]
    const first = directions[0]
    const last = directions[directions.length - 1]
    const way = directions.length > 1 ? Math.sign(last - first) || 1 : first === 180 ? -1 : 1
    directions.forEach((d, i) => {
      const spot = at(d, pointR)
      dots.push(spot)
      pointSpots.push(spot)
      const box = layoutMath(names[i].trim(), NAME_FS)
      if (!box) return
      // Past the edge, to the side away from the angles: back from the first
      // ray, on past the others. At the edge, straight out, clear of the marks.
      const side = s.past ? mul(toward(d + 90), i === 0 ? -way : way) : toward(d)
      // Rays close together would put their names on top of each other: a
      // name moves on out until it clears those already placed.
      let c = add(spot, mul(side, 8 + reach(box, side)))
      const clash = (q: Vec) => labels.some((l) => l.part.startsWith('pt:') && Math.abs(l.cx - q[0]) < (l.box.w + box.w) / 2 + 2 && Math.abs(l.cy - q[1]) < (l.box.asc + l.box.desc + box.asc + box.desc) / 2 + 2)
      for (let n = 0; n < 40 && clash(c); n++) c = add(c, mul(side, 2))
      place(`pt:${i + 1}`, box, c, side)
    })
    dots.push(v)
    const box = layoutMath(s.vertex.trim(), NAME_FS)
    if (box) {
      const down = loc([0, -1])
      place('pt:v', box, add(v, mul(down, STRIP + 6 + reach(box, down))), down)
    }
  }

  // What the teacher can click, for PickLayer: each angle's wedge, out past
  // its arc and label (and around a label beside a thin angle), and a place
  // for a point on each ray and at the vertex, shown or not.
  const pickAngles = angles.map((g, i) => {
    const label = labels.find((l) => l.part === `angle:${i + 1}`)
    const inside = label && !thin.some((t) => t.i === i)
    let r = Math.max(ARC + i * ARC_STEP + 26, 90)
    if (label && inside) r = Math.max(r, Math.hypot(label.cx, label.cy) + reach(label.box, g.mid) + 6)
    r = Math.min(r, innerEdge - 2)
    let wedge = sectorPath(v, g.e1, g.e2, r, true, false)
    if (label && !inside) {
      const [x0, y0, w, h] = [label.cx - label.box.w / 2 - 4, label.y - label.box.asc - 4, label.box.w + 8, label.box.asc + label.box.desc + 8]
      wedge += ` M${r1(x0)},${r1(y0)} h${r1(w)} v${r1(h)} h${r1(-w)} Z`
    }
    const anchor: Vec = label ? [label.cx, label.cy] : mul(g.mid, Math.min(r, ARC + i * ARC_STEP + 14))
    return { key: String(i + 1), wedge, anchor, measure: g.measure }
  })
  const pickSpots = [
    { key: 'v', at: v, line: null, name: 'The vertex' },
    ...directions.map((d, i) => ({ key: `p${i + 1}`, at: at(d, pointR), line: null, name: `A point on the ${RAY_NAMES[i]} ray` })),
  ]

  // The frame holds the protractor, the rays and every label.
  const points: Vec[] = [stripL, stripR, ...rays.map((r) => r.tip), ...heads.flat(), ...openHeads.flat()]
  for (let d = 0; d <= 180; d += 5) points.push(at(d, R))
  for (const l of labels) points.push([l.cx - l.box.w / 2, l.y - l.box.asc], [l.cx + l.box.w / 2, l.y + l.box.desc])
  for (const q of dots) points.push(add(q, [-DOT, -DOT]), add(q, [DOT, DOT]))
  const minX = Math.min(...points.map((q) => q[0])) - PAD
  const minY = Math.min(...points.map((q) => q[1])) - PAD
  const maxX = Math.max(...points.map((q) => q[0])) + PAD
  const maxY = Math.max(...points.map((q) => q[1])) + PAD
  const frame = { x: r1(minX), y: r1(minY), w: r1(maxX - minX), h: r1(maxY - minY) }

  return {
    frame, body, baseline, centerMark, innerArc, ticks, numbers, rays, heads, openHeads, dots, arcs, labels,
    angles: angles.map(({ from, to, measure }) => ({ from, to, measure })), pointSpots, second: hasNext(s),
    pick: { angles: pickAngles, spots: pickSpots as { key: string; at: Vec; line: string | null; name: string }[] },
  }
}
