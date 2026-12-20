// Builds a Seasons figure from its settings as plain shapes (paths, text and
// write-on lines) for SeasonsFigure.svelte to draw. Three views:
//   around  Earth at 4 or 8 places on a near-circular orbit seen at a slant,
//           every axis leaning the same way on the page (axes stay parallel)
//   above   the same orbit seen from above the North Pole, every Earth half lit
//   one     one Earth (or two at different tilts) in parallel rays on a date
// Earth moves counterclockwise seen from above the North Pole, so on both
// orbit views June is on the left with its North Pole leaning toward the Sun,
// and the order runs Mar (back) → Jun (left) → Sep (front) → Dec (right).

import { INK, arrowHead, pathThrough, r1, type Point } from '$lib/shared/geom'
import { boxAround, boxInside, boxesMeet, segmentHits, segmentsOf, type Box, type Segment } from '$lib/shared/placement'
import { darkHalfPath } from '$lib/astro/lighting'
import { orbitArrows, positionLetters, ringSpots } from '$lib/astro/ring'
import { formatLat, parallel, project, specialParallels, type GlobeView } from '$lib/astro/sphere'
import {
  dayLength, directRayLatitude, hours, latText, noonAltitude, orbitPositions, parseLatitudes, positionOf, seasonLabel, seasonOn,
  type OrbitPosition,
} from './science'
import { DATE_NAMES, type SeasonsSettings } from './settings'

export type Shape =
  | { kind: 'path'; d: string; fill?: string; opacity?: number; stroke?: string; width?: number; dash?: string }
  | { kind: 'text'; x: number; y: number; text: string; size: number; anchor: 'start' | 'middle' | 'end'; bold?: boolean }
  | { kind: 'blank'; x1: number; x2: number; y: number }

export interface SeasonsFigure {
  width: number
  height: number
  shapes: Shape[]
}

const NIGHT_OPACITY = 0.3
const LABEL_SIZE = 13
const LETTER_SIZE = 16
const BLANK_WIDTH = 64

const circlePath = (c: Point, r: number) =>
  `M${r1(c.x - r)} ${r1(c.y)}A${r1(r)} ${r1(r)} 0 1 0 ${r1(c.x + r)} ${r1(c.y)}A${r1(r)} ${r1(r)} 0 1 0 ${r1(c.x - r)} ${r1(c.y)}Z`
const ellipsePath = (c: Point, rx: number, ry: number) =>
  `M${r1(c.x - rx)} ${r1(c.y)}A${r1(rx)} ${r1(ry)} 0 1 0 ${r1(c.x + rx)} ${r1(c.y)}A${r1(rx)} ${r1(ry)} 0 1 0 ${r1(c.x - rx)} ${r1(c.y)}Z`

/** Rough text width for Arial, as placement.ts measures it. */
export const textWidth = (text: string, size: number) => text.length * size * 0.56

// ---- Labels kept clear of lines and each other ----

class Layout {
  shapes: Shape[] = []
  segments: Segment[] = []
  boxes: Box[] = []
  constructor(public within: Box) {}

