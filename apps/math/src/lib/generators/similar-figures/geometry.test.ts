import { describe, expect, test } from 'vitest'
import { len, sub, type Vec } from '$lib/shapes/vec.js'
import { angleAt, drawnFactor, measuresOf, pointsOf } from './geometry.js'
import { buildSimilar } from './layout.js'
import { LAYOUTS, SHAPES } from './parts.js'
import { cleanSettings, defaultsFor, readSimilar, type Base } from './settings.js'

const baseOf = (q: Record<string, unknown>) => {
  const s = cleanSettings(q)
  const read = readSimilar(s)
  if (!read.base) throw new Error(read.problem ?? JSON.stringify(read.problems))
  return { s, base: read.base, k: read.k! }
}
const cross = (o: Vec, p: Vec, q: Vec) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0])
const slope = (p: Vec, q: Vec) => (q[1] - p[1]) / (q[0] - p[0])

describe('drawn factor', () => {
  test('to scale is the scale factor itself', () => {
    expect(drawnFactor(10, true)).toBe(10)
    expect(drawnFactor(0.1, true)).toBe(0.1)
  })
  test('not to scale keeps the bigger figure bigger, within reason', () => {
    expect(drawnFactor(10, false)).toBe(2)
    expect(drawnFactor(1.1, false)).toBe(1.25)
    expect(drawnFactor(0.1, false)).toBe(0.5)
    expect(drawnFactor(0.75, false)).toBe(0.75)
    expect(drawnFactor(1, false)).toBe(1)
  })
})

describe('side by side', () => {
  test('the copy’s sides are the first figure’s times the scale factor, its angles the same', () => {
    const { base } = baseOf({ AB: '6', BC: '4', CA: '5', k: '3/2' })
    const m = measuresOf('side', 'triangle', base, 1.5)
    expect(m.lengths.PQ).toBeCloseTo(9)
    expect(m.lengths.QR).toBeCloseTo(6)
    expect(m.lengths.RP).toBeCloseTo(7.5)
    for (const [v, w] of [['A', 'P'], ['B', 'Q'], ['C', 'R']]) expect(m.angles[w]).toBeCloseTo(m.angles[v])
    expect(m.angles.A + m.angles.B + m.angles.C).toBeCloseTo(180)
  })

  test('a scale factor of 1 gives a congruent copy', () => {
    const { base } = baseOf({ shape: 'parallelogram', AB: '10', DA: '6', A: '60', k: '1' })
    const m = measuresOf('side', 'parallelogram', base, 1)
    for (const [a, b] of [['AB', 'PQ'], ['BC', 'QR'], ['CD', 'RS'], ['DA', 'SP']]) expect(m.lengths[b]).toBeCloseTo(m.lengths[a])
  })

  test('both figures stand on one line and the copy is drawn k times the size, whatever its turn', () => {
    const { s, base, k } = baseOf({ AB: '6', BC: '4', CA: '5', k: '2', copyFlip: '1', copyTurn: '90' })
    const figure = buildSimilar(s, base, k)
    const [a, b] = figure.pieces.map((p) => p.piece.polygons[0])
    const side = (poly: Vec[], i: number, j: number) => len(sub(poly[j], poly[i]))
    expect(side(b, 0, 1) / side(a, 0, 1)).toBeCloseTo(2)
    expect(side(b, 1, 2) / side(a, 1, 2)).toBeCloseTo(2)
    const bottoms = figure.pieces.map(({ dy, piece }) => piece.bottom + dy)
    expect(bottoms[0]).toBeCloseTo(bottoms[1])
    // Flipped, the copy goes round the other way.
    expect(Math.sign(cross(a[0], a[1], a[2]))).toBe(-Math.sign(cross(b[0], b[1], b[2])))
  })
})

describe('nested triangles', () => {
  test('D and E are on AB and AC, and DE is parallel to BC', () => {
    for (const k of [1.5, 0.4]) {
      const { base } = baseOf({ layout: 'nested', k: String(k) })
      const p = pointsOf('nested', base, k)
      expect(cross(p.A, p.B, p.D)).toBeCloseTo(0)
      expect(cross(p.A, p.C, p.E)).toBeCloseTo(0)
      expect(slope(p.D, p.E)).toBeCloseTo(slope(p.B, p.C))
      expect(len(sub(p.D, p.A)) / len(sub(p.B, p.A))).toBeCloseTo(k)
    }
  })

  test('the part between is the difference of the two sides', () => {
    const { base } = baseOf({ layout: 'nested', AB: '6', BC: '7', CA: '8', k: '3/2' })
    const m = measuresOf('nested', 'triangle', base, 1.5)
    expect(m.lengths.AD).toBeCloseTo(9)
    expect(m.lengths.BD).toBeCloseTo(3)
    expect(m.lengths.CE).toBeCloseTo(4)
    expect(m.lengths.DE).toBeCloseTo(10.5)
    expect(m.angles.aD).toBeCloseTo(m.angles.aB)
    expect(m.angles.aE).toBeCloseTo(m.angles.aC)
  })
})

