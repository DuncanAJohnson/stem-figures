// Lays out a pair of similar figures for SimilarFigure.svelte to draw: where
// each layout's points go, what each part says and how it's marked.
//
// Side by side, each figure is a shape laid out by the shape layer
// ($lib/shapes/layout.ts), both at one scale, so the copy is drawn as many
// times the size as the scale factor and both have the same line weights and
// label sizes whatever it is. The other layouts are one figure of points and
// lines, laid out by ./compose.ts.

import { LABEL_SCALE } from '$shared/labelSize'
import { layoutShape, sidesOf, type LabelSpec } from '$lib/shapes/layout.js'
import { roundTo } from '$lib/shapes/parts.js'
import { kindOf, type KindId } from '$lib/shapes/quadrilateral/kinds.js'
import { layoutMath, type MathBox } from '$lib/shared/mathSvg.js'
import { add, mul, type Vec } from '$lib/shapes/vec.js'
import { finish, layoutComposite, type CompositeSpec, type Piece, type Text } from './compose.js'
import { drawnFactor, measuresOf, pointsOf } from './geometry.js'
import { partsOf, triangleFirst } from './parts.js'
import type { Base, Settings } from './settings.js'

const FIT = { w: 440, h: 320 } // one figure, as every shape is fitted
const PAIR = { w: 560, h: 300 } // two figures side by side
const GAP = 24 // between the two figures' frames
const RAD = Math.PI / 180

export type SimilarLayout = ReturnType<typeof buildSimilar>

/** The typed measure a part's length or angle is, so its label writes it as typed. */
export function typedFor(s: Settings, id: string): string {
  const typed = (m: string) => String((s as Record<string, unknown>)[m] ?? '').trim()
  if (triangleFirst(s.layout, s.shape)) {
    const angle = { A: 'A', B: 'B', C: 'C', P: 'A', Q: 'B', R: 'C', aA: 'A', aB: 'B', aC: 'C', aP: 'A', aD: 'B', aE: 'C' }[id]
    if (angle) return typed(angle)
    return ['AB', 'BC', 'CA'].includes(id) ? typed(id) : ''
  }
  if (s.layout === 'side') {
    const kind = kindOf(s.shape as KindId)
    if (id.length === 1) {
      const v = id < 'P' ? id : String.fromCharCode(id.charCodeAt(0) - 15)
      return kind.givens.includes(v as 'A') ? typed(v) : ''
    }
    if (id >= 'P') return ''
    const source = kind.equal?.[id as 'AB'] ?? id
    return kind.givens.includes(source as 'AB') ? typed(source) : ''
  }
  const own = { altitude: ['AD', 'BD'], shadow: ['PQ', 'PR'], mirror: ['PQ', 'PM'] }[s.layout as 'altitude'] ?? []
  return own.includes(id) ? typed(id) : ''
}

/**
 * @param s    clean settings
 * @param base the first figure, worked out (see readSimilar)
 * @param k    the scale factor
 */
export function buildSimilar(s: Settings, base: Base, k: number) {
  const FS = 20 * LABEL_SCALE[s.labelSize]
  const r = drawnFactor(k, s.toScale)
  const { lengths, angles, sized } = measuresOf(s.layout, s.shape, base, k, s.shared)
  const unitText = s.unit.trim() ? ` ${s.unit.trim()}` : ''
  const key = (id: string, what: string) => (s as Record<string, any>)[`${id}${what}`]

  /** What's written at a part, or null for nothing. */
  function text(id: string, isAngle: boolean): Text {
    const mode = key(id, 'Label')
    if (mode === 'text') return key(id, 'Text').trim() ? { math: key(id, 'Text') } : null
    if (mode !== 'measure') return null
    const value = isAngle ? angles[id] : lengths[id]
    if (value === undefined || (!isAngle && !sized)) return null
    return { math: typedFor(s, id) || roundTo(value, s.round), suffix: isAngle ? '°' : unitText }
  }

  const pieces = s.layout === 'side' ? sideBySide(s, base, r, lengths, angles, sized) : [{ dx: 0, dy: 0, piece: composite(s, base, r, text, angles) }]

  // One frame round every piece, and the note under it.
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const { dx, dy, piece } of pieces) {
    const f = piece.frame
    ;[minX, minY, maxX, maxY] = [Math.min(minX, f.x + dx), Math.min(minY, f.y + dy), Math.max(maxX, f.x + f.w + dx), Math.max(maxY, f.y + f.h + dy)]
  }
  let note: { box: MathBox; x: number; y: number } | null = null
  // Plain words, so it's written as typed, spaces and all.
  const noteBox = !s.toScale && s.note.trim() ? layoutMath('', FS * 0.85, { suffix: s.note.trim() }) : null
  if (noteBox) {
    note = { box: noteBox, x: (minX + maxX) / 2 - noteBox.w / 2, y: maxY + noteBox.asc }
    maxY += noteBox.asc + noteBox.desc + 10
    minX = Math.min(minX, note.x - 12)
    maxX = Math.max(maxX, note.x + noteBox.w + 12)
  }
  const r1 = (v: number) => Math.round(v * 10) / 10
  return { frame: { x: r1(minX), y: r1(minY), w: r1(maxX - minX), h: r1(maxY - minY) }, pieces, note, factor: r }
}

