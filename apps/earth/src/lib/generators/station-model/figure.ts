// Station Model's figure as drawing data, from its settings: one large model,
// one model with leader lines out to its labels in two columns, or 2–4
// models in a row (answer choices that differ in one value, or the same
// station at several times). Also the answer key lines and the figure's
// description.

import { segmentHits, type Box } from '$lib/shared/placement'
import type { Point } from '$lib/shared/geom'
import { itemLabel, rowLayout } from '$lib/shared/row'
import { COMPASS, isCalm } from '$lib/wx/station'
import {
  COVER_STEPS, MAX_MB, MIN_MB, MODEL_SLOTS, OBSCURED, VALUE_NAMES, modesOf, readingOf, type Differ, type StationSettings, type TextValue,
} from './settings'
import {
  R, buildModel, compassWords, coverWords, obsOf, textWidth, union, valueWords, windWords, type Modes, type ModelDrawing, type Obs,
} from './model'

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
  /** null for a blank line to write on */
  text: string | null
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

// ---- Answer choices ----

/** Model 1 changed in the one value the wrong choices differ in. */
export function wrongChoices(o: Obs, differ: Differ, count: number, key: StationSettings['key']): Obs[] {
  const out: Obs[] = []
  const take = (next: Obs) => out.length < count && out.push(next)
  if (differ === 'direction') {
    const i = COMPASS.indexOf(o.dir)
    for (const step of [8, 4, 12]) take({ ...o, dir: COMPASS[(i + step) % 16] })
  } else if (differ === 'speed') {
    const k = Math.round(o.knots / 5) * 5
    const seen = new Set([k])
    for (const d of [10, -5, 5, -10, 50, 20, 30]) {
      const v = k + d
      if (v < 5 || v > 150 || seen.has(v)) continue
      seen.add(v)
      take({ ...o, knots: v })
    }
  } else if (differ === 'pressure') {
    const seen = new Set([Math.round(o.mb * 10)])
    for (const d of [10, -10, 1, -1, 20, -20]) {
      const mb = Math.round((o.mb + d) * 10) / 10
      if (mb < MIN_MB || mb > MAX_MB || seen.has(Math.round(mb * 10))) continue
      seen.add(Math.round(mb * 10))
      take({ ...o, mb })
    }
  } else {
    const steps = COVER_STEPS[key].filter((c) => c !== OBSCURED && c !== o.cover)
    const near = [...steps].sort((a, b) => Math.abs(a - o.cover) - Math.abs(b - o.cover) || a - b)
    // Spread them out: the nearest, then every other.
    for (const c of [near[0], near[2], near[4], near[1], near[3]]) if (c !== undefined) take({ ...o, cover: c })
  }
  return out
}

/** The models in a row of answer choices, with the right one at `correct` (1–4). */
export function choicesOf(s: StationSettings): Obs[] {
  const { obs } = base(s)
  const wrong = wrongChoices(obs, s.differ, s.models - 1, s.key)
  const list = [...wrong]
  list.splice(s.correct - 1, 0, obs)
  return list
}

/** The question the answer choices fit. */
export function questionFor(s: StationSettings): string {
  const { obs } = base(s)
  switch (s.differ) {
    case 'direction':
      return isCalm(obs.knots) ? 'Set a wind speed for a direction question.' : `Which station model shows a wind from the ${compassWords(obs.dir)}?`
    case 'speed':
      return `Which station model shows a wind speed of ${Math.round(obs.knots / 5) * 5} knots?`
    case 'pressure':
      return `Which station model shows an air pressure of ${obs.mb.toFixed(1)} mb?`
    case 'cover':
      return `Which station model shows ${coverWords(obs.cover, s.key)}?`
  }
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

/** The models in the row, in order. */
export function rowObs(s: StationSettings): Obs[] {
  if (s.row === 'choices') return choicesOf(s)
  return MODEL_SLOTS.slice(0, s.models).map((n) => obsOf(readingOf(s, n), s.units))
}

function side(s: StationSettings): StationFigure {
  const modes = modesOf(s) as Modes
  const k = 1.15
  const models = rowObs(s).map((o) => buildModel(o, modes, s.key))
  const half = Math.max(...models.map((m) => Math.max(-m.box.left, m.box.right)), 60) * k
  const top = Math.min(...models.map((m) => m.box.top), -50) * k
  const bottom = Math.max(...models.map((m) => m.box.bottom), 50) * k
  const gap = 18
  const row = rowLayout(models.length, 2 * half, gap)
  const cy = PAD - top
  const underY = cy + bottom + 26
  const unders: Under[] = models.map((_, i) => {
    const x = PAD + row.items[i].x
    if (s.row === 'series') return { x, y: underY, text: readingOf(s, MODEL_SLOTS[i]).time }
    return { x, y: underY, text: itemLabel(s.itemLabels, i) }
  })
  const hasUnder = unders.some((u) => u.text !== '')
  return {
    width: row.width + 2 * PAD,
    height: (hasUnder ? underY + 8 : cy + bottom) + PAD,
    models: models.map((m, i) => ({ x: PAD + row.items[i].x, y: cy, k, model: m })),
    leaders: [],
    unders,
  }
}

export function buildFigure(s: StationSettings): StationFigure {
  if (s.view === 'labeled') return labeled(s)
  if (s.view === 'side') return side(s)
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
  if (s.view === 'side' && s.row === 'choices') {
    const label = itemLabel(s.itemLabels === 'names' || s.itemLabels === 'none' || s.itemLabels === 'blank' ? 'parens' : s.itemLabels, s.correct - 1)
    const what = { direction: `wind from the ${compassWords(o1.dir)}`, speed: `${Math.round(o1.knots / 5) * 5} knots`, pressure: `${o1.mb.toFixed(1)} mb`, cover: coverWords(o1.cover, s.key) }[s.differ]
    return [`Answer: ${label}, ${what}`]
  }
  if (s.view === 'side') {
    return MODEL_SLOTS.slice(0, s.models).map((n) => {
      const r = readingOf(s, n)
      const o = obsOf(r, s.units)
      const parts = [`${o.temp} °F`.replace('-', '−'), `dew point ${o.dew} °F`.replace('-', '−'), `${o.mb.toFixed(1)} mb`]
      if (!isCalm(o.knots)) parts.push(`wind ${o.dir} ${Math.round(o.knots / 5) * 5} kt`)
      else parts.push('calm')
      return `${r.time ? r.time + ': ' : ''}${parts.join(', ')}`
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
  if (s.view === 'side') return `${s.models} station models side by side${s.row === 'choices' ? ' as answer choices' : ' over time'}`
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
