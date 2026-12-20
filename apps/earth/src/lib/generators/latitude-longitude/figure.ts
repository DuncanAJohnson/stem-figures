// Latitude and Longitude's drawing, worked out from the settings: a globe
// (orthographic, lines and land clipped to the front), the view straight
// down on a pole, a flat equirectangular map, or the Polaris diagram. Each
// comes back as plain shapes, lines and labels in figure pixels, with the
// figure's size, for LatLonFigure.svelte to draw. Labels are kept apart from
// each other and from the plotted points with $lib/shared/placement.

import { DEG, arrow, onCircle, pathThrough, r1, type Point } from '$lib/shared/geom'
import { boxAround, boxesMeet, placeLabel, segmentsOf, textBox, type Box, type Segment } from '$lib/shared/placement'
import {
  formatLat, formatLon, frontRuns, latitudesEvery, longitudesEvery, polarisFigure, project, projectFlat, projectPolar,
  specialParallels, type FlatView, type GlobeView, type PoleView, type Projected,
} from '$lib/astro/sphere'
import { LAND, SEAS, coastsOf, densify, type Ring } from './land'
import {
  CALLOUT_NAMES, calloutsOf, parsePoints, stepOf, type Callout, type LabelEvery, type LatLonSettings, type PlotPoint,
} from './settings'

export interface Stroke {
  d: string
  width: number
  dash?: string
  gray?: boolean
}
export interface Label {
  /** the middle of the text */
  x: number
  y: number
  text: string
  size: number
  bold?: boolean
  italic?: boolean
  /** a white edge so the words read over grid lines */
  halo?: boolean
  /** turned on the page, degrees clockwise */
  rotate?: number
}
export interface Blank {
  x1: number
  x2: number
  y: number
}

export interface LatLonFigure {
  width: number
  height: number
  /** shift everything by this so the figure starts at 0, 0 */
  dx: number
  dy: number
  /** the globe or map's outline, filled white under everything */
  base: { kind: 'circle'; cx: number; cy: number; r: number } | { kind: 'rect'; x: number; y: number; w: number; h: number }
  /** land drawn under the lines; `clip` keeps the polar map's land inside its rim */
  land: string[]
  seas: string[]
  /** coastlines, drawn as lines so no shape's closing edge shows */
  coasts: string[]
  landStyle: 'outline' | 'filled' | 'none'
  clip?: { cx: number; cy: number; r: number }
  back: Stroke[]
  lines: Stroke[]
  /** the rim or frame, drawn over the lines */
  rim: Stroke[]
  /** leader lines and arrows */
  leaders: Stroke[]
  heads: string[]
  dots: Point[]
  stars: string[]
  labels: Label[]
  blanks: Blank[]
  /** the callouts drawn, in their numbered order */
  callouts: Callout[]
  /** points that can't be seen in this view */
  hidden: string[]
  /** things the teacher asked for that this view can't show */
  notes: string[]
}

const GLOBE_R = 150
const POLE_R = 150
const FLAT_W = 540
const FLAT_H = 270
const POLARIS_R = 110
const PAD = 6
const GRID_SIZE = 11
const LETTER_SIZE = 15
const COORD_SIZE = 12.5
const CALLOUT_SIZE = 13
/** Degree labels closer than this to the globe's edge (as the cosine of the angle from the middle) are left off. */
const EDGE = Math.cos(78 * DEG)

/** A callout's words on the figure: "Parallel" for the setting "A parallel". */
const calloutLabel = (c: Callout) => CALLOUT_NAMES[c].replace(/^A (.)/, (_, first: string) => first.toUpperCase())

/** Is this line labeled, given the label setting? Every other counts from 0°. */
const labeled = (deg: number, step: number, every: LabelEvery) =>
  every === 'all' || (every === 'alternate' && Math.round(deg / step) % 2 === 0)

/** A point's label as the teacher chose: its letter, its coordinates, or both. */
export function pointText(p: PlotPoint, how: LatLonSettings['pointLabels']) {
  const coords = `${formatLat(p.lat)}, ${formatLon(p.lon)}`
  return how === 'letter' ? p.name : how === 'coords' ? coords : `${p.name} (${coords})`
}

/** The special parallels at Earth's 23.5° tilt, with their names. */
export const SPECIAL = (() => {
  const s = specialParallels(23.5)
  return [
    { lat: s.arcticCircle, name: 'Arctic Circle' },
    { lat: s.tropicOfCancer, name: 'Tropic of Cancer' },
    { lat: s.tropicOfCapricorn, name: 'Tropic of Capricorn' },
    { lat: s.antarcticCircle, name: 'Antarctic Circle' },
  ]
})()

