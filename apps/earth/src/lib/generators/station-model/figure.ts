// Station Model's figure as drawing data, from its settings: one large model,
// one model with leader lines out to its labels in two columns, or 2–6
// models in a row, the same station at successive times with each time
// under its model. Also the answer key lines and the figure's description.

import { segmentHits, type Box } from '$lib/shared/placement'
import type { Point } from '$lib/shared/geom'
import { rowLayout } from '$lib/shared/row'
import { isCalm } from '$lib/wx/station'
import { MODEL_SLOTS, VALUE_NAMES, modesOf, readingOf, timeLabel, type StationSettings, type TextValue } from './settings'
import { R, buildModel, coverWords, obsOf, textWidth, union, valueWords, windWords, type Modes, type ModelDrawing, type Obs } from './model'

export interface PlacedModel {
  x: number
  y: number
  /** scale from model units */
  k: number
  model: ModelDrawing
}

export type LabelMark = { kind: 'text'; x: number; y: number; text: string; anchor: 'start' | 'middle' | 'end'; bold: boolean } | { kind: 'blank'; x1: number; x2: number; y: number }

export interface Leader {
  from: Point
  to: Point
  label: LabelMark
}

export interface Under {
  x: number
  y: number
  text: string
}

export interface StationFigure {
  width: number
  height: number
  models: PlacedModel[]
  leaders: Leader[]
  unders: Under[]
}

const PAD = 14
const LABEL_SIZE = 15
export const UNDER_SIZE = 15
const BLANK_LABEL = 110

const scaleBox = (b: Box, k: number, x: number, y: number): Box => ({ left: x + b.left * k, right: x + b.right * k, top: y + b.top * k, bottom: y + b.bottom * k })

/** Model 1's readings and the modes in use. */
function base(s: StationSettings) {
  return { obs: obsOf(readingOf(s, 1), s.units), modes: modesOf(s) as Modes }
}

// ---- Leader labels ----

/** Where a label goes: the left or right column, or above or below the model. */
type Place = 'left' | 'right' | 'top' | 'bottom'

interface LabelItem {
  id: TextValue | 'wind' | 'cover'
  place: Place
  /** points to try, in model units; the first whose line is clear is used */
  anchors: Point[]
  own?: Box
}

const LEFT_VALUES: TextValue[] = ['temp', 'dew', 'weather', 'visibility']

function labelItems(m: ModelDrawing): LabelItem[] {
  const items: LabelItem[] = m.values.map((v) => {
    const side = LEFT_VALUES.includes(v.id) ? -1 : 1
    const b = v.box
    const midY = (b.top + b.bottom) / 2
    const outer = side < 0 ? b.left : b.right
    const midX = (b.left + b.right) / 2
    return {
      id: v.id,
      place: side < 0 ? 'left' : 'right',
      own: b,
      anchors: [
        { x: outer + side * 2, y: midY },
        { x: midX, y: b.top - 2 },
        { x: midX, y: b.bottom + 2 },
        { x: outer + side, y: b.top - 1 },
        { x: outer + side, y: b.bottom + 1 },
      ],
    }
  })
  // The wind's label goes on the barb's side; straight up or down, above or below.
  if (m.barb?.calm) {
    items.push({ id: 'wind', place: 'right', anchors: [{ x: m.barb.ring.r * 0.71, y: m.barb.ring.r * 0.71 }] })
  } else if (m.barb) {
    // A barb pointing nearly straight up or down is labeled on the side away from its feathers.
    const [a, b] = m.barb.staff
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    const featherSide = -(b.y - a.y) / len
    const upright = Math.abs(b.x) < 15
    const at = { x: a.x + (b.x - a.x) * (upright ? 0.4 : 0.55), y: a.y + (b.y - a.y) * (upright ? 0.4 : 0.55) }
    const windPlace: Place = upright ? (featherSide > 0 ? 'left' : 'right') : b.x < 0 ? 'left' : 'right'
    items.push({ id: 'wind', place: windPlace, anchors: [at] })
  }
  // The sky cover's label goes straight up between the temperature and the
  // pressure, or straight down when the barb is in the way.
  if (m.cover) {
    const end = m.barb && !m.barb.calm ? m.barb.staff[1] : null
    const up = !(end && end.y < 0 && Math.abs(end.x) < 32)
    const inside = m.cover.kind === 'none' ? 1 : 0.45
    items.push({ id: 'cover', place: up ? 'top' : 'bottom', anchors: [{ x: 0, y: (up ? -R : R) * inside }] })
  }
  return items
}

