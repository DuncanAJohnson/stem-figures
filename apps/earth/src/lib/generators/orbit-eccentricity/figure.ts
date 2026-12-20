// Orbit and Eccentricity's drawing, worked out from the settings: one orbit
// drawn at its true printed size (the major axis is `cm` centimeters), the
// Sun at a focus, the foci, d and L arrows, lettered positions, Kepler's
// equal-area wedges and the labels, every label placed clear of the lines.
// Everything is built with the Sun at the left focus and the major axis
// lying flat, then turned for the orientation; labels stay upright.

import { arrow, distance, pathThrough, r1, type Point } from '$lib/shared/geom'
import { PX_PER_CM, eccentricityFrom, equalAreaWedges, orbit, pointAt, type Orbit } from '$lib/astro/ellipse'
import { boxAround, boxInside, boxesMeet, letter, segmentHits, segmentsOf, placeLabel, textBox, type Box, type Segment } from '$lib/shared/placement'
import { partLabel, planetName, type OrbitSettings } from './settings'

export const LABEL_SIZE = 15
const LETTER_SIZE = 17
const BLANK = '___________'
const MARGIN = 120
/** Each wedge is swept in a twelfth of the orbit. */
export const WEDGE_SPAN = 30

export interface Label {
  at: Point
  text: string
  size: number
  bold?: boolean
  italic?: boolean
  /** a blank line for students, this wide */
  blank?: number
  /** on a white patch, breaking the line it sits on */
  backed?: boolean
}

export interface OrbitDrawing {
  width: number
  height: number
  /** add to every point to put the drawing at (0, 0) */
  shift: Point
  orbit: string
  axis: string
  wedges: string[]
  /** dashed extension lines for the d and L arrows */
  extensions: string
  shafts: string[]
  heads: string[]
  sun: { at: Point; r: number; rays: string; reach: number } | null
  foci: Point[]
  focusMark: OrbitSettings['focus']
  planets: Point[]
  /** each planet position's letter or name, in the same order as `planets` */
  positionNames: string[]
  labels: Label[]
  checkBar: { from: Point; to: Point; label: Label } | null
  /** the orbit itself, untouched by the turn, for tests and the readout */
  o: Orbit
}

const TURNS = { horizontal: 0, vertical: 90, tilted: -30 } as const

/** The worked numbers: what a student measures at full size, and what a ruler to the millimeter gives. */
export function measurements(s: OrbitSettings) {
  const L = s.cm
  const d = s.e * L
  const dMm = Math.round(d * 10) / 10
  return { e: s.e, L, d, dRuler: dMm, eRuler: eccentricityFrom(dMm, L) }
}

/** A length in cm to the hundredth, or the tenth when that's exact: 4.0 cm, 0.93 cm. */
export function cmText(v: number) {
  const r = Math.round(v * 100) / 100
  return `${Math.abs(r * 10 - Math.round(r * 10)) < 1e-9 ? r.toFixed(1) : r.toFixed(2)} cm`
}