/** Collects the boxes taken by labels and keeps a running outline of everything drawn. */
class Sheet {
  taken: Box[] = []
  bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
  labels: Label[] = []
  grow(b: Box) {
    this.bounds.left = Math.min(this.bounds.left, b.left)
    this.bounds.top = Math.min(this.bounds.top, b.top)
    this.bounds.right = Math.max(this.bounds.right, b.right)
    this.bounds.bottom = Math.max(this.bounds.bottom, b.bottom)
  }
  growPoint(p: Point) {
    this.grow({ left: p.x, top: p.y, right: p.x, bottom: p.y })
  }
  /** Adds a label if it fits clear of the ones already placed (or always, with `force`). */
  add(l: Label, force = false): boolean {
    const { halfWidth, halfHeight } = textBox(l.text, l.size)
    const turned = l.rotate && Math.abs(l.rotate) === 90
    const box = boxAround(l, turned ? halfHeight : halfWidth, turned ? halfWidth : halfHeight)
    if (!force && this.taken.some((b) => boxesMeet(b, box))) return false
    this.taken.push(box)
    this.labels.push(l)
    this.grow(box)
    return true
  }
}

const runsPath = (runs: Point[][]) => runs.map((r) => pathThrough(r)).join('')

/** The parts of a line of projected points on the back of the globe. */
const backRuns = (pts: Projected[]) => frontRuns(pts.map((p) => ({ ...p, front: !p.front })))

function parallelPts(lat: number, v: GlobeView) {
  const pts: Projected[] = []
  for (let lon = -180; lon <= 180; lon += 2) pts.push(project(lat, lon, v))
  return pts
}
function meridianPts(lon: number, v: GlobeView) {
  const pts: Projected[] = []
  for (let lat = -90; lat <= 90; lat += 2) pts.push(project(lat, lon, v))
  return pts
}

/** How far a place is toward the viewer: 1 in the middle of the globe, 0 on its edge. */
function facing(lat: number, lon: number, v: GlobeView) {
  const p = project(lat, lon, v)
  const x = (p.x - v.cx) / v.r
  const y = (p.y - v.cy) / v.r
  const z = Math.sqrt(Math.max(0, 1 - x * x - y * y))
  return p.front ? z : -z
}

/**
 * A ring of land clipped to the front of the globe. Edges that go round the
 * back are replaced by the stretch of the globe's edge between where the
 * coast goes out of sight and where it comes back, so nothing from the far
 * side shows through.
 */
export function clipToFront(ring: Ring, v: GlobeView): Point[] | null {
  const pts = densify(ring).map(([lat, lon]) => {
    const p = project(lat, lon, v)
    return { x: (p.x - v.cx) / v.r, y: (p.y - v.cy) / v.r, z: facing(lat, lon, v) }
  })
  if (pts.every((p) => p.z < 0)) return null
  const out: (Point & { edge?: 'out' | 'in' })[] = []
  const onEdge = (a: (typeof pts)[number], b: (typeof pts)[number]) => {
    const t = a.z / (a.z - b.z)
    const x = a.x + (b.x - a.x) * t
    const y = a.y + (b.y - a.y) * t
    const len = Math.hypot(x, y) || 1
    return { x: x / len, y: y / len }
  }
  const arcTo = (to: Point) => {
    const from = out[out.length - 1]
    const a0 = Math.atan2(from.y, from.x)
    let d = Math.atan2(to.y, to.x) - a0
    while (d > Math.PI) d -= 2 * Math.PI
    while (d < -Math.PI) d += 2 * Math.PI
    const n = Math.ceil(Math.abs(d) / (3 * DEG))
    for (let k = 1; k < n; k++) out.push({ x: Math.cos(a0 + (d * k) / n), y: Math.sin(a0 + (d * k) / n) })
  }
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i + pts.length - 1) % pts.length]
    const cur = pts[i]
    const inPrev = prev.z >= 0
    const inCur = cur.z >= 0
    if (inCur) {
      if (!inPrev) {
        const e = onEdge(prev, cur)
        if (out.length && out[out.length - 1].edge === 'out') arcTo(e)
        out.push({ ...e, edge: 'in' })
      }
      out.push({ x: cur.x, y: cur.y })
    } else if (inPrev) out.push({ ...onEdge(prev, cur), edge: 'out' })
  }
  // The ring started out of sight: close round the edge from its last exit to its first entry.
  if (out.length && out[out.length - 1].edge === 'out' && out[0].edge === 'in') arcTo(out[0])
  if (out.length < 3) return null
  return out.map((p) => ({ x: v.cx + p.x * v.r, y: v.cy + p.y * v.r }))
}

/** The grid line nearest `target` degrees, other than `avoid`, at `step`. */
function gridNear(target: number, step: number, avoid?: number) {
  if (!step) return target
  const near = Math.round(target / step) * step
  if (near !== avoid) return near
  return near + (target >= near ? step : -step)
}

// ---------------------------------------------------------------- Globe

