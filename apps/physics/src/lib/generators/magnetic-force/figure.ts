// Where everything in a Magnetic Force on a Wire figure goes, for each of
// the five setups, on a fixed WIDTH × HEIGHT box: the wire, rails or rod, the
// field (a grid of × or • for a field through the page, parallel arrows for
// one along it, lines from N to S between poles), the current, the force, and
// on the inclined rails and the hanging rod the weight, normal force and
// tension. The figure is a list of pieces drawn in order, back to front
// (MagneticForce.svelte draws each kind), then labels, each placed at the
// first clear spot near where it belongs.
//
// Directions come from ./force.ts, true or reversed as the teacher asked.
// Every arrow is drawn the same length: the figure shows directions, not sizes.
// Figure space has y up; the page has y down, so a direction's y flips here.

import { asVector, type Label } from '$lib/shared/label'
import { boxCorners, labelBox, labelWidth, placeLabels, pt, seg, type Placing } from '$lib/shared/layout'
import { ceiling, CEILING_HATCH_LENGTH, type Support } from '$lib/shared/support'
import type { Point, Segment } from '$lib/shared/vector'
import { angleBetween, awayFromSlope, currentOf, drawn, fieldOf, forceOf, upSlope, type Vec3 } from './force'
import type { MagneticSettings } from './settings'

export const WIDTH = 600
export const HEIGHT = 380
/** Every force arrow. */
export const FORCE = 96
/** A rod or wire seen end-on, and the circled dot or cross for a force through the page. */
export const ROD_R = 15
export const SYMBOL_R = 12
/** From one × or • of a field through the page to the next. */
const GRID = 56
/** From one field arrow along the page to the next. */
const FIELD_SPACING = 64
/** The current's arrowhead on a wire or rod, and a field line's. */
export const CURRENT_HEAD = 16
export const FIELD_HEAD = 11
/** An angle mark's arc. */
const ARC_R = 46

/** How a line is drawn (see MagneticForce.svelte). */
export type Look = 'wire' | 'rail' | 'thread' | 'ref' | 'arc' | 'field' | 'outline'
/** What a shape is filled with. */
export type Fill = 'surface' | 'object' | 'north' | 'south' | 'white'
/** What a piece shows, which sets its color on slides. */
export type Role = 'ink' | 'current' | 'field' | 'force'

export type Piece =
  | { t: 'line'; s: Segment; look: Look }
  | { t: 'path'; d: string; look: Look }
  | { t: 'poly'; points: Point[]; fill: Fill; shade?: boolean }
  /** A rod or wire seen end-on, or a force through the page: a circle with a dot (out of the page), a cross (into it) or nothing. */
  | { t: 'endOn'; at: Point; r: number; mark: 'dot' | 'cross' | 'none'; role: Role; fill: Fill }
  /** One mark of a field through the page. */
  | { t: 'fieldMark'; at: Point; mark: 'dot' | 'cross' }
  /** An arrowhead on a wire, rod or field line, pointing at `angle` degrees (on the page, clockwise from the right). */
  | { t: 'head'; at: Point; angle: number; size: number; role: Role }
  | { t: 'vector'; v: Segment }
  | { t: 'sign'; at: Point; plus: boolean }
  | { t: 'letter'; at: Point; text: string; fill: 'onNorth' | 'onSouth' }
  | { t: 'support'; support: Support }
  | { t: 'dim'; s: Segment }
  /** Where every force arrow's white outline goes: over the field, under the wire, rails or rod it starts from. */
  | { t: 'halos' }

export interface FigureLabelAt {
  label: Label
  at: Point
  role: Role
  italic: boolean
}

export interface MagneticFigure {
  width: number
  height: number
  pieces: Piece[]
  labels: FigureLabelAt[]
  /** Every outermost point drawn, for the directory's preview. */
  extent: Point[]
}

