// Works out how long the parts with no number are (x, ?, or empty parts),
// where the figure settles it, so they can be drawn to scale:
//
//   a brace labeled 120 over 45 and ?            ? is 75
//   a brace labeled 26 over x, x, x and 5        x is 7 (every x is the same)
//   a brace labeled 40 across Boys (2 empty parts) and Girls (3)   each is 8
//   tapes stretched to the same length, 36 over 8, w, w, w, w      w is 7
//
// Each label with no number is one unknown, the same wherever it appears.
// Every brace whose label is a number says its parts add up to it, and tapes
// drawn the same length say their totals are equal. That's a set of linear
// equations; an unknown they pin down to one positive length is solved, and
// any other is left for the caller's fallback. If the equations contradict
// each other, nothing is solved. Lengths the teacher typed count as known.

import { sizeKey, valueOf, type Settings } from './settings.js'

const EPS = 1e-9

/** Each unknown label's length, where the figure settles it. Typed lengths are taken as known, but not returned. */
export function solveUnknowns(s: Settings): Map<string, number> {
  const typed = new Map<string, number>()
  for (const z of s.sizes) {
    const v = valueOf(z.size)
    if (v !== null) typed.set(z.label, v)
  }
  // A typed length that contradicts the braces (to keep from giving the answer away) is
  // drawn as typed, and the rest worked out without it.
  return solveWith(s, typed) ?? solveWith(s, new Map()) ?? new Map()
}

/** null when the equations contradict each other. */
function solveWith(s: Settings, known: Map<string, number>): Map<string, number> | null {
  const names: string[] = []
  const index = (label: string) => {
    let i = names.indexOf(label)
    if (i < 0) i = names.push(label) - 1
    return i
  }
  // A sum of parts as coefficients on the unknowns plus a number.
  type Sum = { coef: Map<number, number>; constant: number }
  const sumOf = (tape: number, from: number, to: number, into: Sum = { coef: new Map(), constant: 0 }) => {
    for (const p of s.tapes[tape].parts.slice(from, to + 1)) {
      const v = valueOf(p.label) ?? known.get(sizeKey(p))
      if (v !== undefined) into.constant += v
      else {
        const i = index(sizeKey(p))
        into.coef.set(i, (into.coef.get(i) ?? 0) + 1)
      }
    }
    return into
  }
  const wholeTape = (k: number, into?: Sum) => sumOf(k, 0, s.tapes[k].parts.length - 1, into)

  // Each equation: sum of coef·unknown = rhs.
  const eqs: { coef: Map<number, number>; rhs: number }[] = []
  for (const b of s.braces) {
    const total = valueOf(b.label)
    if (total === null) continue
    let sum: Sum
    if (b.side === 'right') {
      sum = { coef: new Map(), constant: 0 }
      for (let k = b.from; k <= b.to; k++) wholeTape(k, sum)
    } else sum = sumOf(b.tape, b.from, b.to)
    eqs.push({ coef: sum.coef, rhs: total - sum.constant })
  }
  if (s.align === 'width') {
    const first = wholeTape(0)
    for (let k = 1; k < s.tapes.length; k++) {
      const other = wholeTape(k)
      const coef = new Map(other.coef)
      for (const [i, c] of first.coef) coef.set(i, (coef.get(i) ?? 0) - c)
      eqs.push({ coef, rhs: first.constant - other.constant })
    }
  }

  const n = names.length
  const rows = eqs.map((e) => [...Array.from({ length: n }, (_, i) => e.coef.get(i) ?? 0), e.rhs])
  const values = reduce(rows, n)
  if (!values) return null
  const out = new Map<string, number>()
  values.forEach((v, i) => {
    if (v !== null && v > EPS) out.set(names[i], v)
  })
  return out
}

/**
 * Gauss-Jordan elimination on rows of [coefficients..., right-hand side]. Each
 * unknown's value if the rows settle it, else null; null overall if they
 * contradict each other.
 */
export function reduce(rows: number[][], n: number): (number | null)[] | null {
  const m = rows.map((r) => [...r])
  const scale = Math.max(1, ...m.flat().map(Math.abs))
  const tiny = EPS * scale
  const pivots: number[] = []
  let r = 0
  for (let c = 0; c < n && r < m.length; c++) {
    let best = r
    for (let i = r + 1; i < m.length; i++) if (Math.abs(m[i][c]) > Math.abs(m[best][c])) best = i
    if (Math.abs(m[best][c]) <= tiny) continue
    ;[m[r], m[best]] = [m[best], m[r]]
    const p = m[r][c]
    m[r] = m[r].map((v) => v / p)
    for (let i = 0; i < m.length; i++) {
      if (i === r || Math.abs(m[i][c]) <= tiny) continue
      const f = m[i][c]
      m[i] = m[i].map((v, j) => v - f * m[r][j])
    }
    pivots.push(c)
    r++
  }
  // A row with no unknowns left but a number on the right: 0 = 5.
  for (let i = r; i < m.length; i++) if (Math.abs(m[i][n]) > tiny * 1e3) return null
  const out: (number | null)[] = Array(n).fill(null)
  pivots.forEach((c, i) => {
    // Settled only if no unknown that's still free is in its row.
    const free = m[i].slice(0, n).some((v, j) => j !== c && Math.abs(v) > tiny)
    if (!free) out[c] = m[i][n]
  })
  return out
}
