import { describe, expect, test } from 'vitest'
import { cross, dot, len, sub, type Vec } from '$lib/shapes/vec.js'
import { bisectorFoot, centroid, circumcenter, exitAlong, footOn, incenter, midpoint, orthocenter } from './geometry.js'
import { buildCenters, touches } from './layout.js'
import { cleanSettings, readTriangle, type RawSettings } from './settings.js'

const [A, B, C]: Vec[] = [[0, 0], [10, 0], [3, 7]]
const close = (p: Vec, q: Vec, tol = 1e-9) => expect(len(sub(p, q))).toBeLessThan(tol)
/** How far p is from the line through a and b. */
const off = (p: Vec, a: Vec, b: Vec) => Math.abs(cross(sub(b, a), sub(p, a))) / len(sub(b, a))

describe('the centers', () => {
  test('the circumcenter is the same distance from every corner', () => {
    const O = circumcenter(A, B, C)
    expect(len(sub(O, A))).toBeCloseTo(len(sub(O, B)), 9)
    expect(len(sub(O, A))).toBeCloseTo(len(sub(O, C)), 9)
  })

  test('the incenter is the same distance from every side', () => {
    const I = incenter(A, B, C)
    expect(off(I, A, B)).toBeCloseTo(off(I, B, C), 9)
    expect(off(I, A, B)).toBeCloseTo(off(I, C, A), 9)
  })

  test('the centroid is two thirds of the way along each median', () => {
    const G = centroid(A, B, C)
    const D = midpoint(B, C)
    close(sub(G, A), [(2 / 3) * (D[0] - A[0]), (2 / 3) * (D[1] - A[1])])
  })

  test('the orthocenter is on every altitude', () => {
    const H = orthocenter(A, B, C)
    expect(dot(sub(H, A), sub(C, B))).toBeCloseTo(0, 9)
    expect(dot(sub(H, B), sub(A, C))).toBeCloseTo(0, 9)
    expect(dot(sub(H, C), sub(B, A))).toBeCloseTo(0, 9)
  })

  test('an obtuse triangle’s orthocenter and circumcenter are outside it, a right triangle’s on it', () => {
    const [P, Q, R]: Vec[] = [[0, 0], [10, 0], [2, 2]]
    expect(orthocenter(P, Q, R)[1]).toBeGreaterThan(2)
    expect(circumcenter(P, Q, R)[1]).toBeLessThan(0)
    close(orthocenter([0, 0], [4, 0], [0, 3]), [0, 0])
    close(circumcenter([0, 0], [4, 0], [0, 3]), [2, 1.5])
  })

  test('an angle bisector splits the side across in the ratio of the sides next to it', () => {
    const F = bisectorFoot(A, B, C)
    expect(len(sub(F, B)) / len(sub(F, C))).toBeCloseTo(len(sub(A, B)) / len(sub(A, C)), 9)
  })

  test('a foot is at right angles, and a ray leaves the triangle on a side', () => {
    const { at, t } = footOn(C, A, B)
    close(at, [3, 0])
    expect(t).toBeCloseTo(0.3)
    expect(exitAlong([5, 0], [0, 1], [A, B, C])).toBeCloseTo(5, 9) // up from (5, 0) to side BC at (5, 5)
  })
})

const build = (raw: RawSettings) => {
  const s = cleanSettings(raw)
  const read = readTriangle(s)
  return { s, figure: buildCenters(s, read.triangle!, read.given) }
}
/** Does the segment pass through p (within the drawing's rounding)? */
const through = (p: Vec, [a, b]: [Vec, Vec]) => off(p, a, b) < 1e-6

