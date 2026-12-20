// Weather Map's drawing, worked out from its settings: the weather (pressure
// and temperature fields, the low and high, the fronts and air masses) from
// the shared field library, stretched so the L and H read the teacher's
// central pressures and the temperatures run from their coldest to their
// warmest, isobars or isotherms traced through it at the teacher's interval,
// the H and L at the field's real lowest and highest points, front symbols on the side each front moves toward, lettered points,
// or plotted values sampled from the same field. Every label is placed clear
// of the lines and of each other. Pure: settings in, shapes in px out.

import { seededRandom } from '$shared/particles/random'
import { allIsolines, levelsBetween, smooth, spotValues, toPx } from '$lib/contour/contour'
import { range, sample, valueAt, weather, type Field } from '$lib/contour/field'
import { frontSymbols, type FrontKind, type FrontSymbol } from '$lib/wx/fronts'
import { distance, pathThrough, type Point } from '$lib/shared/geom'
import {
  boxAround, boxInside, boxesMeet, letters, placeLabel, segmentHits, segmentsOf, spreadPoints, textBox,
  type Box, type Segment,
} from '$lib/shared/placement'
import { EDGE_P, hasFronts, intervalOf, type Lines, type WeatherSettings } from './settings'

/** The weather grid, and how many px one grid step is. */
export const NX = 61
export const NY = 41
export const SCALE = 8
export const MAP_W = (NX - 1) * SCALE
export const MAP_H = (NY - 1) * SCALE
/** Room under the map for the note. */
const NOTE_H = 28

export const LINE_SIZE = 12
export const CENTER_SIZE = 30
export const CENTER_P_SIZE = 13
export const AIR_SIZE = 17
export const POINT_SIZE = 15
export const VALUE_SIZE = 11

export interface LineShape {
  level: number
  /** the line as one or two paths, with a gap where its label sits */
  d: string[]
}
export interface Label {
  text: string
  at: Point
  angle: number
}
export interface Center {
  kind: 'H' | 'L'
  at: Point
  /** the central pressure beside the letter, when line labels are on */
  pressure?: { text: string; at: Point }
}
export interface FrontShape {
  kind: FrontKind
  d: string
  symbols: FrontSymbol[]
}
export interface LetteredPoint {
  letter: string
  at: Point
  label: Point
}
export interface PlottedValue {
  text: string
  at: Point
  label: Point
}

export interface WeatherMap {
  width: number
  height: number
  lines: LineShape[]
  dashed: boolean
  lineLabels: Label[]
  centers: Center[]
  fronts: FrontShape[]
  airMasses: Label[]
  points: LetteredPoint[]
  values: PlottedValue[]
  note: string
  answer: string[]
}

const px = (p: Point): Point => ({ x: p.x * SCALE, y: p.y * SCALE })
const MAP: Box = { left: 0, top: 0, right: MAP_W, bottom: MAP_H }
const inset = (b: Box, d: number): Box => ({ left: b.left + d, top: b.top + d, right: b.right - d, bottom: b.bottom - d })

const AIR_NAMES = { cP: 'continental polar (cold, dry)', mT: 'maritime tropical (warm, humid)', cA: 'continental arctic', mP: 'maritime polar', cT: 'continental tropical' }

/** The grid point with the lowest (sign −1) or highest (sign 1) value within `radius` of `near`. */
export function extremeNear(f: Field, near: Point, radius: number, sign: 1 | -1): Point {
  let best = { x: Math.round(near.x), y: Math.round(near.y) }
  for (let j = 0; j < f.ny; j++)
    for (let i = 0; i < f.nx; i++)
      if (Math.hypot(i - near.x, j - near.y) <= radius && sign * (valueAt(f, i, j) - valueAt(f, best.x, best.y)) > 0) best = { x: i, y: j }
  return best
}

/**
 * The field stretched so the value `from` becomes `to` and `fromHi` becomes
 * `toHi`, in a straight line between. Values are rounded to a millionth, so
 * an end the teacher set reads exactly (990, not 989.9999999).
 */
export function rescaled(f: Field, from: number, fromHi: number, to: number, toHi: number): Field {
  const k = (toHi - to) / (fromHi - from || 1)
  const values = f.values.map((v) => Math.round((to + (v - from) * k) * 1e6) / 1e6)
  return { nx: f.nx, ny: f.ny, values }
}

