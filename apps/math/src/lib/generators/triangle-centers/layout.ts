// Lays out a triangle with one construction on it for ShapeFigure.svelte to
// draw. The triangle itself (its corners, names, side labels, a right angle's
// square) and the orthocenter's altitudes, with their right-angle squares and
// sides run on in dashes, come from the shared shape layout, exactly as the
// Triangle Generator draws them. On top of that go the construction's own
// lines, marks, circle, center and labels, worked out on the laid-out corners:
// a similarity keeps every center where it belongs.
//
// Marks follow the usual textbook code: ticks on the two parts of a side split
// at its midpoint (one on the first side, two on the next, three on the
// last), matching arcs on the two halves of a bisected angle, right-angle
// squares where a line meets a side at 90°, and parallel arrows on a
// midsegment and the side it's parallel to.

import { LABEL_SCALE } from '$shared/labelSize'
import {
  ARC, ARC_GAP, ARROW, ARROW_GAP, ARROW_W, BASE_FS, BASE_NAME_FS, PAD, TICK, TICK_GAP,
  layoutShape, type HeightSpec, type LabelSpec, type PlacedLabel, type ShapeLayout,
} from '$lib/shapes/layout.js'
import { roundTo, type LabelMode, type LineLabelMode, type LineStyle } from '$lib/shapes/parts.js'
import { labelPlacer } from '$lib/shapes/placeLabels.js'
import { add, cross, dot, len, mul, perp, r1, reach, sub, unit, type Vec } from '$lib/shapes/vec.js'
import { layoutMath, type MathBox } from '$lib/shared/mathSvg.js'
import { cornersOf } from '../triangle/layout.js'
import { OPPOSITE, type Part, type Side, type Solved, type Vertex } from '../triangle/solve.js'
import { bisectorFoot, centroid, circumcenter, exitAlong, footOn, incenter, midpoint, orthocenter } from './geometry.js'
import {
  ANGLES, SIDES, centerName, midsegmentsOf, readSquares, sidesInParts, sidesWithPoints, type Segment, type Settings, type SquareId,
} from './settings.js'

const RIGHT = 1e-6 // how close to 90° counts as a right angle
const SQUARE = 12 // a right-angle square where a line meets a side
const ON = 0.5 // how close (in figure units) counts as on a line
const NAME_GAP = 3 // the least room between a moved name and any line

/** Does the segment from p to q come within `gap` of a label box centered at c? */
export function touches(box: Pick<MathBox, 'w' | 'asc' | 'desc'>, c: Vec, p: Vec, q: Vec, gap: number): boolean {
  // Clip the segment to the box grown by the gap (Liang–Barsky).
  const [hw, hh] = [box.w / 2 + gap, (box.asc + box.desc) / 2 + gap]
  const d = sub(q, p)
  let [t0, t1] = [0, 1]
  for (const [dd, lo, hi] of [[d[0], c[0] - hw - p[0], c[0] + hw - p[0]], [d[1], c[1] - hh - p[1], c[1] + hh - p[1]]]) {
    if (Math.abs(dd) < 1e-12) {
      if (lo > 0 || hi < 0) return false
      continue
    }
    const [a, b] = [lo / dd, hi / dd].sort((x, y) => x - y)
    t0 = Math.max(t0, a)
    t1 = Math.min(t1, b)
    if (t0 > t1) return false
  }
  return true
}

/**
 * A place a right-angle square goes while Marks is on, drawn or clicked off:
 * its corner, the two directions it runs along from there, and its size.
 */
export type RightAngle = { id: SquareId; corner: Vec; along: Vec; up: Vec; size: number; shown: boolean }
/** A circle drawn on the figure. */
export type Circle = { at: Vec; r: number; style: LineStyle }
/** A triangle with its construction, laid out for ShapeFigure.svelte to draw. */
export type CentersLayout = ShapeLayout & {
  circles: Circle[]
  center: Vec | null
  /** Each labelable segment's length, in the triangle's units, for the settings panel to show. */
  lengths: Partial<Record<Segment, number>>
  /** Each labelable segment's ends, for clicking it on the figure. */
  ends: Partial<Record<Segment, [Vec, Vec]>>
  /** The ticks on each segment, as drawn. */
  segmentTicks: Partial<Record<Segment, number>>
  /** The points on the sides, where they're drawn. */
  points: Partial<Record<Side, Vec>>
  /** Every right-angle square's place, so one can be clicked off or back on. */
  rightAngles: RightAngle[]
}

