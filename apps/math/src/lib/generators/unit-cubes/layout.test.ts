import { describe, expect, test } from 'vitest'
import { answerLines, buildCubes, cellsOf, countCubes, describe as say, PLAIN, TINT } from './layout.js'
import { cleanSettings } from './settings.js'

const box = (s: Record<string, unknown>) => cleanSettings(s)

describe('which cubes are drawn', () => {
  test('full: every cube', () => {
    expect(countCubes(box({ length: 5, width: 3, height: 4 }))).toEqual({ total: 60, shown: 60 })
  })

  test('partly filled: the bottom layers and a column up the front left', () => {
    const s = box({ length: 4, width: 3, height: 5, fill: 'layers' })
    expect(countCubes(s)).toEqual({ total: 60, shown: 12 + 4 })
    expect(cellsOf(s).filter(([, j]) => j > 0).every(([i, , k]) => i === 0 && k === 0)).toBe(true)
    expect(countCubes({ ...s, layers: 2, column: false }).shown).toBe(24)
    expect(countCubes({ ...s, layers: 9 }).shown).toBe(60)
  })

  test('along the edges: one row each way, sharing their corner cubes', () => {
    expect(countCubes(box({ length: 6, width: 3, height: 4, fill: 'edges' })).shown).toBe(6 + 2 + 3)
    expect(countCubes(box({ length: 1, width: 1, height: 1, fill: 'edges' })).shown).toBe(1)
  })

  test('cubes are painted from the back row forward, bottom to top, left to right', () => {
    const cells = cellsOf(box({ length: 2, width: 2, height: 2 }))
    const key = ([i, j, k]: number[]) => -k * 100 + j * 10 + i
    expect(cells.map(key)).toEqual([...cells.map(key)].sort((a, b) => a - b))
  })
})

describe('the drawing', () => {
  test('only faces not against another cube: front, top and right of the outside', () => {
    const { faces } = buildCubes(box({ length: 4, width: 3, height: 2 }))
    expect(faces.length).toBe(4 * 2 + 4 * 3 + 3 * 2)
  })

  test('the front face is square-on: a cube’s front is a square', () => {
    const { faces } = buildCubes(box({ length: 3, width: 3, height: 3 }))
    const front = faces.find((f) => f.fill === PLAIN.front)!.pts
    const w = front[1][0] - front[0][0]
    expect(front[1][1]).toBe(front[0][1])
    expect(front[2][0]).toBe(front[1][0])
    expect(Math.abs(front[1][1] - front[2][1] - w)).toBeLessThan(0.11)
  })

  test('depth runs back at 45°, at half length', () => {
    const { faces } = buildCubes(box({ length: 1, width: 1, height: 1 }))
    const top = faces.find((f) => f.fill === PLAIN.top)!.pts
    const front = faces.find((f) => f.fill === PLAIN.front)!.pts
    const w = front[1][0] - front[0][0]
    const dx = top[3][0] - top[0][0]
    const dy = top[0][1] - top[3][1]
    expect(Math.abs(dx - dy)).toBeLessThan(0.11)
    expect(Math.abs(Math.hypot(dx, dy) - w / 2)).toBeLessThan(0.2)
  })

  test('the box has three hidden edges, left off when every cube is drawn', () => {
    expect(buildCubes(box({})).edges.filter((e) => e.hidden).length).toBe(0)
    expect(buildCubes(box({})).edges.length).toBe(9)
    expect(buildCubes(box({ fill: 'edges' })).edges.filter((e) => e.hidden).length).toBe(3)
  })

  test('highlighting tints the counted rows only', () => {
    const { faces } = buildCubes(box({ length: 3, width: 2, height: 2, highlight: true }))
    const tinted = faces.filter((f) => Object.values(TINT).includes(f.fill))
    expect(tinted.length).toBeGreaterThan(0)
    expect(tinted.length).toBeLessThan(faces.length)
  })

  test('labels: counts, lengths or nothing on every edge, and any edge left blank', () => {
    const f = buildCubes(box({ blank: 'width' }))
    expect(f.labels.map((l) => l.part)).toEqual(['length', 'height'])
    expect(f.blanks.length).toBe(1)
    const one = buildCubes(box({ length: 1 }))
    expect(one.labels.find((l) => l.part === 'length')!.box.w).toBeLessThan(f.labels[0].box.w)
    expect(buildCubes(box({ labels: 'none' })).labels).toEqual([])
    const asked = buildCubes(box({ labels: 'none', blank: 'height', missing: 'question' }))
    expect(asked.labels.map((l) => l.part)).toEqual(['height'])
    expect(asked.blanks).toEqual([])
  })
})

describe('in words', () => {
  test('the answer key', () => {
    expect(answerLines(box({ length: 5, height: 4 }))).toEqual(['Volume: 5 × 3 × 4 = 60 cubic units'])
    expect(answerLines(box({ length: 4, width: 2, labels: 'length' }))).toEqual(['Volume: 4 × 2 × 3 = 24 cm³'])
    expect(answerLines(box({ length: 5, width: 4, fill: 'layers', layers: 2, column: false, blank: 'height' }))).toEqual([
      'Height: 3 cubes', 'Volume: 5 × 4 × 3 = 60 cubic units', 'Cubes shown: 40', 'Cubes still needed to fill the box: 20',
    ])
    expect(answerLines(box({ length: 4, labels: 'length', unit: 'in', blank: 'length,width', missing: 'question' }))).toEqual([
      'Length: 4 in', 'Width: 3 in', 'Volume: 4 × 3 × 3 = 36 in³',
    ])
  })

  test('the figure’s description', () => {
    expect(say(box({ fill: 'layers' }))).toBe('A box 4 cubes long, 3 wide and 3 high, with its bottom layer of unit cubes and a column up one corner')
  })
})
