// One station model as drawing data, in model units about its center (the
// circle's radius is 11): the sky cover, the wind barb, and each value's text,
// blank line or weather symbol in its usual place. A value that would land on
// the barb or the calm ring is nudged outward or up and down until it's clear.
// Also the words for each value, for labels and the answer key.

import { boxesMeet, segmentHits, segmentsOf, type Box, type Segment } from '$lib/shared/placement'
import type { Point } from '$lib/shared/geom'
import {
  COMPASS, KEYS, KNOTS_PER_MPH, PRESENT_WEATHER, codePressure, codeTrend, compassDegrees, coverShape, isCalm, valueSpots, visibilityText, windBarb,
  type KeyId, type PresentWeather, type Trend,
} from '$lib/wx/station'
import { MAX_KNOTS, OBSCURED, type Drawn, type Mode, type Readings, type TextValue } from './settings'
import { SYMBOL_HALF } from './symbols'

export const R = 11
/** The values' text size, in model units. */
export const SIZE = 15

export type Anchor = 'start' | 'middle' | 'end'
export type Glyph =
  | { kind: 'text'; x: number; y: number; text: string; anchor: Anchor }
  | { kind: 'blank'; x1: number; x2: number; y: number }
  | { kind: 'symbol'; x: number; y: number; wx: PresentWeather }

export interface Value {
  id: TextValue
  glyph: Glyph
  box: Box
}

export type Modes = Record<TextValue, Mode> & { wind: Drawn; cover: Drawn }

/** One model's readings ready to draw: the wind in knots and degrees. */
export interface Obs {
  temp: number
  dew: number
  mb: number
  change: number
  dir: (typeof COMPASS)[number]
  knots: number
  cover: number
  wx: PresentWeather
  vis: Readings['vis']
  precip: number
}

export interface ModelDrawing {
  calm: boolean
  cover: ReturnType<typeof coverShape> | null
  barb: ReturnType<typeof windBarb> | null
  values: Value[]
  /** everything drawn, in model units about the center */
  box: Box
  /** the barb's and the calm ring's lines, for keeping leader lines off them */
  lines: Segment[]
}

// ---- Numbers as the station model writes them ----

export const knotsOf = (speed: number, units: 'knots' | 'mph') => Math.min(MAX_KNOTS, units === 'mph' ? Math.round(speed * KNOTS_PER_MPH) : speed)

export const obsOf = (r: Readings, units: 'knots' | 'mph'): Obs => ({ ...r, knots: knotsOf(r.speed, units) })

const minus = (n: number) => (n < 0 ? `−${-n}` : String(n))

export const trendOf = (change: number): Trend => (change > 0 ? 'rising' : change < 0 ? 'falling' : 'steady')

/** The trend as written: +19/ for a 1.9 mb rise, −45\ for a fall, 0— for none. */
export const trendText = (change: number) => (Math.round(Math.abs(change) * 10) === 0 ? '0—' : codeTrend(change, trendOf(change)))

/** Inches of precipitation without the leading zero, as the tables print it: .25, 1.10. */
export const precipText = (inches: number) => inches.toFixed(2).replace(/^0(?=\.)/, '')

export function valueText(id: TextValue, o: Obs): string {
  switch (id) {
    case 'temp':
      return minus(o.temp)
    case 'dew':
      return minus(o.dew)
    case 'pressure':
      return codePressure(o.mb)
    case 'trend':
      return trendText(o.change)
    case 'visibility':
      return visibilityText(o.vis)
    case 'precipitation':
      return o.precip > 0 ? precipText(o.precip) : ''
    case 'weather':
      return o.wx === 'none' ? '' : PRESENT_WEATHER[o.wx]
  }
}

// ---- Sizes ----

const CHAR: Record<string, number> = { '.': 0.28, '/': 0.28, '\\': 0.28, '−': 0.58, '+': 0.58, '—': 1, ' ': 0.28, '½': 0.83, '¼': 0.83, '¾': 0.83, '⅛': 0.83 }
/** Arial's width for numbers and the few marks a station model uses. */
export const textWidth = (text: string, size: number) => [...text].reduce((w, c) => w + (CHAR[c] ?? (/[0-9]/.test(c) ? 0.556 : 0.6)), 0) * size

