// Where the two triangles of a congruent pair go, for each layout, and which
// of their parts match. The first triangle is drawn from its solved measures;
// the second is always an exact copy of it, moved by a slide, flip or turn, so
// matching sides are equal and matching angles are the same size.
//
// Points are kept in slots 0 to 5, named A to F unless the teacher renames
// them, and each layout uses its own: a separate pair uses all six (△ABC and
// △DEF), a kite four (△ABC and △ADC share A and C). Each triangle lists its
// slots in matching order, so the first corner of one matches the first of
// the other, and so on: its roles. The sides and angles in matching roles make
// the pairs (S12 is the side between roles 1 and 2 in each triangle, A1 the
// angle at role 1), and a pair can be one part both triangles share, like a
// kite's diagonal (the reflexive property) or a shared angle.
//
// Coordinates here have y up, in the triangle's own units of length.

import { add, cross, dot, len, mul, sub, unit, type Vec } from '$lib/shapes/vec.js'

export const LAYOUTS = ['separate', 'shared', 'vertical', 'parallel', 'parallelogram', 'overlap', 'right'] as const
export type LayoutId = (typeof LAYOUTS)[number]

export const LAYOUT_NAMES: Record<LayoutId, string> = {
  separate: 'Separate triangles',
  shared: 'Sharing a side',
  vertical: 'Vertical angles (bowtie)',
  parallel: 'Parallel segments (Z shape)',
  parallelogram: 'Parallelogram and a diagonal',
  overlap: 'Overlapping, sharing an angle',
  right: 'Right triangles, for HL',
}

/** What each layout looks like, for the settings panel. */
export const LAYOUT_NOTES: Record<LayoutId, string> = {
  separate: 'Two triangles side by side, the second a slid, flipped or turned copy of the first.',
  shared: 'A kite: two triangles on either side of a side they share.',
  vertical: 'Two triangles meeting at a point where two segments cross.',
  parallel: 'Two triangles between parallel segments, joined where the segments between them cross.',
  parallelogram: 'A parallelogram cut into two triangles by a diagonal.',
  overlap: 'Two triangles with the same corner, each lying across the other.',
  right: 'Two right triangles side by side, the second turned.',
}

/** The pairs of matching parts: three sides and three angles, and for overlapping triangles the outer pieces of the long sides. */
export const SIDE_PAIRS = ['S12', 'S23', 'S31'] as const
export const ANGLE_PAIRS = ['A1', 'A2', 'A3'] as const
export const PAIRS = [...SIDE_PAIRS, 'P', ...ANGLE_PAIRS] as const
export type SidePairId = (typeof SIDE_PAIRS)[number] | 'P'
export type AnglePairId = (typeof ANGLE_PAIRS)[number]
export type PairId = (typeof PAIRS)[number]

/** The roles at each end of a side, and the role of each angle (0, 1 or 2). */
export const SIDE_ROLES: Record<(typeof SIDE_PAIRS)[number], [number, number]> = { S12: [0, 1], S23: [1, 2], S31: [2, 0] }
export const ANGLE_ROLE: Record<AnglePairId, number> = { A1: 0, A2: 1, A3: 2 }

/** A side or a piece of one, between two points; `tri` is the triangle it belongs to (0 or 1), or null when both share it. */
export type SidePart = { kind: 'side'; ends: [number, number]; tri: 0 | 1 | null }
/** An angle at a point, between the rays to two others; `tri` as for a side. */
export type AnglePart = { kind: 'angle'; at: number; rays: [number, number]; tri: 0 | 1 | null }
export type Part = SidePart | AnglePart

/**
 * One pair of matching parts. `parts` has one part when both triangles share
 * it. `parallel` says the two sides are parallel and on different lines, so
 * parallel arrows can go on them.
 */
export type Pair = { id: PairId; kind: 'side' | 'angle'; parts: Part[]; parallel: boolean }

/** The first triangle, solved: its angles (degrees) and sides by role. */
export type Shape = { angles: [number, number, number]; sides: { S12: number; S23: number; S31: number } }

/** How the second triangle of a separate pair is copied from the first. */
export type Copy = { flip: boolean; turn: number }

export type PairGeometry = {
  layout: LayoutId
  /** Each slot's point, or null for a slot the layout doesn't use. */
  points: (Vec | null)[]
  /** Each triangle's slots, in matching order. */
  tris: [number[], number[]]
  pairs: Pair[]
  /** The pairs that come free from the figure: a shared side or angle, vertical angles, alternate interior angles. */
  free: PairId[]
}

/** The parts each layout gives for free (see PairGeometry). */
export const FREE: Record<LayoutId, PairId[]> = {
  separate: [],
  right: [],
  shared: ['S31'],
  vertical: ['A3'],
  parallel: ['A1', 'A2', 'A3'],
  parallelogram: ['S23', 'A2', 'A3'],
  overlap: ['A1'],
}