/** Spreads label middles down a column: each at least `gap` below the one before, as close to its target as that allows. */
export function spread(targets: number[], gap: number): number[] {
  const ys: number[] = []
  targets.forEach((t, i) => ys.push(i ? Math.max(t, ys[i - 1] + gap) : t))
  const shift = (targets.reduce((a, b) => a + b, 0) - ys.reduce((a, b) => a + b, 0)) / Math.max(1, ys.length)
  const out: number[] = []
  ys.forEach((y, i) => out.push(i ? Math.max(y + shift, out[i - 1] + gap) : y + shift))
  return out
}

/** The label's words for a value. */
export function labelWords(id: LabelItem['id'], s: StationSettings, o: Obs): string {
  const units: Record<LabelItem['id'], string> = {
    temp: ' (°F)', dew: ' (°F)', weather: '', visibility: ' (mi)', pressure: ' (mb)', trend: ' (3 h)', precipitation: ' (in, 6 h)', wind: '', cover: '',
  }
  if (s.decode === 'no') return id === 'wind' ? 'Wind direction and speed' : VALUE_NAMES[id] + units[id]
  const speed = readingOf(s, 1).speed
  const words: Record<LabelItem['id'], string> = {
    temp: `${o.temp} °F`.replace('-', '−'),
    dew: `${o.dew} °F`.replace('-', '−'),
    weather: valueWords('weather', o, s.key, speed, s.units),
    visibility: valueWords('visibility', o, s.key, speed, s.units).replace('visibility ', ''),
    pressure: `${o.mb.toFixed(1)} mb`,
    trend: valueWords('trend', o, s.key, speed, s.units).replace('pressure ', ''),
    precipitation: valueWords('precipitation', o, s.key, speed, s.units).replace(' of precipitation', ''),
    wind: windWords(o, speed, s.units),
    cover: coverWords(o.cover, s.key),
  }
  return `${VALUE_NAMES[id]}: ${words[id]}`
}

function labeled(s: StationSettings): StationFigure & { order: { id: LabelItem['id']; place: Place }[] } {
  const { obs, modes } = base(s)
  const k = 1.6
  const m = buildModel(obs, modes, s.key)
  const items = labelItems(m)
  const mb = scaleBox(m.box, k, 0, 0)
  const gap = 28
  const lineClear = (it: LabelItem, from: Point, to: Point) => {
    const seg = { x1: from.x, y1: from.y, x2: to.x, y2: to.y }
    const boxes = m.values.filter((v) => v.box !== it.own).map((v) => scaleBox(v.box, k, 0, 0))
    if (it.id !== 'cover' && it.id !== 'wind') boxes.push(scaleBox({ left: -R, right: R, top: -R, bottom: R }, k, 0, 0))
    if (boxes.some((b) => segmentHits(b, seg))) return false
    if (it.id === 'wind') return true
    return !m.lines.some((l) => crosses(seg, { x1: l.x1 * k, y1: l.y1 * k, x2: l.x2 * k, y2: l.y2 * k }))
  }

  const leaders: Leader[] = []
  const order: { id: LabelItem['id']; place: Place }[] = []
  const add = (it: LabelItem, end: Point, label: LabelMark) => {
    const tries = it.anchors.map((a) => ({ x: a.x * k, y: a.y * k }))
    const from = tries.find((p) => lineClear(it, p, end)) ?? tries[0]
    leaders.push({ from, to: end, label })
    order.push({ id: it.id, place: it.place })
  }
  const words = (it: LabelItem) => labelWords(it.id, s, obs)

  for (const side of [-1, 1] as const) {
    const col = items.filter((it) => it.place === (side < 0 ? 'left' : 'right')).sort((a, b) => a.anchors[0].y - b.anchors[0].y)
    const ys = spread(col.map((it) => it.anchors[0].y * k), gap)
    const x = side < 0 ? mb.left - 40 : mb.right + 40
    col.forEach((it, i) => {
      const y = ys[i]
      const label: LabelMark =
        s.labels === 'blank'
          ? { kind: 'blank', x1: side < 0 ? x - BLANK_LABEL : x, x2: side < 0 ? x : x + BLANK_LABEL, y: y + 5 }
          : { kind: 'text', x, y: y + LABEL_SIZE * 0.35, text: words(it), anchor: side < 0 ? 'end' : 'start', bold: false }
      add(it, { x: x - side * 5, y }, label)
    })
  }
  for (const it of items.filter((x) => x.place === 'top' || x.place === 'bottom')) {
    const up = it.place === 'top'
    const y = up ? mb.top - 30 : mb.bottom + 30
    const label: LabelMark =
      s.labels === 'blank'
        ? { kind: 'blank', x1: -BLANK_LABEL / 2, x2: BLANK_LABEL / 2, y: up ? y - 4 : y + 18 }
        : { kind: 'text', x: 0, y: up ? y - 6 : y + LABEL_SIZE + 2, text: words(it), anchor: 'middle', bold: false }
    add(it, { x: 0, y }, label)
  }
  if (s.labels === 'letters') {
    leaders.forEach((l, i) => {
      if (l.label.kind === 'text') {
        l.label.text = String.fromCharCode(65 + i)
        l.label.bold = true
      }
    })
  }

  // The extent of everything, then shift it all to start at the padding.
  let box = mb
  for (const l of leaders) {
    const lb = l.label
    if (lb.kind === 'blank') box = union(box, { left: lb.x1, right: lb.x2, top: lb.y - 14, bottom: lb.y + 2 })
    else {
      const w = textWidth(lb.text, LABEL_SIZE) * 1.05
      const left = lb.anchor === 'end' ? lb.x - w : lb.anchor === 'middle' ? lb.x - w / 2 : lb.x
      box = union(box, { left, right: left + w, top: lb.y - LABEL_SIZE, bottom: lb.y + 4 })
    }
  }
  const dx = PAD - box.left
  const dy = PAD - box.top
  const at = (p: Point) => ({ x: p.x + dx, y: p.y + dy })
  return {
    width: box.right - box.left + 2 * PAD,
    height: box.bottom - box.top + 2 * PAD,
    models: [{ x: dx, y: dy, k, model: m }],
    leaders: leaders.map((l) => ({
      from: at(l.from),
      to: at(l.to),
      label: l.label.kind === 'blank' ? { ...l.label, x1: l.label.x1 + dx, x2: l.label.x2 + dx, y: l.label.y + dy } : { ...l.label, x: l.label.x + dx, y: l.label.y + dy },
    })),
    unders: [],
    order,
  }
}