export function buildOrbit(s: OrbitSettings): OrbitDrawing {
  const Lpx = s.cm * PX_PER_CM
  const o = orbit({ x: 0, y: 0 }, Lpx, s.e)
  const turn = ((TURNS[s.orientation] + (s.sunAt === 'right' ? 180 : 0)) * Math.PI) / 180
  const T = (p: Point): Point => ({ x: p.x * Math.cos(turn) - p.y * Math.sin(turn), y: p.x * Math.sin(turn) + p.y * Math.cos(turn) })
  const local = (x: number, y: number) => T({ x, y })

  const segments: Segment[] = []
  const boxes: Box[] = []
  const geometry: Point[] = []

  // The orbit, as an arc path for crisp lines and as points for placing labels.
  const ring = Array.from({ length: 145 }, (_, k) => T({ x: o.a * Math.cos((k * Math.PI) / 72), y: o.b * Math.sin((k * Math.PI) / 72) }))
  segments.push(...segmentsOf(ring))
  geometry.push(...ring)
  const peri = T(o.perihelion)
  const aph = T(o.aphelion)
  const deg = (turn * 180) / Math.PI
  const orbitD = `M${r1(peri.x)} ${r1(peri.y)}A${r1(o.a)} ${r1(o.b)} ${r1(deg)} 1 0 ${r1(aph.x)} ${r1(aph.y)}A${r1(o.a)} ${r1(o.b)} ${r1(deg)} 1 0 ${r1(peri.x)} ${r1(peri.y)}Z`

  const sunFocus = T(o.sun)
  const emptyFocus = T(o.emptyFocus)
  const dPx = 2 * o.c
  const oneFocus = dPx < 0.5

  let axis = ''
  if (s.axis) {
    axis = pathThrough([peri, aph])
    segments.push(...segmentsOf([peri, aph]))
  }

  // The Sun, shrunk when the foci are close so the empty focus still shows.
  let sun: OrbitDrawing['sun'] = null
  if (s.sunAt !== 'none') {
    const r = oneFocus ? 9 : Math.max(4, Math.min(9, dPx * 0.4))
    const raysOn = r >= 7 && (oneFocus || dPx > r + 12)
    const rays = raysOn
      ? Array.from({ length: 8 }, (_, k) => {
          const t = (k * Math.PI) / 4 + Math.PI / 8
          const p1 = { x: sunFocus.x + (r + 2.5) * Math.cos(t), y: sunFocus.y + (r + 2.5) * Math.sin(t) }
          const p2 = { x: sunFocus.x + (r + 6.5) * Math.cos(t), y: sunFocus.y + (r + 6.5) * Math.sin(t) }
          return pathThrough([p1, p2])
        }).join('')
      : ''
    sun = { at: sunFocus, r, rays, reach: r + (raysOn ? 7 : 2) }
    boxes.push(boxAround(sunFocus, sun.reach, sun.reach))
  }
  const foci = oneFocus ? [sunFocus] : [sunFocus, emptyFocus]
  for (const f of foci) boxes.push(boxAround(f, 4.5, 4.5))

  // Kepler's second law: wedges swept in equal times, around perihelion, aphelion (and between).
  const centers = s.wedgeCount === '3' ? [0, 90, 180] : [0, 180]
  const wedgePolys = s.wedges ? equalAreaWedges(o, centers.map((m) => m - WEDGE_SPAN / 2), WEDGE_SPAN).map((poly) => poly.map(T)) : []
  for (const poly of wedgePolys) {
    segments.push(...segmentsOf([poly[1], poly[0], poly[poly.length - 1]]))
  }

  // d and L, as arrows under the orbit (on the side away from the Sun's label).
  const extensions: string[] = []
  const shafts: string[] = []
  const heads: string[] = []
  const pendingDims: { anchor: Point; text: string; italic: boolean; prefer: Point; len: number; own: Segment | null }[] = []
  if (s.measure !== 'none') {
    const values = s.measure === 'values'
    const dText = values ? `d = ${cmText(s.e * s.cm)}` : 'd'
    const lText = values ? `L = ${cmText(s.cm)}` : 'L'
    // How far a label sitting on its arrow reaches out from it, once turned.
    const reach = (t: string) => {
      const { halfWidth, halfHeight } = textBox(t, LABEL_SIZE)
      return halfWidth * Math.abs(Math.sin(turn)) + halfHeight * Math.abs(Math.cos(turn))
    }
    const yD = o.b + Math.max(26, reach(dText) + 10)
    const yL = oneFocus ? o.b + Math.max(26, reach(lText) + 10) : yD + Math.max(32, reach(dText) + reach(lText) + 8)
    const dimension = (x1: number, x2: number, y: number, fromY: number): Segment | null => {
      let own: Segment | null = null
      for (const x of [x1, x2]) {
        const ext = [local(x, fromY), local(x, y + 6)]
        extensions.push(pathThrough(ext))
        segments.push(...segmentsOf(ext))
      }
      const len = x2 - x1
      if (len >= 26) {
        const mid = local((x1 + x2) / 2, y)
        for (const end of [local(x1, y), local(x2, y)]) {
          const a = arrow(mid, end, 7)
          shafts.push(a.shaft)
          heads.push(a.head)
        }
        own = segmentsOf([local(x1, y), local(x2, y)])[0]
        segments.push(own)
      } else if (len > 0) {
        // too short for arrows inside: they point in from outside
        for (const [from, to] of [
          [local(x1 - 16, y), local(x1, y)],
          [local(x2 + 16, y), local(x2, y)],
        ]) {
          const a = arrow(from, to, 6)
          shafts.push(a.shaft)
          heads.push(a.head)
          segments.push(...segmentsOf([from, to]))
        }
      }
      geometry.push(local(x1 - 18, y), local(x2 + 18, y))
      return own
    }
    const down = local(0, 1)
    if (!oneFocus) {
      const own = dimension(o.sun.x, o.emptyFocus.x, yD, 5)
      pendingDims.push({ anchor: local(0, yD), text: dText, italic: !values, prefer: { x: -down.x, y: -down.y }, len: dPx, own })
    }
    const own = dimension(-o.a, o.a, yL, 3)
    pendingDims.push({ anchor: local(0, yL), text: lText, italic: !values, prefer: down, len: Lpx, own })
  }

  // Planet positions, at equal angles around the Sun from perihelion.
  const planets: Point[] = []
  const positionLabels: { anchor: Point; text: string | null }[] = []
  const named = s.positionLabels === 'names'
  let letters = 0
  let periNamed = false
  let aphNamed = false
  for (let k = 0; k < s.positions; k++) {
    const nu = (360 * k) / s.positions
    const p = T(pointAt(o, nu))
    planets.push(p)
    boxes.push(boxAround(p, 6, 6))
    let text: string
    if (named && nu === 0) {
      text = s.periText.trim() || 'Perihelion'
      periNamed = true
    } else if (named && nu === 180) {
      text = s.aphText.trim() || 'Aphelion'
      aphNamed = true
    } else text = letter(letters++)
    positionLabels.push({ anchor: p, text })
  }

  const within: Box = (() => {
    const xs = geometry.map((p) => p.x)
    const ys = geometry.map((p) => p.y)
    return { left: Math.min(...xs) - MARGIN, right: Math.max(...xs) + MARGIN, top: Math.min(...ys) - MARGIN, bottom: Math.max(...ys) + MARGIN }
  })()
  const center = T(o.center)
  const outward = (p: Point, from: Point = center): [number, number] => {
    const dx = p.x - from.x
    const dy = p.y - from.y
    const len = Math.hypot(dx, dy) || 1
    return [Math.abs(dx / len) > 0.38 ? Math.sign(dx) : 0, Math.abs(dy / len) > 0.38 ? Math.sign(dy) : 0]
  }
  const toSpot = (v: Point): [number, number] => outward({ x: v.x, y: v.y }, { x: 0, y: 0 })

  const labels: Label[] = []
  const put = (anchor: Point, text: string | null, size: number, gap: number, prefer?: [number, number], style: Partial<Label> = {}) => {
    if (text === '') return
    const shown = text ?? BLANK
    // Farther out when every spot right beside the anchor is taken.
    const tries = [gap, gap + 10, gap + 22, gap + 38].map((g) => placeLabel(anchor, shown, size, g, { segments, boxes, within }, prefer))
    const clear = (b: Box) => boxInside(b, within) && !boxes.some((o) => boxesMeet(o, b)) && !segments.some((e) => segmentHits(b, e))
    const placed = tries.find((t) => clear(t.box)) ?? tries[0]
    boxes.push(placed.box)
    labels.push({ at: placed.at, text: text ?? '', size, ...style, ...(text === null ? { blank: textBox(BLANK, size).halfWidth * 2 - 2 } : {}) })
  }

  // Lettered positions first: they sit right on the orbit and matter most.
  for (const p of positionLabels) put(p.anchor, p.text, LETTER_SIZE, 4, outward(p.anchor), { bold: true })

  // d and L sit on their own arrow, breaking it, when there's room; otherwise beside it.
  for (const d of pendingDims) {
    const { halfWidth, halfHeight } = textBox(d.text, LABEL_SIZE)
    const box = boxAround(d.anchor, halfWidth + 3, halfHeight)
    const others = segments.filter((e) => e !== d.own)
    if (d.own && d.len > 2 * halfWidth + 30 && !boxes.some((b) => boxesMeet(b, box)) && !others.some((e) => segmentHits(box, e))) {
      boxes.push(box)
      labels.push({ at: d.anchor, text: d.text, size: LABEL_SIZE, italic: d.italic, backed: true })
    } else put(d.anchor, d.text, LABEL_SIZE, 4, toSpot(d.prefer), { italic: d.italic })
  }

  // Wedge labels inside their wedge when they fit, otherwise just outside it.
  if (s.wedges && s.wedgeLabels) {
    wedgePolys.forEach((poly, i) => {
      const text = `Area ${i + 1}`
      const { halfWidth, halfHeight } = textBox(text, 13)
      const arcMid = poly[Math.floor(poly.length / 2)]
      const along = [0.55, 0.65, 0.75, 0.45, 0.85].map((t) => ({ x: poly[0].x + t * (arcMid.x - poly[0].x), y: poly[0].y + t * (arcMid.y - poly[0].y) }))
      const edges = segmentsOf([...poly, poly[0]])
      const fits = (c: Point) => {
        const box = boxAround(c, halfWidth, halfHeight)
        const corners = [
          { x: box.left, y: box.top },
          { x: box.right, y: box.top },
          { x: box.left, y: box.bottom },
          { x: box.right, y: box.bottom },
        ]
        return (
          corners.every((p) => inside(p, poly)) &&
          !edges.some((e) => segmentHits(box, e)) &&
          !segments.some((e) => segmentHits(box, e)) &&
          !boxes.some((b) => boxesMeet(b, box))
        )
      }
      const spot = [centroid(poly), ...along].find(fits)
      if (spot) {
        boxes.push(boxAround(spot, halfWidth, halfHeight))
        labels.push({ at: spot, text, size: 13 })
      } else {
        put(arcMid, text, 13, 5, outward(arcMid, sunFocus))
      }
    })
  }

  if (sun) put(sunFocus, partLabel(s, 'sun'), LABEL_SIZE, sun.reach + 2, toSpot(local(0, -1)))
  if (!periNamed) put(peri, partLabel(s, 'peri'), LABEL_SIZE, 6, outward(peri))
  if (!aphNamed) put(aph, partLabel(s, 'aph'), LABEL_SIZE, 6, outward(aph))
  const focusText = partLabel(s, 'foci')
  if (sun) {
    if (!oneFocus) put(emptyFocus, focusText, LABEL_SIZE, 5, toSpot(local(0, -1)))
  } else for (const f of foci) put(f, focusText, LABEL_SIZE, 5, toSpot(local(0, -1)))
  if (s.axis) put(local((o.c + o.a) / 2, 0), partLabel(s, 'axis'), LABEL_SIZE, 5, toSpot(local(0, -1)))

  // The drawing's extent: the geometry and every label.
  const extent: Box = {
    left: Math.min(...geometry.map((p) => p.x), ...boxes.map((b) => b.left)),
    right: Math.max(...geometry.map((p) => p.x), ...boxes.map((b) => b.right)),
    top: Math.min(...geometry.map((p) => p.y), ...boxes.map((b) => b.top)),
    bottom: Math.max(...geometry.map((p) => p.y), ...boxes.map((b) => b.bottom)),
  }

  let checkBar: OrbitDrawing['checkBar'] = null
  if (s.checkBar) {
    const y = extent.bottom + 22
    const from = { x: extent.left + 2, y }
    const to = { x: from.x + PX_PER_CM, y }
    const label: Label = { at: { x: to.x + 10 + textBox('1 cm', 13).halfWidth, y }, text: '1 cm', size: 13 }
    checkBar = { from, to, label }
    extent.bottom = y + 10
    extent.right = Math.max(extent.right, label.at.x + textBox('1 cm', 13).halfWidth)
  }

  const pad = 4
  return {
    width: extent.right - extent.left + 2 * pad,
    height: extent.bottom - extent.top + 2 * pad,
    shift: { x: pad - extent.left, y: pad - extent.top },
    orbit: orbitD,
    axis,
    wedges: wedgePolys.map((poly) => pathThrough(poly, true)),
    extensions: extensions.join(''),
    shafts,
    heads,
    sun,
    foci,
    focusMark: s.focus,
    planets,
    positionNames: positionLabels.map((p) => p.text ?? ''),
    labels,
    checkBar,
    o,
  }
}

