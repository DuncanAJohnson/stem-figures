// Lays out a congruent pair as plain pieces for PairFigure.svelte to draw:
// the two triangles, their angle arcs and right-angle squares, congruence
// ticks, parallel arrows, every label with the spot it sits at, and the "Not
// drawn accurately" note. Marks and labels are sized and placed the way the
// shapes' own layout does ($lib/shapes/layout.ts), so a pair looks like the
// Triangle Generator's triangles.
//
// Labels the teacher drags keep their offset by part: "sax" is the first
// triangle's side in pair S12 (a, b, c for S12, S23, S31 and p for the outer
// pieces), "aay" the second triangle's angle in pair A1, "va" the name at
// slot 0. A part both triangles share ends in x.

import { LABEL_SCALE } from '$shared/labelSize'
import { SHAPE_SIZES } from '$lib/shapes/layout.js'
import { labelPlacer } from '$lib/shapes/placeLabels.js'
import { sectorPath } from '$lib/labeling/marks.js'
import type { Pickable } from '$lib/labeling/pick.js'
import { roundTo } from '$lib/shapes/parts.js'
import { add, cross, dot, len, mul, perp, r1, reach, sub, unit, type Vec } from '$lib/shapes/vec.js'
import { layoutMath, type MathBox } from '$lib/shared/mathSvg.js'
import { measureOf, type LayoutId, type Pair, type PairGeometry, type PairId, type Part } from './pair.js'
import { ARROW_PAIRS, SLOTS, marksOf, type Measure, type PairRead, type Settings } from './settings.js'

const { BASE_FS, BASE_NAME_FS, PAD, ARC, ARC_GAP, SQUARE, TICK, TICK_GAP, ARROW, ARROW_W, ARROW_GAP } = SHAPE_SIZES
const FIT_W = 540 // two triangles side by side need more room across than one
const FIT_H = 320
const RIGHT = 1e-6
const RAD = Math.PI / 180

/** Whether segment pq crosses segment ab, other than at p. */
function crosses(p: Vec, q: Vec, a: Vec, b: Vec) {
  const d = sub(q, p)
  const e = sub(b, a)
  const den = cross(d, e)
  if (Math.abs(den) < 1e-12) return false
  const t = cross(sub(a, p), e) / den
  const u = cross(sub(a, p), d) / den
  return t > 1e-6 && t <= 1 && u >= -1e-9 && u <= 1 + 1e-9
}

export const NOTE = 'Not drawn accurately'

/** Each pair's letter in a label's part id. */
const LETTER: Record<PairId, string> = { S12: 'a', S23: 'b', S31: 'c', P: 'p', A1: 'a', A2: 'b', A3: 'c' }
/** The part id of a pair's part `k` (0 or 1), as dragged labels are kept. */
export const partId = (pair: Pair, k: number) => `${pair.kind === 'side' ? 's' : 'a'}${LETTER[pair.id]}${pair.parts.length === 1 || k === 0 ? 'x' : 'y'}`

/** The measure each pair stands for in the first triangle, when it's one of its three sides or angles. */
export const MEASURE_OF: Partial<Record<PairId, Measure>> = { A1: 'a1', A2: 'a2', A3: 'a3', S12: 's12', S23: 's23', S31: 's31' }

/**
 * The measure a part's popup edits: the first triangle's, for a part of either
 * triangle, since the second is an exact copy and matching parts are the same
 * setting. Null for overlapping triangles' outer pieces, worked out from two
 * sides, and for right triangles' 90° angle, which stays fixed.
 */
export const measureToEdit = (layout: LayoutId, pair: PairId): Measure | null =>
  layout === 'right' && pair === 'A3' ? null : (MEASURE_OF[pair] ?? null)

/** A congruent pair laid out for PairFigure.svelte to draw. */
export type PairLayout = ReturnType<typeof buildPairFigure>

/**
 * @param s    clean settings
 * @param read the settings read, with a pair (the last good one, while the measures make none)
 */
