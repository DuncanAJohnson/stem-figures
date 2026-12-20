// Earthquake Epicenter's figure as drawing data: the map (grid, stations,
// circles, the epicenter as a star or one of four lettered points, scale bar)
// or the data table (arrival times, S − P and distance, any column blank),
// and the answer key lines. Pure, so the tests can check the science.

import { seededRandom } from '$shared/particles/random'
import type { Point } from '$lib/shared/geom'
import { DEG } from '$lib/shared/geom'
import { distanceGrid, formatDistance, scaleBar, type MapFrame } from '$lib/shared/mapFrame'
import { boxAround, boxInside, boxesMeet, segmentHits, textBox, type Box, type Segment } from '$lib/shared/placement'
import { clock, minSec, parseClock } from '$lib/quake/travelTime'
import { MAP_H, MAP_W, SQUARE_PX, makeQuake, type Quake } from './quake'
import { circleCount, stationNames, type ColumnMode, type EpicenterSettings } from './settings'

export const STATION_SIZE = 13
export const RADIUS_SIZE = 11.5
const CANDIDATE_SIZE = 15
/** Dash patterns for the circles, so each reads apart in black and white. */
export const DASHES = ['', '8 4', '2 3', '10 3 2 3']
/** The scale bar's top, under the map. */
const SCALE_Y = MAP_H + 14
export const DEFAULT_ORIGIN = 10 * 3600

export const quakeOf = (s: EpicenterSettings): Quake => makeQuake(s.seed, s.count, Number(s.squareKm), Number(s.round))

export const originSeconds = (s: Pick<EpicenterSettings, 'origin'>) => parseClock(s.origin) ?? DEFAULT_ORIGIN

const km = (n: number) => `${formatDistance(n)} km`

/** A circle as a closed polyline, for keeping labels off it. */
function circleSegments(c: Point, r: number, steps = 90): Segment[] {
  const pts = Array.from({ length: steps + 1 }, (_, i) => ({ x: c.x + r * Math.cos((i / steps) * 2 * Math.PI), y: c.y + r * Math.sin((i / steps) * 2 * Math.PI) }))
  return pts.slice(1).map((p, i) => ({ x1: pts[i].x, y1: pts[i].y, x2: p.x, y2: p.y }))
}

/** A five-pointed star centered on `c`. */
export function starPath(c: Point, r = 10): string {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const rr = i % 2 ? r * 0.42 : r
    const a = (-90 + i * 36) * DEG
    return `${(c.x + rr * Math.cos(a)).toFixed(1)} ${(c.y + rr * Math.sin(a)).toFixed(1)}`
  })
  return `M${pts.join('L')}Z`
}

/** A station's triangle, centered on its point. */
export const trianglePath = (p: Point, size = 7) =>
  `M${p.x.toFixed(1)} ${(p.y - size).toFixed(1)}L${(p.x + size * 0.9).toFixed(1)} ${(p.y + size * 0.6).toFixed(1)}L${(p.x - size * 0.9).toFixed(1)} ${(p.y + size * 0.6).toFixed(1)}Z`