/** A polygon's center of area. */
function centroid(poly: Point[]): Point {
  let a = 0
  let x = 0
  let y = 0
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]
    const q = poly[(i + 1) % poly.length]
    const cross = p.x * q.y - q.x * p.y
    a += cross
    x += (p.x + q.x) * cross
    y += (p.y + q.y) * cross
  }
  return a === 0 ? poly[0] : { x: x / (3 * a), y: y / (3 * a) }
}

/** Is the point inside the polygon? (Even-odd ray casting.) */
function inside(p: Point, poly: Point[]): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}

/** The answer key's lines: e worked out (a ratio, so it holds at any printed size), then speed and equal areas. */
export function answerLines(s: OrbitSettings): string[] {
  const name = planetName(s)
  const lines = [`${name ? `${name}: ` : ''}e = d ÷ L = ${s.e.toFixed(3)}`]
  if (s.positions >= 2 && s.sunAt !== 'none' && s.e > 0) {
    const d = buildOrbit({ ...s, checkBar: false, wedges: false })
    // letters as they are; named positions in lower case, mid-sentence
    const names = d.positionNames.map((t) => (t.length > 1 ? t.toLowerCase() : t))
    const r = d.planets.map((p) => distance(p, d.sun!.at))
    const near = Math.min(...r)
    const far = Math.max(...r)
    const at = (v: number) => names.filter((_, i) => Math.abs(r[i] - v) < 0.01).join(' and ')
    lines.push(`Fastest, and strongest gravity, at ${at(near)}; slowest at ${at(far)}`)
  }
  if (s.wedges) lines.push(`The shaded areas are equal: each is swept in the same time (1/12 of the orbit)`)
  return lines
}

