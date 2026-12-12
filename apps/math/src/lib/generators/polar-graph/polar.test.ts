import { describe, expect, test } from 'vitest'
import { angleOf, joinEnds, piecesOf, readRow, trace } from './polar.js'

const R = 200 // the drawing's outer ring, with r = 5 there
const place = (t: number, r: number) => ({ x: 40 * r * Math.cos(t), y: -40 * r * Math.sin(t) })
const inDisk = (p: { x: number; y: number }) => Math.hypot(p.x, p.y) <= R + 1e-6
const curveOf = (text: string) => {
  const read = readRow(text)
  if (!read?.curve) throw new Error(`not a curve: ${text}`)
  return read.curve
}
/** Every run of a curve, as drawn over its usual pieces and range. */
const drawn = (text: string) => piecesOf(curveOf(text)).flatMap((p) => joinEnds(trace(p.g, p.range, place, inDisk), p.range))

describe('reading rows', () => {
  test('r = f(θ), typed any way round', () => {
    expect(curveOf('r=1+2cos(θ)').f(0)).toBeCloseTo(3)
    expect(curveOf('r=1+2cos(theta)').f(Math.PI)).toBeCloseTo(-1)
    expect(curveOf('2r=cos(θ)').f(0)).toBeCloseTo(0.5)
    expect(curveOf('r=3').f(1.234)).toBeCloseTo(3)
    expect(curveOf('r=4sin3θ').f(Math.PI / 6)).toBeCloseTo(4)
  })
  test('r² = f(θ) is read as a square', () => {
    const c = curveOf('r^2=9cos(2θ)')
    expect(c.kind).toBe('square')
    expect(c.f(0)).toBeCloseTo(9)
  })
  test('a θ range after a comma', () => {
    expect(curveOf('r=θ,0<=θ<=4pi').range).toEqual({ from: 0, to: 4 * Math.PI })
    expect(curveOf('r=θ, 0 ≤ θ < π').range).toEqual({ from: 0, to: Math.PI })
    expect(readRow('r=θ,0<=θ')?.problem).toMatch(/θ range/)
    expect(readRow('r=θ,2pi<=θ<=pi')?.problem).toMatch(/end after it starts/)
  })
  test('θ = c is a line through the pole', () => {
    expect(readRow('θ=pi/4')?.line).toBeCloseTo(Math.PI / 4)
    expect(readRow('θ=45', 'degrees')?.line).toBeCloseTo(Math.PI / 4)
  })
  test('points, with labels and degrees', () => {
    const read = readRow('A(3,60°),B(-2,pi/6),(1,2)')
    expect(read?.points).toEqual([
      { r: 3, t: Math.PI / 3, numbering: 'degree', name: 'A' },
      { r: -2, t: Math.PI / 6, numbering: 'pi', name: 'B' },
      { r: 1, t: 2, numbering: 'decimal' },
    ])
    // On a graph in degrees, a plain angle is degrees, and one with π still radians.
    expect(readRow('(3,60),(1,pi)', 'degrees')?.points?.map((p) => p.t)).toEqual([Math.PI / 3, Math.PI])
  })
  test('problems', () => {
    expect(readRow('')).toBeNull()
    expect(readRow('y=2x')?.problem).toMatch(/r and θ/)
    expect(readRow('r^3=θ')?.problem).toMatch(/r = … or r² = …/)
    expect(readRow('(1,2,3)')?.problem).toMatch(/\(r, θ\)/)
  })
  test('angles typed in a row', () => {
    expect(angleOf('90°', 'radians')?.t).toBeCloseTo(Math.PI / 2)
    expect(angleOf('90deg', 'radians')?.t).toBeCloseTo(Math.PI / 2)
    expect(angleOf('3pi/2', 'degrees')?.t).toBeCloseTo(1.5 * Math.PI)
  })
  test('degrees read θ in degrees, so sin θ draws the same curve', () => {
    const rad = readRow('r=2cos(θ)')!.curve!
    const deg = readRow('r=2cos(θ)', 'degrees')!.curve!
    for (const t of [0.3, 1.2, 2.5]) expect(deg.f(t)).toBeCloseTo(rad.f(t)!)
  })
})

describe('tracing curves', () => {
  test('a curve that retraces itself is drawn once: odd roses and circles through the pole over 0 to π', () => {
    expect(piecesOf(curveOf('r=4cos(3θ)'))[0].range).toEqual({ from: 0, to: Math.PI })
    expect(piecesOf(curveOf('r=4cos(θ)'))[0].range).toEqual({ from: 0, to: Math.PI })
    // An even rose has 2n petals and needs the whole turn.
    expect(piecesOf(curveOf('r=4sin(2θ)'))[0].range).toEqual({ from: 0, to: 2 * Math.PI })
    expect(piecesOf(curveOf('r=1+2cos(θ)'))[0].range).toEqual({ from: 0, to: 2 * Math.PI })
  })
  test('a lemniscate skips where r² < 0, and its loops close at the pole', () => {
    const runs = drawn('r^2=9cos(2θ)')
    // Two loops, each one run from the pole round and back to it.
    expect(runs).toHaveLength(2)
    for (const run of runs) {
      expect(Math.hypot(run[0].x, run[0].y)).toBeLessThan(0.05)
      expect(Math.hypot(run.at(-1)!.x, run.at(-1)!.y)).toBeLessThan(0.05)
      for (const s of run) expect(9 * Math.cos(2 * s.t)).toBeGreaterThanOrEqual(-1e-9)
    }
    // Every point is on the curve: r² = 9cos 2θ, at its actual angle.
    for (const s of runs.flat()) {
      const [r, a] = [Math.hypot(s.x, s.y) / 40, Math.atan2(-s.y, s.x)]
      expect(r * r).toBeCloseTo(9 * Math.cos(2 * a), 5)
    }
  })
  test('r² = f with no half-turn symmetry is drawn with both square roots', () => {
    expect(piecesOf(curveOf('r^2=θ'))).toHaveLength(2)
    expect(piecesOf(curveOf('r^2=4sin(θ)'))).toHaveLength(2)
    expect(piecesOf(curveOf('r^2=4sin(2θ)'))).toHaveLength(1)
  })
  test('negative r is drawn the opposite way: the limaçon’s inner loop', () => {
    const runs = drawn('r=1+2cos(θ)')
    expect(runs).toHaveLength(1)
    const at = runs[0].find((s) => Math.abs(s.t - Math.PI) < 0.01)!
    // At θ = π, r = −1, which is on the positive x side.
    expect(at.r).toBeCloseTo(-1, 2)
    expect(at.x).toBeGreaterThan(39)
  })
  test('a curve leaving the outer ring stops right on it', () => {
    const runs = drawn('r=θ,0<=θ<=4pi')
    expect(runs).toHaveLength(1)
    expect(Math.hypot(runs[0].at(-1)!.x, runs[0].at(-1)!.y)).toBeCloseTo(R, 3)
  })
  test('a curve is broken at an asymptote, not joined across the pole', () => {
    // r = 0.001 tan θ jumps from big to −big at π/2, but stays small enough to fit.
    const runs = trace((t) => 0.001 * Math.tan(t), { from: 1.5, to: 1.64 }, place, () => true)
    expect(runs.length).toBe(2)
  })
})