function buildGlobe(s: LatLonSettings, f: LatLonFigure, sheet: Sheet, points: PlotPoint[]) {
  const R = GLOBE_R
  const v: GlobeView = { cx: 0, cy: 0, r: R, lon0: s.lon0, tilt: s.tilt, roll: 0 }
  const latStep = stepOf(s.latStep)
  const lonStep = stepOf(s.lonStep)
  const callouts = new Set(calloutsOf(s.callouts))
  f.base = { kind: 'circle', cx: 0, cy: 0, r: R }
  sheet.grow({ left: -R, top: -R, right: R, bottom: R })

  if (f.landStyle !== 'none') {
    for (const ring of LAND) {
      const shape = clipToFront(ring, v)
      if (shape) f.land.push(pathThrough(shape, true))
    }
    for (const ring of SEAS) {
      const shape = clipToFront(ring, v)
      if (shape) f.seas.push(pathThrough(shape, true))
    }
    for (const ring of [...LAND, ...SEAS]) {
      for (const coast of coastsOf(ring)) {
        const d = runsPath(frontRuns(coast.map(([lat, lon]) => project(lat, lon, v))))
        if (d) f.coasts.push(d)
      }
    }
  }

  const bold = (on: boolean) => (on && s.bold ? 2.6 : 1)
  const lats = latStep ? latitudesEvery(latStep) : []
  const lons = lonStep ? longitudesEvery(lonStep) : []
  const parallelLat = gridNear(s.tilt >= 0 ? 40 : -40, latStep, 0)
  // Wrapped into −180…180 so it matches the grid's own value for that meridian.
  const meridianLon = ((((gridNear(s.lon0 + 45, lonStep, 0) + 180) % 360) + 360) % 360) - 180
  // A callout to a line draws the line even when that set of lines is off.
  const extraLats = [
    ...(callouts.has('equator') && !lats.includes(0) ? [0] : []),
    ...(callouts.has('parallel') && !lats.includes(parallelLat) ? [parallelLat] : []),
  ]
  const extraLons = [
    ...(callouts.has('primeMeridian') && !lons.includes(0) ? [0] : []),
    ...(callouts.has('meridian') && !lons.includes(meridianLon) ? [meridianLon] : []),
  ]
  const segs: Segment[] = []
  for (const lat of [...lats, ...extraLats]) {
    const pts = parallelPts(lat, v)
    const runs = frontRuns(pts)
    f.lines.push({ d: runsPath(runs), width: bold(lat === 0) })
    for (const r of runs) segs.push(...segmentsOf(r))
    if (s.back) f.back.push({ d: runsPath(backRuns(pts)), width: 0.8, dash: '3 3', gray: true })
  }
  for (const lon of [...lons, ...extraLons]) {
    const pts = meridianPts(lon, v)
    const runs = frontRuns(pts)
    f.lines.push({ d: runsPath(runs), width: bold(lon === 0) })
    for (const r of runs) segs.push(...segmentsOf(r))
    if (s.back) f.back.push({ d: runsPath(backRuns(pts)), width: 0.8, dash: '3 3', gray: true })
  }
  if (s.special) {
    for (const sp of SPECIAL) {
      const pts = parallelPts(sp.lat, v)
      f.lines.push({ d: runsPath(frontRuns(pts)), width: 1.3, dash: '6 4' })
    }
  }
  f.rim.push({ d: circlePath(0, 0, R), width: 2 })
  f.clip = { cx: 0, cy: 0, r: R }

  // Points first, so the degree labels give way to them.
  plotPoints(s, f, sheet, points, (p) => {
    const q = project(p.lat, p.lon, v)
    return q.front ? q : null
  }, { left: -R - 90, top: -R - 40, right: R + 90, bottom: R + 40 }, segs)

  callout(s, f, sheet, v, callouts, parallelLat, meridianLon)

  // Special parallels' names, toward the left edge.
  if (s.special) {
    for (const sp of SPECIAL) {
      const lon = s.lon0 - 52
      if (facing(sp.lat, lon, v) < 0.35) continue
      const p = project(sp.lat, lon, v)
      const { halfWidth, halfHeight } = textBox(sp.name, 10)
      sheet.add({ x: p.x + halfWidth - 6, y: p.y - halfHeight - 1, text: sp.name, size: 10, italic: true, halo: true })
    }
  }

  // Degree labels stay inside the globe, clear of its edge.
  const inside = (l: Label) => {
    const { halfWidth, halfHeight } = textBox(l.text, l.size)
    return [-1, 1].every((sx) => [-1, 1].every((sy) => Math.hypot(l.x + sx * halfWidth, l.y + sy * halfHeight) < R - 3))
  }
  const addInside = (l: Label) => inside(l) && sheet.add(l)

  // Latitude labels up the meridian nearest the middle; longitude labels under the Equator.
  if (latStep && s.latLabels !== 'none') {
    const along = lonStep ? gridNear(s.lon0, lonStep) : s.lon0
    for (const lat of lats) {
      // Past 75° the meridians crowd together too much to label.
      if (!labeled(lat, latStep, s.latLabels) || Math.abs(lat) > 75 || facing(lat, along, v) < EDGE) continue
      const p = project(lat, along, v)
      const text = formatLat(lat)
      const { halfWidth, halfHeight } = textBox(text, GRID_SIZE)
      addInside({ x: p.x + 3 + halfWidth, y: p.y - 2 - halfHeight, text, size: GRID_SIZE, halo: true })
    }
  }
  if (lonStep && s.lonLabels !== 'none' && (lats.includes(0) || extraLats.includes(0))) {
    for (const lon of lons) {
      if (!labeled(lon, lonStep, s.lonLabels) || facing(0, lon, v) < EDGE + 0.1) continue
      const p = project(0, lon, v)
      const text = formatLon(lon)
      const { halfHeight } = textBox(text, GRID_SIZE)
      addInside({ x: p.x, y: p.y + 3 + halfHeight, text, size: GRID_SIZE, halo: true })
    }
  } else if (lonStep && s.lonLabels !== 'none') {
    // No Equator drawn: label the meridians where they meet the globe's middle.
    for (const lon of lons) {
      if (!labeled(lon, lonStep, s.lonLabels) || facing(0, lon, v) < EDGE + 0.1) continue
      const p = project(0, lon, v)
      addInside({ x: p.x, y: p.y, text: formatLon(lon), size: GRID_SIZE, halo: true })
    }
  }
}