  add(...s: Shape[]) {
    this.shapes.push(...s)
  }
  line(points: Point[], o: { width?: number; dash?: string; avoid?: boolean } = {}) {
    if (points.length < 2) return
    this.add({ kind: 'path', d: pathThrough(points), stroke: INK, width: o.width ?? 1.4, dash: o.dash })
    if (o.avoid !== false) this.segments.push(...segmentsOf(points))
  }
  arrow(from: Point, to: Point, width = 1.6, head = 8) {
    const a = Math.atan2(to.y - from.y, to.x - from.x)
    const end = { x: to.x - Math.cos(a) * head * 0.6, y: to.y - Math.sin(a) * head * 0.6 }
    this.line([from, end], { width })
    this.add({ kind: 'path', d: arrowHead(to, a, head), fill: INK })
    this.segments.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y })
  }
  /** A box that labels keep out of. */
  block(b: Box) {
    this.boxes.push(b)
  }
  /** How badly a label box would sit: 0 is clear; text over text is worse than a line through it. */
  cost(b: Box) {
    if (!boxInside(b, this.within)) return 1000
    return this.boxes.filter((o) => boxesMeet(o, b)).length * 10 + this.segments.filter((s) => segmentHits(b, s)).length
  }

  /**
   * A label of one or more lines beside `anchor`, `gap` from it (or each gap in turn), trying the
   * directions in `order` (unit steps) and taking the first spot that hits
   * nothing, or else the one that hits least. With several gaps, the next gap is tried only while the
   * best spot so far costs `settle` or more (default 1: anything it hits). Returns the label's box.
   */
  label(anchor: Point, lines: string[], o: { size?: number; bold?: boolean; gap?: number | number[]; order?: [number, number][]; blank?: boolean; settle?: number }) {
    const size = o.size ?? LABEL_SIZE
    const lineH = size * 1.25
    const halfW = o.blank ? BLANK_WIDTH / 2 : Math.max(...lines.map((l) => textWidth(l, size))) / 2 + 1
    const halfH = o.blank ? 6 : (lines.length * lineH) / 2
    const gaps = Array.isArray(o.gap) ? o.gap : [o.gap ?? 6]
    const order = o.order ?? SPOTS
    let chosen: { at: Point; box: Box; cost: number } | undefined
    for (const gap of gaps) {
      for (const [dx, dy] of order) {
        const len = Math.hypot(dx, dy) || 1
        const at = { x: anchor.x + (dx / len) * gap + Math.sign(dx) * halfW, y: anchor.y + (dy / len) * gap + Math.sign(dy) * halfH }
        const box = boxAround(at, halfW + 2, halfH + 1)
        const cost = this.cost(box)
        if (!chosen || cost < chosen.cost) chosen = { at, box, cost }
        if (cost === 0) break
      }
      if (chosen!.cost < (o.settle ?? 1)) break
    }
    const { at, box } = chosen!
    this.boxes.push(box)
    if (o.blank) this.add({ kind: 'blank', x1: at.x - halfW, x2: at.x + halfW, y: at.y + 5 })
    else
      lines.forEach((text, i) =>
        this.add({ kind: 'text', x: at.x, y: at.y - halfH + lineH * (i + 0.5) + size * 0.36, text, size, anchor: 'middle', bold: o.bold }),
      )
    return box
  }
}

