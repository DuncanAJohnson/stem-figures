// Seismogram's drawing, worked out from the settings: each station's trace
// (a quiet line, a small sharp P wave, a bigger S wave, then the biggest,
// slower surface waves), the arrows naming the arrivals, the S − P bracket,
// and the shared time axis under the traces. Arrival times come from the
// station's distance through the travel-time table, so they agree with the
// reference-table curve and with the Earthquake Epicenter generator.

import { seededRandom } from '$shared/particles/random'
import { r1, type Point } from '$lib/shared/geom'
import { placeLabel, segmentsOf, textBox, type Box, type Segment } from '$lib/shared/placement'
import { arrivals, clock, minSec, parseClock } from '$lib/quake/travelTime'
import { stationsOf, type SeismogramSettings } from './settings'

/** Surface waves travel about 3.7 km every second, slower than S waves. */
export const SURFACE_KM_PER_S = 3.7
/** Distances under this put P and S too close to tell apart on the trace. */
export const CLOSE_KM = 300

const NAME_SIZE = 15
const TICK_SIZE = 14
const AXIS_SIZE = 15
const ARRIVAL_SIZE = 16
const SURFACE_SIZE = 14
const GAP_SIZE = 14
const BLANK_W = 30

/** When one station's waves arrive, in seconds after midnight (clock) or after the quake (elapsed). */
export interface Arrival {
  name: string
  km: number
  /** P and S as drawn (on a tick when snapped) */
  p: number
  s: number
  /** surface waves begin */
  surface: number
}

/** The origin time in seconds after midnight, or null if the text isn't a time. */
export const originOf = (s: SeismogramSettings) => parseClock(s.origin)

/** Each station's arrivals, on the settings' time line: clock seconds, or seconds after the quake. */
export function arrivalsOf(s: SeismogramSettings): Arrival[] {
  const origin = s.axis === 'elapsed' ? 0 : (originOf(s) ?? 36000)
  const step = Number(s.minor)
  const snap = (t: number) => (s.snap ? Math.round(t / step) * step : Math.round(t))
  return stationsOf(s).map(({ name, km }) => {
    const a = arrivals(origin, km)
    // Snap P, then add the snapped S − P, so the gap students read off the
    // trace gives back the station's distance (snapping S on its own can
    // put the gap a whole tick off).
    const p = snap(a.p)
    const gap = Math.max(s.snap ? step : 1, snap(a.s - a.p))
    const sArr = p + gap
    const surface = Math.max(origin + km / SURFACE_KM_PER_S, a.s + 4)
    return { name, km, p, s: sArr, surface }
  })
}

/** The axis's first and last second: from the origin's minute to just after the last waves. */
export function windowOf(s: SeismogramSettings, list = arrivalsOf(s)) {
  const origin = s.axis === 'elapsed' ? 0 : (originOf(s) ?? 36000)
  const start = Math.floor(origin / 60) * 60
  if (s.span !== 'auto') return { start, end: start + Number(s.span) * 60 }
  const last = Math.max(...list.map((a) => (s.surface ? a.surface + 180 : a.s + 150)))
  const minutes = Math.min(40, Math.max(4, Math.ceil((last - start) / 60)))
  return { start, end: start + minutes * 60 }
}

/** A time as the axis reads it: "10:05:40", or "5:40" after the quake. */
export const timeText = (s: SeismogramSettings, t: number) => (s.axis === 'elapsed' ? minSec(t) : clock(t))

/** The answer key, one line per station (and the origin time first on a clock axis). */
export function answerLines(s: SeismogramSettings): string[] {
  const list = arrivalsOf(s)
  const origin = originOf(s)
  const lines = s.axis === 'clock' && origin !== null ? [`Earthquake at ${clock(origin)}`] : []
  for (const [i, a] of list.entries()) {
    const who = a.name || (list.length > 1 ? `Trace ${i + 1}` : '')
    const when = s.axis === 'elapsed' ? ' after the earthquake' : ''
    lines.push(`${who ? `${who}: ` : ''}P ${timeText(s, a.p)}, S ${timeText(s, a.s)}${when}, S − P ${minSec(a.s - a.p)}, ${a.km.toLocaleString('en-US')} km`)
  }
  return lines
}

/** A label drawn on the figure: text, or a blank line for students. */
export interface Label {
  at: Point
  text: string
  size: number
  bold: boolean
  anchor: 'start' | 'middle' | 'end'
  blank?: boolean
}

export interface Row {
  name: Label | null
  /** the trace's path */
  d: string
  /** the arrival arrows, each from its tail to its point */
  arrows: { from: Point; to: Point }[]
  /** the S − P bracket's path */
  bracket: string | null
  labels: Label[]
}

