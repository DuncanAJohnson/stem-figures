// The Topographic Map figure as drawing data: contour lines traced from a
// seeded land field (index contours bold and labeled in gaps), hachures on
// depression contours, the stream, hilltop ×'s, lettered points sitting on
// contour lines, line A–B and the profile grid under the map, and the scale,
// north arrow and contour-interval note. Also the answer key: the interval,
// each point's elevation and the gradient between the first two.

import { seededRandom } from '$shared/particles/random'
import { allIsolines, hachures, isIndex, labelOnLine, levelsBetween, spotValues, type Isoline } from '$lib/contour/contour'
import { land, profile as profileOf, range, sample, type Field, type Land, type Terrain } from '$lib/contour/field'
import { alongLine, arrow, distance, lengthOf, pathThrough, r1, type Point } from '$lib/shared/geom'
import { contourIntervalNote, formatDistance, KM_PER_MI, northArrow, scaleBar } from '$lib/shared/mapFrame'
import { boxAround, boxesMeet, boxInside, letter, placeLabel, segmentHits, segmentsOf, textBox, type Box, type Segment } from '$lib/shared/placement'
import { STEEP_SIDES, TERRAIN_NAMES, type TerrainChoice, type TopoSettings } from './settings'

/** The land grid: 120 × 84 points, the map's shape (fine enough for sharp V's at the stream). */
export const NX = 120
export const NY = 84
export const MAP_W = 600
/** Pixels per grid step. */
export const K = MAP_W / (NX - 1)
export const MAP_H = (NY - 1) * K

const KINDS: Terrain[] = ['hill', 'twoPeaks', 'ridge', 'valley', 'depression', 'steep']
const LABEL_SIZE = 11
const LETTER_SIZE = 15

/** The terrain drawn: Random picks one from the seed. */
export function terrainOf(choice: TerrainChoice, seed: number): Terrain {
  if (choice !== 'random') return choice
  return KINDS[Math.floor(seededRandom(seed * 7 + 3)() * KINDS.length)]
}

/** The map is 2 km across in meters, 2 mi across in feet. */
export const mapKm = (s: TopoSettings) => (s.unit === 'm' ? 2 : 2 * KM_PER_MI)
/** The distance unit for gradients: km with meters, mi with feet. */
export const distanceUnit = (s: TopoSettings) => (s.unit === 'm' ? 'km' : 'mi')

/** The land for the settings: from the base up to about `relief` contours above it. */
export function landOf(s: TopoSettings): Land & { kind: Terrain } {
  const kind = terrainOf(s.terrain, s.seed)
  const ci = Number(s.interval)
  const top = s.base + (s.relief + 0.6) * ci
  const L = land(kind, NX, NY, s.base, top, s.seed, s.steepSide)
  // The valley's stream cuts below the base; lift the land so the base is its lowest point.
  const low = range(L.field).min
  if (low < s.base) L.field = { ...L.field, values: L.field.values.map((v) => v + s.base - low) }
  return { kind, ...L }
}

const px = (p: Point): Point => ({ x: p.x * K, y: p.y * K })
const fmt = (v: number) => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-US') : String(Math.round(v)))

/** Does the downhill side of this closed contour face inward everywhere? Then it rings a depression. */
export function ringsLowGround(f: Field, line: Isoline): boolean {
  if (!line.closed || line.points.length < 4) return false
  const pts = line.points
  let area = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % pts.length]
    area += p.x * q.y - q.x * p.y
  }
  const sign = area > 0 ? 1 : -1
  let inwardDown = 0
  let tested = 0
  for (let i = 0; i < pts.length; i += 3) {
    const p = pts[i]
    const q = pts[(i + 1) % pts.length]
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1
    // The left-hand normal points inward on a ring with positive area.
    const n = { x: (-(q.y - p.y) / len) * sign, y: ((q.x - p.x) / len) * sign }
    const inside = sample(f, p.x + n.x * 0.4, p.y + n.y * 0.4)
    const outside = sample(f, p.x - n.x * 0.4, p.y - n.y * 0.4)
    tested++
    if (inside < outside) inwardDown++
  }
  return tested > 0 && inwardDown / tested > 0.8
}