describe('bowtie', () => {
  test('the copy is through A, turned half a turn, with DE parallel to BC and vertical angles equal', () => {
    const { base } = baseOf({ layout: 'bowtie', k: '2' })
    const p = pointsOf('bowtie', base, 2)
    expect(cross(p.B, p.A, p.D)).toBeCloseTo(0)
    expect(cross(p.C, p.A, p.E)).toBeCloseTo(0)
    expect(len(sub(p.D, p.A)) / len(sub(p.B, p.A))).toBeCloseTo(2)
    // A sits between B and D.
    expect(Math.sign(p.B[1] - p.A[1])).toBe(-Math.sign(p.D[1] - p.A[1]))
    expect(slope(p.D, p.E)).toBeCloseTo(slope(p.B, p.C))
    const m = measuresOf('bowtie', 'triangle', base, 2)
    expect(m.angles.aP).toBeCloseTo(m.angles.aA)
    expect(m.lengths.DE).toBeCloseTo(2 * m.lengths.BC)
  })
})

describe('altitude to the hypotenuse', () => {
  test('a right angle at C and at D, and the altitude the geometric mean', () => {
    const { base } = baseOf({ layout: 'altitude', AD: '4', BD: '9' })
    const p = pointsOf('altitude', base, 1)
    expect(angleAt(p.C, p.A, p.B)).toBeCloseTo(90)
    expect(angleAt(p.D, p.B, p.C)).toBeCloseTo(90)
    const m = measuresOf('altitude', 'triangle', base, 1)
    expect(m.lengths.CD).toBeCloseTo(6)
    expect(m.lengths.CA ** 2).toBeCloseTo(4 * 13)
    expect(m.angles.aCA).toBeCloseTo(m.angles.aB)
    expect(m.angles.aCB).toBeCloseTo(m.angles.aA)
  })

  test('not to scale, neither part is more than two and a half times the other', () => {
    const { base } = baseOf({ layout: 'altitude', AD: '1', BD: '20' })
    const p = pointsOf('altitude', base, 1, { notToScale: true })
    expect(len(sub(p.B, p.D)) / len(sub(p.D, p.A))).toBeCloseTo(2.5)
    expect(angleAt(p.C, p.A, p.B)).toBeCloseTo(90)
  })
})

describe('shadows and a mirror', () => {
  test('separate shadows: upright objects and parallel rays', () => {
    const { base } = baseOf({ layout: 'shadow', PQ: '6', PR: '4', k: '5' })
    const p = pointsOf('shadow', base, 5)
    expect(angleAt(p.P, p.Q, p.R)).toBeCloseTo(90)
    expect(angleAt(p.S, p.T, p.U)).toBeCloseTo(90)
    expect(slope(p.T, p.U)).toBeCloseTo(slope(p.Q, p.R))
    expect(len(sub(p.T, p.S))).toBeCloseTo(30)
    expect(len(sub(p.U, p.S))).toBeCloseTo(20)
  })

  test('shared shadows: one ray from the taller top passes through the shorter top', () => {
    for (const k of [3, 0.5]) {
      const { base } = baseOf({ layout: 'shadow', shared: '1', PQ: '6', PR: '4', k: String(k) })
      const p = pointsOf('shadow', base, k, { shared: true })
      expect(cross(p.R, p.Q, p.T)).toBeCloseTo(0)
      expect(len(sub(p.R, p.P))).toBeCloseTo(4)
      expect(len(sub(p.R, p.S))).toBeCloseTo(4 * k)
    }
  })

  test('a mirror makes equal angles, and each distance runs to the mirror', () => {
    const { base } = baseOf({ layout: 'mirror', PQ: '5', PM: '4', k: '3' })
    const m = measuresOf('mirror', 'triangle', base, 3)
    expect(m.angles.aMQ).toBeCloseTo(m.angles.aMT)
    expect(m.lengths.PM).toBeCloseTo(4)
    expect(m.lengths.SM).toBeCloseTo(12)
    expect(m.lengths.ST).toBeCloseTo(15)
  })
})

describe('every opening figure', () => {
  const cases: [string, string][] = [...LAYOUTS.filter((l) => l !== 'side').map((l) => [l, 'triangle'] as [string, string]), ...SHAPES.map((sh) => ['side', sh] as [string, string])]
  test.each(cases)('%s %s draws', (layout, shape) => {
    const s = cleanSettings(defaultsFor(layout as never, shape as never))
    const read = readSimilar(s)
    expect(read.problem).toBeNull()
    expect(read.problems).toEqual({})
    const figure = buildSimilar(s, read.base as Base, read.k!)
    expect(figure.frame.w).toBeGreaterThan(100)
    expect(figure.frame.h).toBeGreaterThan(80)
    const labels = figure.pieces.flatMap((p) => p.piece.labels)
    expect(labels.length).toBeGreaterThan(0)
    for (const l of labels) expect(Number.isFinite(l.cx) && Number.isFinite(l.cy)).toBe(true)
  })
})