/** How each layout's free parts read, after "Also mark". */
export const FREE_NAMES: Record<LayoutId, string> = {
  separate: '',
  right: '',
  shared: 'the shared side',
  vertical: 'the vertical angles',
  parallel: 'the alternate interior angles and the vertical angles',
  parallelogram: 'the shared diagonal and the alternate interior angles',
  overlap: 'the shared angle',
}

/** Each layout's triangles, as slots in matching order. */
export const TRIANGLES: Record<LayoutId, [number[], number[]]> = {
  separate: [[0, 1, 2], [3, 4, 5]],
  right: [[0, 1, 2], [3, 4, 5]],
  shared: [[0, 1, 2], [0, 3, 2]], // △ABC ≅ △ADC
  vertical: [[0, 1, 2], [4, 3, 2]], // △ABC ≅ △EDC, crossing at C
  parallel: [[0, 1, 2], [3, 4, 2]], // △ABC ≅ △DEC, AB ∥ DE
  parallelogram: [[0, 1, 3], [2, 3, 1]], // △ABD ≅ △CDB in ABCD
  overlap: [[0, 1, 3], [0, 2, 4]], // △ABD ≅ △ACE, D on AC and E on AB
}

const RAD = Math.PI / 180
const rotate = ([x, y]: Vec, deg: number): Vec => {
  const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)]
  return [x * c - y * s, x * s + y * c]
}
const centroid = (pts: Vec[]): Vec => mul(pts.reduce((m, p) => add(m, p), [0, 0] as Vec), 1 / pts.length)

/**
 * The first triangle with the corner at role i at the origin, the corner at
 * role j along the positive x-axis, and the third above it (or below).
 */
function align(pts: Vec[], i: number, j: number, up = true): Vec[] {
  const turn = -Math.atan2(pts[j][1] - pts[i][1], pts[j][0] - pts[i][0]) / RAD
  const out = pts.map((p) => rotate(sub(p, pts[i]), turn))
  const k = 3 - i - j
  return (out[k][1] > 0) === up ? out : out.map(([x, y]) => [x, -y] as Vec)
}

/**
 * The first triangle with the corner at role i at the origin, the middle of
 * its angle there pointing along `dir`, and the corner at role j on the side
 * `side` says (+1: counterclockwise from dir, −1: clockwise).
 */
function aim(pts: Vec[], i: number, j: number, dir: Vec, side: 1 | -1): Vec[] {
  const k = 3 - i - j
  const middle = add(unit(sub(pts[j], pts[i])), unit(sub(pts[k], pts[i])))
  const turn = (Math.atan2(dir[1], dir[0]) - Math.atan2(middle[1], middle[0])) / RAD
  const out = pts.map((p) => rotate(sub(p, pts[i]), turn))
  if (Math.sign(cross(dir, out[j])) === side) return out
  // Mirror across the line along dir.
  const d = unit(dir)
  return out.map((p) => sub(mul(d, 2 * dot(p, d)), p))
}

const bounds = (pts: Vec[]) => {
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}