describe('the figure', () => {
  test('the perpendicular bisectors meet at the circumcenter, square to the sides', () => {
    const { figure } = build({})
    const bisectors = figure.lines.filter((l) => l.part.startsWith('b'))
    expect(bisectors).toHaveLength(3)
    for (const l of bisectors) expect(through(figure.center!, [l.from, l.to])).toBe(true)
    expect(figure.squares).toHaveLength(3)
    expect(figure.ticks).toHaveLength(2 * (1 + 2 + 3)) // both halves of each side
    expect(figure.labels.map((l) => l.part).sort()).toEqual(['o', 'pAB', 'pBC', 'pCA', 'vA', 'vB', 'vC'])
  })

  test('an obtuse triangle’s circumcenter is outside, and the circle passes through every corner', () => {
    const { figure } = build({ A: '25', B: '30', circle: '1', spokes: '1' })
    const O = figure.center!
    const [circle] = figure.circles
    for (const c of figure.corners) expect(len(sub(c, O))).toBeCloseTo(circle.r, 6)
    expect(figure.lines.filter((l) => l.part.startsWith('c'))).toHaveLength(3)
    // The frame holds the whole circle.
    expect(figure.frame.y).toBeLessThanOrEqual(O[1] - circle.r)
    expect(figure.frame.y + figure.frame.h).toBeGreaterThanOrEqual(O[1] + circle.r)
  })

  test('the angle bisectors meet at the incenter, with matching arcs on each half', () => {
    const { figure } = build({ center: 'incenter', circle: '1', spokes: '1' })
    const I = figure.center!
    for (const l of figure.lines.filter((l) => l.part.startsWith('b'))) expect(through(I, [l.from, l.to])).toBe(true)
    expect(figure.arcs).toHaveLength(2 * (1 + 2 + 3))
    // The circle touches each side where the segment from the center meets it at right angles.
    for (const l of figure.lines.filter((l) => l.part.startsWith('o'))) expect(len(sub(l.to, I))).toBeCloseTo(figure.circles[0].r, 6)
    expect(figure.squares).toHaveLength(3)
  })

  test('the medians meet two thirds of the way along, with 3x + 8 and x + 6 on the parts', () => {
    const { figure } = build({ center: 'centroid', cALabel: 'text', cAText: '3x+8', oBCLabel: 'text', oBCText: 'x+6' })
    const G = figure.center!
    const medians = figure.lines.filter((l) => l.part.startsWith('m'))
    for (const l of medians) {
      expect(len(sub(G, l.from)) / len(sub(l.to, l.from))).toBeCloseTo(2 / 3, 9)
      close(l.to, midpoint(...(figure.corners.filter((c) => len(sub(c, l.from)) > 1e-9) as [Vec, Vec])), 1e-9)
    }
    const [long, short] = ['cA', 'oBC'].map((id) => figure.labels.find((l) => l.part === id)!)
    expect(long && short).toBeTruthy()
    // On the same side of the median.
    expect(dot(long.across, short.across)).toBeGreaterThan(0)
  })

  test('an obtuse triangle’s altitudes meet outside it, with its sides and altitudes run on in dashes', () => {
    const { figure } = build({ center: 'orthocenter', A: '25', B: '30' })
    const H = figure.center!
    const [Ap, Bp, Cp] = figure.corners
    expect(off(H, Ap, Bp)).toBeGreaterThan(off(Cp, Ap, Bp)) // past C, outside
    expect(figure.extensions.length).toBe(5) // two sides run on, and all three altitudes on to H
    for (const [, q] of figure.extensions.slice(2)) close(q, H, 1e-9)
    expect(figure.squares).toHaveLength(3)
  })

  test('a right triangle’s orthocenter is its right angle’s corner, named there', () => {
    const { figure } = build({ center: 'orthocenter', A: '', B: '90', AB: '3', BC: '4' })
    close(figure.center!, figure.corners[1], 1e-6)
    expect(figure.dots).toHaveLength(0)
    expect(figure.labels.find((l) => l.part === 'vB')!.box.items.length).toBeGreaterThan(1)
    expect(figure.labels.some((l) => l.part === 'o')).toBe(false)
  })

  test('a midsegment joins two midpoints, parallel to the third side and half as long', () => {
    const { figure } = build({ center: 'midsegment', midsegment: 'AB', mABLabel: 'measure' })
    const [m] = figure.lines.filter((l) => l.part === 'mAB')
    const [Ap, Bp] = figure.corners
    const d = sub(m.to, m.from)
    expect(cross(d, sub(Bp, Ap))).toBeCloseTo(0, 6)
    expect(len(d) / len(sub(Bp, Ap))).toBeCloseTo(0.5, 9)
    expect(figure.arrows).toHaveLength(2) // one on the midsegment, one on AB
    expect(figure.ticks).toHaveLength(2 * (1 + 2))
    expect(figure.labels.find((l) => l.part === 'mAB')).toBeTruthy()
  })

  test('marks off leaves no ticks, arcs, arrows or squares', () => {
    for (const center of ['circumcenter', 'incenter', 'centroid', 'orthocenter', 'midsegment']) {
      const { figure } = build({ center, marks: '0', spokes: '1', midsegment: 'all' })
      expect([figure.ticks, figure.arcs, figure.arrows, figure.squares].map((m) => m.length)).toEqual([0, 0, 0, 0])
    }
  })
})