const r2 = (n: number) => Math.round(n * 100) / 100
const add = (p: Point, d: Point, k = 1): Point => pt(p.x + d.x * k, p.y + d.y * k)
/** A figure direction on the page, where y points down. */
const page = (d: Vec3): Point => ({ x: d.x, y: d.y === 0 ? 0 : -d.y })
const isThrough = (d: Vec3) => Math.abs(d.z) > 0.5
const isZero = (d: Vec3) => Math.hypot(d.x, d.y, d.z) < 1e-9
const markOf = (d: Vec3): 'dot' | 'cross' => (d.z > 0 ? 'dot' : 'cross')
/** The angle of a page direction, in degrees clockwise from the right, for SVG rotate(). */
const svgAngle = (d: Point) => r2((Math.atan2(d.y, d.x) * 180) / Math.PI)
const perp = (d: Point): Point => ({ x: -d.y, y: d.x })

/** The figure for these settings. */
export function buildFigure(s: MagneticSettings): MagneticFigure {
  const b = new Builder(s)
  ;({ straight, poles, rails, incline, hanging })[s.setup](b, s)
  return b.finish()
}

/** Collects the pieces, the lines labels keep clear of, and the labels to place. */
class Builder {
  pieces: Piece[] = []
  lines: Segment[] = []
  wants: (Placing & { role: Role; italic: boolean })[] = []
  extent: Point[] = []
  vec: (l: Label) => Label

  constructor(s: MagneticSettings) {
    this.vec = (l) => asVector(l, s.notation)
  }

  line(a: Point, b: Point, look: Look, blocks = true) {
    this.pieces.push({ t: 'line', s: seg(a, b), look })
    if (blocks) this.lines.push(seg(a, b))
    this.extent.push(pt(a.x, a.y), pt(b.x, b.y))
  }
  poly(points: Point[], fill: Fill, shade = false) {
    this.pieces.push({ t: 'poly', points, fill, shade })
    points.forEach((p, i) => this.lines.push(seg(p, points[(i + 1) % points.length])))
    this.extent.push(...points)
  }
  /** The force arrows' white outlines go here, after the field and before what the arrows start from. */
  halos() {
    this.pieces.push({ t: 'halos' })
  }
  /** A box's edges and diagonals, so no label lands on it. */
  block(c: Point, r: number) {
    const k = [pt(c.x - r, c.y - r), pt(c.x + r, c.y - r), pt(c.x + r, c.y + r), pt(c.x - r, c.y + r)]
    this.lines.push(seg(k[0], k[1]), seg(k[1], k[2]), seg(k[2], k[3]), seg(k[3], k[0]), seg(k[0], k[2]), seg(k[1], k[3]))
    this.extent.push(k[0], k[2])
  }
  endOn(at: Point, r: number, mark: 'dot' | 'cross' | 'none', role: Role, fill: Fill = 'white') {
    this.pieces.push({ t: 'endOn', at, r, mark, role, fill })
    this.block(at, r)
  }
  head(at: Point, d: Point, size: number, role: Role) {
    this.pieces.push({ t: 'head', at, angle: svgAngle(d), size, role })
    const back = add(at, d, -size)
    this.lines.push(seg(back, at), seg(add(back, perp(d), size * 0.45), add(back, perp(d), -size * 0.45)))
  }
  vector(from: Point, d: Point, length = FORCE) {
    const v = seg(from, add(from, d, length))
    this.pieces.push({ t: 'vector', v })
    this.lines.push(v)
    this.extent.push(pt(v.x1, v.y1), pt(v.x2, v.y2))
    return v
  }
  /** A label to place near `at`, moving `out` if that spot is taken, or near `alt`. */
  label(label: Label, at: Point, out: Point, role: Role, alt?: Point, italic = true) {
    if (label.mode === 'none') return
    this.wants.push({ label, at: pt(at.x, at.y), out, alt, role, italic })
  }
  /** A label past an arrow's tip, by its length along `d`. */
  tipLabel(label: Label, tip: Point, d: Point, role: Role) {
    const w = labelWidth(label)
    this.label(label, add(tip, d, 12 + (w / 2) * Math.abs(d.x) + 14 * Math.abs(d.y)), d, role)
  }
  /** A label beside a point, `gap` out along `d`. */
  beside(label: Label, at: Point, d: Point, role: Role, gap = 14) {
    const w = labelWidth(label)
    this.label(label, add(at, d, gap + (w / 2) * Math.abs(d.x) + 12 * Math.abs(d.y)), d, role)
  }
  /** An angle mark: an arc around `c` from `from` to `to` (page directions, the short way round), its label outside it. */
  angle(c: Point, from: Point, to: Point, label: Label) {
    const a0 = Math.atan2(from.y, from.x)
    let span = Math.atan2(to.y, to.x) - a0
    span = ((span + 3 * Math.PI) % (2 * Math.PI)) - Math.PI
    if (Math.abs(span) < 0.02) return
    const at = (t: number) => pt(c.x + Math.cos(a0 + span * t) * ARC_R, c.y + Math.sin(a0 + span * t) * ARC_R)
    const p0 = at(0)
    const p1 = at(1)
    this.pieces.push({ t: 'path', d: `M${p0.x},${p0.y} A${ARC_R},${ARC_R} 0 0 ${span > 0 ? 1 : 0} ${p1.x},${p1.y}`, look: 'arc' })
    for (let i = 0; i < 8; i++) this.lines.push(seg(at(i / 8), at((i + 1) / 8)))
    const mid = { x: Math.cos(a0 + span / 2), y: Math.sin(a0 + span / 2) }
    const w = labelWidth(label)
    this.label(label, add(c, mid, ARC_R + 9 + (w / 2) * Math.abs(mid.x) + 11 * Math.abs(mid.y)), mid, 'ink')
  }

