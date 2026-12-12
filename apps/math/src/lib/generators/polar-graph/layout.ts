// Lays out a polar graph as plain numbers for PolarGraph.svelte to draw: the
// rings, spokes, angles and ring numbers, what the teacher graphed on it, and,
// if asked for, the graph of r against θ beside it on a coordinate grid
// ($shared/graph's layout, so it matches the Coordinate Grid Generator).
//
// The polar graph is laid out around its pole at (0, 0), with y downward as in
// SVG; `polar.origin` says where the pole goes on the figure.

import { LABEL_SCALE } from '$shared/labelSize'
import { GRIDLINE_STYLES, layoutGrid, pathOf, round, type Point } from '$shared/graph/grid'
import type { GridSettings } from '$shared/graph/axes'
import { fmt, niceText, numberText, type Numbering } from '$shared/graph/numbering'
import { COLORS } from '$lib/shared/rowStyle.js'
import { arrowAt } from '../coordinate-grid/graph.js'
import { joinEnds, piecesOf, readRow, trace, type PolarPoint, type Range, type ReadRow } from './polar.js'
import { angleUnit, ringStepOf, type Row, type Settings } from './settings.js'

const TAU = 2 * Math.PI
const DEG = Math.PI / 180
const RADIUS = 210 // the outer ring, on a full or half circle
const RADIUS_QUARTER = 300 // a quarter circle is drawn bigger, to fill about the same space
const BASE_FS = 14 // label size, at medium labels
const PAD = 14
const GAP = 40 // between the graph of r against θ and the polar graph
const LABEL_GAP = 7 // between the outer ring and the angles
const TICK = 5 // how far a tick runs each side of an axis, when there are no gridlines
const NAME_GAP = 7 // how far a point label sits up and right of its point
const ARC = 24 // the radius of the arc marking θ at a point
const HEAD = 12 // a direction arrow's length (as the coordinate grid's arrowheads)
const HEAD_HALF = 5.5
const THICKNESS = { thin: 0.6, medium: 1, thick: 1.6 }

type Text = { x: number; y: number; text: string; anchor: 'start' | 'middle' | 'end' }
type Line = { d: string; heads: string[]; color: string; dash: string | undefined; cap: 'round' | 'butt'; width: number }
type Mark = { x: number; y: number; text: string; color: string; anchor: 'start' | 'middle' | 'end' }

/** A rough width for a label of this many characters, at font size fs. */
const widthOf = (text: string, fs: number) => [...text].length * fs * 0.6

/** A direction's angle, kept from 0 up to (not including) a full turn. */
const turn = (a: number) => ((a % TAU) + TAU) % TAU

/** An arrowhead pointing along a path, centered `at` that far along it. */
function headAlong(pts: Point[], at: number, size: number): string | null {
  let left = at
  for (let k = 1; k < pts.length; k++) {
    const [a, b] = [pts[k - 1], pts[k]]
    const seg = Math.hypot(b.x - a.x, b.y - a.y)
    if (seg < left || seg === 0) {
      left -= seg
      continue
    }
    const t = left / seg
    const c = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
    const u = { x: (b.x - a.x) / seg, y: (b.y - a.y) / seg }
    const [h, w] = [(HEAD * size) / 2, HEAD_HALF * size]
    const tip = { x: c.x + u.x * h, y: c.y + u.y * h }
    const base = { x: c.x - u.x * h, y: c.y - u.y * h }
    return `M${round(tip.x)},${round(tip.y)} L${round(base.x - u.y * w)},${round(base.y + u.x * w)} L${round(base.x + u.y * w)},${round(base.y - u.x * w)} z`
  }
  return null
}

const lengthOf = (pts: Point[]) => pts.reduce((sum, p, k) => (k ? sum + Math.hypot(p.x - pts[k - 1].x, p.y - pts[k - 1].y) : 0), 0)

/** How a row's line is drawn: its color, dashes and width, as the coordinate grid draws them. */
function strokeOf(row: Row) {
  const k = THICKNESS[row.width] ?? 1
  const size = (1 + k) / 2
  const style = row.line
  return {
    size,
    color: COLORS[row.color],
    dash: style === 'dashed' ? `${round(9 * size)} ${round(6 * size)}` : style === 'dotted' ? `0.01 ${round(6 * size)}` : undefined,
    cap: (style === 'dotted' ? 'round' : 'butt') as 'round' | 'butt',
    width: round((style === 'dotted' ? 3.2 : 2.5) * k),
  }
}