/** Do two segments cross? */
function crosses(a: { x1: number; y1: number; x2: number; y2: number }, b: { x1: number; y1: number; x2: number; y2: number }) {
  const side = (px: number, py: number, s: typeof a) => Math.sign((s.x2 - s.x1) * (py - s.y1) - (s.y2 - s.y1) * (px - s.x1))
  return side(b.x1, b.y1, a) !== side(b.x2, b.y2, a) && side(a.x1, a.y1, b) !== side(a.x2, a.y2, b)
}

// ---- The figure ----

function one(s: StationSettings): StationFigure {
  const { obs, modes } = base(s)
  const k = 1.7
  const m = buildModel(obs, modes, s.key)
  // Centered on the circle, wide enough for the widest side.
  const half = Math.max(-m.box.left, m.box.right, 64) * k
  const top = Math.min(m.box.top, -30) * k
  const bottom = Math.max(m.box.bottom, 30) * k
  return { width: 2 * half + 2 * PAD, height: bottom - top + 2 * PAD, models: [{ x: half + PAD, y: PAD - top, k, model: m }], leaders: [], unders: [] }
}

/** The slots shown over time, in order. */
const slotsOf = (s: StationSettings) => MODEL_SLOTS.slice(0, s.stations)

/** The time under each model over time. */
export const timesOf = (s: StationSettings) => slotsOf(s).map((_, i) => timeLabel(s.start, s.hours, i))

function overTime(s: StationSettings): StationFigure {
  const modes = modesOf(s) as Modes
  const k = 1.15
  const models = slotsOf(s).map((n) => buildModel(obsOf(readingOf(s, n), s.units), modes, s.key))
  const times = timesOf(s)
  const half = Math.max(...models.map((m) => Math.max(-m.box.left, m.box.right)), 60, ...times.map((t) => textWidth(t, UNDER_SIZE) / 2 + 4)) * k
  const top = Math.min(...models.map((m) => m.box.top), -50) * k
  const bottom = Math.max(...models.map((m) => m.box.bottom), 50) * k
  const row = rowLayout(models.length, 2 * half, 18)
  const cy = PAD - top
  const underY = cy + bottom + 26
  return {
    width: row.width + 2 * PAD,
    height: underY + 8 + PAD,
    models: models.map((m, i) => ({ x: PAD + row.items[i].x, y: cy, k, model: m })),
    leaders: [],
    unders: times.map((text, i) => ({ x: PAD + row.items[i].x, y: underY, text })),
  }
}

