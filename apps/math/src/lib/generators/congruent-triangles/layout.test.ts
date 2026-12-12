import { describe, expect, test } from 'vitest'
import { len, sub, type Vec } from '$lib/shapes/vec.js'
import { buildPairFigure } from './layout.js'
import { LAYOUTS, PAIRS } from './pair.js'
import { DEFAULT_SETTINGS, cleanSettings, readPair, switchLayout, type Settings } from './settings.js'

const figureFor = (s: Settings) => {
  const read = readPair(s)
  if (!read.pair) throw new Error(read.problem ?? 'no pair')
  return buildPairFigure(s, read as typeof read & { pair: NonNullable<typeof read.pair> })
}

type Label = ReturnType<typeof figureFor>['labels'][number]
const overlapping = (l: Label, m: Label) =>
  Math.abs(l.cx - m.cx) < (l.box.w + m.box.w) / 2 && Math.abs(l.cy - m.cy) < (l.box.asc + l.box.desc + m.box.asc + m.box.desc) / 2
const clashes = (labels: Label[]) => labels.flatMap((l, i) => labels.slice(0, i).filter((m) => overlapping(l, m)).map((m) => `${m.part}/${l.part}`))

const everyMeasure = Object.fromEntries(PAIRS.flatMap((p) => [[`${p}Label1`, 'measure'], [`${p}Label2`, 'measure']]))
const SIZES = ['small', 'medium', 'large'] as const

describe('overlapping triangles: angle labels in the middle', () => {
  const overlap = (more: Record<string, unknown>) => cleanSettings({ ...switchLayout(cleanSettings(DEFAULT_SETTINGS), 'overlap'), ...more })
  const cases = [20, 30, 35, 40, 50, 60, 75, 90, 110, 130].flatMap((a1) =>
    [[9, 5], [9, 7], [9, 8.5], [9, 3], [6, 5]].flatMap(([s12, s31]) => SIZES.map((labelSize) => ({ a1, s12, s31, labelSize }))),
  )

  test.each(cases)('∠$a1°, AB $s12, AD $s31, $labelSize labels: no label sits on another', ({ a1, s12, s31, labelSize }) => {
    const figure = figureFor(overlap({ a1: String(a1), s12: String(s12), s31: String(s31), labelSize, ...everyMeasure }))
    expect(clashes(figure.labels)).toEqual([])
  })

  test('∠D and ∠E each sit nearer their own corner, even typed as expressions', () => {
    for (const a1 of [25, 40, 60]) {
      for (const labelSize of SIZES) {
        const figure = figureFor(overlap({ a1: String(a1), labelSize, A3Label1: 'text', A3Text1: '2x + 10', A3Label2: 'text', A3Text2: '3x − 5', A1Label1: 'measure' }))
        const [d, e] = [figure.triangles[0][2], figure.triangles[1][2]] // △ABD's D and △ACE's E
        const at = (part: string): Vec => {
          const l = figure.labels.find((m) => m.part === part)!
          return [l.cx, l.cy]
        }
        const where = `${a1}°, ${labelSize}`
        expect(clashes(figure.labels), where).toEqual([])
        expect(len(sub(at('acx'), d)), `∠D, ${where}`).toBeLessThan(len(sub(at('acx'), e)))
        expect(len(sub(at('acy'), e)), `∠E, ${where}`).toBeLessThan(len(sub(at('acy'), d)))
      }
    }
  })

  test('a pair whose labels fit is drawn at its usual size', () => {
    const plain = figureFor(overlap({}))
    expect(figureFor(overlap({ A1Label1: 'measure', A2Label1: 'measure', A2Label2: 'measure' })).scale).toBeCloseTo(plain.scale)
  })
})

describe('every layout, every measure shown', () => {
  test.each(LAYOUTS.flatMap((layout) => SIZES.map((labelSize) => ({ layout, labelSize }))))('$layout, $labelSize labels: no label sits on another', ({ layout, labelSize }) => {
    const figure = figureFor(cleanSettings({ ...switchLayout(cleanSettings(DEFAULT_SETTINGS), layout), labelSize, ...everyMeasure }))
    expect(clashes(figure.labels)).toEqual([])
  })
})

/** Whether segment ab passes through a label's box (Liang–Barsky clipping). */
const onSegment = (l: Label, [a, b]: [Vec, Vec]) => {
  const [hw, hh] = [l.box.w / 2, (l.box.asc + l.box.desc) / 2]
  const [x0, x1, y0, y1] = [l.cx - hw, l.cx + hw, l.cy - hh, l.cy + hh]
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  let [t0, t1] = [0, 1]
  for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) {
    if (Math.abs(p) < 1e-12) {
      if (q < 0) return false
    } else if (p < 0) t0 = Math.max(t0, q / p)
    else t1 = Math.min(t1, q / p)
  }
  return t0 <= t1
}
const sideClashes = (figure: ReturnType<typeof figureFor>) => {
  const sides = figure.triangles.flatMap((t) => t.map((p, k) => [p, t[(k + 1) % 3]] as [Vec, Vec]))
  return figure.labels.filter((l) => sides.some((s) => onSegment(l, s))).map((l) => l.part)
}

describe('overlapping triangles with a wide shared angle: thin angles labeled clear of every line', () => {
  const overlap = (more: Record<string, unknown>) => cleanSettings({ ...switchLayout(cleanSettings(DEFAULT_SETTINGS), 'overlap'), ...more })
  const cases = [80, 85, 90, 95, 100, 105, 110, 115, 120].flatMap((a1) =>
    [[9, 5], [9, 7], [9, 8.5], [9, 3], [6, 5]].flatMap(([s12, s31]) => SIZES.map((labelSize) => ({ a1, s12, s31, labelSize }))),
  )

  test.each(cases)('∠$a1°, AB $s12, AD $s31, $labelSize labels: no label on a side or another label', ({ a1, s12, s31, labelSize }) => {
    const figure = figureFor(overlap({ a1: String(a1), s12: String(s12), s31: String(s31), labelSize, ...everyMeasure }))
    expect(clashes(figure.labels)).toEqual([])
    expect(sideClashes(figure)).toEqual([])
  })
})