/** An arc of radius a from angle 0 to angle t (counterclockwise when t > 0), around the pole. */
function arcPath(a: number, t: number): { d: string; end: Point; tangent: Point } {
  const sweep = Math.max(-TAU + 0.02, Math.min(TAU - 0.02, t))
  const end = { x: a * Math.cos(sweep), y: -a * Math.sin(sweep) }
  // Counterclockwise on the page is SVG's sweep-flag 0, since y runs down.
  const d = `M${round(a)},0 A${round(a)},${round(a)} 0 ${Math.abs(sweep) > Math.PI ? 1 : 0} ${sweep > 0 ? 0 : 1} ${round(end.x)},${round(end.y)}`
  const s = Math.sign(sweep) || 1
  return { d, end, tangent: { x: -Math.sin(sweep) * s, y: -Math.cos(sweep) * s } }
}

/** A polar graph laid out for PolarGraph.svelte to draw. */
export type PolarLayout = ReturnType<typeof buildPolar>

export function buildPolar(settings: Settings) {
  const fs = BASE_FS * LABEL_SCALE[settings.labelSize]
  const unit = angleUnit(settings)
  const { step, numbering: ringNumbering } = ringStepOf(settings)
  const { rings, spokes, sector } = settings
  const R = sector === 'quarter' ? RADIUS_QUARTER : RADIUS
  const ring = R / rings // one ring's width on the drawing
  const scale = ring / step // drawing units per unit of r
  const style = GRIDLINE_STYLES[settings.gridlines]

  // What's inside the figure: the disk, cut to the half or quarter shown.
  const EPS = 1e-6
  const inSector = (p: Point) =>
    Math.hypot(p.x, p.y) <= R + EPS && (sector === 'full' || (p.y <= EPS && (sector === 'half' || p.x >= -EPS)))
  const inAngle = (a: number) => sector === 'full' || turn(a + 1e-9) <= (sector === 'half' ? Math.PI : Math.PI / 2) + 2e-9
  const place = (t: number, r: number) => ({ x: r * scale * Math.cos(t), y: -r * scale * Math.sin(t) })

  // Everything's extent, to size the figure.
  const box = { x0: sector === 'quarter' ? 0 : -R, x1: R, y0: -R, y1: sector === 'full' ? R : 0 }
  const grow = (x0: number, y0: number, x1: number, y1: number) => {
    box.x0 = Math.min(box.x0, x0)
    box.y0 = Math.min(box.y0, y0)
    box.x1 = Math.max(box.x1, x1)
    box.y1 = Math.max(box.y1, y1)
  }
  const growText = (t: Text, size = fs) => {
    const w = widthOf(t.text, size)
    const x0 = t.anchor === 'start' ? t.x : t.anchor === 'end' ? t.x - w : t.x - w / 2
    grow(x0, t.y - size * 0.8, x0 + w, t.y + size * 0.25)
  }

  // Rings and spokes: arcs for a half or a quarter. Spokes between the main
  // ones start at the first ring (the second, for 5° spokes), so the middle
  // doesn't fill in black.
  const end = sector === 'full' ? TAU : sector === 'half' ? Math.PI : Math.PI / 2
  const ringPaths: string[] = []
  const ticks: string[] = []
  for (let k = 1; k <= rings; k++) {
    const a = round(k * ring)
    ringPaths.push(
      sector === 'full'
        ? `M${a},0 A${a},${a} 0 0 0 ${-a},0 A${a},${a} 0 0 0 ${a},0`
        : sector === 'half'
          ? `M${a},0 A${a},${a} 0 0 0 ${-a},0`
          : `M${a},0 A${a},${a} 0 0 0 0,${-a}`,
    )
    // With no gridlines, a tick across each axis at each ring.
    if (sector === 'full') ticks.push(`M${a},${-TICK}V${TICK}M${-a},${-TICK}V${TICK}M${-TICK},${a}H${TICK}M${-TICK},${-a}H${TICK}`)
    else if (sector === 'half') ticks.push(`M${a},${-TICK}V${TICK}M${-a},${-TICK}V${TICK}M${-TICK},${-a}H${TICK}`)
    else ticks.push(`M${a},${-TICK}V${TICK}M${-TICK},${-a}H${TICK}`)
  }
  const spokePaths: string[] = []
  for (let i = 0; i < spokes; i++) {
    const a = (i * TAU) / spokes
    if (a > end + 1e-9 || (i * 4) % spokes === 0) continue // the axes are drawn on their own
    let from = 0
    if (spokes >= 24 && rings >= 2 && (i * 12) % spokes) from = ring
    if (spokes >= 72 && rings >= 4 && (i * 36) % spokes) from = 2 * ring
    const [c, s] = [Math.cos(a), -Math.sin(a)]
    spokePaths.push(`M${round(from * c)},${round(from * s)}L${round(R * c)},${round(R * s)}`)
  }
  const axes = sector === 'full' ? `M${-R},0H${R}M0,${-R}V${R}` : sector === 'half' ? `M${-R},0H${R}M0,0V${-R}` : `M0,0H${R}M0,0V${-R}`

  // The angles at the ends of the spokes: radians, degrees, or both (degrees outside).
  const angleLabels: Text[] = []
  const wanted = (i: number) =>
    ({ all: true, second: i % 2 === 0, third: i % 3 === 0, axes: (i * 4) % spokes === 0, none: false })[settings.angleLabels]
  const labelAt = (a: number, d: number, text: string): Text => {
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const anchor = c > 0.25 ? 'start' : c < -0.25 ? 'end' : 'middle'
    return { x: round(d * c), y: round(-d * s + fs * 0.35 - s * fs * 0.45), text, anchor }
  }
  for (let i = 0; i < spokes; i++) {
    const a = (i * TAU) / spokes
    if (a > end + 1e-9 || !wanted(i)) continue
    const rad = numberText(a, 'pi')
    const deg = `${fmt((i * 360) / spokes)}°`
    const first = settings.unit === 'degrees' ? deg : rad
    const inner = labelAt(a, R + LABEL_GAP, first)
    angleLabels.push(inner)
    if (settings.unit === 'both') {
      // Degrees beside the radians: above them in the top half, below them in the bottom
      // half and at 0 and π, and past them at the top and bottom of the circle.
      if (Math.abs(Math.cos(a)) > 0.25) angleLabels.push({ ...inner, y: round(inner.y + (Math.sin(a) > 1e-9 ? -1.15 : 1.15) * fs), text: deg })
      else angleLabels.push(labelAt(a, R + LABEL_GAP + fs * 1.15, deg))
    }
  }
  for (const t of angleLabels) growText(t)

  // Ring numbers, along one axis, just inside each ring.
  let side = settings.ringSide
  if (sector !== 'full' && side === 'down') side = sector === 'half' ? 'right' : 'up'
  if (sector === 'quarter' && side === 'left') side = 'right'
  const ringNumbers: Text[] = []
  if (settings.ringEvery) {
    for (let k = settings.ringEvery; k <= rings; k += settings.ringEvery) {
      const a = k * ring
      const text = numberText(k * step, ringNumbering)
      const at: Record<typeof side, Text> = {
        right: { x: a - 3, y: fs + 3, text, anchor: 'end' },
        left: { x: -a + 3, y: fs + 3, text, anchor: 'start' },
        up: { x: -5, y: -a + fs + 1, text, anchor: 'end' },
        down: { x: -5, y: a - 4, text, anchor: 'end' },
      }
      ringNumbers.push({ ...at[side], x: round(at[side].x), y: round(at[side].y) })
    }
  }
  for (const t of ringNumbers) growText(t)

  // What the teacher graphed.
  const lines: Line[] = []
  const dots: (Point & { color: string; cross: boolean })[] = []
  const pointNames: (Point & { name: string; coords: string; color: string })[] = []
  // A point's r and θ: thin lines from the pole and an arc for θ, the right triangle to x and y, and their letters.
  const guides: { d: string; color: string; dashed: boolean }[] = []
  const guideHeads: { d: string; color: string }[] = []
  const guideMarks: Mark[] = []
  const notes: (string | null)[] = []
  const rows = settings.equations ?? []
  const reads: (ReadRow | null)[] = rows.map((r) => readRow(r.text, unit))

  reads.forEach((read, i) => {
    const row = rows[i]
    const { size, ...stroke } = strokeOf(row)
    notes.push(read?.problem ?? null)
    if (!read || read.problem) return

    if (read.curve) {
      const pieces = piecesOf(read.curve)
      let drawn = false
      for (const piece of pieces) {
        let runs = trace(piece.g, piece.range, place, inSector)
        if (!read.curve.range) runs = joinEnds(runs, piece.range)
        drawn ||= runs.length > 0
        const total = runs.reduce((sum, run) => sum + lengthOf(run), 0)
        runs.forEach((run, k) => {
          let pts: Point[] = run
          const heads: string[] = []
          const closed = Math.hypot(pts[0].x - pts.at(-1)!.x, pts[0].y - pts.at(-1)!.y) < 0.01
          // Where θ ends, the curve's last point, an arrowhead (unless that's off the figure).
          const last = k === runs.length - 1 && run.at(-1)!.t === piece.range.to
          if (row.dir === 'end' && last && lengthOf(pts) > HEAD * size * 2.5) ({ pts } = arrowAt(pts, heads, size))
          if (row.dir === 'along' && total > HEAD * size * 8) {
            // Three arrowheads spread along the whole curve, each on the run it falls in.
            const before = runs.slice(0, k).reduce((sum, r) => sum + lengthOf(r), 0)
            const here = lengthOf(run)
            for (const f of [1 / 6, 1 / 2, 5 / 6]) {
              const at = total * f - before
              if (at >= 0 && at < here) {
                const h = headAlong(run, at, size)
                if (h) heads.push(h)
              }
            }
          }
          lines.push({ d: pathOf(pts) + (closed && !heads.length ? 'Z' : ''), heads, ...stroke })
        })
      }
      if (!drawn) notes[i] = 'This curve is outside the rings. Add rings, or count by a bigger number.'
      return
    }

    if (read.line !== undefined) {
      // θ = c: a line through the pole, both ways, as r can be negative.
      const ends = [read.line, read.line + Math.PI].map((a) => (inAngle(a) ? { x: R * Math.cos(a), y: -R * Math.sin(a) } : { x: 0, y: 0 }))
      if (ends[0].x || ends[0].y || ends[1].x || ends[1].y) lines.push({ d: pathOf([ends[1], ends[0]]), heads: [], ...stroke })
      return
    }

    const off: string[] = []
    for (const p of read.points ?? []) {
      const at = place(p.t, p.r)
      const coords = `(${niceText(p.r, ringNumbering)}, ${angleText(p)})`
      if (!inSector(at)) {
        off.push(p.name ?? coords)
        continue
      }
      dots.push({ x: round(at.x), y: round(at.y), color: stroke.color, cross: row.point === 'cross' })
      const shown = row.names === 'coords' ? coords : ''
      if (p.name || shown) pointNames.push({ x: round(at.x + NAME_GAP), y: round(at.y - NAME_GAP), name: p.name ?? '', coords: shown, color: stroke.color })
      if (row.guide !== 'none') guidesFor(p, at, stroke.color, row.guide)
    }
    if (off.length) notes[i] = `${off.join(', ')} ${off.length > 1 ? 'are' : 'is'} past the outer ring or outside the graph. Add rings, or count by a bigger number.`
  })

  /** How a point's θ is written: as it was typed, in degrees or π. */
  function angleText(p: PolarPoint) {
    return p.numbering === 'degree' ? niceText(p.t / DEG, 'degree') : niceText(p.t, p.numbering === 'decimal' ? 'decimal' : p.numbering)
  }

  function guidesFor(p: PolarPoint, at: Point, color: string, kind: 'polar' | 'triangle') {
    const len = Math.abs(p.r) * scale
    if (len < 1) return
    const seg = (a: Point, b: Point, dashed = false) => guides.push({ d: pathOf([a, b]), color, dashed })
    const pole = { x: 0, y: 0 }
    seg(pole, at)
    // A negative r: the way θ points, dashed out to the same distance, and the point the other way.
    if (p.r < 0) seg(pole, { x: len * Math.cos(p.t), y: -len * Math.sin(p.t) }, true)
    // θ's arc, from the polar axis round to θ, with an arrowhead.
    const a = Math.min(ARC, len * 0.6)
    const sweep = p.t % TAU
    if (Math.abs(sweep) > 0.02) {
      const arc = arcPath(a, sweep)
      guides.push({ d: arc.d, color, dashed: false })
      const { end, tangent: u } = arc
      const [h, w] = [7, 3.2]
      const base = { x: end.x - u.x * h, y: end.y - u.y * h }
      guideHeads.push({
        d: `M${round(end.x)},${round(end.y)} L${round(base.x - u.y * w)},${round(base.y + u.x * w)} L${round(base.x + u.y * w)},${round(base.y - u.x * w)} z`,
        color,
      })
      const mid = sweep / 2
      const d = a + fs * 0.6
      guideMarks.push({ x: round(d * Math.cos(mid)), y: round(-d * Math.sin(mid) + fs * 0.4), text: 'θ', color, anchor: 'middle' })
    }
    if (kind !== 'triangle') return
    // The right triangle: x along the polar axis, y straight up or down to the point, r from the pole.
    if (Math.abs(at.x) < 1 || Math.abs(at.y) < 1) return
    const foot = { x: at.x, y: 0 }
    seg(pole, foot)
    seg(foot, at)
    const q = Math.min(9, Math.abs(at.x) / 3, Math.abs(at.y) / 3)
    const [toPole, toPoint] = [-Math.sign(at.x) * q, Math.sign(at.y) * q]
    guides.push({ d: `M${round(foot.x + toPole)},0 L${round(foot.x + toPole)},${round(toPoint)} L${round(foot.x)},${round(toPoint)}`, color, dashed: false })
    const big = fs * 1.2
    // x inside the triangle, just off its leg, clear of the ring numbers under the axis.
    guideMarks.push({ x: round(at.x / 2), y: round(at.y < 0 ? -6 : big), text: 'x', color, anchor: 'middle' })
    guideMarks.push({ x: round(at.x + Math.sign(at.x) * 7), y: round(at.y / 2 + big * 0.35), text: 'y', color, anchor: at.x > 0 ? 'start' : 'end' })
    // r beside the middle of its line, on the side away from the triangle.
    const n = { x: at.y / len, y: -at.x / len } // a unit normal to the line from the pole
    const side = n.x * (foot.x - at.x / 2) + n.y * (foot.y - at.y / 2) > 0 ? -1 : 1
    guideMarks.push({ x: round(at.x / 2 + side * n.x * 11), y: round(at.y / 2 + side * n.y * 11 + big * 0.35), text: 'r', color, anchor: 'middle' })
  }

  for (const p of pointNames) growText({ x: p.x, y: p.y, text: p.name + p.coords, anchor: 'start' }, fs * 1.2)
  for (const m of guideMarks) growText(m, fs * 1.2)

  // The graph of r against θ, beside the polar graph.
  const rGraph = settings.rGraph === 'beside' ? buildRGraph(settings, reads, rows, step, ringNumbering) : null

  // The title across the top, then the two graphs side by side, centered on each other.
  const title = settings.titleMode === 'text' ? settings.title.trim() : ''
  const titleRow = title || settings.titleMode === 'blank' ? fs * 1.6 + 14 : 0
  const polarW = box.x1 - box.x0 + 2 * PAD
  const polarH = box.y1 - box.y0 + 2 * PAD
  const graphW = rGraph ? rGraph.width + GAP : 0
  const height = titleRow + Math.max(polarH, rGraph?.height ?? 0)
  const width = graphW + polarW
  const bodyTop = titleRow
  const bodyH = height - titleRow
  const origin = { x: round(graphW + PAD - box.x0), y: round(bodyTop + (bodyH - polarH) / 2 + PAD - box.y0) }
  const titleY = PAD + fs * 1.6

  return {
    width: round(width),
    height: round(height),
    fs,
    title: title ? { x: round(width / 2), y: round(titleY), text: title } : null,
    titleBlank: settings.titleMode === 'blank' ? { x1: round(width / 2 - Math.min(130, width / 3)), x2: round(width / 2 + Math.min(130, width / 3)), y: round(titleY) } : null,
    polar: {
      origin,
      gridlines: settings.gridlines !== 'none',
      rings: ringPaths,
      spokes: spokePaths.join(''),
      ticks: ticks.join(''),
      axes,
      line: { color: style.block, width: style.blockWidth, axisWidth: round(style.axisWidth * 0.6) },
      angleLabels,
      ringNumbers,
    },
    lines,
    dots,
    pointNames,
    guides,
    guideHeads,
    guideMarks,
    rGraph: rGraph ? { ...rGraph, origin: { x: 0, y: round(bodyTop + (bodyH - rGraph.height) / 2) } } : null,
    notes,
  }
}