const circlePath = (cx: number, cy: number, r: number) =>
  `M${r1(cx - r)} ${r1(cy)}A${r} ${r} 0 1 0 ${r1(cx + r)} ${r1(cy)}A${r} ${r} 0 1 0 ${r1(cx - r)} ${r1(cy)}Z`

/** The globe's callouts: a leader from the thing to its name, number or blank line, outside the globe. */
function callout(
  s: LatLonSettings, f: LatLonFigure, sheet: Sheet, v: GlobeView, on: Set<Callout>, parallelLat: number, meridianLon: number,
) {
  const R = v.r
  let n = 0
  const put = (id: Callout, at: Point, end: Point, side: 1 | -1) => {
    f.leaders.push({ d: pathThrough([at, end]), width: 1 })
    sheet.growPoint(end)
    f.callouts.push(id)
    n++
    if (s.calloutMode === 'blank') {
      const x2 = end.x + side * 80
      f.blanks.push({ x1: Math.min(end.x, x2), x2: Math.max(end.x, x2), y: end.y })
      sheet.grow({ left: Math.min(end.x, x2), top: end.y - 2, right: Math.max(end.x, x2), bottom: end.y + 2 })
      return
    }
    const text = s.calloutMode === 'numbers' ? String(n) : calloutLabel(id)
    const size = s.calloutMode === 'numbers' ? 15 : CALLOUT_SIZE
    const { halfWidth } = textBox(text, size)
    sheet.add({ x: end.x + side * (halfWidth + 3), y: end.y, text, size, bold: s.calloutMode === 'numbers' }, true)
  }
  if (on.has('northPole')) {
    const np = project(90, 0, v)
    if (np.front) put('northPole', np, { x: np.x + 48, y: np.y - 28 }, 1)
    else f.notes.push('The North Pole is on the far side: tilt the globe toward you to point to it.')
  }
  if (on.has('southPole')) {
    const sp = project(-90, 0, v)
    if (sp.front) put('southPole', sp, { x: sp.x + 48, y: sp.y + 28 }, 1)
    else f.notes.push('The South Pole is on the far side: tilt the globe away from you (below 0°) to point to it.')
  }
  if (on.has('parallel')) {
    const a = project(parallelLat, v.lon0 - 48, v)
    put('parallel', a, { x: -R - 28, y: a.y - 30 }, -1)
  }
  if (on.has('meridian')) {
    const lat = v.tilt >= 0 ? 35 : -35
    const a = project(lat, meridianLon, v)
    put('meridian', a, { x: R + 28, y: a.y - 36 }, 1)
  }
  if (on.has('equator')) {
    const a = project(0, v.lon0 + 40, v)
    put('equator', a, { x: R + 28, y: a.y + 44 }, 1)
  }
  if (on.has('primeMeridian')) {
    // Low on the meridian, so the leader runs off the bottom of the globe (the top, tilted the other way).
    const side = v.tilt >= 0 ? -1 : 1
    const lat = side * ([55, 50, 45, 40, 35, 30, 25, 20, 15].find((l) => facing(side * l, 0, v) > 0.3) ?? 0)
    if (lat !== 0) {
      const a = project(lat, 0, v)
      put('primeMeridian', a, { x: a.x - 50, y: lat < 0 ? R + 34 : -R - 34 }, -1)
    } else f.notes.push('The Prime Meridian is too far round the back to point to: turn the globe toward 0°.')
  }
  if (on.has('compass')) {
    const c = { x: -R - 24, y: -R + 6 }
    for (const [dx, dy, name] of [[0, -1, 'N'], [1, 0, 'E'], [0, 1, 'S'], [-1, 0, 'W']] as const) {
      const tip = { x: c.x + dx * 24, y: c.y + dy * 24 }
      const a = arrow({ x: c.x + dx * 4, y: c.y + dy * 4 }, tip, 7)
      f.leaders.push({ d: a.shaft, width: 1.4 })
      f.heads.push(a.head)
      sheet.add({ x: c.x + dx * 34, y: c.y + dy * 34 + (dy ? 0 : 0.5), text: name, size: 13, bold: true }, true)
    }
  }
}

