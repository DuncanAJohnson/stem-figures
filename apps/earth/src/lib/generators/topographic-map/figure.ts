// The Topographic Map figure as drawing data: contour lines traced from a
// seeded land field (index contours bold and labeled in gaps), hachures on
// depression contours, the stream, hilltop ×'s, lettered points sitting on
// contour lines, line A–B and the profile grid under the map, and the scale,
// north arrow and contour-interval note. Also the answer key: the interval,
// each point's elevation and the gradient between the first two.
//
// The teacher places the lettered points by clicking the map: a click near a
// contour line snaps onto it (so its elevation is exact); one farther from any
// line stays put and its elevation is given as between two contours.

import { seededRandom } from '$shared/particles/random'
import { allIsolines, hachures, isIndex, labelOnLine, levelsBetween, spotValues, type Isoline } from '$lib/contour/contour'
import { land, profile as profileOf, range, sample, type Field, type Land, type Terrain } from '$lib/contour/field'
import { alongLine, arrow, distance, lengthOf, pathThrough, r1, type Point } from '$lib/shared/geom'
import { contourIntervalNote, formatDistance, KM_PER_MI, northArrow, scaleBar } from '$lib/shared/mapFrame'
import { boxAround, boxesMeet, boxInside, letter, placeLabel, segmentHits, segmentsOf, textBox, type Box, type Segment } from '$lib/shared/placement'
import { readSpots, STEEP_SIDES, TERRAIN_NAMES, type TerrainChoice, type TopoSettings } from './settings'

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
/** A click this close to a contour line (in figure pixels) lands on the line. */
export const SNAP = 10
/** Line A–B shorter than this falls back to the line across the middle. */
export const MIN_LINE = 80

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
/** A lettered point: on a contour (`level`), or between two (`level` null, `between` the contours either side). */
export interface LetteredPoint extends Placed {
  level: number | null
  between: [number, number]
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
  /** The levels of the drawn contours that carry hachures, for the answer key. */
  hachuredLevels: number[]
  stream: { d: string; arrow: { shaft: string; head: string } | null } | null
  peaks: { at: Point; elevation: Placed | null }[]
  points: LetteredPoint[]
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

/** Line A–B's ends in grid units: the teacher's, or one across the middle of the land. */
export function lineEnds(s: TopoSettings, L: Land): [Point, Point] {
  const ends = readSpots(s.line, 2)
  if (ends.length === 2 && distance(ends[0], ends[1]) >= MIN_LINE) return [{ x: ends[0].x / K, y: ends[0].y / K }, { x: ends[1].x / K, y: ends[1].y / K }]
  const rnd = seededRandom(s.seed * 13 + 5)
  const centers = L.peaks.length ? L.peaks : L.depression ? [L.depression] : [{ x: NX / 2, y: NY / 2 }]
  const cy = centers.reduce((t, p) => t + p.y, 0) / centers.length
  const y0 = Math.min(NY * 0.8, Math.max(NY * 0.2, cy + (rnd() - 0.5) * NY * 0.12))
  const tilt = (rnd() - 0.5) * NY * 0.25
  return [
    { x: NX * 0.1, y: Math.min(NY * 0.9, Math.max(NY * 0.1, y0 - tilt / 2)) },
    { x: NX * 0.9, y: Math.min(NY * 0.9, Math.max(NY * 0.1, y0 + tilt / 2)) },
  ]
}

/** The nearest spot on a contour line within SNAP pixels of `p` (all in px), or `p` itself if none is that close. */
export function snapToContour(lines: { line: Isoline; pts: Point[] }[], p: Point): { at: Point; level: number | null } {
  let best: { at: Point; level: number | null } = { at: p, level: null }
  let bestD = SNAP
  for (const { line, pts } of lines) {
    const ring = line.closed ? [...pts, pts[0]] : pts
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1]
      const b = ring[i]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
      const q = { x: a.x + dx * t, y: a.y + dy * t }
      const d = distance(p, q)
      if (d < bestD) {
        bestD = d
        best = { at: { x: r1(q.x), y: r1(q.y) }, level: line.level }
      }
    }
  }
  return best
}

/** A point's elevation as the answer key and the settings panel say it. */
export const elevationOf = (p: LetteredPoint, unit: string) =>
  p.level !== null ? `${fmt(p.level)} ${unit}` : `between ${fmt(p.between[0])} and ${fmt(p.between[1])} ${unit}`