const SPOTS: [number, number][] = [[1, 0], [0, -1], [-1, 0], [0, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]

/**
 * A label beside `anchor`: the first of the eight spots around it (tried
 * close, then farther out) that stays in the map and hits nothing; failing
 * that, the spot inside the map that hits the least.
 */
/** A label beside its anchor, as clear as it can be of the boxes and lines; `rivals` are other
 *  nearby points it shouldn't lean toward, so A's letter can't be read as D's. */
function placeBest(anchor: Point, text: string, size: number, gap: number, within: Box, boxes: Box[], segments: Segment[], prefer?: [number, number], rivals: Point[] = []) {
  const { halfWidth, halfHeight } = textBox(text, size)
  let best: { at: Point; box: Box } | null = null
  let bestScore = Infinity
  for (const g of [gap, gap + 6, gap + 14]) {
    for (const [dx, dy] of prefer ? [prefer, ...SPOTS] : SPOTS) {
      const at = { x: anchor.x + dx * (halfWidth + g), y: anchor.y + dy * (halfHeight + g) }
      const box = boxAround(at, halfWidth, halfHeight)
      if (!boxInside(box, within)) continue
      // A label turned toward a nearby rival point reads as that point's.
      const own = Math.hypot(at.x - anchor.x, at.y - anchor.y) || 1
      const nearer = rivals.filter((r) => {
        const d = Math.hypot(r.x - anchor.x, r.y - anchor.y)
        return d < 140 && ((at.x - anchor.x) * (r.x - anchor.x) + (at.y - anchor.y) * (r.y - anchor.y)) / (own * d) > 0.2
      }).length
      const score = boxes.filter((b) => boxesMeet(b, box)).length * 10 + nearer * 20 + segments.filter((s) => segmentHits(box, s)).length + (g - gap) * 0.01
      if (score < bestScore) {
        best = { at, box }
        bestScore = score
      }
      if (score === 0) return best!
    }
  }
  return best ?? { at: anchor, box: boxAround(anchor, halfWidth, halfHeight) }
}

export interface PlacedText {
  at: Point
  text: string
  box: Box
}

export interface MapFigure {
  kind: 'map'
  width: number
  height: number
  frame: MapFrame
  grid: { xs: number[]; ys: number[] } | null
  circles: { c: Point; r: number; dash: string }[]
  stations: { at: Point; name: string; label: PlacedText }[]
  radiusLabels: PlacedText[]
  star: Point | null
  epicenterLabel: PlacedText | null
  candidates: { at: Point; letter: string; label: PlacedText }[]
  /** which letter is the epicenter, when lettered */
  answerLetter: string | null
  scale: ReturnType<typeof scaleBar> & { y: number }
}

/** Four lettered points, one of them the epicenter; the rest where only two circles cross, or anywhere clear. */
function candidatePoints(q: Quake, seed: number) {
  const rand = seededRandom(seed * 40503 + 7)
  const clearOf = [q.epicenter, ...q.stations.map((s) => s.at)]
  const ok = (p: Point, chosen: Point[]) =>
    p.x > 26 && p.x < MAP_W - 26 && p.y > 26 && p.y < MAP_H - 26 &&
    clearOf.every((c) => Math.hypot(p.x - c.x, p.y - c.y) >= 40) &&
    chosen.every((c) => Math.hypot(p.x - c.x, p.y - c.y) >= 46)
  const decoys: Point[] = []
  for (const p of q.pairPoints) if (decoys.length < 3 && ok(p, decoys)) decoys.push(p)
  // Fill up with points near the epicenter, so the right answer isn't the odd one out.
  for (let i = 0; i < 400 && decoys.length < 3; i++) {
    const a = rand() * 2 * Math.PI
    const d = 50 + rand() * 110
    const p = { x: q.epicenter.x + d * Math.cos(a), y: q.epicenter.y + d * Math.sin(a) }
    if (ok(p, decoys)) decoys.push(p)
  }
  const at = Math.floor(rand() * (decoys.length + 1))
  const points = [...decoys]
  points.splice(at, 0, q.epicenter)
  return { points, answer: at }
}

export function buildMap(s: EpicenterSettings): MapFigure {
  const q = quakeOf(s)
  const names = stationNames(s)
  const frame: MapFrame = { left: 0, top: 0, width: MAP_W, height: MAP_H, kmPerPx: q.kmPerPx }
  const within: Box = { left: 3, top: 3, right: MAP_W - 3, bottom: MAP_H - 3 }
  const drawn = circleCount(s)
  const circles = q.stations.slice(0, drawn).map((st, i) => ({ c: st.at, r: st.r, dash: DASHES[i] }))
  const circleSegs = circles.flatMap((c) => circleSegments(c.c, c.r))

  // Things labels must stay off: station triangles, the star and the lettered points.
  const taken: Box[] = q.stations.map((st) => boxAround(st.at, 8, 8))
  const star = s.mark === 'star' || s.mark === 'labeled' ? q.epicenter : null
  if (star) taken.push(boxAround(star, 11, 11))

  let candidates: MapFigure['candidates'] = []
  let answerLetter: string | null = null
  if (s.mark === 'candidates') {
    const { points, answer } = candidatePoints(q, s.seed)
    answerLetter = String.fromCharCode(65 + answer)
    for (const p of points) taken.push(boxAround(p, 5, 5))
    candidates = points.map((p, i) => {
      const letter = String.fromCharCode(65 + i)
      const placed = placeBest(p, letter, CANDIDATE_SIZE, 4, within, taken, circleSegs, [1, -1], points.filter((o) => o !== p))
      taken.push(placed.box)
      return { at: p, letter, label: { ...placed, text: letter } }
    })
  }

  // Station names, with the distance after them when asked for and the circle isn't drawn.
  const stations = q.stations.map((st, i) => {
    const text = s.radiusLabels && i >= drawn ? `${names[i]} (${km(st.km)})` : names[i]
    const placed = placeBest(st.at, text, STATION_SIZE, 7, within, taken, circleSegs)
    taken.push(placed.box)
    return { at: st.at, name: names[i], label: { ...placed, text } }
  })

  // Each drawn circle's radius, written on the circle where it's clear.
  const radiusLabels: PlacedText[] = []
  if (s.radiusLabels) {
    circles.forEach((c, i) => {
      const text = km(q.stations[i].km)
      const { halfWidth, halfHeight } = textBox(text, RADIUS_SIZE)
      const others = circles.filter((_, j) => j !== i).flatMap((o) => circleSegments(o.c, o.r, 60))
      let best: PlacedText | null = null
      for (let k = 0; k < 48 && !best; k++) {
        // Start on the side facing away from the epicenter, then work round.
        const away = Math.atan2(c.c.y - q.epicenter.y, c.c.x - q.epicenter.x)
        const a = away + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 7.5 * DEG
        const at = { x: c.c.x + c.r * Math.cos(a), y: c.c.y + c.r * Math.sin(a) }
        const box = boxAround(at, halfWidth, halfHeight)
        // Well inside the map, not where the circle runs off its edge.
        if (!boxInside(box, { left: 12, top: 12, right: MAP_W - 12, bottom: MAP_H - 12 })) continue
        if (taken.some((b) => boxesMeet(b, box))) continue
        if (others.some((seg) => segmentHits(box, seg))) continue
        if (Math.hypot(at.x - q.epicenter.x, at.y - q.epicenter.y) < 30) continue
        best = { at, text, box }
      }
      if (best) {
        taken.push(best.box)
        radiusLabels.push(best)
      }
    })
  }

  let epicenterLabel: PlacedText | null = null
  if (s.mark === 'labeled') {
    const placed = placeBest(q.epicenter, 'Epicenter', STATION_SIZE, 10, within, taken, circleSegs, [1, 1])
    epicenterLabel = { ...placed, text: 'Epicenter' }
  }

  const grid = s.base === 'grid' ? distanceGrid(frame, Number(s.squareKm)) : null
  return {
    kind: 'map',
    width: MAP_W,
    height: SCALE_Y + 34,
    frame,
    grid: grid && { xs: grid.xs, ys: grid.ys },
    circles,
    stations,
    radiusLabels,
    star,
    epicenterLabel,
    candidates,
    answerLetter,
    scale: { ...scaleBar(q.kmPerPx, 'km', SQUARE_PX * 2 + 1), y: SCALE_Y },
  }
}

export interface TableColumn {
  head: [string, string]
  /** a cell's text, or null for a blank cell */
  cells: (string | null)[]
  width: number
}

export interface TableFigure {
  kind: 'table'
  width: number
  height: number
  columns: TableColumn[]
  headH: number
  rowH: number
  /** the origin time line under the table: text, or null for a blank */
  origin: { text: string | null } | null
}

export const TABLE_SIZE = 15
const textWidth = (t: string, size: number) => t.length * size * 0.55

export function buildTable(s: EpicenterSettings): TableFigure {
  const q = quakeOf(s)
  const names = stationNames(s)
  const origin = originSeconds(s)
  const column = (mode: ColumnMode, head: [string, string], values: string[]): TableColumn | null =>
    mode === 'none'
      ? null
      : {
          head,
          cells: values.map((v) => (mode === 'blank' ? null : v)),
          width: Math.max(118, ...head.map((h) => textWidth(h, 13) + 20), ...values.map((v) => textWidth(v, TABLE_SIZE) + 24)),
        }
  const columns = [
    { head: ['Station', ''] as [string, string], cells: names, width: Math.max(110, ...names.map((n) => textWidth(n, TABLE_SIZE) + 24)) },
    column(s.pCol, ['P-wave arrival', '(h:min:s)'], q.stations.map((st) => clock(origin + st.p))),
    column(s.sCol, ['S-wave arrival', '(h:min:s)'], q.stations.map((st) => clock(origin + st.p + st.sp))),
    column(s.spCol, ['S − P time', '(min:s)'], q.stations.map((st) => minSec(st.sp))),
    column(s.kmCol, ['Distance to', 'epicenter (km)'], q.stations.map((st) => formatDistance(st.km))),
  ].filter((c): c is TableColumn => c !== null)
  const headH = 48
  const rowH = 36
  const width = columns.reduce((sum, c) => sum + c.width, 0)
  const tableH = headH + rowH * q.stations.length
  const originLine = s.originMode === 'none' ? null : { text: s.originMode === 'blank' ? null : clock(origin) }
  return { kind: 'table', width, height: tableH + (originLine ? 36 : 0), columns, headH, rowH, origin: originLine }
}

export const buildEpicenter = (s: EpicenterSettings): MapFigure | TableFigure => (s.view === 'table' ? buildTable(s) : buildMap(s))

/** Where the epicenter is from the first station, to the nearest 100 km. */
function fromFirst(q: Quake, name: string) {
  const dx = Math.round(((q.epicenter.x - q.stations[0].at.x) * q.kmPerPx) / 100) * 100
  const dy = Math.round(((q.stations[0].at.y - q.epicenter.y) * q.kmPerPx) / 100) * 100
  const parts = [dx && `${km(Math.abs(dx))} ${dx > 0 ? 'east' : 'west'}`, dy && `${km(Math.abs(dy))} ${dy > 0 ? 'north' : 'south'}`].filter(Boolean)
  return parts.length ? `${parts.join(' and ')} of ${name}` : `at ${name}`
}

/** The answer key, one line each. */
export function answerLines(s: EpicenterSettings): string[] {
  const q = quakeOf(s)
  const names = stationNames(s)
  const list = (f: (st: Quake['stations'][number]) => string) => q.stations.map((st, i) => `${names[i]} ${f(st)}`).join(', ')
  const lines: string[] = []
  const origin = originSeconds(s)
  if (s.view === 'table') {
    if (s.pCol === 'blank') lines.push(`P-wave arrivals: ${list((st) => clock(origin + st.p))}`)
    if (s.sCol === 'blank') lines.push(`S-wave arrivals: ${list((st) => clock(origin + st.p + st.sp))}`)
    if (s.spCol === 'blank') lines.push(`S − P: ${list((st) => minSec(st.sp))}`)
    lines.push(`Distances: ${list((st) => km(st.km))}`)
    if (s.originMode === 'blank') lines.push(`Origin time: ${clock(origin)}`)
    return lines
  }
  lines.push(`Distances: ${list((st) => km(st.km))}`)
  if (s.count === 1) lines.push(`Epicenter: somewhere on ${names[0]}’s ${km(q.stations[0].km)} circle; it takes three stations to find it`)
  else if (s.count === 2) lines.push('Epicenter: one of the two points where the circles cross; a third station decides which')
  else if (s.mark === 'candidates') lines.push(`Epicenter: point ${buildMap(s).answerLetter}`)
  else lines.push(`Epicenter: ${fromFirst(q, names[0])}`)
  return lines
}

/** What the figure shows, for screen readers. */
export function describe(s: EpicenterSettings): string {
  const names = stationNames(s)
  if (s.view === 'table') return `A data table for ${names.join(', ')}: ${answerLines({ ...s, spCol: 'blank' }).join('. ')}.`
  const drawn = circleCount(s)
  return [
    `A map with ${names.length === 1 ? 'one seismic station' : `${names.length} seismic stations`} (${names.join(', ')}) and a ${formatDistance(Number(s.squareKm) * 2)} km scale bar`,
    drawn ? `${drawn === s.count ? 'every station has' : `the first ${drawn} have`} a circle at its distance from the epicenter` : 'no circles drawn',
    s.mark === 'none' ? 'the epicenter is not marked' : s.mark === 'candidates' ? 'four lettered points A to D, one of them the epicenter' : 'a star marks the epicenter',
  ].join('; ') + '.'
}
