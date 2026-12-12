// Reading what a teacher types on a polar graph, and tracing it. Each row is
// a curve r = f(θ) or r² = f(θ), with an optional θ range after a comma
// (r = θ, 0 ≤ θ ≤ 4π), a line through the pole θ = c, or points (r, θ), which
// can be labeled like the coordinate grid's: A(3, π/3), B(−2, 30°).
//
// The math is read with the same Caret parser and evaluate() as the coordinate
// grid (so sin, cos, π, roots and powers all work), with θ as the variable.
// Inside this file every angle is in radians; a figure in degrees reads θ in
// degrees, and an angle typed with ° is always in degrees, one typed with π
// always in radians.

import type { TreeNode } from '@caret-js/core'
import { ComparisonNode, VariableNode } from '@caret-js/math'
import { fromText, parsers } from '$lib/shared/math.js'
import { FunctionNameNode } from '$lib/shared/functions.js'
import { items, splitLabels } from '$lib/shared/pointLabels.js'
import { numberingOf, type Numbering } from '$shared/graph/numbering'
import { evaluate, type AngleUnit } from '../coordinate-grid/evaluate.js'

export type { AngleUnit }
const TAU = 2 * Math.PI
const DEG = Math.PI / 180
const EXAMPLE = 'Try a curve like r = 1 + 2cos θ, a point like (3, π/3), or a line through the pole like θ = π/4.'

class ReadError extends Error {}

/** A point typed as (r, θ), its label if it has one, and how its angle was typed (for writing it back). */
export type PolarPoint = { r: number; t: number; name?: string; numbering: Numbering }
/** A θ range, in radians. */
export type Range = { from: number; to: number }
/**
 * A curve: r = f(θ), or r² = f(θ) (kind "square", drawn with both square
 * roots, skipping where f(θ) < 0). f takes θ in radians. `range` is the θ
 * range typed after it, or null for the usual one (see rangeOf()).
 */
export type Curve = { kind: 'r' | 'square'; f: (t: number) => number | null; range: Range | null }
/** One row, read: a curve, a line through the pole at angle `line`, points, or a problem for the settings panel. */
export type ReadRow =
  | { curve: Curve; line?: undefined; points?: undefined; problem?: undefined }
  | { line: number; curve?: undefined; points?: undefined; problem?: undefined }
  | { points: PolarPoint[]; curve?: undefined; line?: undefined; problem?: undefined }
  | { problem: string; curve?: undefined; line?: undefined; points?: undefined }

/** Is v close enough to w, relative to their size? */
const near = (v: number, w: number) => Math.abs(v - w) <= 1e-7 * Math.max(1, Math.abs(v), Math.abs(w))
// Where an equation is tested for its shape: spread out, and off the angles curves tend to be special at.
const TS = [0.31, 0.97, 1.43, 2.21, 2.87, 3.6, 4.4, 5.15, 5.9]

const parse = (text: string) => parsers.equation.parse(fromText(text, true))

/** A plain number typed in a row, like −2, 3/2 or √2, or null. */
function numberOf(text: string): number | null {
  if (!text.trim()) return null
  try {
    const v = evaluate(parse(text))
    return v !== null && Number.isFinite(v) ? v : null
  } catch {
    return null
  }
}

/** An angle typed in a row, in radians: ° means degrees, π radians, and a plain number the figure's angle unit. */
export function angleOf(text: string, unit: AngleUnit): { t: number; numbering: Numbering } | null {
  const typed = text.replace(/deg/g, '°')
  const v = numberOf(typed.replace(/°/g, ''))
  if (v === null) return null
  const degrees = typed.includes('°') || (unit === 'degrees' && !/pi|π/.test(typed))
  return { t: degrees ? v * DEG : v, numbering: degrees ? 'degree' : numberingOf(typed) }
}