/** Does the segment cross a text box turned to lie along its contour? Tested in the label's own frame, so a tilted label isn't judged by its larger upright bounds. */
function hitsTurnedLabel(at: Point, halfWidth: number, halfHeight: number, angleDeg: number, sg: Segment): boolean {
  const a = (-angleDeg * Math.PI) / 180
  const turn = (x: number, y: number) => ({ x: (x - at.x) * Math.cos(a) - (y - at.y) * Math.sin(a), y: (x - at.x) * Math.sin(a) + (y - at.y) * Math.cos(a) })
  const p = turn(sg.x1, sg.y1)
  const q = turn(sg.x2, sg.y2)
  return segmentHits(boxAround({ x: 0, y: 0 }, halfWidth, halfHeight), { x1: p.x, y1: p.y, x2: q.x, y2: q.y })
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
  const hitsLines = (hits: (sg: Segment) => boolean, skip = -1) => segsOf.some((segs, i) => i !== skip && segs.some(hits))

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
    lineGrid = lineEnds(s, L)
    const a = px(lineGrid[0])
    const b = px(lineGrid[1])
    lineSegs = [{ x1: a.x, y1: a.y, x2: b.x, y2: b.y }]
    // Each letter just beyond its end of the line, kept on the map.
    const len = distance(a, b)
    const beyond = (end: Point, other: Point) => ({
      x: Math.min(MAP_W - 9, Math.max(9, end.x + ((end.x - other.x) / len) * 14)),
      y: Math.min(MAP_H - 10, Math.max(10, end.y + ((end.y - other.y) / len) * 14)),
    })
    const labels = [
      { text: 'A', anchor: a, at: beyond(a, b) },
      { text: 'B', anchor: b, at: beyond(b, a) },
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

  // Hachures on every contour that rings lower ground (worked out before the
  // lettered points, so a point's letter keeps clear of the ticks).
  let hachurePath = ''
  const hachureSegs: Segment[] = []
  const hachuredLevels: number[] = []
  if (!spotsOnly)
    for (const { line: l } of lines)
      if (ringsLowGround(f, l)) {
        // Checked above; the library's own test is fooled by a hill ring with a pit inside, so it's skipped.
        const ticks = hachures(f, { ...l, level: Number.POSITIVE_INFINITY }, 8.5 / K, 5.5 / K) ?? []
        if (ticks.length) hachuredLevels.push(l.level)
        for (const [p, q] of ticks) {
          hachurePath += `M${r1(p.x * K)} ${r1(p.y * K)}L${r1(q.x * K)} ${r1(q.y * K)}`
          hachureSegs.push(...segmentsOf([px(p), px(q)]))
        }
      }

  // Lettered points where the teacher clicked, each snapped onto a nearby contour line.
  const points: TopoFigure['points'] = []
  if (!spotsOnly) {
    const first = profileView ? 2 : 0
    const spots = readSpots(s.points)
    const snapped = spots.map((p) => snapToContour(lines, p))
    for (const c of snapped) taken.push(boxAround(c.at, 5, 5))
    snapped.forEach((c, i) => {
      const text = letter(first + i)
      const value = c.level ?? sample(f, c.at.x / K, c.at.y / K)
      const lo = Math.floor(value / ci) * ci
      const placed = placeLabel(c.at, text, LETTER_SIZE, 3, { segments: [...allSegs, ...lineSegs, ...streamSegs, ...hachureSegs], boxes: taken, within: inner })
      taken.push(placed.box)
      points.push({ text, anchor: c.at, at: placed.at, level: c.level, between: [lo, lo + ci] })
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
        const hits = (sg: Segment) => hitsTurnedLabel(spot.at, halfWidth, halfHeight, spot.angle, sg)
        if (hitsLines(hits, i) || [...lineSegs, ...streamSegs].some(hits)) continue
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
    const x = Math.max(64, Math.min(line.a.x, line.b.x))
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
    width: Math.max(MAP_W, profile ? profile.x + profile.width + 12 : 0),
    height,
    contours,
    labels,
    hachures: hachurePath,
    hachuredLevels,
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
  if (fig.points.length) out.push(fig.points.map((p) => (p.level !== null ? `${p.text} = ` : `${p.text}: `) + elevationOf(p, u)).join(', '))
  const [a, b] = fig.points
  if (a && b && a.level !== null && b.level !== null && a.level !== b.level) {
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
  // From the hachured rings actually drawn, so a tiny ring left off the map doesn't count.
  if (fig.hachuredLevels.length) {
    const deepest = Math.min(...fig.hachuredLevels)
    out.push(`Lowest possible elevation in the depression: ${fmt(deepest - ci + 1)} ${u}`)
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
  const n = s.view === 'map' && s.spots ? 0 : readSpots(s.points).length
  if (n) parts.push(`${n} lettered point${n === 1 ? '' : 's'}`)
  if (s.view === 'profile') parts.push(s.profile === 'drawn' ? 'with its profile along A–B' : s.profile === 'blank' ? 'with a blank profile grid for A–B' : 'with line A–B')
  return parts.join(', ') + '.'
}