/** Plots the points and places their labels clear of each other and of the bold lines where they can. */
function plotPoints(
  s: LatLonSettings, f: LatLonFigure, sheet: Sheet, points: PlotPoint[], where: (p: PlotPoint) => Point | null, within: Box,
  avoid: Segment[] = [],
) {
  const shown: { p: PlotPoint; at: Point }[] = []
  for (const p of points) {
    const at = where(p)
    if (!at) f.hidden.push(p.name)
    else shown.push({ p, at })
  }
  const dotBoxes = shown.map(({ at }) => boxAround(at, 5, 5))
  for (const { at } of shown) f.dots.push(at)
  shown.forEach(({ p, at }, i) => {
    const text = pointText(p, s.pointLabels)
    const size = s.pointLabels === 'letter' ? LETTER_SIZE : COORD_SIZE
    const others = dotBoxes.filter((_, j) => j !== i)
    const placed = placeLabel(at, text, size, 6, { boxes: [...sheet.taken, ...others], segments: avoid, within })
    sheet.add({ ...placed.at, text, size, bold: true, halo: true }, true)
  })
  for (const b of dotBoxes) {
    sheet.taken.push(b)
    sheet.grow(b)
  }
}

// ---------------------------------------------------------------- Above a pole

function buildPole(s: LatLonSettings, f: LatLonFigure, sheet: Sheet, points: PlotPoint[]) {
  const R = POLE_R
  const north = s.pole === 'north'
  const v: PoleView = { cx: 0, cy: 0, r: R, pole: s.pole, reachDeg: 90 }
  const latStep = stepOf(s.latStep)
  const lonStep = stepOf(s.lonStep)
  const sign = north ? 1 : -1
  f.base = { kind: 'circle', cx: 0, cy: 0, r: R }
  sheet.grow({ left: -R, top: -R, right: R, bottom: R })

  f.clip = { cx: 0, cy: 0, r: R }
  if (f.landStyle !== 'none') {
    const path = (ring: Ring) => pathThrough(densify(ring).map(([lat, lon]) => projectPolar(lat, lon, v)), true)
    const near = (ring: Ring) => ring.some(([lat]) => lat * sign > -10)
    for (const ring of LAND.filter(near)) f.land.push(path(ring))
    for (const ring of SEAS.filter(near)) f.seas.push(path(ring))
    for (const ring of [...LAND, ...SEAS].filter(near)) {
      for (const coast of coastsOf(ring)) f.coasts.push(pathThrough(coast.map(([lat, lon]) => projectPolar(lat, lon, v))))
    }
  }

  const lats = latStep ? latitudesEvery(latStep).filter((lat) => lat * sign > 0) : []
  for (const lat of lats) f.lines.push({ d: circlePath(0, 0, ((90 - Math.abs(lat)) / 90) * R), width: 1 })
  const lons = lonStep ? longitudesEvery(lonStep) : []
  const segs: Segment[] = []
  for (const lon of lons) {
    const end = projectPolar(0, lon, v)
    f.lines.push({ d: pathThrough([{ x: 0, y: 0 }, end]), width: lon === 0 && s.bold ? 2.6 : 1 })
    segs.push({ x1: 0, y1: 0, x2: end.x, y2: end.y })
  }
  for (const lat of lats) {
    const r = ((90 - Math.abs(lat)) / 90) * R
    segs.push(...segmentsOf(Array.from({ length: 73 }, (_, k) => onCircle({ x: 0, y: 0 }, r, k * 5))))
  }
  if (s.special) {
    for (const sp of SPECIAL.filter((x) => x.lat * sign > 0)) {
      f.lines.push({ d: circlePath(0, 0, ((90 - Math.abs(sp.lat)) / 90) * R), width: 1.3, dash: '6 4' })
    }
  }
  // The rim is the Equator.
  f.rim.push({ d: circlePath(0, 0, R), width: s.bold && latStep ? 2.6 : 2 })

  // The pole itself.
  f.dots.push({ x: 0, y: 0 })
  sheet.taken.push(boxAround({ x: 0, y: 0 }, 5, 5))

  plotPoints(s, f, sheet, points, (p) => (p.lat * sign >= 0 ? projectPolar(p.lat, p.lon, v) : null), {
    left: -R - 60, top: -R - 30, right: R + 60, bottom: R + 30,
  }, segs)

  const poleName = north ? 'North Pole' : 'South Pole'
  const pn = textBox(poleName, 12)
  // Below the pole, beside the spoke that runs down the page.
  sheet.add({ x: 4 + pn.halfWidth, y: 6 + pn.halfHeight, text: poleName, size: 12, bold: true, halo: true }, true)

  // Longitude labels round the outside; latitude labels up the spoke at the top.
  if (lonStep && s.lonLabels !== 'none') {
    for (const lon of lons) {
      if (!labeled(lon, lonStep, s.lonLabels)) continue
      const rim = projectPolar(0, lon, v)
      const ux = rim.x / R
      const uy = rim.y / R
      const text = formatLon(lon)
      const { halfWidth, halfHeight } = textBox(text, GRID_SIZE)
      const out = 5 + Math.abs(ux) * halfWidth + Math.abs(uy) * halfHeight
      sheet.add({ x: rim.x + ux * out, y: rim.y + uy * out, text, size: GRID_SIZE }, true)
    }
  }
  if (latStep && s.latLabels !== 'none') {
    for (const lat of [...lats, 0]) {
      if (!labeled(lat, latStep, s.latLabels)) continue
      const r = ((90 - Math.abs(lat)) / 90) * R
      const text = lat === 0 ? 'Equator' : formatLat(lat)
      const { halfWidth, halfHeight } = textBox(text, GRID_SIZE)
      // Just inside each circle, right of the spoke that points up the page.
      sheet.add({ x: 3 + halfWidth, y: -r + 2 + halfHeight, text, size: GRID_SIZE, halo: true, italic: lat === 0 })
    }
  }
  if (s.special) {
    for (const sp of SPECIAL.filter((x) => x.lat * sign > 0)) {
      const r = ((90 - Math.abs(sp.lat)) / 90) * R
      const { halfWidth, halfHeight } = textBox(sp.name, 10)
      sheet.add({ x: -3 - halfWidth, y: -r + 2 + halfHeight, text: sp.name, size: 10, italic: true, halo: true })
    }
  }
}