/** Steepness of the field at a grid point, in units per grid step. */
export function gradient(f: Field, p: Point): number {
  const h = 0.5
  return Math.hypot(sample(f, p.x + h, p.y) - sample(f, p.x - h, p.y), sample(f, p.x, p.y + h) - sample(f, p.x, p.y - h)) / (2 * h)
}

/** Which side of a front's line its symbols go: the side facing `toward`. */
export function sideToward(points: Point[], toward: Point): 1 | -1 {
  const mid = Math.floor(points.length / 2)
  const a = points[Math.max(0, mid - 1)]
  const b = points[Math.min(points.length - 1, mid + 1)]
  const len = distance(a, b) || 1
  // Side 1 is the right of travel on screen: the direction turned clockwise.
  const nx = -(b.y - a.y) / len
  const ny = (b.x - a.x) / len
  return nx * toward.x + ny * toward.y >= 0 ? 1 : -1
}

/** A polyline with its start trimmed off inside a box (the L's letter), so a front starts at the letter's edge. */
function trimStart(points: Point[], box: Box): Point[] {
  const inside = (p: Point) => p.x > box.left && p.x < box.right && p.y > box.top && p.y < box.bottom
  let k = 0
  while (k < points.length - 1 && inside(points[k + 1])) k++
  if (!inside(points[k])) return points.slice(k)
  // Step along the piece leaving the box to where it crosses the edge.
  const a = points[k]
  const b = points[k + 1]
  let t = 0
  while (t < 1 && inside({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })) t += 0.02
  return [{ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, ...points.slice(k + 1)]
}

/** A polyline cut at the map's edge (it may run past it). */
function clipToMap(points: Point[]): Point[] {
  const inside = (p: Point) => p.x >= 2 && p.x <= MAP_W - 2 && p.y >= 2 && p.y <= MAP_H - 2
  const out: Point[] = []
  for (const p of points) {
    if (!inside(p)) break
    out.push(p)
  }
  return out
}

/** Axis-aligned box round a label turned by `angle` degrees. */
function turnedBox(at: Point, text: string, size: number, angle: number, pad = 2): Box {
  const { halfWidth, halfHeight } = textBox(text, size)
  const a = (angle * Math.PI) / 180
  const hw = Math.abs(halfWidth * Math.cos(a)) + Math.abs(halfHeight * Math.sin(a)) + pad
  const hh = Math.abs(halfWidth * Math.sin(a)) + Math.abs(halfHeight * Math.cos(a)) + pad
  return boxAround(at, hw, hh)
}

/**
 * A label on a line, read along it: tries spots from a fifth to four fifths
 * of the way along, keeps the straightest one whose box hits no other text
 * or front, and cuts the line round it. Null when no spot is clear.
 */
export function labelAlong(points: Point[], closed: boolean, text: string, size: number, boxes: Box[], segments: Segment[]) {
  const pts = closed ? [...points, points[0]] : points
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + distance(pts[i - 1], pts[i]))
  const total = cum.at(-1)!
  const width = textBox(text, size).halfWidth * 2
  const half = width / 2 + 3
  if (total < width * 2.5) return null
  const at = (d: number) => {
    let i = cum.findIndex((c) => c >= d)
    if (i <= 0) i = 1
    const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)
    return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t, i }
  }
  let best: { d: number; score: number; angle: number; box: Box } | null = null
  for (let k = 0; k <= 30; k++) {
    const d = total * (0.2 + 0.6 * (k / 30))
    if (d - half < 0 || d + half > total) continue
    const a = at(d - half)
    const m = at(d)
    const b = at(d + half)
    const bend = Math.abs((b.x - a.x) * (m.y - a.y) - (b.y - a.y) * (m.x - a.x)) / (half * half)
    let angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
    if (angle > 90) angle -= 180
    if (angle < -90) angle += 180
    const box = turnedBox(m, text, size, angle)
    if (!boxInside(box, inset(MAP, 2))) continue
    if (boxes.some((o) => boxesMeet(o, box))) continue
    if (segments.some((s) => segmentHits(box, s))) continue
    // Straight first, then near the middle of the line.
    const score = bend * 4 + Math.abs(d / total - 0.5)
    if (!best || score < best.score) best = { d, score, angle, box }
  }
  if (!best) return null
  const a = at(best.d - half)
  const b = at(best.d + half)
  const m = at(best.d)
  const before = [...pts.slice(0, a.i), { x: a.x, y: a.y }]
  const after = [{ x: b.x, y: b.y }, ...pts.slice(b.i)]
  return { at: { x: m.x, y: m.y }, angle: best.angle, box: best.box, pieces: [before, after].filter((p) => p.length > 1) }
}

