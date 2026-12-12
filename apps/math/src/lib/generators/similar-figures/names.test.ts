import { describe, expect, test } from 'vitest'
import { namerOf } from './names.js'
import { LAYOUTS, partsOf, type LayoutId, type ShapeId } from './parts.js'

function namer(layout: LayoutId, names: Record<string, string>, shape: ShapeId = 'triangle', shared = false) {
  const parts = partsOf(layout, shape, shared)
  const n = namerOf(layout, shape, parts, (p) => names[p] ?? '')
  const length = (id: string) => parts.lengths.find((l) => l.id === id)!
  const angle = (id: string) => parts.angles.find((a) => a.id === id)!
  const point = (id: string) => parts.points.find((p) => p.id === id)!
  return { n, parts, length, angle, point }
}

describe('what a part is called', () => {
  test('by the names the teacher gave its points', () => {
    const { n, length, angle, point } = namer('side', { A: 'A', B: 'B', C: 'C', P: 'D', Q: 'E', R: 'F' })
    expect(n.full(length('PQ'))).toBe('Side DE')
    expect(n.full(angle('Q'))).toBe('∠E')
    expect(n.point(point('R'))).toBe('Point F')
    expect(n.matching(length('AB'))).toBe('side AB on the first triangle')
    expect(n.matching(length('PQ'))).toBe('side DE on the copy')
    expect(n.matching(point('A'))).toBe('point A on the first triangle')
  })

  test('with the copy’s names cleared, by its place on the copy, never by the letters it is kept under', () => {
    const { n, length, angle, point } = namer('side', { A: 'A', B: 'B', C: 'C' })
    expect(n.full(length('PQ'))).toBe('Side 1 of the copy')
    expect(n.full(length('QR'))).toBe('Side 2 of the copy')
    expect(n.full(angle('P'))).toBe('Angle 1 of the copy')
    expect(n.point(point('Q'))).toBe('Corner 2 of the copy')
    expect(n.matching(length('PQ'))).toBe('side 1 of the copy')
    // The first figure keeps its names.
    expect(n.full(length('AB'))).toBe('Side AB')
  })

  test('a copy’s part takes the number of the part it matches', () => {
    const { n, angle, point, length } = namer('nested', {})
    expect(n.full(angle('aD'))).toBe('Angle 2 of the copy')
    expect(n.matching(angle('aB'))).toBe('angle 2 of the first triangle')
    expect(n.point(point('E'))).toBe('Corner 2 of the copy')
    expect(n.full(length('DE'))).toBe('Side 2 of the copy')
  })

  test('a quadrilateral’s first figure is “the first figure”', () => {
    const { n, length } = namer('side', {}, 'square')
    expect(n.full(length('BC'))).toBe('Side 2 of the first figure')
    expect(n.short(length('BC'))).toBe('side 2')
  })

  test('by what it is, when it is something', () => {
    expect(namer('altitude', {}).n.full(namer('altitude', {}).length('CD'))).toBe('The altitude')
    const shadow = namer('shadow', {})
    expect(shadow.n.full(shadow.length('SU'))).toBe('The second object’s shadow')
    const mirror = namer('mirror', { P: 'P', Q: 'Q' })
    expect(mirror.n.full(mirror.length('PQ'))).toBe('PQ, the first object')
  })

  test('an angle goes by its corner alone only when no other angle shares the corner', () => {
    const bowtie = namer('bowtie', { A: 'A' })
    expect(bowtie.n.full(bowtie.angle('aA'))).toBe('Angle 1 of the first triangle')
    expect(bowtie.n.full(bowtie.angle('aP'))).toBe('Angle 1 of the copy')
    const nested = namer('nested', { D: 'D' })
    expect(nested.n.full(nested.angle('aD'))).toBe('∠D')
  })

  test('with every name cleared, no layout shows the letters its parts are kept under', () => {
    for (const layout of LAYOUTS) {
      for (const shape of (layout === 'side' ? ['triangle', 'square'] : ['triangle']) as ShapeId[]) {
        for (const shared of layout === 'shadow' ? [false, true] : [false]) {
          const { n, parts } = namer(layout, {}, shape, shared)
          const all = [...parts.lengths.map(n.full), ...parts.angles.map(n.full), ...parts.points.map(n.point), ...parts.lengths.map(n.short)]
          for (const name of all) expect(name.slice(1), `${layout} ${shape}: ${name}`).not.toMatch(/\b[A-Z]{1,2}\b|∠/)
          // And no two parts of a figure share a name.
          const full = [...parts.lengths.map(n.full), ...parts.angles.map(n.full), ...parts.points.map(n.point)]
          const dupes = full.filter((x, i) => full.indexOf(x) !== i)
          expect(dupes, `${layout} ${shape}`).toEqual([])
        }
      }
    }
  })
})