/** Points typed as (r, θ), with or without labels. */
function pointsOf(text: string, unit: AngleUnit): PolarPoint[] {
  const labeled = splitLabels(text)
  const names = labeled?.labels
  return items(labeled?.text ?? text).map((item, i) => {
    const m = /^\s*\((.*)\)\s*$/.exec(item)
    const parts = m ? items(m[1]) : []
    if (parts.length !== 2) throw new ReadError('Write each point as (r, θ), like (3, π/3) or (−2, 30°). For more than one, put commas between them.')
    const r = numberOf(parts[0])
    const angle = angleOf(parts[1], unit)
    if (r === null || angle === null) throw new ReadError('Each point needs two numbers, r and then θ, like (3, π/3) or (2, 45°).')
    return { r, t: angle.t, numbering: angle.numbering, ...(names?.[i] ? { name: names[i]! } : {}) }
  })
}

/** "a ≤ θ ≤ b" (or with <), as a range in radians. */
function rangeFrom(text: string, unit: AngleUnit): Range {
  const ascii = text.replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/theta/g, 'θ')
  const parts = ascii.split(/(<=|>=|<|>)/)
  const WRITE = 'Give the θ range after a comma, like r = θ, 0 ≤ θ ≤ 4π (type <= for ≤).'
  if (parts.length !== 5 || parts[2].trim() !== 'θ') throw new ReadError(WRITE)
  const up = parts[1].startsWith('<') && parts[3].startsWith('<')
  const down = parts[1].startsWith('>') && parts[3].startsWith('>')
  if (!up && !down) throw new ReadError(WRITE)
  const a = angleOf(parts[0], unit)
  const b = angleOf(parts[4], unit)
  if (!a || !b) throw new ReadError(WRITE)
  const [from, to] = up ? [a.t, b.t] : [b.t, a.t]
  if (to <= from) throw new ReadError('The θ range has to end after it starts, like 0 ≤ θ ≤ 2π.')
  if (to - from > 40 * Math.PI + 1e-9) throw new ReadError('That θ range is very long. Keep it to 20 turns (40π) or fewer.')
  return { from, to }
}

/** An equation in r and θ, as a curve or a line through the pole. */
function equationOf(text: string, unit: AngleUnit): { curve: Curve } | { line: number } {
  let node: TreeNode
  try {
    node = parse(text)
  } catch {
    throw new ReadError(`That isn’t an equation we can read yet. ${EXAMPLE}`)
  }
  if (!(node instanceof ComparisonNode) || node.operators.some((op) => op !== '=')) throw new ReadError(EXAMPLE)
  if (node.operators.length > 1) throw new ReadError('Use one = sign, like r = 2cos θ.')
  let hasR = false
  let hasT = false
  for (const n of node.traverse()) {
    if (n instanceof FunctionNameNode) throw new ReadError(`Give ${n.name} something to work on, like ${n.name}(θ).`)
    if (n instanceof VariableNode) {
      if (n.name === 'r') hasR = true
      else if (n.name === 'θ') hasT = true
      else throw new ReadError(`Use r and θ (type theta), not ${n.name}.`)
    }
  }
  const [left, right] = node.operands
  // θ is handed to the equation in the figure's angle unit, so sin θ reads it the same way.
  const scale = unit === 'degrees' ? 1 / DEG : 1
  const F = (r: number, t: number) => {
    const vars = { r, θ: t * scale }
    const a = evaluate(left, vars, unit)
    const b = evaluate(right, vars, unit)
    return a === null || b === null ? null : a - b
  }

  if (!hasR) {
    if (!hasT) throw new ReadError(EXAMPLE)
    // θ = c: F is a straight line in θ, zero at c.
    const [f0, f1, f2] = [F(0, 0), F(0, 1 / scale), F(0, 2 / scale)]
    if (f0 === null || f1 === null || f2 === null || !near(f2 - f1, f1 - f0) || near(f1, f0)) {
      throw new ReadError('Type a line through the pole as θ = an angle, like θ = π/4.')
    }
    return { line: (-f0 / (f1 - f0)) / scale }
  }

  // F(r, θ) is either a·r + b (so r = −b/a) or a·r² + b (so r² = −b/a), tested at a spread of θ.
  let linear = true
  let square = true
  let tested = 0
  for (const t of TS) {
    const [f0, f1, f2, fm] = [F(0, t), F(1, t), F(2, t), F(-1, t)]
    if (f0 === null || f1 === null || f2 === null || fm === null) continue
    tested++
    if (!near(f2 - f1, f1 - f0)) linear = false
    if (!near(f1, fm) || !near(f2 - f0, 4 * (f1 - f0))) square = false
  }
  if (!tested) throw new ReadError(`That curve isn’t defined anywhere we can draw it. ${EXAMPLE}`)
  if (!linear && !square) throw new ReadError('Write the curve as r = … or r² = …, like r = 1 + 2cos θ or r^2 = 9cos(2θ).')
  const f = (t: number) => {
    const f0 = F(0, t)
    const f1 = F(1, t)
    if (f0 === null || f1 === null || Math.abs(f1 - f0) < 1e-12) return null
    const v = -f0 / (f1 - f0)
    return Number.isFinite(v) ? v : null
  }
  return { curve: { kind: linear ? 'r' : 'square', f, range: null } }
}