/** The figure in words, for screen readers. */
export function describe(s: OrbitSettings): string {
  const name = planetName(s)
  const parts = [
    `An orbit${name ? ` like ${name}’s` : ''} with eccentricity ${s.e.toFixed(3)}`,
    s.sunAt === 'none' ? 'its two foci marked' : 'the Sun at one focus',
    `the major axis ${s.cm} cm long`,
  ]
  if (s.positions) parts.push(`${s.positions} planet positions marked`)
  if (s.wedges) parts.push(`${s.wedgeCount} equal-area wedges`)
  if (s.measure !== 'none') parts.push('d and L marked with arrows')
  return parts.join(', ') + '.'
}

/** The drawing's width with room for the chart title and answer key, as the frame gets it. */
export function frameWidth(s: OrbitSettings, fig: OrbitDrawing): number {
  return Math.max(
    fig.width,
    s.answerKey ? Math.max(...answerLines(s).map((a) => a.length * 18 * 0.52)) : 0,
    s.titleMode === 'text' ? s.title.length * 22 * 0.58 : 0,
  )
}

/** Inches the whole figure prints, so the major axis comes out at its length in cm (the frame adds 16 px each side). */
export const printInches = (s: OrbitSettings, fig: OrbitDrawing) => (frameWidth(s, fig) + 32) / 96