describe('marks and labels set on the figure', () => {
  test('a segment’s ticks replace the construction’s, and any segment can have them', () => {
    const { figure } = build({ ABaTicks: '0', spokes: '1', cATicks: '2', cBTicks: '2' })
    expect(figure.segmentTicks).toMatchObject({ ABa: 0, ABb: 1, BCa: 2, cA: 2, cB: 2, cC: 0 })
    expect(figure.ticks).toHaveLength(1 + 2 * 2 + 2 * 3 + 2 + 2)
    // Set by the teacher, they stay with marks off; the construction's go.
    expect(build({ marks: '0', spokes: '1', cATicks: '2' }).figure.ticks).toHaveLength(2)
  })

  test('a side not split into parts can have ticks; a split one has them on its parts', () => {
    expect(build({ center: 'incenter', ABTicks: '2' }).figure.ticks).toHaveLength(2)
    expect(build({ ABTicks: '2' }).figure.ticks).toHaveLength(2 * (1 + 2 + 3))
  })

  test('an angle can be labeled and given arcs, its label clear of the lines from its corner', () => {
    const { figure } = build({ center: 'centroid', ALabel: 'measure', BLabel: 'text', BText: 'x', CArcs: '2' })
    expect(figure.labels.filter((l) => ['A', 'B', 'C'].includes(l.part)).map((l) => [l.part, l.box.items.map((i) => ('text' in i ? i.text : '')).join('')])).toEqual([
      ['A', '50°'],
      ['B', 'x'],
    ])
    expect(figure.arcs).toHaveLength(1 + 1 + 2)
    // The label at A sits off the median from A.
    const A = figure.corners[0]
    const median = figure.lines.find((l) => l.part === 'mA')!
    const label = figure.labels.find((l) => l.part === 'A')!
    expect(off([label.cx, label.cy], A, median.to)).toBeGreaterThan(8)
  })

  test('the incenter’s bisected angles keep their own arcs, and a right angle its square', () => {
    expect(build({ center: 'incenter', AArcs: '3' }).figure.arcs).toHaveLength(2 * (1 + 2 + 3))
    const right = build({ A: '', B: '90', AB: '6', BC: '8', BLabel: 'measure', BArcs: '2' }).figure
    expect(right.arcs).toHaveLength(0)
    expect(right.labels.some((l) => l.part === 'B')).toBe(true)
  })
})

describe('right-angle squares clicked off one at a time', () => {
  test('each square is named by the side its line meets, and one clicked off goes while the rest stay', () => {
    const all = build({}).figure
    expect(all.rightAngles.map((r) => [r.id, r.shown])).toEqual([['AB', true], ['BC', true], ['CA', true]])
    const one = build({ noSquares: 'BC' }).figure
    expect(one.squares).toHaveLength(2)
    expect(one.rightAngles.find((r) => r.id === 'BC')!.shown).toBe(false)
  })

  test('the orthocenter’s squares at the altitudes’ feet, and a right angle’s own at its corner', () => {
    expect(build({ center: 'orthocenter', noSquares: 'AB' }).figure.squares).toHaveLength(2)
    const right = build({ center: 'orthocenter', A: '', B: '90', AB: '3', BC: '4' }).figure
    expect(right.rightAngles.map((r) => r.id).sort()).toEqual(['B', 'CA'])
    const bare = build({ center: 'orthocenter', A: '', B: '90', AB: '3', BC: '4', noSquares: 'B' }).figure
    expect(bare.squares).toHaveLength(1)
  })

  test('the incenter’s squares where its segments meet the sides', () => {
    expect(build({ center: 'incenter', spokes: '1', noSquares: 'AB,CA' }).figure.squares).toHaveLength(1)
  })

  test('Marks off still hides them all', () => {
    expect(build({ marks: '0', noSquares: 'AB' }).figure.squares).toHaveLength(0)
  })
})

describe('names clear of the lines', () => {
  test('a box touches a segment that runs through or near it, and not one well away', () => {
    const box = { w: 10, asc: 8, desc: 2 }
    expect(touches(box, [0, 0], [-20, 0], [20, 0], 3)).toBe(true)
    expect(touches(box, [0, 0], [-20, 7], [20, 7], 3)).toBe(true) // within the gap
    expect(touches(box, [0, 0], [-20, 9], [20, 9], 3)).toBe(false)
    expect(touches(box, [0, 0], [20, -20], [20, 20], 3)).toBe(false)
  })

  test('an obtuse triangle’s corner names stay off the dashed lines of its orthocenter', () => {
    for (const raw of [{ A: '110', B: '30' }, { A: '25', B: '30' }, { A: '30', B: '120' }, { A: '15', B: '20' }]) {
      const { figure } = build({ center: 'orthocenter', ...raw })
      const segments: [Vec, Vec][] = [
        ...figure.extensions,
        ...figure.lines.map((l) => [l.from, l.to] as [Vec, Vec]),
        ...[0, 1, 2].map((i) => [figure.corners[i], figure.corners[(i + 1) % 3]] as [Vec, Vec]),
      ]
      for (const l of figure.labels.filter((l) => /^[vf][ABC]$/.test(l.part))) {
        for (const [p, q] of segments) expect(touches(l.box, [l.cx, l.cy], p, q, 1), `${l.part} in ${JSON.stringify(raw)}`).toBe(false)
      }
    }
  })
})