/** One row, read; null when it's empty. */
export function readRow(text: string, unit: AngleUnit = 'radians'): ReadRow | null {
  if (!text.trim()) return null
  try {
    const parts = items(text)
    if (/^\s*([A-Za-z]['′″]*(_\{?[0-9A-Za-z]*\}?)?['′″]*)?\s*\(/.test(parts[0]) && !text.includes('=')) return { points: pointsOf(text, unit) }
    if (parts.length > 2) throw new ReadError('Give one equation per row, with its θ range after a comma: r = θ, 0 ≤ θ ≤ 4π.')
    const read = equationOf(parts[0], unit)
    if ('line' in read) {
      if (parts.length > 1) throw new ReadError('A line through the pole, like θ = π/4, runs right across the graph, so it has no θ range.')
      return read
    }
    if (parts.length > 1) read.curve.range = rangeFrom(parts[1], unit)
    return read
  } catch (e) {
    if (e instanceof ReadError) return { problem: e.message }
    throw e
  }
}

/** Does f trace the same points again from θ + π, so 0 to π draws it all (a circle r = 2cos θ, a rose with an odd number of petals)? */
function retraces(f: (t: number) => number | null): boolean {
  let tested = 0
  for (const t of TS) {
    const [a, b] = [f(t), f(t + Math.PI)]
    if (a === null || b === null) {
      if (a !== b) return false
      continue
    }
    if (!near(a, -b)) return false
    tested++
  }
  return tested > 0
}

/** Is f the same at θ + π (a lemniscate's r² = 9cos 2θ), so r = √f alone draws every point once over 0 to 2π? */
function halfPeriodic(f: (t: number) => number | null): boolean {
  return TS.every((t) => {
    const [a, b] = [f(t), f(t + Math.PI)]
    return a === null || b === null ? a === b : near(a, b)
  })
}

/**
 * The pieces a curve is drawn as on the polar graph, each r = g(θ) over a θ
 * range. With no range typed it's 0 to 2π, or 0 to π when the second half
 * would draw over the first again (which would print darker). r² = f(θ) is
 * drawn with r = √f and r = −√f, unless −√f only repeats √f.
 */
export function piecesOf(curve: Curve): { g: (t: number) => number | null; range: Range }[] {
  const full = { from: 0, to: 2 * Math.PI }
  if (curve.kind === 'r') return [{ g: curve.f, range: curve.range ?? (retraces(curve.f) ? { from: 0, to: Math.PI } : full) }]
  const plus = (t: number) => {
    const v = curve.f(t)
    return v === null || v < 0 ? null : Math.sqrt(v)
  }
  const minus = (t: number) => {
    const v = plus(t)
    return v === null ? null : -v
  }
  const range = curve.range ?? full
  return !curve.range && halfPeriodic(curve.f) ? [{ g: plus, range }] : [{ g: plus, range }, { g: minus, range }]
}

/** A point of a traced curve: its θ and r, and where it is on the drawing. */
export type Sample = { t: number; r: number; x: number; y: number }

/**
 * A curve r = g(θ) over a range as runs of points on the drawing, broken where
 * g isn't defined (r² < 0, or 1/0) or where `inside` says a point is off the
 * figure. Each break is found exactly, so a lemniscate's loops meet at the pole
 * and a curve leaving the figure stops right on its edge. Points are added
 * wherever the curve bends, until neighbours are at most `step` apart; a gap
 * that won't close is a jump (across an asymptote), not joined.
 */
export function trace(
  g: (t: number) => number | null,
  range: Range,
  place: (t: number, r: number) => { x: number; y: number },
  inside: (p: { x: number; y: number }) => boolean,
  step = 2,
): Sample[][] {
  type S = { t: number; r: number; x: number; y: number; ok: boolean }
  const at = (t: number): S => {
    const r = g(t)
    if (r === null || !Number.isFinite(r)) return { t, r: NaN, x: NaN, y: NaN, ok: false }
    const p = place(t, r)
    return { t, r, ...p, ok: inside(p) }
  }
  const runs: Sample[][] = []
  let run: Sample[] | null = null
  const keep = ({ t, r, x, y }: S): Sample => ({ t, r, x, y })
  const push = (s: S) => (run ? run.push(keep(s)) : runs.push((run = [keep(s)])))
  const stop = () => (run = null)
  // The last point still on the figure between one that is (good) and one that isn't.
  const edge = (good: S, bad: S) => {
    for (let k = 0; k < 40; k++) {
      const m = at((good.t + bad.t) / 2)
      if (m.ok) good = m
      else bad = m
    }
    return good
  }
  const MAX_DEPTH = 16
  const join = (a: S, b: S, depth: number) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y)
    if (d <= step) return push(b)
    if (depth >= MAX_DEPTH) {
      // Still far apart after halving this often: the curve jumps here.
      stop()
      return push(b)
    }
    const m = at((a.t + b.t) / 2)
    if (!m.ok) {
      push(edge(a, m))
      stop()
      const e = edge(b, m)
      push(e)
      return join(e, b, depth + 1)
    }
    join(a, m, depth + 1)
    join(m, b, depth + 1)
  }

  const n = Math.min(20000, Math.max(16, Math.ceil((range.to - range.from) / (Math.PI / 360))))
  let prev = at(range.from)
  if (prev.ok) push(prev)
  for (let i = 1; i <= n; i++) {
    const cur = at(range.from + ((range.to - range.from) * i) / n)
    if (prev.ok && cur.ok) join(prev, cur, 0)
    else if (prev.ok) {
      push(edge(prev, cur))
      stop()
    } else if (cur.ok) {
      const e = edge(cur, prev)
      push(e)
      join(e, cur, 0)
    }
    prev = cur
  }
  return runs.filter((r) => r.length > 1)
}

/**
 * A curve traced over its whole period but broken where its range starts (a
 * lemniscate's right loop, from 7π/4 round to π/4), joined back into one run:
 * the last run, when it ends at the range's end where the first one starts.
 */
export function joinEnds(runs: Sample[][], range: Range): Sample[][] {
  if (runs.length < 2) return runs
  const first = runs[0]
  const last = runs.at(-1)!
  const [a, b] = [last.at(-1)!, first[0]]
  if (a.t !== range.to || b.t !== range.from || Math.hypot(a.x - b.x, a.y - b.y) > 0.01) return runs
  return [[...last, ...first.slice(1)], ...runs.slice(1, -1)]
}