  finish(): MagneticFigure {
    // The figure's edges count as lines, so a label finds a clear spot inside them.
    const edge = [pt(2, 2), pt(WIDTH - 2, 2), pt(WIDTH - 2, HEIGHT - 2), pt(2, HEIGHT - 2)]
    const edges = edge.map((p, i) => seg(p, edge[(i + 1) % 4]))
    const placed = placeLabels(this.wants, [...this.lines, ...edges], null)
    const labels = this.wants.map((w, i) => {
      const box = labelBox(placed[i], w.label)
      const at = pt(Math.min(WIDTH - 4 - box.w / 2, Math.max(4 + box.w / 2, placed[i].x)), Math.min(HEIGHT - 4 - box.h / 2, Math.max(4 + box.h / 2, placed[i].y)))
      this.extent.push(...boxCorners(labelBox(at, w.label)))
      return { label: w.label, at, role: w.role, italic: w.italic }
    })
    return { width: WIDTH, height: HEIGHT, pieces: this.pieces, labels, extent: this.extent }
  }
}

/** Is the point within `d` of the segment? */
function near(p: Point, s: Segment, d: number) {
  const dx = s.x2 - s.x1
  const dy = s.y2 - s.y1
  const t = Math.max(0, Math.min(1, ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(p.x - (s.x1 + dx * t), p.y - (s.y1 + dy * t)) < d
}

/**
 * A field through the page as a grid of × or • over a box, leaving out any
 * mark near what's drawn over it (`keepOff`). The field's label takes the
 * place of the top-right mark.
 */
/** How far a point is from a segment. */
function distanceTo(s: Segment, p: Point): number {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1
  const k = Math.max(0, Math.min(1, ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(p.x - (s.x1 + k * dx), p.y - (s.y1 + k * dy))
}

function fieldGrid(b: Builder, box: { left: number; top: number; right: number; bottom: number }, d: Vec3, keepOff: Segment[], label: Label) {
  const cols = Math.floor((box.right - box.left) / GRID)
  const rows = Math.floor((box.bottom - box.top) / GRID)
  const x0 = (box.left + box.right - cols * GRID) / 2
  const y0 = (box.top + box.bottom - rows * GRID) / 2
  const marks: Point[] = []
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) marks.push(pt(x0 + c * GRID, y0 + r * GRID))
  const labelled = label.mode === 'none' ? null : marks[cols]
  for (const m of marks) {
    if (m === labelled || keepOff.some((s) => near(m, s, 20))) continue
    b.pieces.push({ t: 'fieldMark', at: m, mark: markOf(d) })
    b.extent.push(pt(m.x - 6, m.y - 6), pt(m.x + 6, m.y + 6))
    b.lines.push(seg(pt(m.x - 6, m.y - 6), pt(m.x + 6, m.y + 6)), seg(pt(m.x - 6, m.y + 6), pt(m.x + 6, m.y - 6)))
  }
  if (labelled) b.label(b.vec(label), labelled, { x: 0, y: -1 }, 'field')
}

/**
 * A field along the page as parallel lines across a box, one through `through`,
 * each with an arrowhead in a row across them. Returns the line through `through`.
 */
function fieldLines(
  b: Builder,
  box: { left: number; top: number; right: number; bottom: number },
  d: Point,
  through: Point,
  headAt: number,
  avoid: Point[] = [],
) {
  const n = perp(d)
  const reach = Math.hypot(box.right - box.left, box.bottom - box.top)
  let first: Segment | null = null
  for (let k = -8; k <= 8; k++) {
    const c = add(through, n, k * FIELD_SPACING)
    const s = clip(add(c, d, -reach), add(c, d, reach), box)
    if (!s) continue
    // Too short a piece in a corner says nothing.
    if (Math.hypot(s.x2 - s.x1, s.y2 - s.y1) < 70) continue
    b.line(pt(s.x1, s.y1), pt(s.x2, s.y2), 'field', false)
    b.lines.push(s)
    // The heads in a row, level across the lines, where they fit; moved along the line off anything in `avoid`.
    const row = add(c, d, headAt)
    const start = inside(row, box, 8) ? row : pt((s.x1 + s.x2) / 2, (s.y1 + s.y2) / 2)
    const clear = (p: Point) => inside(p, box, 8) && !avoid.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 30)
    const h = [0, 70, -70, 140, -140].map((k) => add(start, d, k)).find(clear) ?? start
    b.head(add(h, d, FIELD_HEAD / 2), d, FIELD_HEAD, 'field')
    if (k === 0) first = s
  }
  return first
}

const inside = (p: Point, box: { left: number; top: number; right: number; bottom: number }, pad = 0) =>
  p.x >= box.left + pad && p.x <= box.right - pad && p.y >= box.top + pad && p.y <= box.bottom - pad

/** The part of a segment inside a box (Liang–Barsky), or null. */
function clip(a: Point, z: Point, box: { left: number; top: number; right: number; bottom: number }): Segment | null {
  let t0 = 0
  let t1 = 1
  const dx = z.x - a.x
  const dy = z.y - a.y
  for (const [p, q] of [
    [-dx, a.x - box.left],
    [dx, box.right - a.x],
    [-dy, a.y - box.top],
    [dy, box.bottom - a.y],
  ]) {
    if (p === 0) {
      if (q < 0) return null
    } else {
      const t = q / p
      if (p < 0) t0 = Math.max(t0, t)
      else t1 = Math.min(t1, t)
    }
  }
  return t0 > t1 ? null : seg(pt(a.x + dx * t0, a.y + dy * t0), pt(a.x + dx * t1, a.y + dy * t1))
}

/** The current's arrowhead on a wire or rod, and its label beside it, unless it's hidden. */
function currentHead(b: Builder, s: MagneticSettings, at: Point, d: Point, side: Point) {
  if (s.currentShown === 'hide') return
  b.head(add(at, d, CURRENT_HEAD / 2), d, CURRENT_HEAD, 'current')
  b.beside(s.currentLabel, at, side, 'current', 16)
}

/** The magnetic force from `from`, along the page or through it, unless it's hidden or there is none. */
function magneticForce(b: Builder, s: MagneticSettings, from: Point, F: Vec3, symbolAt?: Point) {
  if (s.forceShown === 'hide' || isZero(F)) return
  const label = b.vec(s.forceLabel)
  if (isThrough(F)) {
    const at = symbolAt ?? from
    b.endOn(at, SYMBOL_R, markOf(F), 'force')
    b.beside(label, at, { x: 0, y: -1 }, 'force', SYMBOL_R + 4)
    return
  }
  const d = page(F)
  const v = b.vector(from, d)
  b.tipLabel(label, pt(v.x2, v.y2), d, 'force')
}

// The straight wire: a wire across the middle in a field through the page or along it.
function straight(b: Builder, s: MagneticSettings) {
  const C = pt(WIDTH / 2, HEIGHT / 2 + 8)
  const I = drawn(currentOf(s), s.currentShown)
  const B = drawn(fieldOf(s), s.fieldShown)
  const F = drawn(forceOf(s), s.forceShown)
  const d = page(currentOf(s))
  const flat = Math.abs(d.x) > 0.5
  const half = flat ? 240 : 150
  const a = add(C, d, -half)
  const z = add(C, d, half)
  const box = { left: 30, top: 24, right: WIDTH - 30, bottom: HEIGHT - 20 }
  const wire = seg(a, z)
  // The force arrow's place, kept clear of field marks.
  const forceSeg = isThrough(F) || isZero(F) ? seg(C, C) : seg(C, add(C, page(F), FORCE + 30))
  const headAt = add(C, d, -half * 0.62)
  const symbolAt = add(C, d, half * 0.55)

  if (s.fieldShown !== 'hide') {
    if (s.wireField === 'plane') {
      const fd = page(B)
      fieldLines(b, box, fd, C, 150, [headAt, symbolAt, C])
    } else fieldGrid(b, box, B, [wire, forceSeg, seg(symbolAt, symbolAt)], s.fieldLabel)
  }
  b.halos()
  b.line(a, z, 'wire')
  if (s.wireField === 'plane' && s.fieldShown !== 'hide') {
    const fd = page(B)
    // The field's label beside the head of the line through the middle, on the side away from the wire's start.
    const h = add(C, fd, 150)
    const side = perp(fd)
    b.label(b.vec(s.fieldLabel), add(h, side, 20), side, 'field', add(h, side, -20))
    const alpha = angleBetween(currentOf(s), B)
    if (s.angleMark && alpha > 0 && alpha < 180) b.angle(C, page(s.currentShown === 'hide' ? currentOf(s) : I), fd, s.angleLabel)
  }
  currentHead(b, s, headAt, page(I), flat ? { x: 0, y: -1 } : { x: -1, y: 0 })
  magneticForce(b, s, C, F, symbolAt)
}

// The wire between poles: two magnets in perspective, the wire running front to back through the gap.
/** How a step toward the back is drawn: up and to the right. */
const DEPTH = { x: 0.37, y: -0.26 }
const proj = (x: number, y: number, z: number) => pt(x + z * DEPTH.x, y + z * DEPTH.y)

function poles(b: Builder, s: MagneticSettings) {
  const I = drawn(currentOf(s), s.currentShown)
  const B = drawn(fieldOf(s), s.fieldShown)
  const F = drawn(forceOf(s), s.forceShown)
  const top = 132
  const bottom = 302
  const deep = 150
  const magnets = [
    { left: 60, right: 196, pole: s.northOn === 'left' ? 'N' : 'S' },
    { left: 376, right: 512, pole: s.northOn === 'left' ? 'S' : 'N' },
  ]
  const mid = 286
  const y = 220
  const zMid = deep / 2
  const wireFront = proj(mid, y, -110)
  const wireBack = proj(mid, y, deep + 70)
  const lineYs = [154, 187, 220, 253, 286]

  for (const [i, m] of magnets.entries()) {
    const fill: Fill = s.poleLabels ? (m.pole === 'N' ? 'north' : 'south') : 'object'
    const front = [pt(m.left, top), pt(m.right, top), pt(m.right, bottom), pt(m.left, bottom)]
    const lid = [pt(m.left, top), proj(m.left, top, deep), proj(m.right, top, deep), pt(m.right, top)]
    const side = [pt(m.right, top), proj(m.right, top, deep), proj(m.right, bottom, deep), pt(m.right, bottom)]
    b.poly(lid, fill, true)
    b.poly(side, fill, true)
    // The field lines go behind the right magnet's front, so they meet its pole face out of sight.
    if (i === 1 && s.fieldShown !== 'hide') {
      for (const ly of lineYs) {
        const from = proj(magnets[0].right, ly, zMid)
        const to = proj(magnets[1].left, ly, zMid)
        b.line(from, to, 'field', false)
        b.lines.push(seg(from, to))
        const dir = { x: Math.sign(page(B).x), y: 0 }
        // Near the left end, or the right end or the middle where the wire, its arrowhead or the force arrow is in the way.
        const forceFrom = proj(mid, y, zMid)
        const inTheWay = [seg(wireFront, wireBack), seg(forceFrom, add(forceFrom, page(F), FORCE))]
        const clear = (x: number) => inTheWay.every((s) => distanceTo(s, pt(x, ly)) > 20)
        const headX = [from.x + 46, to.x - 46, (from.x + to.x) / 2].find(clear) ?? from.x + 46
        b.head(pt(headX + (dir.x > 0 ? FIELD_HEAD / 2 : -FIELD_HEAD / 2), from.y), dir, FIELD_HEAD, 'field')
      }
      const first = proj(magnets[0].right, lineYs[0], zMid)
      b.label(b.vec(s.fieldLabel), pt(first.x + 48, first.y - 18), { x: 0, y: -1 }, 'field')
    }
    if (i === 1) b.halos()
    b.poly(front, fill)
    if (s.poleLabels) b.pieces.push({ t: 'letter', at: pt((m.left + m.right) / 2, (top + bottom) / 2 + 12), text: m.pole, fill: m.pole === 'N' ? 'onNorth' : 'onSouth' })
  }

  b.line(wireFront, wireBack, 'wire')
  // Toward the viewer is down and to the left on the page.
  const toward = { x: -DEPTH.x / Math.hypot(DEPTH.x, DEPTH.y), y: -DEPTH.y / Math.hypot(DEPTH.x, DEPTH.y) }
  if (s.currentShown !== 'hide') {
    const d = I.z > 0 ? toward : { x: -toward.x, y: -toward.y }
    const at = proj(mid, y, -62)
    b.head(add(at, d, CURRENT_HEAD / 2), d, CURRENT_HEAD, 'current')
    b.beside(s.currentLabel, at, perp(toward), 'current', 16)
  }
  magneticForce(b, s, proj(mid, y, zMid), F)
}

// Laplace rails from above: two rails joined by a battery at the left, a rod across them in a field through the page.
function rails(b: Builder, s: MagneticSettings) {
  const I = drawn(currentOf(s), s.currentShown)
  const B = drawn(fieldOf(s), s.fieldShown)
  const F = drawn(forceOf(s), s.forceShown)
  const left = 92
  const right = 566
  const topY = 112
  const bottomY = 288
  const rodX = 392
  const midY = (topY + bottomY) / 2
  const battery = pt(left, midY)
  const BATTERY_R = 20
  const rod = seg(pt(rodX, topY - 16), pt(rodX, bottomY + 16))
  const pushed = isZero(F) || isThrough(F) || s.forceShown === 'hide' ? 0 : Math.sign(page(F).x)
  // The length mark on the side the force doesn't point to.
  const dimX = rodX + (pushed > 0 ? -34 : 34)
  const dim = seg(pt(dimX, topY + 5), pt(dimX, bottomY - 5))
  const forceSeg = pushed ? seg(pt(rodX, midY), pt(rodX + pushed * (FORCE + 34), midY)) : seg(pt(rodX, midY), pt(rodX, midY))

  if (s.fieldShown !== 'hide') {
    const keepOff = [seg(pt(left, topY), pt(right, topY)), seg(pt(left, bottomY), pt(right, bottomY)), rod, forceSeg, ...(s.lengthMark ? [dim] : [])]
    fieldGrid(b, { left: left + 44, top: 34, right: WIDTH - 22, bottom: HEIGHT - 26 }, B, keepOff, s.fieldLabel)
  }
  b.halos()
  b.line(pt(left, topY), pt(right, topY), 'rail')
  b.line(pt(left, bottomY), pt(right, bottomY), 'rail')
  b.line(pt(left, topY), pt(left, battery.y - BATTERY_R), 'wire')
  b.line(pt(left, battery.y + BATTERY_R), pt(left, bottomY), 'wire')
  b.endOn(battery, BATTERY_R, 'none', 'ink')
  // The battery's + and −, left off with the current: they would give it away.
  if (s.currentShown !== 'hide') {
    const plusUp = s.batteryPlus === 'top'
    b.pieces.push({ t: 'sign', at: pt(left - 30, battery.y + (plusUp ? -14 : 14)), plus: true })
    b.pieces.push({ t: 'sign', at: pt(left - 30, battery.y + (plusUp ? 14 : -14)), plus: false })
    b.extent.push(pt(left - 38, battery.y - 22))
  }
  b.poly([pt(rodX - 5, rod.y1), pt(rodX + 5, rod.y1), pt(rodX + 5, rod.y2), pt(rodX - 5, rod.y2)], 'object')
  if (s.lengthMark) {
    b.pieces.push({ t: 'dim', s: dim })
    b.lines.push(dim)
    b.beside(s.lengthLabel, pt(dimX, midY), { x: pushed > 0 ? -1 : 1, y: 0 }, 'ink', 8)
  }
  currentHead(b, s, pt(rodX, topY + 44), page(I), { x: pushed > 0 ? -1 : 1, y: 0 })
  magneticForce(b, s, pt(rodX, midY), F)
}

// Inclined rails from the side: the slope rising to the right, the rod end-on resting on it.
function incline(b: Builder, s: MagneticSettings) {
  const I = drawn(currentOf(s), s.currentShown)
  const B = drawn(fieldOf(s), s.fieldShown)
  const F = drawn(forceOf(s), s.forceShown)
  const L = 440
  const u = page(upSlope(s.slope))
  const n = page(awayFromSlope(s.slope))
  const run = L * u.x
  const rise = -L * u.y
  // Low on the figure, but high enough at a gentle slope for the weight arrow and its label under the rod.
  const footY = Math.min(HEIGHT - 34, HEIGHT - 36 - FORCE + 0.55 * rise + ROD_R * u.x)
  const foot = pt((WIDTH - run) / 2 - 30, footY)
  const peak = add(foot, u, L)
  const corner = pt(peak.x, foot.y)
  const contact = add(foot, u, L * 0.55)
  const rod = add(contact, n, ROD_R)
  const box = { left: 24, top: 22, right: WIDTH - 24, bottom: foot.y }

  if (s.fieldShown !== 'hide') {
    const fd = page(B)
    if (s.inclineField === 'up' || s.inclineField === 'down') {
      // Vertical lines down to the slope, heads in a row near the top.
      for (let x = 52; x <= WIDTH - 40; x += FIELD_SPACING) {
        const ground = x <= foot.x ? foot.y : x >= corner.x ? foot.y : foot.y - (x - foot.x) * (rise / run)
        if (ground - box.top < 60) continue
        const a = pt(x, box.top)
        const z = pt(x, ground)
        b.line(a, z, 'field', false)
        b.lines.push(seg(a, z))
        b.head(pt(x, box.top + 40 + (fd.y > 0 ? FIELD_HEAD / 2 : -FIELD_HEAD / 2)), fd, FIELD_HEAD, 'field')
      }
      b.label(b.vec(s.fieldLabel), pt(52 + 20, box.top + 40), { x: 1, y: 0 }, 'field')
    } else {
      // Lines at right angles to the slope, from its surface out to the edge.
      for (let k = 0.08; k < 1; k += FIELD_SPACING / L) {
        const base = add(foot, u, L * k)
        const end = clip(base, add(base, n, 400), box)
        if (!end) continue
        b.line(pt(end.x1, end.y1), pt(end.x2, end.y2), 'field', false)
        b.lines.push(end)
        const len = Math.hypot(end.x2 - end.x1, end.y2 - end.y1)
        if (len > 60) b.head(add(base, n, Math.min(len - 16, 120) + (fd.x * n.x + fd.y * n.y > 0 ? FIELD_HEAD / 2 : -FIELD_HEAD / 2)), fd, FIELD_HEAD, 'field')
      }
      const first = add(foot, u, L * 0.08)
      b.label(b.vec(s.fieldLabel), add(add(first, n, 120), u, -22), { x: -u.x, y: -u.y }, 'field')
    }
  }
  b.halos()
  b.poly([foot, corner, peak], 'surface')
  if (s.angleMark) b.angle(foot, { x: 1, y: 0 }, u, s.angleLabel)
  // Forces from the rod's middle, drawn over its circle's edge.
  if (s.weight) {
    const v = b.vector(rod, { x: 0, y: 1 })
    b.tipLabel(b.vec(s.weightLabel), pt(v.x2, v.y2), { x: 0, y: 1 }, 'force')
  }
  if (s.normal) {
    const v = b.vector(rod, n)
    b.tipLabel(b.vec(s.normalLabel), pt(v.x2, v.y2), n, 'force')
  }
  magneticForce(b, s, rod, F)
  b.endOn(rod, ROD_R, s.currentShown === 'hide' ? 'none' : markOf(I), 'current', 'object')
  if (s.currentShown !== 'hide') b.beside(s.currentLabel, rod, { x: -u.x, y: -u.y }, 'current', ROD_R + 4)
}

// The hanging rod end-on: on a thread from a ceiling, swung out θ the way the force pushes it.
function hanging(b: Builder, s: MagneticSettings) {
  const I = drawn(currentOf(s), s.currentShown)
  const B = drawn(fieldOf(s), s.fieldShown)
  const F = drawn(forceOf(s), s.forceShown)
  const side = Math.sign(forceOf(s).x) || 1
  const L = 180
  const theta = (s.hangAngle * Math.PI) / 180
  const pivot = pt(WIDTH / 2 - side * 40, 52)
  const rod = pt(pivot.x + side * L * Math.sin(theta), pivot.y + L * Math.cos(theta))
  const fieldTop = pivot.y + 26

  if (s.fieldShown !== 'hide') {
    const fd = page(B)
    for (let x = 46; x <= WIDTH - 40; x += FIELD_SPACING) {
      const a = pt(x, fieldTop)
      const z = pt(x, HEIGHT - 18)
      b.line(a, z, 'field', false)
      b.lines.push(seg(a, z))
      b.head(pt(x, HEIGHT - 52 + (fd.y > 0 ? FIELD_HEAD / 2 : -FIELD_HEAD / 2)), fd, FIELD_HEAD, 'field')
    }
    b.label(b.vec(s.fieldLabel), pt(46 + 20, HEIGHT - 52), { x: 1, y: 0 }, 'field')
  }
  b.halos()
  const sup = ceiling(pivot.x - 80, pivot.x + 80, pivot.y)
  b.pieces.push({ t: 'support', support: sup })
  b.lines.push(sup.line, seg(pt(sup.line.x1, pivot.y - CEILING_HATCH_LENGTH), pt(sup.line.x2, pivot.y - CEILING_HATCH_LENGTH)))
  b.extent.push(pt(sup.line.x1, pivot.y - CEILING_HATCH_LENGTH), pt(sup.line.x2, pivot.y))
  if (s.angleMark) {
    b.line(pivot, pt(pivot.x, pivot.y + L + 20), 'ref')
    b.angle(pivot, { x: 0, y: 1 }, { x: rod.x - pivot.x, y: rod.y - pivot.y }, s.hangAngleLabel)
  }
  b.line(pivot, rod, 'thread')
  b.pieces.push({ t: 'endOn', at: pivot, r: 3, mark: 'none', role: 'ink', fill: 'white' })
  if (s.tension) {
    const d = { x: (pivot.x - rod.x) / L, y: (pivot.y - rod.y) / L }
    const v = b.vector(rod, d)
    b.beside(b.vec(s.tensionLabel), pt((v.x1 + v.x2) / 2, (v.y1 + v.y2) / 2), { x: -side * Math.cos(theta), y: -Math.sin(theta) }, 'force', 10)
  }
  if (s.weight) {
    const v = b.vector(rod, { x: 0, y: 1 })
    b.tipLabel(b.vec(s.weightLabel), pt(v.x2, v.y2), { x: 0, y: 1 }, 'force')
  }
  magneticForce(b, s, rod, F)
  b.endOn(rod, ROD_R, s.currentShown === 'hide' ? 'none' : markOf(I), 'current', 'object')
  if (s.currentShown !== 'hide') b.beside(s.currentLabel, rod, { x: -side, y: 0.2 }, 'current', ROD_R + 4)
}

/** What the figure shows, for screen readers. */
export function describe(s: MagneticSettings): string {
  const what = {
    straight: 'A straight wire carrying a current in a magnetic field',
    poles: 'A wire carrying a current between the poles of a magnet',
    rails: 'Laplace rails seen from above: a rod across two rails joined by a battery, in a magnetic field',
    incline: `Inclined rails seen from the side, sloping at ${s.slope}°, with a rod carrying a current resting on them in a magnetic field`,
    hanging: `A rod carrying a current hanging on a thread in a magnetic field, swung ${s.hangAngle}° from the vertical`,
  }[s.setup]
  const shown = [s.currentShown === 'show' ? 'the current' : '', s.fieldShown === 'show' ? 'the field' : '', s.forceShown === 'show' ? 'the force on it' : '']
    .filter(Boolean)
    .join(', ')
  return shown ? `${what}, showing ${shown}` : what
}