/** The highest grid point near a peak, by climbing from it. */
export function climb(f: Field, start: Point): { at: Point; value: number } {
  let at = { x: Math.round(start.x), y: Math.round(start.y) }
  for (let step = 0; step < 200; step++) {
    let best = at
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const q = { x: Math.min(NX - 1, Math.max(0, at.x + dx)), y: Math.min(NY - 1, Math.max(0, at.y + dy)) }
        if (sample(f, q.x, q.y) > sample(f, best.x, best.y)) best = q
      }
    if (best === at) break
    at = best
  }
  return { at, value: sample(f, at.x, at.y) }
}

export interface ContourLine {
  level: number
  index: boolean
  /** Path data: the whole line, or the pieces either side of its label. */
  d: string
}
export interface ContourLabel {
  at: Point
  angle: number
  /** null: a blank box for students to fill in. */
  text: string | null
  width: number
}
export interface Placed {
  text: string
  anchor: Point
  at: Point
}
export interface ProfileGrid {
  x: number
  y: number
  width: number
  height: number
  rows: { y: number; label: string | null }[]
  curve: string | null
  dots: Point[]
  axisTitle: string
}

export interface TopoFigure {
  width: number
  height: number
  contours: ContourLine[]
  labels: ContourLabel[]
  hachures: string
  stream: { d: string; arrow: { shaft: string; head: string } | null } | null
  peaks: { at: Point; elevation: Placed | null }[]
  points: (Placed & { level: number })[]
  line: { a: Point; b: Point; labels: Placed[] } | null
  spots: (Placed & { value: number })[]
  scales: { y: number; segments: { from: number; to: number; filled: boolean }[]; ticks: { px: number; label: string }[]; unit: string }[]
  north: { from: Point; to: Point; n: Point } | null
  intervalNote: { at: Point; text: string } | null
  profile: ProfileGrid | null
}

/** Where to try a label: a ring is turned to start a fifth further round each time; a line is cut to one part of it. */
const RING_TRIES = [0, 0.2, 0.4, 0.6, 0.8].map((t) => [t, 1] as const)
const LINE_TRIES = [[0, 1], [0, 0.55], [0.45, 1], [0, 0.35], [0.65, 1]] as const

/** A label spot on a line (library labelOnLine), on the ring turned by `from`, or on the stretch `from`–`to` of an open line. */
function labelSpot(pts: Point[], closed: boolean, [from, to]: readonly [number, number], width: number) {
  if (closed) {
    const shift = Math.floor(from * pts.length)
    return labelOnLine([...pts.slice(shift), ...pts.slice(0, shift)], true, width)
  }
  const i0 = Math.floor(from * (pts.length - 1))
  const i1 = Math.ceil(to * (pts.length - 1))
  const spot = labelOnLine(pts.slice(i0, i1 + 1), false, width)
  if (!spot || spot.pieces.length !== 2) return i0 === 0 && i1 === pts.length - 1 ? spot : null
  return { ...spot, pieces: [[...pts.slice(0, i0), ...spot.pieces[0]], [...spot.pieces[1], ...pts.slice(i1 + 1)]] }
}

/** A rotated text box's axis-aligned bounds. */
function turnedBox(at: Point, halfWidth: number, halfHeight: number, angleDeg: number): Box {
  const a = (angleDeg * Math.PI) / 180
  const hw = Math.abs(Math.cos(a)) * halfWidth + Math.abs(Math.sin(a)) * halfHeight
  const hh = Math.abs(Math.sin(a)) * halfWidth + Math.abs(Math.cos(a)) * halfHeight
  return boxAround(at, hw, hh)
}