/** How far a shape reaches across and up once flipped and turned. */
function extent(corners: Vec[], flip: boolean, rotate: number): [number, number] {
  const turn = rotate * RAD
  const pts = corners.map(([x, y]) => {
    const fx = flip ? -x : x
    return [fx * Math.cos(turn) - y * Math.sin(turn), fx * Math.sin(turn) + y * Math.cos(turn)]
  })
  const span = (i: number) => Math.max(...pts.map((p) => p[i])) - Math.min(...pts.map((p) => p[i])) || 1
  return [span(0), span(1)]
}

function sideBySide(
  s: Settings, base: Base, r: number, lengths: Record<string, number>, angles: Record<string, number>, sized: boolean,
) {
  const n = base.kind === 'triangle' ? 3 : 4
  const pts = pointsOf('side', base, 1)
  const first = ['A', 'B', 'C', 'D'].slice(0, n)
  const copy = ['P', 'Q', 'R', 'S'].slice(0, n)
  const at = first.map((v) => pts[v])
  const [w1, h1] = extent(at, false, 0)
  const [w2, h2] = extent(at, s.copyFlip, s.copyTurn)
  const scale = Math.min(PAIR.w / (w1 + r * w2), PAIR.h / Math.max(h1, r * h2), FIT.w / Math.max(w1, r * w2))
  const key = (id: string, what: string) => (s as Record<string, any>)[`${id}${what}`]
  const label = (id: string): LabelSpec => ({ mode: key(id, 'Label'), text: key(id, 'Text'), given: true, typed: typedFor(s, id) })

  const shape = (ids: string[], flip: boolean, rotate: number, factor: number) => {
    const sides = sidesOf(ids).map(([id]) => id)
    const laid = layoutShape({
      corners: ids.map((id, i) => ({ id, name: key('name', id) ?? '', at: at[i] })),
      angles: Object.fromEntries(ids.map((id) => [id, angles[id]])),
      sides: Object.fromEntries(sides.map((id) => [id, lengths[id]])),
      sized,
      labels: Object.fromEntries([...ids, ...sides].map((id) => [id, label(id)])),
      arcs: Object.fromEntries(ids.map((id) => [id, key(id, 'Arcs')])),
      ticks: Object.fromEntries(sides.map((id) => [id, key(id, 'Ticks')])),
      arrows: n === 4 ? Object.fromEntries(sides.map((id) => [id, key(id, 'Arrows')])) : undefined,
      unit: s.unit,
      round: s.round,
      square: s.square,
      flip,
      rotate,
      moved: s.moved,
      labelSize: s.labelSize,
      scale: scale * factor,
    })
    const piece: Piece = {
      frame: laid.frame, polygons: [laid.corners], lines: laid.lines, extensions: laid.extensions, arcs: laid.arcs, squares: laid.squares,
      ticks: laid.ticks, arrows: laid.arrows, dims: [], dots: laid.dots, labels: laid.labels, bottom: Math.max(...laid.corners.map((c) => c[1])),
      points: Object.fromEntries(ids.map((id, i) => [id, laid.corners[i]])),
      hits: Object.fromEntries(sidesOf(ids).map(([id, from, to]) => [id, [laid.corners[ids.indexOf(from)], laid.corners[ids.indexOf(to)]]])),
    }
    return piece
  }
  const pair = [shape(first, false, 0, 1), shape(copy, s.copyFlip, s.copyTurn, r)]
  if (s.swap) pair.reverse()
  // Standing on one line, the second just right of the first.
  const [a, b] = pair
  return [
    { dx: 0, dy: -a.bottom, piece: a },
    { dx: a.frame.x + a.frame.w + GAP - b.frame.x, dy: -b.bottom, piece: b },
  ]
}