/** The eight directions, right first, then going round. */
const SPOTS: [number, number][] = [
  [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
]
/** The eight directions, nearest to `dir` first. */
function towards(dir: Point, first?: [number, number]): [number, number][] {
  const a = Math.atan2(dir.y, dir.x)
  const gap = ([x, y]: [number, number]) => {
    const d = Math.abs(Math.atan2(y, x) - a) % (2 * Math.PI)
    return Math.min(d, 2 * Math.PI - d)
  }
  const sorted = [...SPOTS].sort((p, q) => gap(p) - gap(q))
  return first ? [first, ...sorted.filter((s) => s[0] !== first[0] || s[1] !== first[1])] : sorted
}

/** The nearest point on a box's edge to `p`, for a leader line. */
function edgePoint(b: Box, p: Point): Point {
  const x = Math.min(b.right, Math.max(b.left, p.x))
  const y = Math.min(b.bottom, Math.max(b.top, p.y))
  return { x, y }
}

// ---- One Earth on the page ----

interface EarthOptions {
  view: GlobeView
  /** the screen direction toward the Sun, radians */
  toSun: number
  tilt: number
  night: boolean
  equator: boolean
  tropics: boolean
  polar: boolean
  /** a dashed axis through both poles, or (from above) a dot at the North Pole */
  axis: 'line' | 'dot' | 'none'
  polaris: boolean
  /** how far the axis runs past each pole, in radii */
  axisReach?: number
}

/** Draws an Earth: white disc, night half, its lines, outline and axis. Returns its pole, the axis's north end and the axis's tip (past the north end when it points to Polaris). */
function drawEarth(L: Layout, o: EarthOptions) {
  const { view } = o
  const c = { x: view.cx, y: view.cy }
  const r = view.r
  L.add({ kind: 'path', d: circlePath(c, r), fill: '#fff' })
  if (o.night) L.add({ kind: 'path', d: darkHalfPath(c, r, o.toSun), fill: '#000', opacity: NIGHT_OPACITY })
  const runs = (lat: number, width: number, dash?: string) => {
    for (const run of parallel(lat, view)) L.line(run, { width, dash })
  }
  const sp = specialParallels(o.tilt)
  if (o.tropics && o.tilt >= 0.5 && o.tilt <= 89.5) {
    runs(sp.tropicOfCancer, 1.1, '5 3')
    runs(sp.tropicOfCapricorn, 1.1, '5 3')
  }
  if (o.polar && o.tilt >= 0.5 && o.tilt <= 89.5) {
    runs(sp.arcticCircle, 1.1, '2 3')
    runs(sp.antarcticCircle, 1.1, '2 3')
  }
  if (o.equator) runs(0, 2)
  L.add({ kind: 'path', d: circlePath(c, r), stroke: INK, width: 1.8 })
  L.block(boxAround(c, r * 0.72, r * 0.72))

  const pole = project(90, 0, view)
  const dx = pole.x - c.x
  const dy = pole.y - c.y
  const reach = o.axisReach ?? 1.45
  const north = { x: c.x + dx * reach, y: c.y + dy * reach }
  const south = { x: c.x - dx * reach, y: c.y - dy * reach }
  if (o.axis === 'line') {
    if (o.polaris) {
      L.line([south, c], { width: 1.4, dash: '4 3' })
      L.line([c, north], { width: 1.4, dash: '4 3' })
      // Past the pole the axis carries on as a solid arrow toward Polaris.
      const tip = { x: c.x + dx * (reach + 0.45), y: c.y + dy * (reach + 0.45) }
      L.arrow(north, tip, 1.4, 8)
      return { c, r, pole, north, axisEnd: tip }
    }
    L.line([south, north], { width: 1.4, dash: '4 3' })
  } else if (o.axis === 'dot' && pole.front) {
    L.add({ kind: 'path', d: circlePath(pole, Math.max(2, r * 0.09)), fill: INK })
  }
  return { c, r, pole, north, axisEnd: o.axis === 'line' ? north : pole }
}

// ---- The orbit views ----

/** A position's label lines for the chosen label mode (empty for none or blank). */
function positionLabel(s: SeasonsSettings, p: OrbitPosition, letters: string[]): string[] {
  if (s.labels === 'names') return seasonLabel(p, s.names)
  if (s.labels === 'dates') return [p.date]
  if (s.labels === 'letters') return [letters[p.index]]
  return []
}

const count = (s: SeasonsSettings) => (s.positions === '8' ? 8 : 4) as 4 | 8

/** Days from Mar 21 to perihelion (about Jan 3) and aphelion (about Jul 4), out of 365.25. */
const PERIHELION_DAYS = 288
const APHELION_DAYS = 105

function orbitFigure(s: SeasonsSettings): SeasonsFigure {
  const above = s.view === 'above'
  const n = count(s)
  const W = above ? 680 : 760
  const H = above ? 520 : 400
  const c = above ? { x: W / 2, y: 248 } : { x: W / 2, y: 196 }
  const rx = above ? 168 : 240
  const ry = above ? 168 : 108
  const er = above ? (n === 8 ? 22 : 27) : n === 8 ? 25 : 31
  const sunR = above ? 30 : 38
  const L = new Layout({ left: 4, top: 4, right: W - 4, bottom: H - 4 })

  // The orbit: a circle seen from above, or the same circle seen at a slant. Never an exaggerated ellipse.
  const orbitPts = Array.from({ length: 121 }, (_, i) => ({ x: c.x + rx * Math.cos((i / 120) * 2 * Math.PI), y: c.y + ry * Math.sin((i / 120) * 2 * Math.PI) }))
  L.add({ kind: 'path', d: ellipsePath(c, rx, ry), stroke: INK, width: 1.4, dash: '7 6' })
  L.segments.push(...segmentsOf(orbitPts))

  // Positions start at the March equinox at the back (top) and go counterclockwise.
  const start = -Math.PI / 2
  const spots = ringSpots(c, rx, ry, n, start)
  const positions = orbitPositions(n)

  if (s.arrows) {
    for (const a of orbitArrows(c, rx, ry, n, start, n === 8 ? 10 : 14)) {
      L.line(a.points, { width: 1.6 })
      L.add({ kind: 'path', d: arrowHead(a.tip, a.angle, 9), fill: INK })
    }
  }

  // The Sun, always in the middle: every Earth is the same distance from it.
  L.add({ kind: 'path', d: circlePath(c, sunR), fill: '#fff', stroke: INK, width: 2 })
  L.add({ kind: 'text', x: c.x, y: c.y + 5, text: 'Sun', size: above ? 13 : 15, anchor: 'middle', bold: true })
  L.block(boxAround(c, sunR + 2, sunR + 2))

  const marks: { on: Point; u: Point; name: string }[] = []
  if (s.perihelion) {
    for (const [days, name] of [
      [PERIHELION_DAYS, 'Perihelion, Jan 3'],
      [APHELION_DAYS, 'Aphelion, Jul 4'],
    ] as const) {
      const a = start - (days / 365.25) * 2 * Math.PI
      const on = { x: c.x + rx * Math.cos(a), y: c.y + ry * Math.sin(a) }
      const out = { x: Math.cos(a), y: Math.sin(a) * (ry / rx) }
      const len = Math.hypot(out.x, out.y)
      const u = { x: out.x / len, y: out.y / len }
      L.line([
        { x: on.x - u.x * 8, y: on.y - u.y * 8 },
        { x: on.x + u.x * 8, y: on.y + u.y * 8 },
      ], { width: 2 })
      marks.push({ on, u, name })
    }
  }

  // Earths, back to front.
  const order = [...spots].sort((a, b) => a.at.y - b.at.y)
  const ends: { p: OrbitPosition; at: Point; north: Point; r: number }[] = []
  for (const spot of order) {
    const p = positions[spot.index]
    const toSun = Math.atan2(c.y - spot.at.y, c.x - spot.at.x)
    const view: GlobeView = above
      ? // From above the North Pole: the pole leans 90° − tilt toward us and, on the page, toward the right (the Sun's side in June).
        { cx: spot.at.x, cy: spot.at.y, r: er, lon0: 0, tilt: 90 - s.tilt, roll: 90 }
      : // From the side: every axis leans right on the page by the tilt.
        { cx: spot.at.x, cy: spot.at.y, r: er, lon0: 0, tilt: 0, roll: s.tilt }
    const e = drawEarth(L, {
      view, toSun, tilt: s.tilt, night: s.night, equator: !above && s.equator, tropics: !above && s.tropics, polar: s.polar,
      axis: s.axis ? (above ? 'dot' : 'line') : 'none',
      polaris: !above && s.axis && s.polaris,
      axisReach: 1.35,
    })
    ends.push({ p, at: spot.at, north: e.axisEnd, r: er })
    L.block(boxAround(spot.at, er + 1, er + 1))
  }

  // "N" at each North Pole, then the position labels, pushed out from the Sun.
  if (!above && s.calloutPole && s.axis) {
    for (const e of ends) L.label(e.north, ['N'], { size: 12, bold: true, gap: 3, order: towards({ x: e.north.x - e.at.x, y: e.north.y - e.at.y }) })
  }
  const letters = positionLetters(n, positionOf(s.first, n))
  for (const e of [...ends].sort((a, b) => a.p.index - b.p.index)) {
    if (s.labels === 'none') continue
    const lines = positionLabel(s, e.p, letters)
    const out = { x: e.at.x - c.x, y: (e.at.y - c.y) * (rx / ry) }
    // On the slanted orbit, the side Earths read best with their label underneath.
    const side = !above && Math.abs(out.x) > Math.abs(out.y) * 2.4
    const order = towards(out, side ? [0, 1] : undefined)
    const isLetter = s.labels === 'letters'
    // A wider gap, only when every near spot would cover text, an Earth's corner or the orbit.
    const gap = e.r + (side ? e.r * 0.5 : 8)
    L.label(e.at, lines, { size: isLetter ? LETTER_SIZE : LABEL_SIZE, bold: isLetter, gap: [gap, gap + 12], order, blank: s.labels === 'blank', settle: 3 })
  }

  if (!above && s.axis && s.polaris) {
    // One "To Polaris" note, by the Earth at the back.
    const back = ends.find((e) => e.p.index === 0)!
    L.label(back.north, ['To Polaris'], { size: 12, gap: 4, order: [[1, -1], [-1, -1], [0, -1], [1, 0]] })
  }

  // Perihelion and aphelion labels go last, so they keep clear of the Earths.
  for (const m of marks) {
    const box = L.label(m.on, [m.name], { size: 12, gap: [12, 34, 56, 80], order: towards(m.u) })
    const end = edgePoint(box, m.on)
    if (Math.hypot(end.x - m.on.x, end.y - m.on.y) > 16) L.line([m.on, end], { width: 1, avoid: false })
  }

  if (above) L.add({ kind: 'text', x: W / 2, y: H - 12, text: 'Viewed from above the North Pole (not to scale)', size: 12, anchor: 'middle' })
  return { width: W, height: H, shapes: L.shapes }
}

// ---- The one-Earth view ----

/** How the North Pole leans on the one-Earth view, with the Sun to the left. */
export function oneEarthView(c: Point, r: number, date: SeasonsSettings['date'], tilt: number): GlobeView {
  // June: leaning toward the Sun (left). December: away (right). March:
  // toward the viewer, September: away from the viewer (Earth has gone a
  // quarter of the way round, and the axis still points the same way).
  const roll = date === 'jun' ? -tilt : date === 'dec' ? tilt : 0
  const lean = date === 'mar' ? tilt : date === 'sep' ? -tilt : 0
  return { cx: c.x, cy: c.y, r, lon0: 0, tilt: lean, roll }
}

/** Room above the one-Earth view's globe, in radii: more for the arrow to Polaris and its note. */
const headroom = (s: SeasonsSettings) => (s.axis && s.polaris ? 2.05 : 1.55)

function onePanel(L: Layout, s: SeasonsSettings, left: number, width: number, top: number, r: number, tilt: number, opts: { lats: boolean; caption?: string }) {
  const c = { x: left + width - r - (opts.caption ? 70 : 150), y: top + r * headroom(s) }
  const view = oneEarthView(c, r, s.date, tilt)
  const decl = directRayLatitude(s.date, tilt)

  // Parallel rays from the left, stopping just short of the day side.
  if (s.rays !== 'off') {
    const x0 = left + 14
    const ys = [-0.84, -0.56, -0.28, 0, 0.28, 0.56, 0.84]
    for (const k of ys) {
      const y = c.y + k * r
      const x1 = c.x - Math.sqrt(r * r - (k * r) ** 2) - 8
      const direct = s.rays === 'direct' && k === 0
      L.arrow({ x: x0, y }, { x: x1, y }, direct ? 3.2 : 1.4, direct ? 11 : 8)
    }
    L.label({ x: (x0 + c.x - r) / 2, y: c.y + 0.84 * r + 6 }, ['Sun’s rays'], { size: 12, gap: 4, order: [[0, 1]] })
    if (s.rays === 'direct') L.label({ x: (x0 + c.x - r) / 2, y: c.y - 2 }, ['Direct ray'], { size: 12, gap: 3, order: [[0, -1], [0, 1]] })
  }

  const e = drawEarth(L, {
    view, toSun: Math.PI, tilt, night: s.night, equator: s.equator || s.calloutEquator, tropics: s.tropics, polar: s.polar,
    axis: s.axis ? 'line' : 'none', polaris: s.axis && s.polaris, axisReach: 1.3,
  })

  // Lettered latitudes on a meridian a little round from the axis toward the Sun,
  // so the dots stay off the axis and on the daylight side.
  if (opts.lats) {
    for (const { letter, lat } of parseLatitudes(s.lats)) {
      const p = project(lat, -30, view)
      if (!p.front) continue
      L.add({ kind: 'path', d: circlePath(p, 3.6), fill: INK })
      L.label(p, [letter], { size: 14, bold: true, gap: 5, order: [[1, 0], [-1, 0], [1, -1], [1, 1], [-1, -1], [-1, 1], [0, -1], [0, 1]] })
    }
  }

  // Callouts with leader lines, outside the globe.
  const away = (p: Point) => ({ x: p.x - c.x, y: p.y - c.y })
  const callout = (at: Point, text: string, from: Point, order: [number, number][]) => {
    const box = L.label(at, [text], { size: 13, gap: 10, order })
    const end = edgePoint(box, from)
    if (Math.hypot(end.x - from.x, end.y - from.y) > 6) L.line([from, end], { width: 1, avoid: false })
  }
  if (s.calloutPole) {
    const at = s.axis ? e.north : e.pole
    callout(at, 'North Pole', e.pole, [[0, -1], ...towards(away(e.pole))])
  }
  if (s.axis && s.polaris) L.label(e.axisEnd, ['To Polaris'], { size: 12, gap: 6, order: towards(away(e.axisEnd)) })
  if (s.calloutEquator) {
    const run = parallel(0, view).flat().filter((p) => p.x > c.x + r * 0.45)
    const at = run.sort((a, b) => b.y - a.y)[Math.floor(run.length / 2)] ?? project(0, 60, view)
    callout({ x: c.x + r, y: at.y }, 'Equator', at, [[1, 0], [1, 1], [1, -1]])
  }
  if (s.calloutCircle) {
    const from = { x: c.x, y: c.y + r * 0.78 }
    callout({ x: c.x + r * 0.55, y: c.y + r * 0.86 }, 'Circle of illumination', from, [[1, 1], [0, 1], [1, 0]])
  }
  if (opts.caption) L.label({ x: c.x, y: c.y + r * 1.45 }, [opts.caption], { size: 14, bold: true, gap: 4, order: [[0, 1]] })
  return { c, decl }
}

function oneFigure(s: SeasonsSettings): SeasonsFigure {
  if (s.compare) {
    const panelW = 420
    const W = panelW * 2
    const r = 88
    const H = Math.round(r * (headroom(s) + 1.95))
    const L = new Layout({ left: 4, top: 4, right: W - 4, bottom: H - 4 })
    for (const [i, t] of [s.tilt, s.tilt2].entries()) {
      L.within = { left: i * panelW + 4, top: 4, right: (i + 1) * panelW - 4, bottom: H - 4 }
      onePanel(L, s, i * panelW, panelW, 0, r, t, { lats: i === 0, caption: `Tilt ${t}°` })
    }
    return { width: W, height: H, shapes: L.shapes }
  }
  const W = 600
  const r = 112
  const H = Math.round(r * (headroom(s) + 1.55))
  const L = new Layout({ left: 4, top: 4, right: W - 4, bottom: H - 4 })
  onePanel(L, s, 0, W, 0, r, s.tilt, { lats: true })
  return { width: W, height: H, shapes: L.shapes }
}

export function buildSeasons(s: SeasonsSettings): SeasonsFigure {
  return s.view === 'one' ? oneFigure(s) : orbitFigure(s)
}

// ---- Words ----

/** The answer key, one line per line. */
export function answerLines(s: SeasonsSettings): string[] {
  if (s.view === 'one') {
    const lines: string[] = []
    const lean = { jun: 'leans toward the Sun', dec: 'leans away from the Sun', mar: 'leans neither toward nor away from the Sun', sep: 'leans neither toward nor away from the Sun' }[s.date]
    lines.push(`${DATE_NAMES[s.date]}: the North Pole ${lean}`)
    lines.push(`Northern Hemisphere ${seasonOn(s.date, 'north')}, Southern Hemisphere ${seasonOn(s.date, 'south')}`)
    for (const t of s.compare ? [s.tilt, s.tilt2] : [s.tilt]) {
      const ray = `irect ray at ${latText(directRayLatitude(s.date, t))}`
      const circles = t > 0 && t < 90 ? `; Tropics at ${t}°, polar circles at ${Number((90 - t).toFixed(1))}°` : ''
      lines.push(s.compare ? `Tilt ${t}°: d${ray}${circles}` : `D${ray}${circles}`)
    }
    for (const { letter, lat } of parseLatitudes(s.lats)) {
      const d = directRayLatitude(s.date, s.tilt)
      lines.push(`${letter} (${formatLat(lat)}): ${hours(dayLength(lat, d))} of daylight, noon Sun ${Number(noonAltitude(lat, d).toFixed(1))}° high`)
    }
    return lines
  }
  const n = count(s)
  const letters = positionLetters(n, positionOf(s.first, n))
  const ps = orbitPositions(n)
  const ordered = s.labels === 'letters' ? [...ps].sort((a, b) => letters[a.index].localeCompare(letters[b.index])) : ps
  return ordered.map((p) => {
    const id = s.labels === 'letters' ? `${letters[p.index]} (${p.date})` : p.date
    return `${id}: Northern Hemisphere ${p.north}, Southern Hemisphere ${p.south}`
  })
}

/** What the figure shows, for screen readers. */
export function describe(s: SeasonsSettings): string {
  if (s.view === 'one') {
    const tilts = s.compare ? `tilts of ${s.tilt}° and ${s.tilt2}°` : `a ${s.tilt}° tilt`
    return `Earth on ${DATE_NAMES[s.date]} with ${tilts}, lit by parallel rays from the left, night side shaded.`
  }
  const where = s.view === 'above' ? 'seen from above the North Pole' : 'seen from the side'
  return `Earth at ${count(s)} positions around the Sun, ${where}, with a ${s.tilt}° axial tilt; every axis points the same way.`
}