/** Everything the map shows, in px with the map's top left at (0, 0). */
export function buildTopo(s: TopoSettings): TopoFigure {
  const ci = Number(s.interval)
  const L = landOf(s)
  const f = L.field
  const { min, max } = range(f)
  const every = s.indexEvery === 'none' ? 0 : Number(s.indexEvery)
  const mapBox: Box = { left: 0, top: 0, right: MAP_W, bottom: MAP_H }
  const inner: Box = { left: 3, top: 3, right: MAP_W - 3, bottom: MAP_H - 3 }
  const profileView = s.view === 'profile'
  const spotsOnly = !profileView && s.spots

  // Contour lines, without the tiny loops nobody can read.
  const lines = allIsolines(f, levelsBetween(min, max, ci))
    .map((line) => ({ line, pts: line.points.map(px) }))
    .filter(({ pts, line }) => lengthOf(line.closed ? [...pts, pts[0]] : pts) > 36)
  const segsOf = lines.map(({ pts, line }) => segmentsOf(line.closed ? [...pts, pts[0]] : pts))
  const allSegs = segsOf.flat()
  const hitsLines = (b: Box, skip = -1) => segsOf.some((segs, i) => i !== skip && segs.some((sg) => segmentHits(b, sg)))

  const taken: Box[] = []

  // Stream (valley only): the course from upstream, with a flow arrow beside its lower end.
  let stream: TopoFigure['stream'] = null
  let streamSegs: Segment[] = []
  if (L.stream && s.stream) {
    const course = L.stream.filter((p) => p.y >= 0 && p.y <= NY - 1).map(px)
    streamSegs = segmentsOf(course)
    let flow: { shaft: string; head: string } | null = null
    if (s.flowArrow) {
      const len = lengthOf(course)
      const [from, to] = alongLine(course, len * 0.12, len * 0.72)
      // Beside the stream, pointing downstream.
      const off = (p: Point, a: number) => ({ x: p.x - Math.sin(a) * 18, y: p.y + Math.cos(a) * 18 })
      if (from && to) {
        const a = off(from.at, from.angle)
        const b = off(to.at, to.angle)
        flow = arrow(a, b, 9)
        taken.push({ left: Math.min(a.x, b.x) - 6, top: Math.min(a.y, b.y) - 6, right: Math.max(a.x, b.x) + 6, bottom: Math.max(a.y, b.y) + 6 })
      }
    }
    stream = { d: pathThrough(course), arrow: flow }
  }

  // Line A–B for the profile, across the middle of the land.
  let line: TopoFigure['line'] = null
  let lineSegs: Segment[] = []
  let lineGrid: [Point, Point] | null = null
  if (profileView) {
    const rnd = seededRandom(s.seed * 13 + 5)
    const centers = L.peaks.length ? L.peaks : L.depression ? [L.depression] : [{ x: NX / 2, y: NY / 2 }]
    const cy = centers.reduce((t, p) => t + p.y, 0) / centers.length
    const y0 = Math.min(NY * 0.8, Math.max(NY * 0.2, cy + (rnd() - 0.5) * NY * 0.12))
    const tilt = (rnd() - 0.5) * NY * 0.25
    lineGrid = [
      { x: NX * 0.1, y: Math.min(NY * 0.9, Math.max(NY * 0.1, y0 - tilt / 2)) },
      { x: NX * 0.9, y: Math.min(NY * 0.9, Math.max(NY * 0.1, y0 + tilt / 2)) },
    ]
    const a = px(lineGrid[0])
    const b = px(lineGrid[1])
    lineSegs = [{ x1: a.x, y1: a.y, x2: b.x, y2: b.y }]
    const labels = [
      { text: 'A', anchor: a, at: { x: a.x - 13, y: a.y } },
      { text: 'B', anchor: b, at: { x: b.x + 13, y: b.y } },
    ]
    for (const l of labels) taken.push(boxAround(l.at, 7, 9), boxAround(l.anchor, 4, 4))
    line = { a, b, labels }
  }

  // Hilltops: an × at each summit, with its elevation beside it.
  const peaks: TopoFigure['peaks'] = []
  if (!spotsOnly && s.hilltop !== 'none')
    for (const p of L.peaks) {
      const top = climb(f, p)
      const at = px(top.at)
      if (!boxInside(boxAround(at, 8, 8), inner)) continue
      const box = boxAround(at, 8, 8)
      taken.push(box)
      let elevation: Placed | null = null
      if (s.hilltop === 'elevation') {
        const text = fmt(top.value)
        const placed = placeLabel(at, text, 12, 6, { segments: [...allSegs, ...lineSegs, ...streamSegs], boxes: taken, within: inner })
        taken.push(placed.box)
        elevation = { text, anchor: at, at: placed.at }
      }
      peaks.push({ at, elevation })
    }

  // Lettered points, each on a contour line so its elevation can be read exactly.
  const points: TopoFigure['points'] = []
  if (!spotsOnly && s.points > 0) {
    const rnd = seededRandom(s.seed * 31 + 17)
    const candidates: { at: Point; level: number }[] = []
    for (const { pts, line: l } of lines)
      for (const m of alongLine(l.closed ? [...pts, pts[0]] : pts, 26))
        if (boxInside(boxAround(m.at, 34, 30), mapBox)) candidates.push({ at: m.at, level: l.level })
    for (let i = candidates.length - 1; i > 0; i--) {
      const k = Math.floor(rnd() * (i + 1))
      ;[candidates[i], candidates[k]] = [candidates[k], candidates[i]]
    }
    const chosen: { at: Point; level: number }[] = []
    for (const c of candidates) {
      if (chosen.length === s.points) break
      if (chosen.some((q) => distance(q.at, c.at) < 80)) continue
      if (peaks.some((p) => distance(p.at, c.at) < 36)) continue
      if (line && (distance(line.a, c.at) < 40 || distance(line.b, c.at) < 40 || segmentHits(boxAround(c.at, 14, 14), lineSegs[0]))) continue
      if (stream && streamSegs.some((sg) => segmentHits(boxAround(c.at, 8, 8), sg))) continue
      // The first two differ in elevation, so there is a gradient between them.
      if (chosen.length === 1 && c.level === chosen[0].level) continue
      chosen.push(c)
    }
    for (const c of chosen) taken.push(boxAround(c.at, 5, 5))
    const first = profileView ? 2 : 0
    chosen.forEach((c, i) => {
      const text = letter(first + i)
      const placed = placeLabel(c.at, text, LETTER_SIZE, 3, { segments: [...allSegs, ...lineSegs, ...streamSegs], boxes: taken, within: inner })
      taken.push(placed.box)
      points.push({ text, anchor: c.at, at: placed.at, level: c.level })
    })
  }

  // Contour labels in gaps along the lines; lines that can't fit one stay whole.
  const contours: ContourLine[] = []
  const labels: ContourLabel[] = []
  const blankLevels = new Set<number>()
  if (s.labels === 'blank') {
    const plain = [...new Set(lines.map(({ line: l }) => l.level))].filter((v) => !isIndex(v, ci, every))
    for (let k = 1; k < plain.length && blankLevels.size < 3; k += 2) blankLevels.add(plain[k])
  }
  const wantsLabel = (level: number) =>
    s.labels === 'all' || ((s.labels === 'index' || s.labels === 'blank') && isIndex(level, ci, every)) || blankLevels.has(level)
  const order = lines.map((_, i) => i).sort((i, j) => Number(isIndex(lines[j].line.level, ci, every)) - Number(isIndex(lines[i].line.level, ci, every)))
  const pieces: (Point[][] | null)[] = lines.map(() => null)
  const labeledLevels = new Set<number>()
  if (!spotsOnly)
    for (const i of order) {
      const { line: l, pts } = lines[i]
      if (!wantsLabel(l.level)) continue
      // One label per level is enough unless the level has several long lines.
      if (labeledLevels.has(l.level) && lengthOf(pts) < 400) continue
      const blank = blankLevels.has(l.level)
      const text = blank ? null : fmt(l.level)
      const { halfWidth, halfHeight } = blank ? { halfWidth: 17, halfHeight: 8 } : textBox(text!, LABEL_SIZE)
      for (const t of l.closed ? RING_TRIES : LINE_TRIES) {
        const spot = labelSpot(pts, l.closed, t, halfWidth * 2)
        if (!spot) continue
        const box = turnedBox(spot.at, halfWidth, halfHeight, spot.angle)
        if (!boxInside(box, inner)) continue
        if (taken.some((b) => boxesMeet(b, box))) continue
        if (hitsLines(box, i) || [...lineSegs, ...streamSegs].some((sg) => segmentHits(box, sg))) continue
        taken.push(box)
        labeledLevels.add(l.level)
        labels.push({ at: spot.at, angle: spot.angle, text, width: halfWidth * 2 })
        pieces[i] = spot.pieces
        break
      }
    }
  if (!spotsOnly)
    lines.forEach(({ line: l, pts }, i) => {
      const d = pieces[i] ? pieces[i]!.map((p) => pathThrough(p)).join('') : pathThrough(pts, l.closed)
      contours.push({ level: l.level, index: isIndex(l.level, ci, every), d })
    })

  // Hachures on every contour that rings lower ground.
  let hachurePath = ''
  if (!spotsOnly)
    for (const { line: l } of lines)
      if (ringsLowGround(f, l))
        // Checked above; the library's own test is fooled by a hill ring with a pit inside, so it's skipped.
        for (const [p, q] of hachures(f, { ...l, level: Number.POSITIVE_INFINITY }, 8.5 / K, 5.5 / K) ?? []) hachurePath += `M${r1(p.x * K)} ${r1(p.y * K)}L${r1(q.x * K)} ${r1(q.y * K)}`

  // Spot elevations for students to contour.
  const spots: TopoFigure['spots'] = []
  if (spotsOnly) {
    const values = spotValues(f, 48, s.seed + 5, 1, 18 / K)
    const dots = values.map((v) => boxAround(px(v.at), 3, 3))
    const boxes = [...taken, ...dots]
    for (const v of values) {
      const anchor = px(v.at)
      const text = fmt(v.value)
      const placed = placeLabel(anchor, text, 11, 2, { boxes, segments: streamSegs, within: inner }, [1, -1])
      boxes.push(placed.box)
      spots.push({ text, anchor, at: placed.at, value: v.value })
    }
  }

  // Under the map: scale bars on the left, the north arrow, the interval note on the right.
  const kmPerPx = mapKm(s) / MAP_W
  const stripTop = MAP_H + 16
  const units = s.scale === 'both' ? (['km', 'mi'] as const) : s.scale === 'none' ? [] : [s.scale]
  const scales = units.map((u, i) => ({ y: stripTop + i * 32, ...scaleBar(kmPerPx, u, 150), unit: u }))
  const north = s.north ? northArrow({ x: MAP_W / 2, y: stripTop + 40 }, 28) : null
  const intervalNote = s.showInterval ? { at: { x: MAP_W, y: stripTop + 12 }, text: contourIntervalNote(ci, s.unit) } : null
  const stripBottom = stripTop + Math.max(units.length * 32 + 4, north ? 44 : 0, intervalNote ? 18 : 0)

  // The profile grid: as wide as A–B, rows every contour interval covering the line's whole range.
  let profile: ProfileGrid | null = null
  let height = stripBottom
  if (profileView && lineGrid && line && s.profile !== 'line') {
    const along = profileOf(f, lineGrid[0], lineGrid[1], 240)
    const lo = Math.floor(Math.min(...along.map((p) => p.value)) / ci) * ci
    let hi = Math.ceil(Math.max(...along.map((p) => p.value)) / ci) * ci
    if (hi <= Math.max(...along.map((p) => p.value))) hi += ci
    const n = Math.round((hi - lo) / ci)
    const rowH = Math.min(22, Math.max(12, 200 / n))
    const width = distance(line.a, line.b)
    const x = Math.max(64, line.a.x)
    const y = stripBottom + 34
    const gh = n * rowH
    const yOf = (v: number) => y + gh - ((v - lo) / (hi - lo)) * gh
    const labelEvery = rowH < 15 ? 2 : 1
    const rows = Array.from({ length: n + 1 }, (_, k) => ({ y: yOf(lo + k * ci), label: k % labelEvery === 0 || k === n ? fmt(lo + k * ci) : null }))
    let curve: string | null = null
    const dots: Point[] = []
    if (s.profile === 'drawn') {
      const total = along.at(-1)!.at
      const xOf = (at: number) => x + (at / total) * width
      curve = pathThrough(along.map((p) => ({ x: xOf(p.at), y: yOf(p.value) })))
      // A dot where the line crosses each contour: the points a student would plot.
      for (let k = 1; k < along.length; k++) {
        const p = along[k - 1]
        const q = along[k]
        for (let v = lo + ci; v < hi; v += ci)
          if ((p.value - v) * (q.value - v) < 0) {
            const t = (v - p.value) / (q.value - p.value)
            dots.push({ x: xOf(p.at + (q.at - p.at) * t), y: yOf(v) })
          }
      }
    }
    profile = { x, y, width, height: gh, rows, curve, dots, axisTitle: `Elevation (${s.unit})` }
    height = y + gh + 26
  }

  return {
    width: MAP_W,
    height,
    contours,
    labels,
    hachures: hachurePath,
    stream,
    peaks,
    points,
    line,
    spots,
    scales,
    north,
    intervalNote,
    profile,
  }
}