export function textBox(x: number, y: number, text: string, anchor: Anchor, size = SIZE): Box {
  const w = textWidth(text, size)
  const left = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x
  return { left, right: left + w, top: y - 0.74 * size, bottom: y + 0.14 * size }
}

const BLANK = 28

function glyphBox(g: Glyph): Box {
  if (g.kind === 'text') return textBox(g.x, g.y, g.text, g.anchor)
  if (g.kind === 'blank') return { left: g.x1, right: g.x2, top: g.y - 13, bottom: g.y + 2 }
  return { left: g.x - SYMBOL_HALF.w, right: g.x + SYMBOL_HALF.w, top: g.y - SYMBOL_HALF.h, bottom: g.y + SYMBOL_HALF.h }
}

function moved(g: Glyph, dx: number, dy: number): Glyph {
  if (g.kind === 'blank') return { ...g, x1: g.x1 + dx, x2: g.x2 + dx, y: g.y + dy }
  return { ...g, x: g.x + dx, y: g.y + dy }
}

const grow = (b: Box, d: number): Box => ({ left: b.left - d, right: b.right + d, top: b.top - d, bottom: b.bottom + d })
export const union = (a: Box, b: Box): Box => ({
  left: Math.min(a.left, b.left), right: Math.max(a.right, b.right), top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom),
})
const boxOf = (points: Point[]): Box => ({
  left: Math.min(...points.map((p) => p.x)), right: Math.max(...points.map((p) => p.x)),
  top: Math.min(...points.map((p) => p.y)), bottom: Math.max(...points.map((p) => p.y)),
})

/** Small moves to try, nearest first: outward (`side`), then up and down. */
function nudges(side: number) {
  const list: { dx: number; dy: number; cost: number }[] = []
  for (const dx of [0, 3, 6, 9, 12, 15, 18, 22, 26, 30, 36, 42, 48]) for (const dy of [0, -4, 4, -8, 8, -12, 12, -16, 16, -20, 20, -24, 24]) list.push({ dx: dx * side, dy, cost: dx + 1.4 * Math.abs(dy) })
  return list.sort((a, b) => a.cost - b.cost)
}
const NUDGE = { left: nudges(-1), right: nudges(1) }

/** The order values are placed in: the ones that sit closest first. */
const ORDER: TextValue[] = ['pressure', 'temp', 'trend', 'dew', 'precipitation', 'weather', 'visibility']

const ringSegments = (r: number) => segmentsOf(Array.from({ length: 33 }, (_, i) => ({ x: r * Math.cos((i / 32) * 2 * Math.PI), y: r * Math.sin((i / 32) * 2 * Math.PI) })))