/** The second triangle of a separate pair: the first, flipped left to right and then turned about its middle, set beside it. */
function besides(first: Vec[], copy: Copy): Vec[] {
  const g = centroid(first)
  let second = first.map((p) => {
    const q = sub(p, g)
    return rotate(copy.flip ? [-q[0], q[1]] : q, copy.turn)
  })
  const a = bounds(first)
  const b = bounds(second)
  const gap = 0.4 * Math.max(a.x1 - a.x0, a.y1 - a.y0)
  const shift: Vec = [a.x1 + gap - b.x0, (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2]
  second = second.map((p) => add(p, shift))
  return second
}

/** Where the points go, by slot. */
function place(layout: LayoutId, shape: Shape, copy: Copy): (Vec | null)[] {
  const { angles, sides } = shape
  // Role 1 at the origin, role 2 along the x-axis, role 3 above.
  const base: Vec[] = [[0, 0], [sides.S12, 0], mul([Math.cos(angles[0] * RAD), Math.sin(angles[0] * RAD)], sides.S31)]
  switch (layout) {
    case 'separate': {
      return [...base, ...besides(base, copy)]
    }
    case 'right': {
      // The leg CA along the bottom, so the right angle at C sits square.
      const first = align(base, 2, 0)
      return [...first, ...besides(first, copy)]
    }
    case 'shared': {
      // The shared side AC across the middle, B above it and D its mirror image below.
      const [a, b, c] = align(base, 0, 2)
      return [a, b, c, [b[0], -b[1]], null, null]
    }
    case 'vertical': {
      // C in the middle, the first triangle opening to the left, the second its half-turn about C.
      const [a, b, c] = aim(base, 2, 0, [-1, 0], -1)
      return [a, b, c, mul(b, -1), mul(a, -1), null]
    }
    case 'parallel': {
      // AB along the top, C below it, and DE the half-turn of AB about C.
      const [a, b, c] = align(base, 0, 1, false)
      return [a, b, c, sub(mul(c, 2), a), sub(mul(c, 2), b), null]
    }
    case 'parallelogram': {
      // △ABD with AB along the bottom; C completes the parallelogram ABCD.
      const [a, b, d] = align(base, 0, 1)
      return [a, b, sub(add(b, d), a), d, null, null]
    }
    case 'overlap': {
      // A at the top with its angle opening downward, B down to the left and D down to the right;
      // C on ray AD as far as B, and E on ray AB as far as D.
      const [a, b, d] = aim(base, 0, 1, [0, -1], -1)
      return [a, b, mul(unit(d), sides.S12), d, mul(unit(b), sides.S31), null]
    }
  }
}

const sameSide = (p: SidePart, q: SidePart) => (p.ends[0] === q.ends[0] && p.ends[1] === q.ends[1]) || (p.ends[0] === q.ends[1] && p.ends[1] === q.ends[0])

/** The directions of an angle's two rays. */
const raysOf = (points: (Vec | null)[], a: AnglePart) => a.rays.map((r) => unit(sub(points[r]!, points[a.at]!)))

function sameAngle(points: (Vec | null)[], p: AnglePart, q: AnglePart) {
  if (p.at !== q.at) return false
  const [u1, u2] = raysOf(points, p)
  const [w1, w2] = raysOf(points, q)
  const near = (u: Vec, w: Vec) => len(sub(u, w)) < 1e-9
  return (near(u1, w1) && near(u2, w2)) || (near(u1, w2) && near(u2, w1))
}

/** Is the problem with these measures in this layout, as a message (names by slot), or null? */
export function layoutProblem(layout: LayoutId, shape: Shape, names: string[]): string | null {
  if (layout === 'overlap' && !(shape.sides.S12 > shape.sides.S31 * (1 + 1e-9))) {
    return `For overlapping triangles, ${names[0]}${names[1]} has to be longer than ${names[0]}${names[3]}, so ${names[3]} lands between ${names[0]} and ${names[2]}.`
  }
  if (layout === 'right' && Math.abs(shape.angles[2] - 90) > 1e-6) return `∠${names[2]} has to be 90° for right triangles.`
  return null
}

/** The two triangles and their matching parts, for a layout and the first triangle's solved shape. */
export function buildPair(layout: LayoutId, shape: Shape, copy: Copy = { flip: false, turn: 0 }): PairGeometry {
  const points = place(layout, shape, copy)
  const tris = TRIANGLES[layout]
  const pairs: Pair[] = []

  const sidePair = (id: SidePairId, first: SidePart, second: SidePart) => {
    if (sameSide(first, second)) return pairs.push({ id, kind: 'side', parts: [{ ...first, tri: null }], parallel: false })
    const [p1, q1] = first.ends.map((e) => points[e]!)
    const [p2, q2] = second.ends.map((e) => points[e]!)
    const d = unit(sub(q1, p1))
    const scale = Math.max(len(sub(q1, p1)), len(sub(q2, p2)))
    // Parallel, and not along the same line.
    const parallel = Math.abs(cross(d, unit(sub(q2, p2)))) < 1e-9 && Math.abs(cross(d, sub(p2, p1))) > 1e-6 * scale
    pairs.push({ id, kind: 'side', parts: [first, second], parallel })
  }
  for (const id of SIDE_PAIRS) {
    const [i, j] = SIDE_ROLES[id]
    // Overlapping triangles' long sides run through a point of the other triangle, so
    // a mark at their middle would be unclear; the outer pieces are marked instead (P).
    if (layout === 'overlap' && id === 'S12') {
      sidePair('P', { kind: 'side', ends: [4, 1], tri: 0 }, { kind: 'side', ends: [3, 2], tri: 1 })
      continue
    }
    sidePair(id, { kind: 'side', ends: [tris[0][i], tris[0][j]], tri: 0 }, { kind: 'side', ends: [tris[1][i], tris[1][j]], tri: 1 })
  }
  for (const id of ANGLE_PAIRS) {
    const i = ANGLE_ROLE[id]
    const angle = (t: 0 | 1): AnglePart => ({ kind: 'angle', at: tris[t][i], rays: [tris[t][(i + 1) % 3], tris[t][(i + 2) % 3]], tri: t })
    const [first, second] = [angle(0), angle(1)]
    pairs.push({ id, kind: 'angle', parts: sameAngle(points, first, second) ? [{ ...first, tri: null }] : [first, second], parallel: false })
  }
  return { layout, points, tris, pairs, free: FREE[layout] }
}

/** A part's measure: a side's length or an angle's size in degrees. */
export function measureOf(points: (Vec | null)[], part: Part): number {
  if (part.kind === 'side') return len(sub(points[part.ends[1]]!, points[part.ends[0]]!))
  const [u, w] = raysOf(points, part)
  return Math.acos(Math.max(-1, Math.min(1, dot(u, w)))) / RAD
}

/** The slots each layout uses. */
export const slotsOf = (layout: LayoutId) => [...new Set(TRIANGLES[layout].flat())].sort()