// ---------------------------------------------------------------- Flat map

function buildFlat(s: LatLonSettings, f: LatLonFigure, sheet: Sheet, points: PlotPoint[]) {
  const v: FlatView = { left: 0, top: 0, width: FLAT_W, height: FLAT_H, west: -180, east: 180, north: 90, south: -90 }
  const latStep = stepOf(s.latStep)
  const lonStep = stepOf(s.lonStep)
  f.base = { kind: 'rect', x: 0, y: 0, w: FLAT_W, h: FLAT_H }
  sheet.grow({ left: 0, top: 0, right: FLAT_W, bottom: FLAT_H })

  if (f.landStyle !== 'none') {
    const path = (ring: Ring) => pathThrough(ring.map(([lat, lon]) => projectFlat(lat, lon, v)), true)
    f.land.push(...LAND.map(path))
    f.seas.push(...SEAS.map(path))
    for (const ring of [...LAND, ...SEAS]) {
      for (const coast of coastsOf(ring)) f.coasts.push(pathThrough(coast.map(([lat, lon]) => projectFlat(lat, lon, v))))
    }
  }

  const lats = latStep ? latitudesEvery(latStep) : []
  const lons = lonStep ? longitudesEvery(lonStep).filter((l) => l > -180) : []
  const segs: Segment[] = []
  for (const lat of lats) {
    const a = projectFlat(lat, -180, v)
    const b = projectFlat(lat, 180, v)
    f.lines.push({ d: pathThrough([a, b]), width: lat === 0 && s.bold ? 2.4 : 0.8 })
    segs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y })
  }
  for (const lon of lons) {
    const a = projectFlat(90, lon, v)
    const b = projectFlat(-90, lon, v)
    f.lines.push({ d: pathThrough([a, b]), width: lon === 0 && s.bold ? 2.4 : 0.8 })
    segs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y })
  }
  if (s.special) {
    for (const sp of SPECIAL) {
      const a = projectFlat(sp.lat, -180, v)
      f.lines.push({ d: pathThrough([a, projectFlat(sp.lat, 180, v)]), width: 1.2, dash: '6 4' })
      const { halfWidth } = textBox(sp.name, 10)
      sheet.add({ x: FLAT_W + 6 + halfWidth, y: a.y, text: sp.name, size: 10, italic: true }, true)
    }
  }
  f.rim.push({ d: `M0 0H${FLAT_W}V${FLAT_H}H0Z`, width: 1.6 })

  plotPoints(s, f, sheet, points, (p) => projectFlat(p.lat, p.lon, v), { left: 0, top: 0, right: FLAT_W, bottom: FLAT_H }, segs)

  // Names along the Equator and the Prime Meridian when they're drawn bold.
  if (s.bold && lats.includes(0)) {
    const { halfWidth, halfHeight } = textBox('Equator', 11)
    sheet.add({ x: FLAT_W - 6 - halfWidth, y: FLAT_H / 2 - 3 - halfHeight, text: 'Equator', size: 11, italic: true, halo: true })
  }
  if (s.bold && lons.includes(0)) {
    const { halfWidth, halfHeight } = textBox('Prime Meridian', 11)
    sheet.add({ x: FLAT_W / 2 - 3 - halfHeight, y: 6 + halfWidth, text: 'Prime Meridian', size: 11, italic: true, halo: true, rotate: -90 })
  }

  // Degree labels outside the frame: latitude down the left, longitude along the bottom.
  if (latStep && s.latLabels !== 'none') {
    const all = [...(90 % latStep === 0 ? [-90] : []), ...lats, ...(90 % latStep === 0 ? [90] : [])]
    for (const lat of all) {
      if (!labeled(lat, latStep, s.latLabels)) continue
      const y = projectFlat(lat, 0, v).y
      const text = formatLat(lat)
      const { halfWidth } = textBox(text, GRID_SIZE)
      sheet.add({ x: -5 - halfWidth, y, text, size: GRID_SIZE })
    }
  }
  if (lonStep && s.lonLabels !== 'none') {
    const all = [-180, ...lons, ...(180 % lonStep === 0 ? [180] : [])].filter((l) => labeled(l, lonStep, s.lonLabels))
    const gap = (FLAT_W / 360) * lonStep * (s.lonLabels === 'alternate' ? 2 : 1)
    // Too close to fit side by side: stand them on end.
    const upright = textBox('170° W', GRID_SIZE).halfWidth * 2 + 4 > gap
    for (const lon of all) {
      const x = projectFlat(0, lon, v).x
      const text = formatLon(lon)
      const { halfWidth, halfHeight } = textBox(text, GRID_SIZE)
      if (upright) sheet.add({ x, y: FLAT_H + 5 + halfWidth, text, size: GRID_SIZE, rotate: -90 }, true)
      else sheet.add({ x, y: FLAT_H + 5 + halfHeight, text, size: GRID_SIZE }, true)
    }
  }
}