export function buildPairFigure(s: Settings, read: PairRead & { pair: PairGeometry }) {
  // A narrow pair can leave too little room between its sides for every label, so it's
  // drawn bigger (its labels the same size) until they all fit.
  let figure = layoutPair(s, read, 1, false)
  for (const grow of [1.3, 1.7, 2.2, MAX_GROW]) {
    if (!figure.squeezed) break
    figure = layoutPair(s, read, grow, grow === MAX_GROW)
  }
  const { squeezed: _, ...out } = figure
  return out
}

/** The most a pair is drawn bigger to fit its labels. */
const MAX_GROW = 3
/** An angle this thin (in degrees) whose label has no room inside it is labeled beside its corner rather than drawn bigger. */
const THIN = 40

/** The pair laid out `grow` times its usual size; `biggest` when it can't grow any more. */
function layoutPair(s: Settings, read: PairRead & { pair: PairGeometry }, grow: number, biggest: boolean) {
  const { pair, sized } = read
  const FS = BASE_FS * LABEL_SCALE[s.labelSize]
  const NAME_FS = BASE_NAME_FS * LABEL_SCALE[s.labelSize]
  const names = SLOTS.map((i) => s[`name${i}` as const].trim()) // a blank name shows no letter
  const marks = marksOf(s, read.shape)
  const slots = [...new Set(pair.tris.flat())]

  // Flipped and turned, then in SVG's y-down coordinates, scaled to fit.
  const turn = s.rotate * RAD
  const turned = ([x, y]: Vec): Vec => {
    if (s.flip) x = -x
    return [x * Math.cos(turn) - y * Math.sin(turn), -(x * Math.sin(turn) + y * Math.cos(turn))]
  }
  const raw: Vec[] = pair.points.map((p) => (p ? turned(p) : [0, 0]))
  const xs = slots.map((i) => raw[i][0])
  const ys = slots.map((i) => raw[i][1])
  const scale = grow * Math.min(FIT_W / (Math.max(...xs) - Math.min(...xs) || 1), FIT_H / (Math.max(...ys) - Math.min(...ys) || 1))
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)]
  const pts: Vec[] = raw.map(([x, y]) => [(x - x0) * scale, (y - y0) * scale])
  const middles = pair.tris.map((t) => mul(t.reduce<Vec>((m, i) => add(m, pts[i]), [0, 0]), 1 / 3))

  // Every drawn side, for the rays at each point.
  const segments = pair.tris.flatMap((t) => t.map((i, k) => [i, t[(k + 1) % 3]] as [number, number]))
  /** The directions out of a point along the drawn sides, with how far each runs to the next point. */
  function raysAt(p: number) {
    const out: { dir: Vec; reach: number }[] = []
    const addRay = (to: Vec) => {
      const v = sub(to, pts[p])
      const dir = unit(v)
      const ray = out.find((r) => len(sub(r.dir, dir)) < 1e-6)
      if (ray) ray.reach = Math.min(ray.reach, len(v))
      else out.push({ dir, reach: len(v) })
    }
    for (const [a, b] of segments) {
      if (a === p || b === p) addRay(pts[a === p ? b : a])
      else {
        // A side running through the point, like a long side of overlapping triangles.
        const [pa, pb] = [pts[a], pts[b]]
        const d = sub(pb, pa)
        const t = dot(sub(pts[p], pa), d) / dot(d, d)
        if (t > 1e-6 && t < 1 - 1e-6 && Math.abs(cross(unit(d), sub(pts[p], pa))) < 1e-6) {
          addRay(pa)
          addRay(pb)
        }
      }
    }
    // Other points on a ray end it sooner.
    for (const q of slots) {
      if (q === p) continue
      const v = sub(pts[q], pts[p])
      const ray = out.find((r) => len(sub(r.dir, unit(v))) < 1e-6)
      if (ray) ray.reach = Math.min(ray.reach, len(v))
    }
    return out
  }

  const { labels, overlaps, place } = labelPlacer(s.moved)
  /** Whether a label found no clear spot. */
  let squeezed = false
  /** Whether a label's box centered at `c` would sit on a drawn side, or come within `pad` of one. */
  const onSide = (box: MathBox, c: Vec, pad = 1) =>
    segments.some(([i, j]) => {
      const [a, b] = [pts[i], pts[j]]
      const [hw, hh] = [box.w / 2 + pad, (box.asc + box.desc) / 2 + pad]
      if (Math.max(a[0], b[0]) < c[0] - hw || Math.min(a[0], b[0]) > c[0] + hw) return false
      if (Math.max(a[1], b[1]) < c[1] - hh || Math.min(a[1], b[1]) > c[1] + hh) return false
      const n = perp(unit(sub(b, a)))
      return Math.abs(dot(n, sub(c, a))) < hw * Math.abs(n[0]) + hh * Math.abs(n[1])
    })
  /**
   * Where an angle's label goes: on the angle's middle line just clear of its
   * arc, or when that spot is on another label or a side (two angles facing
   * each other across a narrow gap, like overlapping triangles' ∠D and ∠E),
   * the nearest spot inside the angle that's clear, turned toward either side
   * or further out. A thin angle with no room inside, like ∠B when overlapping triangles share
   * a wide angle and a side crosses ∠B's opening, is labeled just outside it, beside its
   * corner; so is any angle still without room once the pair is drawn as big as it goes.
   */
  function angleSpot(box: MathBox, v: Vec, u1: Vec, u2: Vec, size: number, outer: number, tris: number[][]): Vec {
    const spotAlong = (dir: Vec, extra: number) => {
      const [s1, s2] = [u1, u2].map((u) => Math.abs(cross(dir, u)))
      const d = Math.max(outer + 5 + reach(box, dir), (reach(box, perp(u1)) + 3) / s1, (reach(box, perp(u2)) + 3) / s2)
      return add(v, mul(dir, d + extra))
    }
    const first = spotAlong(unit(add(u1, u2)), 0)
    const clear = (c: Vec) => !overlaps(box, c) && !onSide(box, c)
    // In sight of the corner, with no side between them.
    const inSight = (c: Vec) => !segments.some(([i, j]) => crosses(v, c, pts[i], pts[j]))
    // Inside the angle's own triangle (both, for a shared angle).
    const inside = (c: Vec) =>
      tris.every((t) =>
        t.every((i, n) => {
          const [a, b, o] = [pts[i], pts[t[(n + 1) % 3]], pts[t[(n + 2) % 3]]]
          let nrm = unit(perp(sub(b, a)))
          if (dot(nrm, sub(o, a)) < 0) nrm = mul(nrm, -1)
          return dot(nrm, sub(c, a)) > reach(box, nrm) + 2
        }),
      )
    // Clearly nearer its own corner than any other with an angle label, so it can't be read as that angle's.
    const own = (c: Vec) => [...labeledAt].every((q) => pts[q] === v || len(sub(c, v)) < 0.9 * len(sub(c, pts[q])))
    if (clear(first) && inSight(first) && own(first)) return first
    // Moved, it keeps a little further from other labels, so it reads as a label of its own.
    const roomy = { ...box, w: box.w + 8, asc: box.asc + 3, desc: box.desc + 3 }
    const tries: Vec[] = []
    for (let t = 0.1; t < 0.95; t += 0.05) for (let k = 0; k < 30; k++) tries.push(spotAlong(unit(add(mul(u1, 1 - t), mul(u2, t))), k * 3))
    tries.sort((a, b) => len(sub(a, v)) - len(sub(b, v)))
    const found = tries.find((c) => !overlaps(roomy, c) && !onSide(box, c) && inSight(c) && own(c)) ?? tries.find((c) => clear(c) && inside(c) && own(c))
    if (found) return found
    // No room inside a thin angle (drawing it bigger would take a lot), or none at all: just
    // outside the angle, beside its corner, clear of every line and label.
    const beside = size < THIN || biggest ? besideCorner(box, v, u1, u2, own) : undefined
    if (beside) return beside
    // Drawn bigger, it'll find room (see buildPairFigure); as big as it goes, anywhere clear will do.
    squeezed = true
    return tries.find((c) => !overlaps(box, c) && inside(c)) ?? tries.find((c) => !overlaps(box, c)) ?? first
  }
  /**
   * A spot just outside the angle between `u1` and `u2` at corner `v`, clear of every side and
   * label and in sight of the corner: near the corner and hugging one of the angle's arms, so it
   * reads as that angle's and leaves the corner's name its room.
   */
  function besideCorner(box: MathBox, v: Vec, u1: Vec, u2: Vec, own: (c: Vec) => boolean): Vec | undefined {
    const [a1, a2] = [u1, u2].map((u) => Math.atan2(u[1], u[0]))
    const inner = (a2 - a1 + 2 * Math.PI) % (2 * Math.PI) // from u1 to u2, one way round
    // The way round outside the angle, from one arm to the other.
    const [from, span] = inner <= Math.PI ? [a2, 2 * Math.PI - inner] : [a1, inner]
    const tries: { at: Vec; score: number }[] = []
    for (let f = 0.02; f < 0.99; f += 0.02) {
      const turn = from + span * f
      const dir: Vec = [Math.cos(turn), Math.sin(turn)]
      const off = span * Math.min(f, 1 - f) // how far round from the nearer arm
      for (let k = 0; k < 20; k++) {
        const at = add(v, mul(dir, 5 + reach(box, dir) + k * 3))
        tries.push({ at, score: len(sub(at, v)) + 30 * off })
      }
    }
    tries.sort((a, b) => a.score - b.score)
    const onSideLabel = (c: Vec) => sideLabels.some((l) => Math.abs(l.at[0] - c[0]) < (l.box!.w + box.w) / 2 + 3 && Math.abs(l.at[1] - c[1]) < (l.box!.asc + l.box!.desc + box.asc + box.desc) / 2 + 2)
    return tries.find(({ at }) => !overlaps(box, at) && !onSideLabel(at) && !onSide(box, at, 3) && !segments.some(([i, j]) => crosses(v, at, pts[i], pts[j])) && own(at))?.at
  }
  const rounded = (v: number) => roundTo(v, s.round)
  const unitText = s.unit.trim() ? ` ${s.unit.trim()}` : ''
  /** What's written at a part, as math, or null for nothing. */
  function content(p: Pair, k: number, part: Part) {
    const t = (k + 1) as 1 | 2
    const measure = MEASURE_OF[p.id]
    const typed = measure ? s[measure].trim() : ''
    let mode = s[`${p.id}Label${t}`]
    if (mode === 'auto') mode = typed ? 'measure' : 'none'
    if (mode === 'text') return layoutMath(s[`${p.id}Text${t}`], FS)
    if (mode !== 'measure') return null
    if (part.kind === 'angle') return layoutMath(typed || rounded(measureOf(pair.points, part)), FS, { suffix: '°' })
    if (!sized) return null
    return layoutMath(typed || rounded(measureOf(pair.points, part)), FS, { suffix: unitText })
  }

  /** A side's middle, its direction, which way is out from its triangle, and its label with where it goes, just outside, clear of any ticks or arrows. */
  function sideSpot(p: Pair, k: number, part: Part & { kind: 'side' }) {
    const [a, b] = part.ends.map((e) => pts[e])
    const mid = mul(add(a, b), 0.5)
    const t = unit(sub(b, a))
    let nrm = perp(t)
    if (part.tri === null) {
      if (nrm[1] > 0) nrm = mul(nrm, -1) // a shared side's label goes above it
    } else if (dot(nrm, sub(middles[part.tri], mid)) > 0) nrm = mul(nrm, -1)
    const marked = s.marks && (marks[p.id] || (p.parallel && ARROW_PAIRS.includes(p.id as never) && s[`${p.id as 'S12'}Arrows`]))
    const box = content(p, k, part)
    return { mid, t, nrm, box, at: box ? add(mid, mul(nrm, (marked ? TICK + 6 : 6) + reach(box, nrm))) : mid }
  }
  /** Where the side labels will go, so an angle's label moved beside its corner leaves them room. */
  const sideLabels = pair.pairs.flatMap((p) =>
    p.kind === 'side' ? p.parts.flatMap((part, k) => (part.kind === 'side' && content(p, k, part) ? [sideSpot(p, k, part)] : [])) : [],
  )

  // What the teacher can click on the figure (see PickLayer.svelte): every side and angle by its
  // part id, and every point by its slot ("v0").
  const pickSegments: Pickable['segments'] = []
  const pickAngles: Pickable['angles'] = []
  /** The points with an angle label. */
  const labeledAt = new Set(pair.pairs.flatMap((p) => p.parts.flatMap((part, k) => (part.kind === 'angle' && content(p, k, part) ? [part.at] : []))))

  // Angles: an arc (or congruence arcs) when labeled or marked, a square at a right angle.
  const arcs: string[] = []
  const squares: [Vec, Vec, Vec][] = []
  /** The angles with an arc, square or label, by point, as their two rays: a vertex name stays out of them. */
  const taken: Record<number, [Vec, Vec][]> = {}
  for (const p of pair.pairs.filter((q) => q.kind === 'angle')) {
    p.parts.forEach((part, k) => {
      if (part.kind !== 'angle') return
      const v = part.at
      const rays = raysAt(v)
      const [u1, u2] = part.rays.map((r) => unit(sub(pts[r], pts[v])))
      const room = 0.4 * Math.min(...[u1, u2].map((u) => rays.find((r) => len(sub(r.dir, u)) < 1e-6)?.reach ?? Infinity))
      const box = content(p, k, part)
      const count = s.marks ? marks[p.id] : 0
      const size = measureOf(pair.points, part)
      const mid = unit(add(u1, u2))
      const half = Math.sin((size * RAD) / 2)
      /** How far out a label goes: clear of an arc reaching `outer`, and between the angle's two sides. */
      const distance = (b: MathBox, outer: number) => Math.max(outer + 5 + reach(b, mid), ...[u1, u2].map((u) => (reach(b, perp(u)) + 3) / half))
      const wedge = Math.max(14, Math.min(36, room))
      const ghostBox = layoutMath(rounded(size), FS, { suffix: '°' })!
      pickAngles.push({
        key: partId(p, k),
        wedge: cross(u1, u2) > 0 ? sectorPath(pts[v], u1, u2, wedge, true, false) : sectorPath(pts[v], u2, u1, wedge, true, false),
        anchor: add(pts[v], mul(mid, wedge * 0.7)),
        measure: size,
        ghost: { at: add(pts[v], mul(mid, distance(ghostBox, Math.min(ARC, room)))), text: `${rounded(size)}°` },
      })
      let outer = 0
      if (s.marks && s.square && Math.abs(size - 90) < RIGHT) {
        const q = Math.min(SQUARE, room)
        squares.push([add(pts[v], mul(u1, q)), add(pts[v], add(mul(u1, q), mul(u2, q))), add(pts[v], mul(u2, q))])
        outer = q * Math.SQRT2
      } else if (box || count) {
        const r0 = Math.min(ARC, room)
        const sweep = cross(u1, u2) > 0 ? 1 : 0
        for (let i = 0; i < Math.max(1, count); i++) {
          const r = r0 + i * ARC_GAP
          const [a, b] = [add(pts[v], mul(u1, r)), add(pts[v], mul(u2, r))]
          arcs.push(`M${r1(a[0])},${r1(a[1])} A${r1(r)},${r1(r)} 0 0 ${sweep} ${r1(b[0])},${r1(b[1])}`)
        }
        outer = r0 + (Math.max(1, count) - 1) * ARC_GAP
      } else return
      ;(taken[v] ??= []).push([u1, u2])
      if (!box) return
      // Far enough in to clear the arc, and to fit between the angle's two sides.
      place(partId(p, k), box, angleSpot(box, pts[v], u1, u2, size, outer, part.tri === null ? pair.tris : [pair.tris[part.tri]]), mid, perp(mid))
    })
  }

  // Sides: congruence ticks and parallel arrows across the middle, the label just outside its triangle.
  const ticks: [Vec, Vec][] = []
  const arrows: [Vec, Vec, Vec][] = []
  for (const p of pair.pairs.filter((q) => q.kind === 'side')) {
    const count = s.marks ? marks[p.id] : 0
    const arrowCount = s.marks && p.parallel && ARROW_PAIRS.includes(p.id as never) ? s[`${p.id as 'S12'}Arrows`] : 0
    p.parts.forEach((part, k) => {
      if (part.kind !== 'side') return
      const [a, b] = part.ends.map((e) => pts[e])
      pickSegments.push({ id: partId(p, k), kind: 'side', from: a, to: b, name: `Side ${part.ends.map((e) => names[e] || 'ABCDEF'[e]).join('')}` })
      const { mid, t, nrm, box, at } = sideSpot(p, k, part)
      // Every arrow points rightward on the page (or down, on an upright side), so arrows on
      // parallel sides point the same way; ticks sit before them, so both sides read alike.
      const way = t[0] > 1e-9 || (Math.abs(t[0]) <= 1e-9 && t[1] > 0) ? t : mul(t, -1)
      const both = count && arrowCount
      const tickMid = both ? add(mid, mul(way, -(count * TICK_GAP) / 2 - 4)) : mid
      const arrowMid = both ? add(mid, mul(way, (arrowCount * ARROW_GAP) / 2 + 4)) : mid
      for (let i = 0; i < count; i++) {
        const c = add(tickMid, mul(t, (i - (count - 1) / 2) * TICK_GAP))
        ticks.push([add(c, mul(nrm, TICK)), add(c, mul(nrm, -TICK))])
      }
      for (let i = 0; i < arrowCount; i++) {
        const c = add(arrowMid, mul(way, (i - (arrowCount - 1) / 2) * ARROW_GAP))
        const tip = add(c, mul(way, ARROW))
        const back = add(c, mul(way, -ARROW))
        arrows.push([add(back, mul(nrm, ARROW_W)), tip, add(back, mul(nrm, -ARROW_W))])
      }
      if (!box) return
      // Slid along the side to clear the labels already placed, or failing that a little further out.
      const slide = 0.3 * len(sub(b, a))
      const spots = [0, 4, 8, 12, 16, 20, 24, 28].flatMap((out) => {
        const c = add(at, mul(nrm, out))
        return [c, ...Array.from({ length: Math.floor(slide / 8) }, (_, j) => [add(c, mul(t, (j + 1) * 8)), add(c, mul(t, -(j + 1) * 8))]).flat()]
      })
      place(partId(p, k), box, spots.find((c) => !overlaps(box, c) && !onSide(box, c)) ?? spots.find((c) => !overlaps(box, c)) ?? at, t, nrm)
    })
  }

  // Vertex names: in the widest gap between the sides at each point, keeping
  // out of angles with an arc or a label when there's room elsewhere.
  for (const v of slots) {
    const name = names[v]
    const box: MathBox | null = name ? layoutMath(name, NAME_FS, { upright: false }) : null
    if (!box) continue
    const angleOf = (u: Vec) => Math.atan2(u[1], u[0])
    const dirs = raysAt(v).map((r) => r.dir).sort((u, w) => angleOf(u) - angleOf(w))
    const gaps = dirs.map((u, i) => {
      const w = dirs[(i + 1) % dirs.length]
      const gap = (angleOf(w) - angleOf(u) + 2 * Math.PI) % (2 * Math.PI) || 2 * Math.PI
      const at = angleOf(u) + gap / 2
      const middle: Vec = [Math.cos(at), Math.sin(at)]
      const near = (a: Vec, b: Vec) => len(sub(a, b)) < 1e-6
      const busy = (taken[v] ?? []).some(([a, b]) => (near(a, u) && near(b, w)) || (near(a, w) && near(b, u)))
      const toward = (f: number): Vec => [Math.cos(angleOf(u) + gap * f), Math.sin(angleOf(u) + gap * f)]
      return { gap, middle, busy, toward }
    })
    // The middle of the widest free gap first, then the others, then off the middle of a wide gap,
    // each a little further out if a label is in the way.
    const ranked = [...gaps].sort((a, b) => Number(a.busy) - Number(b.busy) || (Math.abs(b.gap - a.gap) > 1e-9 ? b.gap - a.gap : 0))
    const spots = [0, 4, 8].flatMap((extra) =>
      [0.5, 0.3, 0.7].flatMap((f) =>
        ranked
          .filter((g) => f === 0.5 || g.gap >= Math.PI / 2)
          .map((g) => {
            const out = f === 0.5 ? g.middle : g.toward(f)
            return { out, at: add(pts[v], mul(out, 7 + extra + reach(box, out))) }
          }),
      ),
    )
    // Anywhere else around the point, nearest first, when those are all taken.
    for (let extra = 0; extra <= 24; extra += 4)
      for (const g of ranked)
        for (let f = 0.1; f < 0.95; f += 0.1) {
          const out = g.toward(f)
          spots.push({ out, at: add(pts[v], mul(out, 7 + extra + reach(box, out))) })
        }
    const spot = spots.find((sp) => !overlaps(box, sp.at) && !onSide(box, sp.at)) ?? spots.find((sp) => !overlaps(box, sp.at))
    if (!spot) squeezed = true // drawn bigger, it'll find room (see buildPairFigure)
    const { out, at } = spot ?? spots[0]
    place(`v${'abcdef'[v]}`, box, at, out, perp(out))
  }

  // The frame holds both triangles and every label, with the note under them.
  const points: Vec[] = slots.map((i) => pts[i])
  for (const l of labels) points.push([l.cx - l.box.w / 2, l.y - l.box.asc], [l.cx + l.box.w / 2, l.y + l.box.desc])
  let minX = Math.min(...points.map((p) => p[0])) - PAD
  const minY = Math.min(...points.map((p) => p[1])) - PAD
  const maxX = Math.max(...points.map((p) => p[0])) + PAD
  let maxY = Math.max(...points.map((p) => p[1])) + PAD
  let note: { x: number; y: number; size: number; text: string } | null = null
  if (s.note) {
    const size = FS * 0.8
    const width = NOTE.length * size * 0.44 // Times, roughly
    note = { x: r1(maxX - PAD), y: r1(maxY + size * 0.4), size: r1(size), text: NOTE }
    minX = Math.min(minX, maxX - PAD - width - PAD)
    maxY += size * 1.1
  }

  return {
    frame: { x: r1(minX), y: r1(minY), w: r1(maxX - minX), h: r1(maxY - minY) },
    triangles: pair.tris.map((t) => t.map((i) => pts[i])),
    arcs,
    squares,
    ticks,
    arrows,
    labels,
    note,
    /** What the teacher can click on, for PickLayer.svelte. */
    pick: {
      segments: pickSegments,
      angles: pickAngles,
      spots: slots.map((i) => ({ key: `v${i}`, at: pts[i], line: null, name: `Point ${names[i] || 'ABCDEF'[i]}` })),
      // An angle's label is named as PickLayer names it, so its ghost measure isn't written over it.
      labels: labels.map((l) => ({ part: l.part.startsWith('a') ? `angle:${l.part}` : l.part })),
    },
    /** Whether any label sits on another, for tests. */
    crowded: labels.some((l, i) => labels.slice(0, i).some((m) => Math.abs(l.cx - m.cx) < (l.box.w + m.box.w) / 2 && Math.abs(l.cy - m.cy) < (l.box.asc + l.box.desc + m.box.asc + m.box.desc) / 2)),
    /** The figure's units per unit of length. */
    scale,
    squeezed,
  }
}