/** One station model, centered on (0, 0). */
export function buildModel(o: Obs, modes: Modes, key: KeyId): ModelDrawing {
  const c = { x: 0, y: 0 }
  const calm = modes.wind === 'shown' && isCalm(o.knots)
  const barb = modes.wind === 'shown' ? windBarb(c, R, compassDegrees(o.dir), o.knots) : null
  const cover = modes.cover === 'shown' ? coverShape(c, R, o.cover === OBSCURED ? -1 : o.cover / 100) : null

  const lines: Segment[] = []
  const points: Point[] = [{ x: -R - 1, y: -R - 1 }, { x: R + 1, y: R + 1 }]
  if (barb && barb.calm) {
    lines.push(...ringSegments(barb.ring.r))
    points.push({ x: -barb.ring.r - 1, y: -barb.ring.r - 1 }, { x: barb.ring.r + 1, y: barb.ring.r + 1 })
  } else if (barb) {
    lines.push(...segmentsOf(barb.staff), ...barb.lines.flatMap((l) => segmentsOf(l)), ...barb.triangles.flatMap((t) => segmentsOf([...t, t[0]])))
    points.push(...barb.staff, ...barb.lines.flat(), ...barb.triangles.flat())
  }

  const spots = valueSpots(c, R)
  const taken: Box[] = [grow({ left: -R, right: R, top: -R, bottom: R }, 1)]
  const values: Value[] = []
  for (const id of ORDER) {
    const mode = modes[id]
    if (mode === 'off' || (id === 'precipitation' && !KEYS[key].precipitation)) continue
    const spot = spots[id]
    let glyph: Glyph
    if (mode === 'blank') {
      const mid = spot.anchor === 'end' ? spot.at.x - BLANK / 2 : spot.anchor === 'start' ? spot.at.x + BLANK / 2 : spot.at.x
      const w = id === 'weather' ? 22 : BLANK
      glyph = { kind: 'blank', x1: mid - w / 2, x2: mid + w / 2, y: spot.at.y + (id === 'weather' ? 6 : 2) }
    } else if (id === 'weather') {
      if (o.wx === 'none') continue
      glyph = { kind: 'symbol', x: spot.at.x, y: spot.at.y, wx: o.wx }
    } else {
      const text = valueText(id, o)
      if (!text) continue
      glyph = { kind: 'text', x: spot.at.x, y: spot.at.y, text, anchor: spot.anchor }
    }
    const side = spot.at.x < 0 ? NUDGE.left : NUDGE.right
    let placed: Value | undefined
    for (const n of side) {
      const g = moved(glyph, n.dx, n.dy)
      const box = glyphBox(g)
      const padded = grow(box, 1.5)
      if (taken.some((t) => boxesMeet(t, padded))) continue
      if (lines.some((s) => segmentHits(padded, s))) continue
      placed = { id, glyph: g, box }
      break
    }
    placed ??= { id, glyph, box: glyphBox(glyph) }
    taken.push(placed.box)
    values.push(placed)
  }

  const box = values.reduce((b, v) => union(b, v.box), boxOf(points))
  return { calm, cover, barb, values, box, lines }
}

// ---- Words ----

const POINT: Record<string, string> = { N: 'north', E: 'east', S: 'south', W: 'west' }
/** A compass point in words: SW → southwest, SSW → south-southwest. */
export function compassWords(p: (typeof COMPASS)[number]) {
  const word = (s: string) => [...s].map((c) => POINT[c]).join('')
  return p.length === 3 ? `${word(p[0])}-${word(p.slice(1))}` : word(p)
}

export function coverWords(cover: number, key: KeyId) {
  if (cover === OBSCURED) return 'sky obscured'
  if (cover === 0) return 'clear sky'
  if (cover === 100) return 'overcast'
  return KEYS[key].coverIn === 'tenths' ? `${cover / 10}/10 cloud cover` : `${cover}% cloud cover`
}

export function windWords(o: Obs, speed: number, units: 'knots' | 'mph') {
  if (isCalm(o.knots)) return 'calm'
  const rounded = Math.round(o.knots / 5) * 5
  const how = units === 'mph' ? `${speed} mph (drawn as ${rounded} knots)` : `${rounded} knots`
  return `from the ${compassWords(o.dir)} at ${how}`
}

export function trendWords(change: number) {
  const mb = Math.abs(change).toFixed(1)
  const t = trendOf(change)
  return t === 'steady' ? 'steady' : `${t === 'rising' ? 'rose' : 'fell'} ${mb} mb in 3 hours`
}

/** Each value decoded, as a phrase: "air pressure 1010.7 mb". */
export function valueWords(id: TextValue | 'wind' | 'cover', o: Obs, key: KeyId, speed: number, units: 'knots' | 'mph'): string {
  switch (id) {
    case 'temp':
      return `temperature ${minus(o.temp)} °F`
    case 'dew':
      return `dew point ${minus(o.dew)} °F`
    case 'pressure':
      return `air pressure ${o.mb.toFixed(1)} mb`
    case 'trend':
      return `pressure ${trendWords(o.change)}`
    case 'visibility':
      return `visibility ${visibilityText(o.vis)} mi`
    case 'precipitation':
      return `${precipText(o.precip)} in of precipitation in 6 hours`
    case 'weather':
      return o.wx === 'none' ? 'no present weather' : PRESENT_WEATHER[o.wx].toLowerCase()
    case 'wind':
      return isCalm(o.knots) ? 'calm wind' : `wind ${windWords(o, speed, units)}`
    case 'cover':
      return coverWords(o.cover, key)
  }
}