export function buildFigure(s: StationSettings): StationFigure {
  if (s.view === 'labeled') return labeled(s)
  if (s.view === 'time') return overTime(s)
  return one(s)
}

// ---- Words ----

const DECODE_ORDER: (TextValue | 'wind' | 'cover')[] = ['temp', 'dew', 'pressure', 'trend', 'wind', 'cover', 'weather', 'visibility', 'precipitation']

/** Every value that's drawn or left blank, decoded. */
export function decoded(s: StationSettings, o: Obs, speed: number) {
  const modes = modesOf(s) as Modes
  return DECODE_ORDER.filter((id) => modes[id] !== 'off').map((id) => valueWords(id, o, s.key, speed, s.units))
}

/** Phrases joined with commas, broken into lines of about `max` characters. */
export function wrap(phrases: string[], max = 62, first = ''): string[] {
  const lines: string[] = []
  let line = first
  phrases.forEach((p, i) => {
    const piece = p + (i < phrases.length - 1 ? ',' : '')
    if (line && (line + ' ' + piece).length > max) {
      lines.push(line)
      line = piece
    } else line = line ? `${line} ${piece}` : piece
  })
  if (line) lines.push(line)
  return lines
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** The answer key, one string per printed line. */
export function answerLines(s: StationSettings): string[] {
  const r1 = readingOf(s, 1)
  const o1 = obsOf(r1, s.units)
  if (s.view === 'time') {
    const times = timesOf(s)
    const modes = modesOf(s) as Modes
    // Only the values the models show or leave blank to fill in.
    return slotsOf(s).map((n, i) => {
      const o = obsOf(readingOf(s, n), s.units)
      const parts: string[] = []
      if (modes.temp !== 'off') parts.push(`${o.temp} °F`.replace('-', '−'))
      if (modes.dew !== 'off') parts.push(`dew point ${o.dew} °F`.replace('-', '−'))
      if (modes.pressure !== 'off') parts.push(`${o.mb.toFixed(1)} mb`)
      // Wind 'off' means students draw the barb, so the key always gives it.
      parts.push(isCalm(o.knots) ? 'calm' : `wind ${o.dir} ${Math.round(o.knots / 5) * 5} kt`)
      return `${times[i]}: ${parts.join(', ') || 'nothing to read'}`
    })
  }
  if (s.view === 'labeled' && s.labels !== 'names') {
    const f = labeled(s)
    const name = (id: LabelItem['id']) => (id === 'wind' ? 'wind direction and speed' : VALUE_NAMES[id].toLowerCase())
    if (s.labels === 'letters') return wrap(f.order.map((it, i) => `${String.fromCharCode(65 + i)} ${name(it.id)}`))
    const at = (place: Place) => f.order.filter((it) => it.place === place).map((it) => name(it.id))
    return [
      ...wrap(at('left'), 62, 'Left, top to bottom:'),
      ...wrap(at('right'), 62, 'Right, top to bottom:'),
      ...wrap([...at('top'), ...at('bottom')], 62, `${at('top').length ? 'Above' : 'Below'}:`),
    ]
  }
  const words = decoded(s, o1, r1.speed)
  if (!words.length) return ['Nothing to decode']
  return wrap([cap(words[0]), ...words.slice(1)])
}

/** What the figure shows, for screen readers. */
export function describe(s: StationSettings): string {
  const r1 = readingOf(s, 1)
  const o = obsOf(r1, s.units)
  if (s.view === 'time') {
    const times = timesOf(s)
    return `${s.stations} station models of one station, ${s.hours} hour${s.hours === 1 ? '' : 's'} apart, from ${times[0]} to ${times[times.length - 1]}`
  }
  const words = decoded(s, o, r1.speed)
  return `Station model${s.view === 'labeled' ? ' with labels' : ''}: ${words.join(', ') || 'a bare circle'}`
}

/** Is the present weather one that needs moist air, with the dew point far below the temperature? */
export function spreadWarning(s: StationSettings, n: (typeof MODEL_SLOTS)[number] = 1): string | null {
  const r = readingOf(s, n)
  const wet = ['rain', 'drizzle', 'snow', 'sleet', 'freezingRain', 'fog'].includes(r.wx)
  if (!wet || r.temp - r.dew <= 5) return null
  return `${r.wx === 'fog' ? 'Fog' : 'Rain or snow'} usually comes with the dew point within a few degrees of the temperature.`
}