export interface Seismogram {
  width: number
  height: number
  rows: Row[]
  axis: { y: number; x1: number; x2: number }
  ticks: { x: number; long: boolean }[]
  tickLabels: Label[]
  title: Label
  grid: { x: number; y1: number; y2: number }[]
}

/** How far the trace may swing from its middle line, and the bands above and below it. */
function rowSizes(s: SeismogramSettings) {
  const swing = s.view === 'one' ? 46 : 30
  const top = s.arrivals === 'none' ? 10 : 46
  const bottom = s.gap === 'none' ? 10 : 40
  return { swing, top, bottom, height: top + 2 * swing + bottom }
}

/** Width of text for laying things out. */
const textWidth = (text: string, size: number) => textBox(text, size).halfWidth * 2

export function buildSeismogram(s: SeismogramSettings): Seismogram {
  const list = arrivalsOf(s)
  const { start, end } = windowOf(s, list)
  const names = list.map((a) => a.name)
  const nameW = Math.max(0, ...names.map((n) => (n ? textWidth(n, NAME_SIZE) : 0)))
  const x0 = nameW ? nameW + 16 : 8
  const plotW = s.view === 'one' ? 660 : 620
  const X = (t: number) => x0 + ((t - start) / (end - start)) * plotW
  const sizes = rowSizes(s)
  const noise = s.noise === 'low' ? 0.035 : 0.09

  const rows: Row[] = list.map((a, i) => {
    const top = i * sizes.height
    const mid = top + sizes.top + sizes.swing
    const within: Box = { left: x0 - 6, top, right: x0 + plotW + 40, bottom: top + sizes.height }
    // Farther stations shake less; the S waves are about 2.5 times the P's.
    const fade = 1 - 0.4 * Math.min(1, a.km / 10000)
    const rnd = seededRandom(s.seed * 7 + i * 131 + 1)
    const samples = Math.round(plotW / 1.2)
    const points: Point[] = []
    for (let k = 0; k <= samples; k++) {
      const t = start + ((end - start) * k) / samples
      const zig = (k % 2 ? 1 : -1) * (0.35 + 0.65 * rnd())
      let env = noise
      if (t >= a.p) env = Math.max(env, 0.3 * fade * Math.exp(-(t - a.p) / 45))
      if (t >= a.s) env = Math.max(env, 0.68 * fade * Math.exp(-(t - a.s) / 70))
      let v = zig * env
      if (s.surface && t >= a.surface) {
        const u = t - a.surface
        v += Math.sin((2 * Math.PI * u) / 17) * fade * (1 - Math.exp(-u / 10)) * Math.exp(-u / 90)
      }
      v = Math.max(-1, Math.min(1, v))
      points.push({ x: X(t), y: mid - v * sizes.swing })
    }
    const d = points.map((p, k) => `${k ? 'L' : 'M'}${r1(p.x)} ${r1(p.y)}`).join('')
    /** The highest the trace reaches near x, so an arrow stops just above it. */
    const topNear = (x: number) => Math.min(...points.filter((p) => Math.abs(p.x - x) <= 3).map((p) => p.y), mid)

    const labels: Label[] = []
    const arrows: Row['arrows'] = []
    const traceLine: Segment[] = [{ x1: x0, y1: mid - sizes.swing, x2: x0 + plotW, y2: mid - sizes.swing }]
    if (s.arrivals !== 'none') {
      const marks = [
        { t: a.p, text: 'P', size: ARRIVAL_SIZE },
        { t: a.s, text: 'S', size: ARRIVAL_SIZE },
        ...(s.surface && (s.arrivals === 'pss' || s.arrivals === 'blank') && a.surface < end ? [{ t: a.surface, text: 'Surface waves', size: SURFACE_SIZE }] : []),
      ].filter((m) => m.t >= start && m.t <= end)
      const tailY = top + 26
      for (const m of marks) arrows.push({ from: { x: X(m.t), y: tailY }, to: { x: X(m.t), y: Math.max(tailY + 12, topNear(X(m.t)) - 3) } })
      const blank = s.arrivals === 'blank'
      const obstacles = { segments: [...arrows.map((ar) => ({ x1: ar.from.x, y1: ar.from.y, x2: ar.to.x, y2: ar.to.y })), ...traceLine], within, boxes: [] as Box[] }
      for (const m of marks) {
        const p = placeLabel({ x: X(m.t), y: tailY - 2 }, blank ? 'MMM' : m.text, m.size, 2, obstacles, [0, -1])
        obstacles.boxes.push(p.box)
        labels.push({ at: { x: p.at.x, y: p.at.y + m.size * 0.36 }, text: blank ? '' : m.text, size: m.size, bold: m.text.length === 1, anchor: 'middle', blank })
      }
    }

    let bracket: string | null = null
    if (s.gap !== 'none') {
      const y = mid + sizes.swing + 8
      const [xp, xs] = [X(a.p), X(a.s)]
      bracket = `M${r1(xp)} ${r1(y - 5)}V${r1(y)}H${r1(xs)}V${r1(y - 5)}`
      const words = s.gap === 'text' ? `S − P = ${minSec(a.s - a.p)}` : 'S − P = MMMMMM'
      const p = placeLabel({ x: (xp + xs) / 2, y }, words, GAP_SIZE, 3, {
        segments: segmentsOf([{ x: xp, y: y - 5 }, { x: xp, y }, { x: xs, y }, { x: xs, y: y - 5 }]),
        within: { ...within, top: mid + sizes.swing },
      }, [0, 1])
      labels.push({ at: { x: p.at.x, y: p.at.y + GAP_SIZE * 0.36 }, text: s.gap === 'text' ? words : 'S − P =', size: GAP_SIZE, bold: false, anchor: 'middle', blank: s.gap === 'blank' })
    }

    const name: Label | null = a.name ? { at: { x: x0 - 10, y: mid + NAME_SIZE * 0.36 }, text: a.name, size: NAME_SIZE, bold: true, anchor: 'end' } : null
    return { name, d, arrows, bracket, labels }
  })

  // The shared time axis.
  const axisY = rows.length * sizes.height + 6
  const step = Number(s.minor)
  const ticks: Seismogram['ticks'] = []
  for (let t = start; t <= end + 0.01; t += step) ticks.push({ x: r1(X(t)), long: Math.round(t) % 60 === 0 })
  const perMin = (plotW * 60) / (end - start)
  const sample = s.axis === 'elapsed' ? '30' : '10:30'
  const every = [1, 2, 5, 10].find((n) => n * perMin >= textWidth(sample, TICK_SIZE) + 12) ?? 10
  const tickLabels: Label[] = []
  const grid: Seismogram['grid'] = []
  for (let t = start; t <= end + 0.01; t += 60) {
    const minute = Math.round((t - start) / 60)
    if (s.grid) grid.push({ x: r1(X(t)), y1: 0, y2: axisY })
    if (minute % every) continue
    const text = s.axis === 'elapsed' ? String(Math.round(t / 60)) : clock(t, false)
    tickLabels.push({ at: { x: X(t), y: axisY + 26 }, text, size: TICK_SIZE, bold: false, anchor: 'middle' })
  }
  const zone = s.zone.trim()
  const titleText = s.axis === 'elapsed' ? 'Time after the earthquake (min)' : `Time (hours:minutes${zone ? `, ${zone}` : ''})`
  const title: Label = { at: { x: x0 + plotW / 2, y: axisY + 50 }, text: titleText, size: AXIS_SIZE, bold: false, anchor: 'middle' }

  // Room on the right for the last tick label and any label that spills past the end.
  const right = Math.max(x0 + plotW + textWidth(tickLabels.at(-1)?.text ?? '', TICK_SIZE) / 2, ...rows.flatMap((r) => r.labels.map((l) => (l.blank ? blankLine(l).x2 : l.at.x + textWidth(l.text, l.size) / 2))))
  return {
    width: Math.ceil(right + 6),
    height: axisY + 58,
    rows,
    axis: { y: axisY, x1: x0, x2: x0 + plotW },
    ticks,
    tickLabels,
    title,
    grid,
  }
}

/** Where a blank label's line runs, after its words ("S − P =") if it has any. */
export function blankLine(l: Label) {
  if (l.text) {
    const w = textWidth(l.text, l.size)
    const total = w + 6 + 40
    const x1 = l.at.x - total / 2
    return { textX: x1 + w / 2, x1: x1 + w + 6, x2: x1 + total }
  }
  return { textX: l.at.x, x1: l.at.x - BLANK_W / 2, x2: l.at.x + BLANK_W / 2 }
}

/** The figure in words, for screen readers. */
export function describe(s: SeismogramSettings): string {
  const list = arrivalsOf(s)
  const who = list.map((a) => `${a.name || 'a station'} ${a.km.toLocaleString('en-US')} km away`).join(', ')
  return `Seismogram${list.length > 1 ? 's' : ''} for ${who}, on a ${s.axis === 'elapsed' ? 'time-after-the-earthquake' : 'clock-time'} axis.`
}
