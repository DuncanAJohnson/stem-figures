// Lays out a box of unit cubes for UnitCubes.svelte to draw: each cube face
// that can be seen, as a filled four-sided shape in back-to-front order; the
// box's edges (the three round the back dashed); and the edge labels.
//
// The view is the Prism Generator's: x to the right (the length), y up (the
// height) and z back (the width), drawn with the front face square-on and the
// depth running back up to the right at 45°, at half length. From there the
// front, top and right faces of a cube can be seen. Cubes are painted from
// the back row forward, bottom to top and left to right, each over the ones
// before it, so a nearer cube always covers a farther one. A face against
// another cube is left out. Like the 3D shapes, the box is scaled to fit the
// same space whatever its size; the frame then grows to hold the labels.

import { LABEL_SCALE } from '$shared/labelSize'
import { layoutMath, type MathBox } from '$lib/shared/mathSvg.js'
import { labelPlacer } from '$lib/shapes/placeLabels.js'
import { add, dot, len, mul, perp, r1, reach, sub, unit, type Vec } from '$lib/shapes/vec.js'
import { blankEdges, layersOf, type Edge, type Settings } from './settings.js'

export type { Vec } from '$lib/shapes/vec.js'

const BASE_FS = 20 // label font size at medium labels, as on the 3D shapes
const FIT_W = 420
const FIT_H = 300
const PAD = 12
const DEPTH = 0.5 * Math.SQRT1_2 // a step back moves this far right and this far up

/** A cube's place in the box: [along the length, up the height, back along the width], each from 0. */
export type Cell = [number, number, number]
type P3 = [number, number, number]

/** Face colors, solid so a face hides whatever is behind it on any background. */
export const PLAIN = { front: '#ffffff', top: '#eceef2', side: '#d3d7de' }
export const TINT = { front: '#dbeafe', top: '#bfdbfe', side: '#93c5fd' }
type FaceSide = keyof typeof PLAIN

/** One visible face of a cube. */
export type Face = { pts: Vec[]; fill: string }
/** An edge of the box. */
export type BoxEdge = { a: Vec; b: Vec; hidden: boolean }
/** A blank line for students to write a label on. */
export type Blank = { x1: number; x2: number; y: number }

/** The cubes a figure draws, in the order they're painted (back to front). */
export function cellsOf(s: Settings): Cell[] {
  const [L, H, W] = [s.length, s.height, s.width]
  const cells: Cell[] = []
  const all = (keep: (c: Cell) => boolean) => {
    for (let k = W - 1; k >= 0; k--) for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) if (keep([i, j, k])) cells.push([i, j, k])
  }
  if (s.fill === 'all') all(() => true)
  else if (s.fill === 'layers') {
    const n = layersOf(s)
    all(([i, j, k]) => j < n || (s.column && i === 0 && k === 0))
  } else all((c) => counted(s, c))
  return cells
}

/**
 * Whether a cube is on one of the counted rows: the front bottom row along
 * the length, the right bottom row back along the width, and the front left
 * column up the height. These are the rows beside the three labeled edges.
 */
export function counted(s: Settings, [i, j, k]: Cell) {
  return (j === 0 && k === 0) || (j === 0 && i === s.length - 1) || (i === 0 && k === 0)
}

/** How many cubes fill the box, and how many the figure shows. */
export function countCubes(s: Settings) {
  return { total: s.length * s.width * s.height, shown: cellsOf(s).length }
}

/** The figure, in words, for its aria-label. */
export function describe(s: Settings) {
  const box = `A box ${s.length} cubes long, ${s.width} wide and ${s.height} high`
  const { shown } = countCubes(s)
  const what =
    s.fill === 'all' ? `built of ${shown} unit cubes`
    : s.fill === 'layers' ? `with ${layersOf(s) === 1 ? 'its bottom layer' : `its bottom ${layersOf(s)} layers`} of unit cubes${s.column && layersOf(s) < s.height ? ' and a column up one corner' : ''}`
    : 'with a row of unit cubes along its length, width and height'
  return `${box}, ${what}`
}

/** The unit for a length, singular for one: 1 unit, 4 units. */
const unitOf = (s: Settings, n: number) => (s.unit === 'units' && n === 1 ? 'unit' : s.unit)

export type CubesLayout = ReturnType<typeof buildCubes>