const unitOf = (lines: Lines) => (lines === 'isobars' ? 'mb' : '°F')
const valueText = (v: number, lines: Lines) => (lines === 'isobars' ? String(v) : `${v}°F`)

/**
 * The field softened by a box blur, `rounds` times: the temperature's step at
 * the fronts becomes a narrow band, so isotherms bend there smoothly instead
 * of stepping along the grid.
 */
export function blurred(f: Field, rounds = 2, r = 1): Field {
  let v = f.values
  for (let k = 0; k < rounds; k++) {
    const out = new Float64Array(v.length)
    for (let j = 0; j < f.ny; j++)
      for (let i = 0; i < f.nx; i++) {
        let sum = 0
        let n = 0
        for (let dj = -r; dj <= r; dj++)
          for (let di = -r; di <= r; di++) {
            const x = i + di
            const y = j + dj
            if (x < 0 || y < 0 || x >= f.nx || y >= f.ny) continue
            sum += v[y * f.nx + x]
            n++
          }
        out[j * f.nx + i] = sum / n
      }
    v = out
  }
  return { nx: f.nx, ny: f.ny, values: v }
}

/**
 * The weather for the settings, in the teacher's numbers: the pressure field
 * stretched so the L reads lowP and the H highP exactly (with no H, the map's
 * edge is about 1016 mb), and the temperature field so it runs from coldT to
 * warmT. Also the grid points of the L and H.
 */
export function weatherFor(s: WeatherSettings) {
  const wx0 = weather(s.setup, NX, NY, s.seed)
  const reach = Math.min(NX, NY) * 0.25
  const lowGrid = extremeNear(wx0.pressure, wx0.lows[0], reach, -1)
  const highGrid = wx0.highs.length ? extremeNear(wx0.pressure, wx0.highs[0], reach, 1) : null
  const pressure = rescaled(
    wx0.pressure,
    valueAt(wx0.pressure, lowGrid.x, lowGrid.y),
    highGrid ? valueAt(wx0.pressure, highGrid.x, highGrid.y) : range(wx0.pressure).max,
    s.lowP,
    highGrid ? s.highP : EDGE_P,
  )
  const smoothT = blurred(wx0.temperature, 3)
  const t = range(smoothT)
  const temperature = rescaled(smoothT, t.min, t.max, s.coldT, s.warmT)
  return { wx: { ...wx0, pressure, temperature }, lowGrid, highGrid }
}