// ---------------------------------------------------------------- Polaris

function buildPolaris(s: LatLonSettings, f: LatLonFigure, sheet: Sheet) {
  const R = POLARIS_R
  const lat = s.observer
  const a = lat * DEG
  const c = { x: 0, y: 0 }
  const fig = polarisFigure(c, R, lat, R * 0.85)
  const o = fig.observer
  f.base = { kind: 'circle', cx: 0, cy: 0, r: R }
  sheet.grow({ left: -R, top: -R, right: R, bottom: R })
  f.rim.push({ d: circlePath(0, 0, R), width: 1.8 })

  // The Equator, the axis (dashed) and the line from Earth's center to the observer.
  const eqL = { x: -R - 14, y: 0 }
  const eqR = { x: R + 14, y: 0 }
  f.lines.push({ d: pathThrough([eqL, eqR]), width: 1.3 })
  f.lines.push({ d: pathThrough([{ x: 0, y: R + 14 }, { x: 0, y: -R - 14 }]), width: 1.1, dash: '5 4' })
  f.lines.push({ d: pathThrough([c, o]), width: 1.1 })
  sheet.grow({ left: eqL.x, top: -R - 14, right: eqR.x, bottom: R + 14 })
  // The horizon: the tangent at the observer.
  const [hn, hs] = fig.horizon
  f.lines.push({ d: pathThrough([hn, hs]), width: 1.7 })
  sheet.growPoint(hn)
  sheet.growPoint(hs)
  // The line of sight to Polaris, parallel to the axis, and the star.
  const top = Math.min(o.y - R * 0.85, -R - 40)
  const ray = arrow(o, { x: o.x, y: top }, 9)
  f.leaders.push({ d: ray.shaft, width: 1.5 })
  f.heads.push(ray.head)
  const star = { x: o.x, y: top - 16 }
  f.stars.push(starPath(star, 9))
  sheet.grow(boxAround(star, 10, 10))
  f.dots.push(o)

  const segs: Segment[] = [
    ...segmentsOf([eqL, eqR]), ...segmentsOf([c, o]), ...segmentsOf([hn, hs]), ...segmentsOf([o, { x: o.x, y: top }]),
    ...segmentsOf([{ x: 0, y: R + 14 }, { x: 0, y: -R - 14 }]),
  ]

  // The two angles: the latitude at Earth's center, and Polaris' altitude above the north horizon.
  const latText = s.polarisAngles === 'both' || s.polarisAngles === 'altitude' ? `${lat}°` : s.polarisAngles === 'latitude' ? '?' : ''
  const altText = s.polarisAngles === 'both' || s.polarisAngles === 'latitude' ? `${lat}°` : s.polarisAngles === 'altitude' ? '?' : ''
  if (lat >= 1) {
    const r = 30
    const p0 = { x: r, y: 0 }
    const p1 = onCircle(c, r, lat)
    f.leaders.push({ d: `M${r1(p0.x)} ${r1(p0.y)}A${r} ${r} 0 0 0 ${r1(p1.x)} ${r1(p1.y)}`, width: 1.2 })
    if (latText) angleLabel(sheet, onCircle(c, r, lat / 2), lat / 2, latText, segs)
    // At the observer: from the horizon (toward the north) up to the line to Polaris.
    const ra = 32
    const from = { x: o.x - Math.sin(a) * ra, y: o.y - Math.cos(a) * ra }
    const to = { x: o.x, y: o.y - ra }
    f.leaders.push({ d: `M${r1(from.x)} ${r1(from.y)}A${ra} ${ra} 0 0 1 ${r1(to.x)} ${r1(to.y)}`, width: 1.2 })
    if (altText) angleLabel(sheet, { x: o.x - Math.sin(a / 2) * ra, y: o.y - Math.cos(a / 2) * ra }, 90 + lat / 2, altText, segs)
  }

  if (s.polarisLabels !== 'none') {
    const names: [string, Point, [number, number]][] = [
      ['Polaris', star, [1, 0]],
      ['Observer', o, [1, 1]],
      ['Horizon', hs, [1, 0]],
      ['Equator', eqL, [-1, 0]],
      ['Earth’s axis', { x: 0, y: R + 14 }, [0, 1]],
    ]
    for (const [text, at, prefer] of names) {
      const size = 12
      if (s.polarisLabels === 'blank') {
        const placed = placeLabel(at, 'XXXXXXXXX', size, 6, { boxes: sheet.taken, segments: segs }, prefer)
        f.blanks.push({ x1: placed.box.left, x2: placed.box.right, y: placed.box.bottom - 2 })
        sheet.taken.push(placed.box)
        sheet.grow(placed.box)
      } else {
        const placed = placeLabel(at, text, size, 6, { boxes: sheet.taken, segments: segs }, prefer)
        sheet.add({ ...placed.at, text, size }, true)
      }
    }
  }
}

