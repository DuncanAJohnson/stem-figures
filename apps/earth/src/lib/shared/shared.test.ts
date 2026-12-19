import { describe, expect, it } from 'vitest'
import { alongLine, arrow, pathThrough } from './geom'
import { scaleBar, distanceGrid } from './mapFrame'
import { letter, placeLabel, placeLabels, spreadPoints } from './placement'
import { itemLabel, rowLayout } from './row'
import { defineViews } from './views'

describe('geometry', () => {
  it('writes short paths', () => {
    expect(pathThrough([{ x: 0, y: 0 }, { x: 1.234, y: 5 }], true)).toBe('M0 0L1.2 5Z')
    expect(arrow({ x: 0, y: 0 }, { x: 10, y: 0 }).head.startsWith('M10 0')).toBe(true)
  })
  it('steps along a line', () => {
    const marks = alongLine([{ x: 0, y: 0 }, { x: 100, y: 0 }], 30, 15)
    expect(marks.map((m) => m.at.x)).toEqual([15, 45, 75])
  })
})

describe('placement', () => {
  it('letters past Z', () => {
    expect([letter(0), letter(25), letter(26), letter(27)]).toEqual(['A', 'Z', 'AA', 'AB'])
  })
  it('moves a label off a line', () => {
    const line = { x1: 0, y1: -50, x2: 100, y2: -50 }
    const right = placeLabel({ x: 0, y: 0 }, 'A', 12, 4, {})
    expect(right.at.x).toBeGreaterThan(0)
    const blocked = placeLabel({ x: 0, y: 0 }, 'A', 12, 4, { segments: [{ x1: 8, y1: -100, x2: 8, y2: 100 }, line] })
    expect(blocked.at).not.toEqual(right.at)
    expect(blocked.at.x).toBeLessThan(8 - 4)
  })
  it('keeps labels apart', () => {
    const [a, b] = placeLabels([{ anchor: { x: 0, y: 0 }, text: 'A' }, { anchor: { x: 1, y: 0 }, text: 'B' }], 12, 4, {})
    expect(a.at).not.toEqual(b.at)
  })
  it('spreads lettered points', () => {
    const pts = spreadPoints([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 50, y: 0 }], 2, 10)
    expect(pts).toEqual([{ x: 0, y: 0 }, { x: 50, y: 0 }])
  })
})

describe('map frame', () => {
  it('picks a round scale-bar length', () => {
    const bar = scaleBar(10, 'km', 120)
    expect(bar.length).toBe(1000)
    expect(bar.px).toBe(100)
    expect(bar.ticks.map((t) => t.label)).toEqual(['0', '500', '1,000'])
  })
  it('lays a distance grid', () => {
    const g = distanceGrid({ left: 0, top: 0, width: 400, height: 200, kmPerPx: 10 }, 500)
    expect(g.xs).toEqual([50, 100, 150, 200, 250, 300, 350])
  })
})

describe('row and views', () => {
  it('labels answer choices', () => {
    expect([0, 1, 2, 3].map((i) => itemLabel('parens', i))).toEqual(['(1)', '(2)', '(3)', '(4)'])
    expect(itemLabel('blank', 0)).toBeNull()
  })
  it('centers a short last row', () => {
    const r = rowLayout(6, 50, 10, 4)
    expect(r.rows).toBe(2)
    expect(r.items[4].x).toBeCloseTo(r.items[1].x)
  })
  it('shows a setting only in its views', () => {
    const v = defineViews({ orbit: { name: 'Around the Sun', what: '' }, one: { name: 'One Earth', what: '' } }, { date: ['one'] })
    expect(v.field.fallback).toBe('orbit')
    expect(v.shows('orbit', 'date')).toBe(false)
    expect(v.shows('one', 'date')).toBe(true)
    expect(v.shows('orbit', 'tilt')).toBe(true)
  })
})