/** Nested triangles, a bowtie, an altitude, shadows or a mirror: one figure of points and lines. */
function composite(s: Settings, base: Base, r: number, text: (id: string, isAngle: boolean) => Text, angles: Record<string, number>): Piece {
  const parts = partsOf(s.layout, s.shape, s.shared)
  const ground = s.layout === 'shadow' || s.layout === 'mirror'
  const raw = pointsOf(s.layout, base, r, { shared: s.shared, notToScale: !s.toScale })
  // Flipped, then turned (on the ground, only flipped).
  const turn = (ground ? 0 : s.rotate) * RAD
  const pts: Record<string, Vec> = Object.fromEntries(
    Object.entries(raw).map(([id, [x, y]]) => {
      const fx = s.flip ? -x : x
      return [id, [fx * Math.cos(turn) - y * Math.sin(turn), fx * Math.sin(turn) + y * Math.cos(turn)] as Vec]
    }),
  )
  const mid = (p: string, q: string) => mul(add(pts[p], pts[q]), 0.5)
  const key = (id: string, what: string) => (s as Record<string, any>)[`${id}${what}`]

  type Line = CompositeSpec['lines'][number]
  let lines: Line[] = []
  let away: Record<string, Vec> = {}
  const wholes = new Set<string>()
  const squares: CompositeSpec['squares'] = []
  const dots: string[] = []
  const rays = s.rayStyle

  if (s.layout === 'nested') {
    const out = r > 1 // the copy is the bigger triangle
    lines = out ? [{ from: 'A', to: 'D' }, { from: 'A', to: 'E' }] : [{ from: 'A', to: 'B' }, { from: 'A', to: 'C' }]
    lines.push({ from: 'B', to: 'C' }, { from: 'D', to: 'E' })
    for (const w of out ? ['AD', 'AE'] : ['AB', 'CA']) wholes.add(w)
    away = {
      AB: pts.C, CA: pts.B, AD: pts.E, AE: pts.D, BD: pts.C, CE: pts.B,
      // The inner parallel side's label toward the shared corner, the outer one's away from it.
      BC: out ? mid('D', 'E') : pts.A, DE: out ? pts.A : mid('B', 'C'),
    }
  } else if (s.layout === 'bowtie') {
    lines = [{ from: 'B', to: 'D' }, { from: 'C', to: 'E' }, { from: 'B', to: 'C' }, { from: 'D', to: 'E' }]
    away = { AB: pts.C, CA: pts.B, BC: pts.A, AD: pts.E, AE: pts.D, DE: pts.A }
  } else if (s.layout === 'altitude') {
    lines = [{ from: 'A', to: 'B' }, { from: 'B', to: 'C' }, { from: 'C', to: 'A' }, { from: 'C', to: 'D' }]
    wholes.add('AB')
    away = { AD: pts.C, BD: pts.C, AB: pts.C, CA: pts.B, BC: pts.A, CD: pts.B }
    if (s.square) squares.push({ at: 'C', from: 'A', to: 'B' }, { at: 'D', from: 'B', to: 'C' })
  } else {
    // A ground line under everything, a little past each end.
    const xs = Object.values(pts).map((p) => p[0])
    const [lo, hi] = [Math.min(...xs), Math.max(...xs)]
    const margin = 0.12 * (hi - lo)
    pts.G = [lo - margin, 0]
    pts.H = [hi + margin, 0]
    lines = [{ from: 'G', to: 'H' }, { from: 'P', to: 'Q' }, { from: 'S', to: 'T' }]
    if (s.layout === 'shadow' && s.shared) {
      // One ray, from the taller object's top through the shorter one's to where both shadows end.
      lines.push({ from: r >= 1 ? 'T' : 'Q', to: 'R', style: rays })
      wholes.add('SR')
      away = { PQ: pts.R, ST: pts.R, PR: pts.Q, SP: pts.T, SR: pts.T }
      if (s.square) squares.push({ at: 'P', from: 'R', to: 'Q' }, { at: 'S', from: 'R', to: 'T' })
    } else if (s.layout === 'shadow') {
      lines.push({ from: 'Q', to: 'R', style: rays }, { from: 'T', to: 'U', style: rays })
      away = { PQ: pts.R, PR: pts.Q, QR: pts.P, ST: pts.U, SU: pts.T, TU: pts.S }
      if (s.square) squares.push({ at: 'P', from: 'R', to: 'Q' }, { at: 'S', from: 'U', to: 'T' })
    } else {
      lines.push({ from: 'Q', to: 'M', style: rays }, { from: 'M', to: 'T', style: rays })
      away = { PQ: pts.M, PM: pts.Q, ST: pts.M, SM: pts.T }
      if (s.square) squares.push({ at: 'P', from: 'M', to: 'Q' }, { at: 'S', from: 'M', to: 'T' })
      dots.push('M')
    }
  }

  return layoutComposite({
    points: pts,
    lines,
    lengths: parts.lengths.map((l) => ({
      id: l.id, from: l.from, to: l.to, text: text(l.id, false), ticks: key(l.id, 'Ticks'), arrows: l.arrows ? key(l.id, 'Arrows') : 0,
      away: away[l.id] ?? [0, 0], whole: wholes.has(l.id),
    })),
    angles: parts.angles.map((a) => ({
      id: a.id, at: a.at, from: a.from, to: a.to, text: text(a.id, true), arcs: key(a.id, 'Arcs'),
      square: s.square && Math.abs(angles[a.id] - 90) < 1e-6,
    })),
    squares,
    names: parts.points.map((p) => ({ id: p.id, name: key('name', p.id) ?? '' })),
    dots,
    fit: FIT,
    moved: s.moved,
    labelSize: s.labelSize,
  })
}

export { finish }