/** An angle's value beside the middle of its arc, outward along the bisector (`deg`, counterclockwise from right) if that's clear. */
function angleLabel(sheet: Sheet, arcMid: Point, deg: number, text: string, segs: Segment[]) {
  const prefer: [number, number] = [Math.cos(deg * DEG), -Math.sin(deg * DEG)]
  const placed = placeLabel(arcMid, text, 13, 4, { boxes: sheet.taken, segments: segs }, prefer)
  sheet.add({ ...placed.at, text, size: 13, bold: true, halo: true }, true)
}

/** A five-pointed star, for Polaris. */
function starPath(c: Point, r: number) {
  const pts: Point[] = []
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 ? r * 0.42 : r
    pts.push({ x: c.x + rr * Math.cos(ang), y: c.y + rr * Math.sin(ang) })
  }
  return pathThrough(pts, true)
}

// ---------------------------------------------------------------- The figure

export function buildLatLon(s: LatLonSettings): LatLonFigure {
  const f: LatLonFigure = {
    width: 0, height: 0, dx: 0, dy: 0, base: { kind: 'circle', cx: 0, cy: 0, r: 0 },
    land: [], seas: [], coasts: [], landStyle: s.view === 'polaris' ? 'none' : s.continents, back: [], lines: [], rim: [], leaders: [], heads: [],
    dots: [], stars: [], labels: [], callouts: [], blanks: [], hidden: [], notes: [],
  }
  const sheet = new Sheet()
  const points = parsePoints(s.points)
  if (s.view === 'globe') buildGlobe(s, f, sheet, points)
  else if (s.view === 'pole') buildPole(s, f, sheet, points)
  else if (s.view === 'flat') buildFlat(s, f, sheet, points)
  else buildPolaris(s, f, sheet)
  f.labels = sheet.labels
  const b = sheet.bounds
  f.dx = r1(PAD - b.left)
  f.dy = r1(PAD - b.top)
  f.width = Math.ceil(b.right - b.left + 2 * PAD)
  f.height = Math.ceil(b.bottom - b.top + 2 * PAD)
  return f
}

// ---------------------------------------------------------------- Words

/** The answer key: each point's coordinates, the callouts by number, or the Polaris rule. */
export function answerLines(s: LatLonSettings): string[] {
  if (s.view === 'polaris') return [`Altitude of Polaris = ${s.observer}° = the observer’s latitude, ${formatLat(s.observer)}`]
  const lines: string[] = []
  const points = parsePoints(s.points)
  // Up to four points a line, so the key stays narrower than a page.
  for (let i = 0; i < points.length; i += 4) {
    lines.push(points.slice(i, i + 4).map((p) => `${p.name}: ${formatLat(p.lat)}, ${formatLon(p.lon)}`).join(' · '))
  }
  if (s.view === 'globe' && s.calloutMode !== 'text') {
    const named = buildLatLon(s).callouts
    if (named.length) lines.push(named.map((c, i) => `${i + 1} ${calloutLabel(c)}`).join(' · '))
  }
  return lines
}

const VIEW_WORDS = { globe: 'A globe', pole: 'A map looking down on the pole', flat: 'A flat world map', polaris: 'A diagram' }

/** The figure described for screen readers. */
export function describe(s: LatLonSettings): string {
  if (s.view === 'polaris') {
    return `A diagram of Earth with an observer at ${formatLat(s.observer)}, their horizon, and the line of sight to Polaris parallel to Earth’s axis. The angle from the horizon up to Polaris equals the observer’s latitude.`
  }
  const lat = stepOf(s.latStep)
  const lon = stepOf(s.lonStep)
  const grid = [lat ? `latitude lines every ${lat}°` : '', lon ? `longitude lines every ${lon}°` : ''].filter(Boolean).join(' and ')
  const pts = parsePoints(s.points)
  const where = s.view === 'pole' ? (s.pole === 'north' ? ' above the North Pole' : ' above the South Pole') : ''
  return `${VIEW_WORDS[s.view]}${where}${grid ? ` with ${grid}` : ''}${s.continents !== 'none' ? ', with continents' : ''}${
    pts.length ? `, and ${pts.length === 1 ? 'a point' : `${pts.length} points`} marked ${pts.map((p) => p.name).join(', ')}` : ''
  }.`
}