/** The answer key: interval, point elevations, gradient, and what the terrain asks about. */
export function answerLines(s: TopoSettings, fig: TopoFigure = buildTopo(s)): string[] {
  const L = landOf(s)
  const ci = Number(s.interval)
  const u = s.unit
  const du = distanceUnit(s)
  // The map is 2 km or 2 mi across.
  const perUnit = 2 / MAP_W
  const out = [`Contour interval: ${ci} ${u}`]
  if (fig.points.length) out.push(fig.points.map((p) => `${p.text} = ${fmt(p.level)} ${u}`).join(', '))
  if (fig.points.length >= 2) {
    const [a, b] = fig.points
    const dist = distance(a.anchor, b.anchor) * perUnit
    const rise = Math.abs(a.level - b.level)
    const g = rise / Number(dist.toFixed(2))
    out.push(`Gradient ${a.text} to ${b.text} = ${fmt(rise)} ${u} ÷ ${dist.toFixed(2)} ${du} ≈ ${g.toFixed(g < 10 ? 1 : 0)} ${u}/${du}`)
  }
  if (fig.peaks.length && s.hilltop !== 'elevation') {
    const tops = L.peaks.map((p) => climb(L.field, p).value)
    const top = Math.max(...tops)
    const topContour = Math.ceil(top / ci) * ci - ci
    out.push(`Highest possible elevation of the hilltop: ${fmt(topContour + ci - 1)} ${u}`)
  }
  if (L.depression && !(s.view === 'map' && s.spots)) {
    const lows = allIsolines(L.field, levelsBetween(range(L.field).min, range(L.field).max, ci)).filter((l) => ringsLowGround(L.field, l))
    if (lows.length) {
      const deepest = Math.min(...lows.map((l) => l.level))
      out.push(`Lowest possible elevation in the depression: ${fmt(deepest - ci + 1)} ${u}`)
    }
  }
  if (L.kind === 'valley' && L.stream) out.push('The stream flows south: the V’s point upstream (north).')
  if (L.kind === 'steep') out.push(`Steepest side: ${STEEP_SIDES[s.steepSide].toLowerCase()}, where the contours are closest`)
  if (fig.line) out.push(`A to B: ${formatDistance(Number((distance(fig.line.a, fig.line.b) * perUnit).toFixed(2)))} ${du}`)
  return out
}

/** One sentence for screen readers. */
export function describe(s: TopoSettings): string {
  const kind = terrainOf(s.terrain, s.seed)
  const what = s.view === 'map' && s.spots ? 'Spot elevations' : 'Topographic map'
  const parts = [`${what} of ${TERRAIN_NAMES[kind].toLowerCase()}`, `contour interval ${s.interval} ${s.unit}`]
  if (s.points) parts.push(`${s.points} lettered point${s.points === 1 ? '' : 's'}`)
  if (s.view === 'profile') parts.push(s.profile === 'drawn' ? 'with its profile along A–B' : s.profile === 'blank' ? 'with a blank profile grid for A–B' : 'with line A–B')
  return parts.join(', ') + '.'
}