export function buildCubes(s: Settings) {
  const FS = BASE_FS * LABEL_SCALE[s.labelSize]
  const [L, H, W] = [s.length, s.height, s.width]
  const cells = cellsOf(s)
  const has = new Set(cells.map((c) => c.join(',')))
  const filled = (i: number, j: number, k: number) => has.has(`${i},${j},${k}`)

  // Flat, in cube units (y down), then scaled to fit.
  const flat = ([x, y, z]: P3): Vec => [x + z * DEPTH, -(y + z * DEPTH)]
  const scale = Math.min(FIT_W / (L + W * DEPTH), FIT_H / (H + W * DEPTH))
  const x0 = 0
  const y0 = -(H + W * DEPTH)
  const at = (p: P3): Vec => {
    const [x, y] = flat(p)
    return [r1((x - x0) * scale), r1((y - y0) * scale)]
  }

  // ---- The cubes ----
  const faces: Face[] = []
  for (const c of cells) {
    const [i, j, k] = c
    const colors = s.highlight && counted(s, c) ? TINT : PLAIN
    const face = (side: FaceSide, corners: P3[]) => faces.push({ pts: corners.map(at), fill: colors[side] })
    if (!filled(i, j, k - 1)) face('front', [[i, j, k], [i + 1, j, k], [i + 1, j + 1, k], [i, j + 1, k]])
    if (!filled(i, j + 1, k)) face('top', [[i, j + 1, k], [i + 1, j + 1, k], [i + 1, j + 1, k + 1], [i, j + 1, k + 1]])
    if (!filled(i + 1, j, k)) face('side', [[i + 1, j, k], [i + 1, j, k + 1], [i + 1, j + 1, k + 1], [i + 1, j + 1, k]])
  }

  // ---- The box ----
  // Its twelve edges; the three meeting at the back bottom left corner are out of sight.
  const corners: P3[] = []
  for (const x of [0, L]) for (const y of [0, H]) for (const z of [0, W]) corners.push([x, y, z])
  const edges: BoxEdge[] = []
  corners.forEach((p, a) =>
    corners.forEach((q, b) => {
      if (b <= a || p.filter((v, n) => v !== q[n]).length !== 1) return
      const hidden = [p, q].some(([x, y, z]) => x === 0 && y === 0 && z === W)
      // Filled, the cubes cover the hidden edges entirely.
      if (!(hidden && s.fill === 'all')) edges.push({ a: at(p), b: at(q), hidden })
    }),
  )

  // ---- Labels ----
  // The length under the front, the width right of the bottom edge running
  // back on the right, the height left of the front.
  const { labels, place } = labelPlacer('')
  const blankBox = (): MathBox => ({ w: FS * 2.6, asc: FS * 0.75, desc: FS * 0.1, items: [] })
  const blank = blankEdges(s)
  const content = (k: Edge): MathBox | null => {
    const n = String(s[k])
    if (blank.includes(k)) return s.missing === 'question' ? layoutMath('?', FS, { upright: true }) : blankBox()
    if (s.labels === 'count') return layoutMath(n, FS, { suffix: s[k] === 1 ? ' cube' : ' cubes' })
    if (s.labels === 'length') return layoutMath(n, FS, { suffix: ` ${unitOf(s, s[k])}` })
    return null
  }
  // Square to its edge, on the given side, the middle of the label's near side against it.
  const labelOn = (k: Edge, a: Vec, b: Vec, side: Vec) => {
    const box = content(k)
    if (!box) return
    const t = unit(sub(b, a))
    const m = mul(add(a, b), 0.5)
    let n = perp(t)
    if (dot(n, side) < 0) n = mul(n, -1)
    place(k, box, add(m, mul(n, 6 + reach(box, n))), t, n, 0.4 * len(sub(b, a)))
  }
  // The width runs back up to the right at 45°. Set square to it, its label
  // would hang off below the box's corner, away from a short edge, so it sits
  // just right of the edge instead, level with its middle, its near corner
  // against it. It moves up the edge if it would touch the length's label.
  const widthLabel = (a: Vec, b: Vec) => {
    const box = content('width')
    if (!box) return
    const m = mul(add(a, b), 0.5)
    const rise = Math.min((box.asc + box.desc) / 2, (a[1] - b[1]) / 2)
    place('width', box, [m[0] + box.w / 2 + rise + 6, m[1]], [0, -1], [1, 0], box.asc + box.desc)
  }
  labelOn('length', at([0, 0, 0]), at([L, 0, 0]), [0, 1])
  widthLabel(at([L, 0, 0]), at([L, 0, W]))
  labelOn('height', at([0, 0, 0]), at([0, H, 0]), [-1, 0])

  const blanks: Blank[] = labels
    .filter((l) => !l.box.items.length)
    .map((l) => ({ x1: r1(l.cx - l.box.w / 2), x2: r1(l.cx + l.box.w / 2), y: r1(l.y) }))

  // The frame holds the box and every label.
  const points: Vec[] = corners.map(at)
  for (const l of labels) points.push([l.cx - l.box.w / 2, l.y - l.box.asc], [l.cx + l.box.w / 2, l.y + l.box.desc])
  const minX = Math.min(...points.map((p) => p[0])) - PAD
  const minY = Math.min(...points.map((p) => p[1])) - PAD
  const maxX = Math.max(...points.map((p) => p[0])) + PAD
  const maxY = Math.max(...points.map((p) => p[1])) + PAD

  return {
    frame: { x: r1(minX), y: r1(minY), w: r1(maxX - minX), h: r1(maxY - minY) },
    faces,
    edges,
    labels: labels.filter((l) => l.box.items.length),
    blanks,
  }
}

/** The answer key: any edge left blank, the box’s volume, and, partly filled, how many more cubes would fill it. */
export function answerLines(s: Settings): string[] {
  const { total, shown } = countCubes(s)
  const lengths = s.labels === 'length'
  const volume = lengths ? (s.unit === 'units' ? `${total} cubic units` : `${total} ${s.unit}³`) : `${total} cubic units`
  const lines = blankEdges(s).map((k) => {
    const n = s[k]
    return `${k[0].toUpperCase()}${k.slice(1)}: ${lengths ? `${n} ${unitOf(s, n)}` : `${n} ${n === 1 ? 'cube' : 'cubes'}`}`
  })
  lines.push(`Volume: ${s.length} × ${s.width} × ${s.height} = ${volume}`)
  if (s.fill === 'layers' && shown < total) lines.push(`Cubes shown: ${shown}`, `Cubes still needed to fill the box: ${total - shown}`)
  return lines
}