export function buildWeatherMap(s: WeatherSettings): WeatherMap {
  const { wx, lowGrid, highGrid } = weatherFor(s)
  const field = s.lines === 'isobars' ? wx.pressure : wx.temperature
  const interval = intervalOf(s)
  const { min, max } = range(field)
  const levels = levelsBetween(min, max, interval)
  const withLines = s.view === 'lines'
  const fronted = withLines && hasFronts(s)
  const unit = unitOf(s.lines)

  // Everything placed so far, for later labels to keep clear of.
  const boxes: Box[] = []
  const segments: Segment[] = []

  // ---- H and L, at the pressure field's real lowest and highest points ----
  const centerInfo = [
    { kind: 'L' as const, grid: lowGrid, pressure: s.lowP },
    ...(highGrid ? [{ kind: 'H' as const, grid: highGrid, pressure: s.highP }] : []),
  ].map((c) => ({ ...c, at: px(c.grid) }))
  const showCenterP = s.lineLabels && s.lines === 'isobars'
  const centers: Center[] = withLines && s.centers ? centerInfo.map((c) => ({ kind: c.kind, at: c.at })) : []
  for (const c of centers) boxes.push(boxAround(c.at, CENTER_SIZE * 0.42, CENTER_SIZE * 0.42))
  const lowAt = centerInfo.find((c) => c.kind === 'L')!.at
  const letterBox = boxAround(lowAt, CENTER_SIZE * 0.42, CENTER_SIZE * 0.42)

  // ---- Fronts, from the low ----
  const fronts: FrontShape[] = []
  if (fronted && s.fronts && wx.coldFront && wx.warmFront) {
    // Cold fronts push east and south-east; warm fronts move north.
    const plan: [FrontKind, Point[], Point][] = [
      ['cold', wx.coldFront, { x: 1, y: 0.35 }],
      ['warm', wx.warmFront, { x: 0.25, y: -1 }],
    ]
    for (const [kind, line, toward] of plan) {
      // Start at the L itself, so the front reads as coming from the low.
      const grid = [{ x: lowAt.x / SCALE, y: lowAt.y / SCALE }, ...line.slice(1)]
      let pts = clipToMap(smooth(grid.map(px), false, 3))
      if (centers.length) pts = trimStart(pts, inset(letterBox, -3))
      if (pts.length < 2) continue
      fronts.push({ kind, d: pathThrough(pts), symbols: frontSymbols(pts, kind, sideToward(pts, toward), 34, 7) })
      segments.push(...segmentsOf(pts))
      // The symbols stick out up to 10 px on one side; keep text off them too.
      for (const p of pts.filter((_, i) => i % 3 === 0)) boxes.push(boxAround(p, 11, 11))
    }
  }

  // ---- Central pressures: under the letter if the fronts leave room, else beside it ----
  if (showCenterP)
    centers.forEach((c, i) => {
      const text = String(centerInfo[i].pressure)
      const { halfWidth, halfHeight } = textBox(text, CENTER_P_SIZE)
      const r = CENTER_SIZE * 0.42 + 1
      const spots = [[0, r + halfHeight], [r + halfWidth, r * 0.6], [-r - halfWidth, r * 0.6], [r + halfWidth, -r * 0.6], [-r - halfWidth, -r * 0.6], [0, -r - halfHeight]]
      const options = spots.map(([dx, dy]) => {
        const at = { x: c.at.x + dx, y: c.at.y + dy }
        return { at, box: boxAround(at, halfWidth, halfHeight) }
      })
      const placed =
        options.find((o) => boxInside(o.box, inset(MAP, 3)) && !boxes.some((b) => boxesMeet(b, o.box)) && !segments.some((sg) => segmentHits(o.box, sg))) ??
        options[0]
      boxes.push(placed.box)
      c.pressure = { text, at: placed.at }
    })

  // ---- Lines ----
  const traced = withLines ? allIsolines(field, levels, 2).map((l) => ({ ...l, px: toPx(l.points, SCALE) })) : []
  const lineSegs = traced.flatMap((l) => segmentsOf(l.closed ? [...l.px, l.px[0]] : l.px))

  // ---- Lettered points: one where the lines crowd, the rest where they spread ----
  const rnd = seededRandom(s.seed * 7 + 101)
  const points: LetteredPoint[] = []
  if (s.points > 0) {
    const candidates: Point[] = []
    for (let gy = 3; gy <= NY - 4; gy += 1.5) for (let gx = 3; gx <= NX - 4; gx += 1.5) candidates.push({ x: gx + (rnd() - 0.5), y: gy + (rnd() - 0.5) })
    for (let i = candidates.length - 1; i > 0; i--) {
      const k = Math.floor(rnd() * (i + 1))
      ;[candidates[i], candidates[k]] = [candidates[k], candidates[i]]
    }
    const clear = candidates.filter((g) => {
      const p = px(g)
      const dot = boxAround(p, 7, 7)
      return (
        centerInfo.every((c) => distance(c.at, p) > 48) &&
        !boxes.some((b) => boxesMeet(b, dot)) &&
        !segments.some((sg) => segmentHits(boxAround(p, 12, 12), sg)) &&
        !lineSegs.some((sg) => segmentHits(dot, sg))
      )
    })
    const steepness = clear.map((g) => gradient(field, g))
    const top = Math.max(...steepness)
    const steep = clear.filter((_, i) => steepness[i] >= top * 0.8)
    const gentle = clear.filter((_, i) => steepness[i] <= top * 0.4)
    const chosen = spreadPoints([...steep.slice(0, 1), ...gentle], s.points, 12)
    chosen.sort((a, b) => a.x - b.x)
    const names = letters(chosen.length)
    chosen.forEach((g, i) => {
      const at = px(g)
      const placed = placeLabel(at, names[i], POINT_SIZE, 4, { segments: [...lineSegs, ...segments], boxes, within: inset(MAP, 3) })
      boxes.push(boxAround(at, 5, 5), placed.box)
      points.push({ letter: names[i], at, label: placed.at })
    })
  }

  // ---- Air masses, nudged clear of lines ----
  const airMasses: Label[] = []
  if (fronted && s.airMasses)
    for (const m of wx.airMasses) {
      const placed = placeLabel(px(m.at), m.id, AIR_SIZE, 0, { segments: [...lineSegs, ...segments], boxes, within: inset(MAP, 4) }, [0, 0])
      boxes.push(placed.box)
      airMasses.push({ text: m.id, at: placed.at, angle: 0 })
    }

  // ---- Line labels ----
  const lines: LineShape[] = []
  const lineLabels: Label[] = []
  for (const l of traced) {
    const text = valueText(l.level, s.lines)
    const placed = withLines && s.lineLabels ? labelAlong(l.px, l.closed, text, LINE_SIZE, boxes, segments) : null
    if (placed) {
      boxes.push(placed.box)
      lineLabels.push({ text, at: placed.at, angle: placed.angle })
      lines.push({ level: l.level, d: placed.pieces.map((p) => pathThrough(p)) })
    } else lines.push({ level: l.level, d: [pathThrough(l.px, l.closed)] })
  }

  // ---- Plotted values ----
  const values: PlottedValue[] = []
  if (!withLines) {
    // Spots too close to one already kept would crowd their numbers; drop them.
    const spots: { at: Point; value: number }[] = []
    for (const v of spotValues(field, 48, s.seed + 7, 1, 1.6)) {
      const at = px(v.at)
      if (spots.every((o) => distance(o.at, at) > 34) && points.every((p) => distance(p.at, at) > 24)) spots.push({ ...v, at })
    }
    const dots = [...points.map((p) => boxAround(p.at, 5, 5)), ...spots.map((v) => boxAround(v.at, 2, 2))]
    const taken = [...boxes, ...dots]
    for (const v of spots) {
      const text = String(v.value)
      // Sized a little large, so a wide system font still fits.
      const placed = placeLabel(v.at, text, VALUE_SIZE + 2, 3, { boxes: taken, within: inset(MAP, 4) }, [1, -1])
      taken.push(placed.box)
      values.push({ text, at: v.at, label: placed.at })
    }
  }

  // ---- Note and answer key ----
  const note = withLines ? (s.lines === 'isobars' ? `Isobars every ${interval} mb` : `Isotherms every ${interval} °F`) : s.lines === 'isobars' ? 'Air pressure in millibars (mb)' : 'Temperature in °F'
  const answer: string[] = []
  const low = centerInfo.find((c) => c.kind === 'L')!
  const high = centerInfo.find((c) => c.kind === 'H')
  if (!withLines) {
    const from = levels[0]
    const to = levels.at(-1)!
    answer.push(`${s.lines === 'isobars' ? 'Isobars' : 'Isotherms'} every ${interval} ${unit}, from ${from} to ${to} ${unit}`)
    if (s.lines === 'isobars') answer.push(`L: ${low.pressure} mb` + (high ? `, H: ${high.pressure} mb` : ''))
  } else {
    if (s.lines === 'isobars' && (!s.centers || !s.lineLabels)) answer.push(`Low (L): ${low.pressure} mb` + (high ? `, high (H): ${high.pressure} mb` : ''))
    if (s.lines === 'isotherms') answer.push('Coldest air to the north, warmest to the south')
    if (fronts.length) answer.push('Cold front (triangles) trails south-west of the low; warm front (half circles) runs east')
    if (airMasses.length) answer.push(wx.airMasses.map((m) => `${m.id}: ${AIR_NAMES[m.id]}`).join('; '))
  }
  if (points.length) {
    const at = points.map((p) => ({ letter: p.letter, v: sample(field, p.at.x / SCALE, p.at.y / SCALE), g: gradient(field, { x: p.at.x / SCALE, y: p.at.y / SCALE }) }))
    const reading = at.map((p) => {
      if (!withLines) return `${p.letter}: about ${Math.round(p.v)} ${unit}`
      const lo = Math.floor(p.v / interval) * interval
      return `${p.letter}: ${lo}–${lo + interval} ${unit}`
    })
    answer.push(reading.join(', '))
    if (points.length > 1) {
      const steepest = at.reduce((a, b) => (b.g > a.g ? b : a))
      answer.push(s.lines === 'isobars' ? `Fastest wind: ${steepest.letter} (isobars closest together)` : `Temperature changes fastest at ${steepest.letter}`)
    }
  }

  return {
    width: MAP_W,
    height: MAP_H + NOTE_H,
    lines,
    dashed: s.lines === 'isotherms',
    lineLabels,
    centers,
    fronts,
    airMasses,
    points,
    values,
    note,
    answer,
  }
}