/**
 * The graph of r against θ, on a coordinate grid: θ across, over 0 to 2π (or
 * 0° to 360°) and any θ range typed, r up and down to the polar graph's outer
 * ring, and below 0 when r goes negative. A curve with no θ range of its own
 * is drawn right across, even where the polar graph stops (a rose with an odd
 * number of petals at π); r² = f(θ) is drawn as both its square roots.
 */
function buildRGraph(settings: Settings, reads: (ReadRow | null)[], rows: Row[], ringStep: number, ringNumbering: Numbering) {
  const degrees = angleUnit(settings) === 'degrees'
  const curves = reads.map((r, i) => ({ curve: r?.curve, row: rows[i] })).filter((c) => c.curve)
  let lo = 0
  let hi = TAU
  for (const { curve } of curves) if (curve!.range) [lo, hi] = [Math.min(lo, curve!.range.from), Math.max(hi, curve!.range.to)]
  const span = hi - lo
  const stepT = span <= TAU + 1e-9 ? Math.PI / 4 : span <= 2 * TAU + 1e-9 ? Math.PI / 2 : span <= 4 * TAU + 1e-9 ? Math.PI : TAU
  const start = Math.floor(lo / stepT + 1e-9) * stepT
  const blocks = Math.ceil((hi - start) / stepT - 1e-9)
  const maxR = settings.rings * ringStep
  const full: Range = { from: start, to: start + blocks * stepT }
  const piecesFor = (c: NonNullable<ReadRow['curve']>) => {
    const range = c.range ?? full
    if (c.kind === 'r') return [{ g: c.f, range }]
    return piecesOf({ ...c, range }) // a range given: both square roots
  }
  // Negative r, anywhere on the curves (or nothing graphed yet), takes the r-axis below 0.
  const negative =
    !curves.length ||
    curves.some(({ curve }) =>
      piecesFor(curve!).some(({ g, range }) => {
        for (let k = 0; k <= 720; k++) {
          const v = g(range.from + ((range.to - range.from) * k) / 720)
          if (v !== null && v < -1e-9) return true
        }
        return false
      }),
    )
  const toUnit = (t: number) => (degrees ? t / DEG : t)
  const gridSettings: GridSettings = {
    xEvery: stepT < Math.PI / 2 ? 2 : 1,
    yEvery: Math.max(1, settings.ringEvery) * (settings.rings * (negative ? 2 : 1) > 12 && settings.ringEvery === 1 ? 2 : 1),
    title: '', titleMode: 'none', xTitle: '', xTitleMode: 'none', yTitle: '', yTitleMode: 'none',
    xLabel: 'θ', xLabelMode: 'text', yLabel: 'r', yLabelMode: 'text',
    xStartCap: 'none', xEndCap: 'triangle', yStartCap: negative ? 'triangle' : 'none', yEndCap: 'triangle',
    minor: 0, labelSize: settings.labelSize,
  }
  const g = layoutGrid(gridSettings, {
    x: { start: toUnit(start), step: toUnit(stepT), blocks, numbering: degrees ? 'degree' : 'pi' },
    y: { start: negative ? -maxR : 0, step: ringStep, blocks: settings.rings * (negative ? 2 : 1), numbering: ringNumbering },
  })
  const { px, box, ...grid } = g
  const inside = (p: Point) =>
    p.x >= grid.grid.x - 1e-6 && p.x <= grid.grid.x + grid.grid.w + 1e-6 && p.y >= grid.grid.y - 1e-6 && p.y <= grid.grid.y + grid.grid.h + 1e-6
  const lines: Line[] = []
  for (const { curve, row } of curves) {
    const { size: _, ...stroke } = strokeOf(row)
    for (const { g: f, range } of piecesFor(curve!)) {
      for (const run of trace(f, range, (t, r) => px({ x: toUnit(t), y: r }), inside)) lines.push({ d: pathOf(run), heads: [], ...stroke })
    }
  }
  // The axes' arrowheads, at the ends with a cap.
  const T = 6
  const heads = [
    `M${round(grid.xAxis.x2)},${round(grid.xAxis.y)} l${-2 * T},${-T} v${2 * T} z`,
    `M${round(grid.yAxis.x)},${round(grid.yAxis.y2)} l${-T},${2 * T} h${2 * T} z`,
    ...(negative ? [`M${round(grid.yAxis.x)},${round(grid.yAxis.y1)} l${-T},${-2 * T} h${2 * T} z`] : []),
  ]
  return { ...grid, lines, heads }
}