/** The center of a construction that has one, for any three corners. */
export function centerOf(kind: Settings['center'], [a, b, c]: Vec[]): Vec | null {
  if (kind === 'circumcenter') return circumcenter(a, b, c)
  if (kind === 'incenter') return incenter(a, b, c)
  if (kind === 'centroid') return centroid(a, b, c)
  if (kind === 'orthocenter') return orthocenter(a, b, c)
  return null
}

/** Direction d turned by `deg` degrees. */
const turn = (d: Vec, deg: number): Vec => {
  const [c, sn] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  return [d[0] * c - d[1] * sn, d[0] * sn + d[1] * c]
}

const lineMode = (mode: LabelMode): LineLabelMode => (mode === 'auto' ? 'none' : mode)
const ends = (side: Side) => [side[0], side[1]] as [Vertex, Vertex]

/**
 * @param s        clean settings
 * @param triangle a solved triangle: { angles, sides, sized }
 * @param given    the measures as typed numbers, null where solved
 */
export function buildCenters(s: Settings, triangle: Pick<Solved, 'angles' | 'sides' | 'sized'>, given: Record<Part, number | null>): CentersLayout {
  const kind = s.center
  const FS = BASE_FS * LABEL_SCALE[s.labelSize]
  const NAME_FS = BASE_NAME_FS * LABEL_SCALE[s.labelSize]
  const name = centerName(s)
  const rightAt = ANGLES.find((v) => Math.abs(triangle.angles[v] - 90) < RIGHT)

  // The center and any circle, placed like the corners, so the figure is scaled to fit them too.
  const at = cornersOf(s.base, triangle)
  const spec = ANGLES.map((v) => at[v])
  const specCenter = centerOf(kind, spec)
  const fit: Vec[] = specCenter ? [specCenter] : []
  if (s.circle && specCenter && (kind === 'circumcenter' || kind === 'incenter')) {
    const r = kind === 'circumcenter' ? len(sub(spec[0], specCenter)) : len(sub(footOn(specCenter, spec[0], spec[1]).at, specCenter))
    for (let i = 0; i < 36; i++) fit.push(add(specCenter, [r * Math.cos((i * Math.PI) / 18), r * Math.sin((i * Math.PI) / 18)]))
  }

  // The orthocenter at a right angle's corner shares its name: "C = H".
  const cornerName = (v: Vertex) => {
    const own = s[`name${v}`].trim()
    if (kind !== 'orthocenter' || v !== rightAt || !name || name === own) return own
    return own ? `${own} = ${name}` : name
  }
  const heights: HeightSpec[] =
    kind !== 'orthocenter'
      ? []
      : ANGLES.map((v) => {
          const onto = ends(OPPOSITE[v])
          const { t } = footOn(at[v], at[onto[0]], at[onto[1]])
          const onCorner = Math.abs(t) < 1e-6 || Math.abs(t - 1) < 1e-6 // the height is a side, and its foot a corner
          return {
            id: `h${v}`,
            from: v,
            onto,
            style: s.style,
            label: { mode: lineMode(s[`h${v}Label`]), text: s[`h${v}Text`] },
            foot: onCorner ? '' : s[`point${OPPOSITE[v]}`],
          }
        })
  const mids = midsegmentsOf(s)
  const parts = sidesInParts(s)
  const label = (side: Side): LabelSpec => ({ mode: s[`${side}Label`], text: s[`${side}Text`], given: given[side] != null, typed: given[side] != null ? s[side] : '' })

  const shape = layoutShape({
    corners: ANGLES.map((v) => ({ id: v, name: cornerName(v), at: at[v] })),
    angles: triangle.angles,
    sides: triangle.sides,
    sized: triangle.sized,
    labels: Object.fromEntries(SIDES.map((side) => [side, label(side)])),
    arcs: {},
    // A side split into labeled parts has its ticks on the parts.
    ticks: Object.fromEntries(SIDES.filter((side) => !parts.includes(side)).map((side) => [side, s[`${side}Ticks`]])),
    // A side with a midsegment parallel to it gets its arrows in the middle, unless its own midpoint is there (see below).
    arrows: s.marks && mids.length === 1 ? { [mids[0]]: 1 } : {},
    heights,
    fit,
    unit: s.unit,
    round: s.round,
    square: s.marks,
    flip: s.flip,
    rotate: s.rotate,
    moved: s.moved,
    labelSize: s.labelSize,
  })

  // Everything below is in the figure's units, on the laid-out corners.
  const P = Object.fromEntries(ANGLES.map((v, i) => [v, shape.corners[i]])) as Record<Vertex, Vec>
  const corners = shape.corners
  const middle = mul(add(add(P.A, P.B), P.C), 1 / 3)
  const O = centerOf(kind, corners)
  const lines = [...shape.lines]
  const extensions = [...shape.extensions]
  // Right-angle squares, each drawn unless the teacher clicked it off. The
  // shape layout's (a right angle's corner, an altitude's foot) are sorted out
  // by where their corner is.
  const hidden = readSquares(s.noSquares)
  const squares: [Vec, Vec, Vec][] = []
  const rightAngles: RightAngle[] = []
  const addSquare = (id: SquareId, corner: Vec, along: Vec, up: Vec, size: number) => {
    const shown = !hidden.has(id)
    rightAngles.push({ id, corner, along, up, size, shown })
    if (shown) squares.push([add(corner, mul(along, size)), add(corner, add(mul(along, size), mul(up, size))), add(corner, mul(up, size))])
  }
  for (const [p, q, r] of shape.squares) {
    const corner = sub(add(p, r), q)
    const atCorner = ANGLES.find((v) => len(sub(P[v], corner)) < ON)
    const fromCorner = ANGLES.find((v) => len(sub(footOn(P[v], ...(ends(OPPOSITE[v]).map((w) => P[w]) as [Vec, Vec])).at, corner)) < ON)
    const id = atCorner ?? (fromCorner && OPPOSITE[fromCorner])
    if (!id) squares.push([p, q, r])
    else addSquare(id, corner, unit(sub(p, corner)), unit(sub(r, corner)), len(sub(p, corner)))
  }
  const arcs = [...shape.arcs]
  const ticks = [...shape.ticks]
  const arrows = [...shape.arrows]
  const dots = [...shape.dots]
  const circles: Circle[] = []
  const { labels, overlaps, place } = labelPlacer(s.moved)
  labels.push(...shape.labels)

  const unitText = s.unit.trim() ? ` ${s.unit.trim()}` : ''
  /** What's written on a segment of length `length` (figure units), or null. */
  const lengths: Partial<Record<Segment, number>> = {}
  const segEnds: Partial<Record<Segment, [Vec, Vec]>> = {}
  /** The ticks a segment has: the teacher's, else `auto` (the construction's own) when marks are on. */
  const segTicks: Partial<Record<Segment, number>> = {}
  const ticksOf = (id: Segment, auto = 0) => (segTicks[id] = s[`${id}Ticks`] >= 0 ? s[`${id}Ticks`] : s.marks ? auto : 0)
  const segmentBox = (id: Segment, length: number): MathBox | null => {
    lengths[id] = length / shape.scale
    const mode = lineMode(s[`${id}Label`])
    if (mode === 'text') return layoutMath(s[`${id}Text`], FS)
    if (mode === 'measure' && triangle.sized) return layoutMath(roundTo(length / shape.scale, s.round), FS, { suffix: unitText })
    return null
  }
  const sidesOf = () => SIDES.map((side) => ends(side).map((v) => P[v]) as [Vec, Vec])
  /** How far p is from the line through a and b. */
  const off = (p: Vec, a: Vec, b: Vec) => Math.abs(cross(sub(b, a), sub(p, a))) / (len(sub(b, a)) || 1)
  /** A side's direction from its first corner, and its normal pointing out of the triangle. */
  const frame = (side: Side) => {
    const [p, q] = ends(side).map((v) => P[v])
    const t = unit(sub(q, p))
    let out = perp(t)
    if (dot(out, sub(middle, midpoint(p, q))) > 0) out = mul(out, -1)
    return { p, q, t, out }
  }
  const square = (side: Side, corner: Vec, along: Vec, up: Vec, room: number) => addSquare(side, corner, along, up, Math.min(SQUARE, room * 0.4))
  /** Congruence ticks across a line at c, which runs in direction t. */
  const tickAt = (c: Vec, t: Vec, count: number) => {
    const n = perp(t)
    for (let i = 0; i < count; i++) {
      const m = add(c, mul(t, (i - (count - 1) / 2) * TICK_GAP))
      ticks.push([add(m, mul(n, TICK)), add(m, mul(n, -TICK))])
    }
  }
  /** Parallel arrows at c on a line in direction t, pointing rightward on the page like the shape's own. */
  const arrowsAt = (c: Vec, t: Vec, count: number) => {
    const way = t[0] > 1e-9 || (Math.abs(t[0]) <= 1e-9 && t[1] > 0) ? t : mul(t, -1)
    const n = perp(way)
    for (let i = 0; i < count; i++) {
      const m = add(c, mul(way, (i - (count - 1) / 2) * ARROW_GAP))
      const back = add(m, mul(way, -ARROW))
      arrows.push([add(back, mul(n, ARROW_W)), add(m, mul(way, ARROW)), add(back, mul(n, -ARROW_W))])
    }
  }
  /**
   * `count` arcs in the angle at v between directions u1 and u2. `gap(r)`
   * leaves that many radians unmarked at u2's end (with gap > 0) or u1's (gap < 0).
   */
  const arcAt = (v: Vec, u1: Vec, u2: Vec, r0: number, count: number, gap: (r: number) => number) => {
    const sweep = cross(u1, u2) > 0 ? 1 : 0
    const way = sweep ? 180 / Math.PI : -180 / Math.PI // which way u1 turns to reach u2, in degrees per radian
    for (let i = 0; i < count; i++) {
      const r = r0 + i * ARC_GAP
      const g = gap(r)
      const [e1, e2] = g < 0 ? [turn(u1, -g * way), u2] : [u1, turn(u2, -g * way)]
      const [p, q] = [add(v, mul(e1, r)), add(v, mul(e2, r))]
      arcs.push(`M${r1(p[0])},${r1(p[1])} A${r1(r)},${r1(r)} 0 0 ${sweep} ${r1(q[0])},${r1(q[1])}`)
    }
  }
  /** How far c is from every line and mark drawn so far, leaving out the line through p and q. */
  const clearance = (c: Vec, p: Vec, q: Vec) => {
    const segments: [Vec, Vec][] = [...sidesOf(), ...lines.map((l) => [l.from, l.to] as [Vec, Vec]), ...extensions, ...ticks]
    let best = Infinity
    for (const [a, b] of segments) {
      if (off(a, p, q) < ON && off(b, p, q) < ON) continue
      const { at: f, t } = footOn(c, a, b)
      best = Math.min(best, len(sub(c, t <= 0 ? a : t >= 1 ? b : f)))
    }
    return best
  }
  /**
   * A segment's label beside its middle: on the `prefer` side when given, else
   * on the side with more room, unless that side is taken.
   */
  const labelSegment = (id: Segment, p: Vec, q: Vec, prefer?: Vec, tickShift = 0): Vec | null => {
    segEnds[id] = [p, q]
    const count = ticksOf(id)
    if (count && len(sub(q, p)) > 1e-6) tickAt(add(midpoint(p, q), mul(unit(sub(q, p)), tickShift)), unit(sub(q, p)), count)
    const box = segmentBox(id, len(sub(q, p)))
    if (!box || len(sub(q, p)) < 1e-6) return null
    const t = unit(sub(q, p))
    let across = perp(t)
    const spot = (d: Vec) => add(midpoint(p, q), mul(d, (count ? TICK + 6 : 6) + reach(box, d)))
    if (prefer) {
      if (dot(across, prefer) < 0) across = mul(across, -1)
    } else {
      // The side with more room before the next line or mark, above when they tie.
      const room = (d: Vec) => clearance(spot(d), p, q) - reach(box, d)
      const [here, there] = [room(across), room(mul(across, -1))]
      if (there > here + 1 || (Math.abs(there - here) <= 1 && across[1] > 0)) across = mul(across, -1)
    }
    if (overlaps(box, spot(across)) && !overlaps(box, spot(mul(across, -1)))) across = mul(across, -1)
    place(id, box, spot(across), t, across, 0.4 * len(sub(q, p)))
    return across
  }
  /** The middle of the widest gap between the lines drawn out from a point, or straight down when there are none. */
  const widestGap = (from: Vec): Vec => {
    const segments: [Vec, Vec][] = [...lines.map((l) => [l.from, l.to] as [Vec, Vec]), ...extensions, ...sidesOf()]
    const rays: Vec[] = []
    for (const [p, q] of segments) {
      const { at: f, t } = footOn(from, p, q)
      if (len(sub(f, from)) > ON || t < -1e-6 || t > 1 + 1e-6) continue
      for (const e of [p, q]) if (len(sub(e, from)) > ON) rays.push(unit(sub(e, from)))
    }
    const angleOf = (u: Vec) => Math.atan2(u[1], u[0])
    rays.sort((u, w) => angleOf(u) - angleOf(w))
    let dir: Vec = [0, 1]
    let widest = -1
    rays.forEach((u, i) => {
      const w = rays[(i + 1) % rays.length]
      const gap = rays.length === 1 ? 2 * Math.PI : (angleOf(w) - angleOf(u) + 2 * Math.PI) % (2 * Math.PI)
      // The middle of a gap wider than half a turn is away from both its edges.
      const mid = rays.length === 1 ? mul(u, -1) : mul(add(u, w), gap > Math.PI ? -1 : 1)
      if (gap > widest + 1e-9) [widest, dir] = [gap, len(mid) < 1e-6 ? perp(u) : unit(mid)]
    })
    return dir
  }
  /**
   * A point's name, in the first of `dirs` that's clear of other labels.
   * With `clear`, it moves out along that way until no line, side or dashed
   * extension comes near it either (a corner's name between an obtuse
   * triangle's run-on lines, say).
   */
  const nameAt = (part: string, text: string, at: Vec, dirs: Vec[], clear = false) => {
    const box = text.trim() ? layoutMath(text.trim(), NAME_FS) : null
    if (!box) return
    const spots = dirs.map((d) => add(at, mul(d, 7 + reach(box, d))))
    const i = Math.max(0, spots.findIndex((c) => !overlaps(box, c)))
    let c = spots[i]
    if (clear) {
      const segments: [Vec, Vec][] = [...sidesOf(), ...lines.map((l) => [l.from, l.to] as [Vec, Vec]), ...extensions]
      for (let k = 0; k < 40 && segments.some(([p, q]) => touches(box, c, p, q, NAME_GAP)); k++) c = add(c, mul(dirs[i], 1))
    }
    place(part, box, c, dirs[i], perp(dirs[i]))
  }

  // The points on the sides, the two parts of each side they split, and
  // ticks on those parts when they're equal (at a midpoint).
  const pointsOn: Partial<Record<Side, Vec>> = {}
  const outwardLine: Partial<Record<Side, boolean>> = {} // a line leaves the point out of the triangle
  const marked = sidesWithPoints(s)
  const halves = (side: Side, point: Vec, equal: boolean) => {
    const { p, q, t, out } = frame(side)
    for (const [id, a, b] of [[`${side}a`, p, point], [`${side}b`, point, q]] as [Segment, Vec, Vec][]) {
      const c = midpoint(a, b)
      segEnds[id] = [a, b]
      const count = ticksOf(id, equal ? marked.indexOf(side) + 1 : 0)
      if (count) tickAt(c, t, count)
      const box = segmentBox(id, len(sub(b, a)))
      if (box) place(id, box, add(c, mul(out, (count ? TICK + 6 : 6) + reach(box, out))), t, out, 0.3 * len(sub(b, a)))
    }
  }
  const pointNames = () => {
    if (kind === 'orthocenter') return // the altitudes' feet are named with them
    for (const side of marked) {
      const point = pointsOn[side]
      if (!point || (O && name && len(sub(point, O)) < ON)) continue // the center is there, and named
      const { t, out } = frame(side)
      const slant = [unit(add(out, t)), unit(sub(out, t))]
      nameAt(`p${side}`, s[`point${side}`], point, outwardLine[side] ? [...slant, out] : [out, ...slant])
    }
  }

  if (kind === 'circumcenter' && O) {
    for (const side of SIDES) {
      const { p, q, t, out } = frame(side)
      const M = midpoint(p, q)
      pointsOn[side] = M
      // The perpendicular bisector, from the midpoint into the triangle and on to the center.
      const n = mul(out, -1)
      const tO = dot(sub(O, M), n)
      const span = s.reach === 'side' ? [Math.min(0, tO), Math.max(exitAlong(M, n, corners), tO)] : [Math.min(0, tO), Math.max(0, tO)]
      if (span[1] - span[0] > 1e-6) {
        lines.push({ part: `b${side}`, from: add(M, mul(n, span[0])), to: add(M, mul(n, span[1])), style: s.style })
        if (s.marks) square(side, M, t, span[1] > 1e-6 ? n : out, Math.max(span[1], -span[0]))
        outwardLine[side] = span[0] < -1e-6
      }
    }
    for (const side of SIDES) halves(side, pointsOn[side]!, true)
    if (s.spokes) for (const v of ANGLES) lines.push({ part: `c${v}`, from: O, to: P[v], style: s.spokeStyle })
    if (s.circle) circles.push({ at: O, r: len(sub(P.A, O)), style: 'solid' })
    for (const side of SIDES) labelSegment(`o${side}`, pointsOn[side]!, O)
    if (s.spokes) for (const v of ANGLES) labelSegment(`c${v}`, O, P[v])
  }

  if (kind === 'incenter' && O) {
    ANGLES.forEach((v, i) => {
      const [a, b] = ends(OPPOSITE[v])
      const end = s.reach === 'side' ? bisectorFoot(P[v], P[a], P[b]) : O
      lines.push({ part: `b${v}`, from: P[v], to: end, style: s.style })
      if (s.marks) {
        // Matching arcs on the two halves of the angle.
        const [u1, u2] = [unit(sub(P[a], P[v])), unit(sub(P[b], P[v]))]
        const mid = unit(sub(O, P[v]))
        const r0 = Math.min(ARC, 0.4 * Math.min(len(sub(P[a], P[v])), len(sub(P[b], P[v])), len(sub(O, P[v]))))
        // Each set stops short of the bisector, so the two halves read as two angles.
        const gap = (r: number) => Math.min(0.25, 4 / r)
        arcAt(P[v], u1, mid, r0, i + 1, gap)
        arcAt(P[v], mid, u2, r0, i + 1, (r) => -gap(r))
      }
    })
    for (const side of SIDES) pointsOn[side] = footOn(O, ...(ends(side).map((v) => P[v]) as [Vec, Vec])).at
    if (s.spokes) {
      for (const side of SIDES) {
        const T = pointsOn[side]!
        lines.push({ part: `o${side}`, from: O, to: T, style: s.spokeStyle })
        if (s.marks) square(side, T, frame(side).t, unit(sub(O, T)), len(sub(O, T)))
      }
    }
    if (s.circle) circles.push({ at: O, r: len(sub(pointsOn.AB!, O)), style: 'solid' })
    if (s.spokes) for (const side of SIDES) halves(side, pointsOn[side]!, false)
    for (const v of ANGLES) labelSegment(`c${v}`, P[v], O)
    if (s.spokes) for (const side of SIDES) labelSegment(`o${side}`, O, pointsOn[side]!)
  }

  if (kind === 'centroid' && O) {
    for (const side of SIDES) pointsOn[side] = midpoint(...(ends(side).map((v) => P[v]) as [Vec, Vec]))
    for (const v of ANGLES) {
      const M = pointsOn[OPPOSITE[v]]!
      lines.push({ part: `m${v}`, from: P[v], to: s.reach === 'side' ? M : O, style: s.style })
    }
    for (const side of SIDES) halves(side, pointsOn[side]!, true)
    // Both parts of a median labeled on the same side of it, so 2x + 3 and x + 6 read as a pair.
    for (const v of ANGLES) {
      const across = labelSegment(`c${v}`, P[v], O)
      if (s.reach === 'side') labelSegment(`o${OPPOSITE[v]}`, O, pointsOn[OPPOSITE[v]]!, across ?? undefined)
    }
  }

  if (kind === 'orthocenter' && O) {
    // The altitudes come from the shape layout; each runs on in dashes to the
    // orthocenter when it meets them outside the triangle.
    const crossed: [string, string, Vec][] = [] // names to move: their part, text and point
    for (const v of ANGLES) {
      const [a, b] = ends(OPPOSITE[v])
      const F = footOn(P[v], P[a], P[b]).at
      pointsOn[OPPOSITE[v]] = F
      const d = sub(F, P[v])
      lengths[`h${v}`] = len(d) / shape.scale
      if (len(d) < 1e-6) continue
      segEnds[`h${v}`] = [P[v], F]
      const count = ticksOf(`h${v}`)
      if (count) {
        tickAt(midpoint(P[v], F), unit(d), count)
        // Its label (placed by the shape layout) moves out past the ticks.
        const l = labels.find((l) => l.part === `h${v}`)
        if (l) {
          ;[l.cx, l.cy] = add([l.cx, l.cy], mul(l.across, TICK))
          ;[l.x, l.y] = [l.cx - l.box.w / 2, l.cy + (l.box.asc - l.box.desc) / 2]
        }
      }
      const tH = dot(sub(O, P[v]), d) / dot(d, d)
      if (tH > 1 + 1e-6) {
        extensions.push([F, O])
        crossed.push([`f${v}`, s[`point${OPPOSITE[v]}`], F])
      }
      if (tH < -1e-6) {
        extensions.push([P[v], O])
        crossed.push([`v${v}`, cornerName(v), P[v]])
      }
    }
    // A name the shape layout put where an altitude now runs on (past its
    // corner or its foot) moves to the widest gap between the lines there.
    for (const [part, text, point] of crossed) {
      const i = labels.findIndex((l) => l.part === part)
      if (i < 0) continue
      labels.splice(i, 1)
      const dir = widestGap(point)
      nameAt(part, text, point, [dir, turn(dir, 20), turn(dir, -20)], true)
    }
  }

  if (kind === 'midsegment') {
    for (const side of marked) pointsOn[side] = midpoint(...(ends(side).map((v) => P[v]) as [Vec, Vec]))
    for (const side of marked) halves(side, pointsOn[side]!, true)
    mids.forEach((m, i) => {
      const [a, b] = ends(m)
      const third = ANGLES.find((v) => v !== a && v !== b)!
      // From the middle of the side through a to the middle of the side through b.
      const p = midpoint(P[a], P[third])
      const q = midpoint(P[b], P[third])
      lines.push({ part: `m${m}`, from: p, to: q, style: s.style })
      // Ticks the teacher put on it sit apart from its arrows, the arrows toward its far end.
      const t = unit(sub(q, p))
      const both = s.marks && ticksOf(`m${m}`) ? 1 : 0
      if (s.marks) arrowsAt(add(midpoint(p, q), mul(t, both * ((i + 1) * ARROW_GAP) / 2 + both * 4)), t, i + 1)
      // With all three drawn, each side's middle is a corner of the midsegments, so its arrows go between that and its ticks.
      if (s.marks && mids.length > 1) arrowsAt(add(P[a], mul(sub(P[b], P[a]), 5 / 8)), unit(sub(P[b], P[a])), i + 1)
    })
    // Each label toward the corner it cuts off, clear of the side it's parallel to.
    for (const m of mids) {
      const third = ANGLES.find((v) => !m.includes(v))!
      const [p, q] = ends(m).map((v) => midpoint(P[v], P[third]))
      const ticks = ticksOf(`m${m}`)
      labelSegment(`m${m}`, p, q, unit(sub(P[third], midpoint(p, q))), s.marks && ticks ? -(ticks * TICK_GAP) / 2 - 4 : 0)
    }
  }

  // The triangle's own angles: arcs and a label where the teacher asked for
  // them. The label sits in the widest part of the angle left by the lines
  // drawn from its corner, so none runs through it. At a right angle the
  // square marks it; the incenter's bisected angles already have their arcs.
  const bisected = kind === 'incenter' && s.marks
  const squared = (v: Vertex) => rightAngles.some((r) => r.id === v && r.shown)
  for (const v of ANGLES) {
    const [a, b] = ANGLES.filter((w) => w !== v)
    const [u1, u2] = [unit(sub(P[a], P[v])), unit(sub(P[b], P[v]))]
    const spread = Math.acos(Math.max(-1, Math.min(1, dot(u1, u2))))
    const right = v === rightAt
    const room = 0.4 * Math.min(len(sub(P[a], P[v])), len(sub(P[b], P[v])))
    const mode = s[`${v}Label`] === 'auto' ? (given[v] != null ? 'measure' : 'none') : s[`${v}Label`]
    const box =
      mode === 'text' ? layoutMath(s[`${v}Text`], FS) : mode === 'measure' ? layoutMath(given[v] != null ? s[v] : roundTo(triangle.angles[v], s.round), FS, { suffix: '°' }) : null
    const count = right && squared(v) ? 0 : bisected ? 0 : box ? Math.max(1, s[`${v}Arcs`]) : s[`${v}Arcs`]
    const r0 = Math.min(ARC, room)
    if (count) arcAt(P[v], u1, u2, r0, count, () => 0)
    if (!box) continue
    const outer = right && squared(v) ? Math.min(14, room) * Math.SQRT2 : bisected ? Math.min(ARC, room) + 2 * ARC_GAP : count ? r0 + (count - 1) * ARC_GAP : 0
    // The lines out from this corner that run inside its angle.
    const between = (p: Vec, q: Vec) => Math.acos(Math.max(-1, Math.min(1, dot(p, q))))
    const rays = [...lines.map((l) => [l.from, l.to] as [Vec, Vec]), ...extensions]
      .flatMap(([p, q]) => (len(sub(p, P[v])) < ON ? [q] : len(sub(q, P[v])) < ON ? [p] : []))
      .map((e) => unit(sub(e, P[v])))
      .filter((r) => {
        const [w1, w2] = [between(u1, r), between(u2, r)]
        return Math.abs(w1 + w2 - spread) < 1e-6 && Math.min(w1, w2) > 1e-3
      })
      .sort((p, q) => between(u1, p) - between(u1, q))
    const edges = [u1, ...rays, u2]
    let [e1, e2, gap] = [u1, u2, -1]
    for (let k = 0; k < edges.length - 1; k++) {
      const g = between(edges[k], edges[k + 1])
      if (g > gap + 1e-9) [e1, e2, gap] = [edges[k], edges[k + 1], g]
    }
    const mid = unit(add(e1, e2))
    const half = Math.sin(gap / 2) || 1
    const toSide = Math.max(...[e1, e2].map((u) => (reach(box, perp(u)) + 3) / half))
    const d = Math.max(outer + 5 + reach(box, mid), toSide)
    place(v, box, add(P[v], mul(mid, d)), mid, perp(mid))
  }

  // The center: a dot and its name in the widest gap between the lines
  // through it, except where it's a corner (named there instead).
  const atCorner = O && corners.some((c) => len(sub(c, O)) < ON)
  if (O && !atCorner) {
    dots.push(O)
    const dir = widestGap(O)
    nameAt('o', name, O, [dir, turn(dir, 25), turn(dir, -25)])
  }
  pointNames()

  // A whole side's label moves out past the name of the point on it, which sits at the same spot.
  const apart = (l: PlacedLabel, m: PlacedLabel) =>
    Math.abs(l.cx - m.cx) >= (l.box.w + m.box.w) / 2 + 3 || Math.abs(l.cy - m.cy) >= (l.box.asc + l.box.desc + m.box.asc + m.box.desc) / 2 + 2
  for (const side of SIDES) {
    const l = labels.find((x) => x.part === side)
    const names = labels.filter((x) => x.part === `p${side}` || (x.part[0] === 'f' && OPPOSITE[x.part[1] as Vertex] === side))
    for (let k = 0; l && k < 30 && names.some((m) => !apart(l, m)); k++) {
      ;[l.cx, l.cy] = add([l.cx, l.cy], mul(l.across, 3))
      ;[l.x, l.y] = [l.cx - l.box.w / 2, l.cy + (l.box.asc - l.box.desc) / 2]
    }
  }

  // The frame holds the triangle, every line, circle and label.
  const points: Vec[] = [...corners, ...extensions.flat(), ...lines.flatMap((l) => [l.from, l.to]), ...dots]
  for (const c of circles) points.push(add(c.at, [-c.r, -c.r]), add(c.at, [c.r, c.r]))
  for (const l of labels) points.push([l.cx - l.box.w / 2, l.y - l.box.asc], [l.cx + l.box.w / 2, l.y + l.box.desc])
  const minX = Math.min(...points.map((p) => p[0])) - PAD
  const minY = Math.min(...points.map((p) => p[1])) - PAD
  const maxX = Math.max(...points.map((p) => p[0])) + PAD
  const maxY = Math.max(...points.map((p) => p[1])) + PAD

  return {
    ...shape,
    frame: { x: r1(minX), y: r1(minY), w: r1(maxX - minX), h: r1(maxY - minY) },
    arcs,
    squares,
    ticks,
    arrows,
    lines,
    extensions,
    dots,
    labels,
    circles,
    center: O,
    lengths,
    ends: segEnds,
    segmentTicks: segTicks,
    points: pointsOn,
    rightAngles,
  }
}
