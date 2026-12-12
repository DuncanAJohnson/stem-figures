import { describe, expect, it } from 'vitest'
import { R, buildProtractor, protractorRows, protractorTicks, type Vec } from './layout'
import { angleStyle, answerLine, protractorSettings, randomAngle, rayDirections, styleAngle, type ProtractorSettings } from './settings'

const make = (patch: Partial<ProtractorSettings> = {}) => protractorSettings.tidy({ ...protractorSettings.defaults, ...patch })

/** The angle between two rays from the vertex at (0, 0), in degrees. */
const between = (a: Vec, b: Vec) => {
  const cos = (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b))
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI
}

describe('the rays', () => {
  it('start on the right-hand 0 and open counterclockwise', () => {
    expect(rayDirections(make({ angle: 65 }))).toEqual([0, 65])
  })

  it('start on the left-hand 0 and open clockwise', () => {
    expect(rayDirections(make({ angle: 130, start: 'left' }))).toEqual([180, 50])
  })

  it('start at any reading', () => {
    expect(rayDirections(make({ angle: 75, start: 'any', from: 30 }))).toEqual([30, 105])
  })

  it('go on round for a second angle beside the first', () => {
    expect(rayDirections(make({ angle: 48, next: 77 }))).toEqual([0, 48, 125])
    expect(rayDirections(make({ angle: 48, next: 77, start: 'left' }))).toEqual([180, 132, 55])
  })

  it('are only the first in draw mode', () => {
    expect(rayDirections(make({ mode: 'draw', angle: 65, next: 30 }))).toEqual([0])
  })

  it('make exactly the angle typed, whatever the turn', () => {
    for (const turn of [0, 20, -73, 180]) {
      const f = buildProtractor(make({ angle: 37, next: 101, turn, cap: 'none' }))
      expect(between(f.rays[0].tip, f.rays[1].tip)).toBeCloseTo(37, 9)
      expect(between(f.rays[1].tip, f.rays[2].tip)).toBeCloseTo(101, 9)
    }
  })

  it('lie along the baseline from 0, turned with it', () => {
    const f = buildProtractor(make({ turn: 20, past: false, cap: 'none' }))
    const [left, right] = f.baseline
    expect(between(f.rays[0].tip, right)).toBeCloseTo(0, 6)
    expect(Math.hypot(...f.rays[0].tip)).toBeCloseTo(R, 9)
    expect(between(left, right)).toBeCloseTo(180, 6)
  })

  it('run past the edge, or stop at it', () => {
    expect(Math.hypot(...buildProtractor(make({ cap: 'none' })).rays[1].tip)).toBeGreaterThan(R)
    expect(Math.hypot(...buildProtractor(make({ cap: 'none', past: false })).rays[1].tip)).toBeCloseTo(R, 9)
  })
})

describe('the protractor', () => {
  it('has a mark at every degree, 5° or 10°, longest at the tens', () => {
    expect(protractorTicks(1)).toHaveLength(181)
    expect(protractorTicks(5)).toHaveLength(37)
    expect(protractorTicks(10)).toHaveLength(19)
    const [ten, one, five] = [protractorTicks(1)[10][1], protractorTicks(1)[11][1], protractorTicks(1)[15][1]]
    expect(ten).toBeGreaterThan(five)
    expect(five).toBeGreaterThan(one)
  })

  it('numbers the inner scale from the right and the outer from the left', () => {
    const rows = protractorRows(make())
    expect(rows.inner.slice(0, 3)).toEqual([[0, 0], [10, 10], [20, 20]])
    expect(rows.outer.slice(0, 3)).toEqual([[0, 180], [10, 170], [20, 160]])
    for (const [d, n] of rows.outer) expect(n).toBe(180 - d)
  })

  it('numbers one scale from the 0 the first ray is on', () => {
    expect(protractorRows(make({ scales: 'one' })).outer.slice(0, 2)).toEqual([[0, 0], [10, 10]])
    expect(protractorRows(make({ scales: 'one', start: 'left' })).outer.slice(0, 2)).toEqual([[0, 180], [10, 170]])
    expect(protractorRows(make({ scales: 'one' })).inner).toEqual([])
  })

  it('numbers every 30° or 90°', () => {
    expect(protractorRows(make({ numbers: '30' })).inner.map(([, n]) => n)).toEqual([0, 30, 60, 90, 120, 150, 180])
    expect(protractorRows(make({ numbers: '90' })).outer.map(([, n]) => n)).toEqual([180, 90, 0])
  })

  it('stands its numbers up along the radius, lifting the ends off the baseline', () => {
    const f = buildProtractor(make())
    const ninety = f.numbers.find((n) => n.row === 'inner' && n.text === '90')!
    expect(ninety.rotate).toBe(0)
    expect(ninety.at[0]).toBeCloseTo(0, 9)
    const zero = f.numbers.find((n) => n.row === 'inner' && n.text === '0')!
    expect(zero.at[1]).toBeLessThan(0)
    expect(zero.rotate).toBeLessThan(90)
  })

  it('frames everything it draws', () => {
    const f = buildProtractor(make({ points: true, label: 'text', turn: 45 }))
    const inside = ([x, y]: Vec) => x >= f.frame.x && y >= f.frame.y && x <= f.frame.x + f.frame.w && y <= f.frame.y + f.frame.h
    for (const r of f.rays) expect(inside(r.tip)).toBe(true)
    for (const l of f.labels) expect(inside([l.cx, l.cy])).toBe(true)
  })
})

describe('points and labels', () => {
  it('put a point on each ray and at the vertex, each with its letter', () => {
    const f = buildProtractor(make({ points: true }))
    expect(f.pointSpots).toHaveLength(2)
    expect(f.labels.map((l) => l.part).sort()).toEqual(['pt:1', 'pt:2', 'pt:v'])
  })

  it('label each angle in its arc', () => {
    const f = buildProtractor(make({ angle: 48, next: 77, label: 'text' }))
    expect(f.arcs).toHaveLength(2)
    expect(f.labels.map((l) => l.part)).toEqual(['angle:1', 'angle:2'])
  })

  it('leave the arc and its label off when the arc is', () => {
    const f = buildProtractor(make({ arc: false, label: 'measure' }))
    expect(f.arcs).toHaveLength(0)
    expect(f.labels).toHaveLength(0)
  })
})

describe('the answer key', () => {
  it('gives the angle', () => {
    expect(answerLine(make())).toBe('Angle: 65°, on the inner scale')
    expect(answerLine(make({ scales: 'one', angle: 120 }))).toBe('Angle: 120°')
  })

  it('says to read an angle opening to the left on the outer scale', () => {
    expect(answerLine(make({ angle: 130, start: 'left', label: 'text' }))).toBe('x = 130°, on the outer scale')
  })

  it('gives both readings when neither ray is on 0', () => {
    expect(answerLine(make({ angle: 75, start: 'any', from: 30 }))).toBe('Readings on the inner scale: 30° and 105° · Angle: 75°')
  })

  it('gives one scale’s readings', () => {
    expect(answerLine(make({ angle: 75, start: 'any', from: 30, scales: 'one' }))).toBe('Readings: 30° and 105° · Angle: 75°')
  })

  it('names angles by their points', () => {
    expect(answerLine(make({ angle: 143, points: true }))).toBe('∠ABC = 143°, on the inner scale')
    expect(answerLine(make({ angle: 48, next: 77, points: true, p1: 'F', vertex: 'G', p2: 'D', p3: 'K' }))).toBe(
      '∠FGD = 48°, on the inner scale · ∠DGK = 77° · ∠FGK = 125°',
    )
  })

  it('says where to draw the second ray', () => {
    expect(answerLine(make({ mode: 'draw' }))).toBe('Angle: 65° · Second ray through 65° on the inner scale')
    expect(answerLine(make({ mode: 'draw', start: 'left', angle: 40 }))).toBe('Angle: 40° · Second ray through 40° on the outer scale')
    expect(answerLine(make({ mode: 'draw', start: 'any', from: 20, angle: 40 }))).toBe(
      'Angle: 40° · Second ray through 60° on the inner scale (20° + 40°)',
    )
  })
})

describe('the settings', () => {
  it('round trip through the page address', () => {
    const s = make({ mode: 'draw', angle: 47, start: 'any', from: 12, turn: -30, scales: 'one', marks: '5', numbers: '30', past: false, cap: 'circle', points: true, p1: 'P', titleMode: 'text', title: 'Draw it', answerKey: true, labelSize: 'large' })
    const back = protractorSettings.fromParams(new URLSearchParams(protractorSettings.toQuery(s)))
    expect(back).toEqual(s)
  })

  it('leave the defaults out of the address', () => {
    expect(protractorSettings.toQuery(protractorSettings.defaults)).toBe('')
  })

  it('keep the angles whole and on the protractor', () => {
    expect(make({ angle: 64.6 }).angle).toBe(65)
    expect(make({ angle: 300 }).angle).toBe(179)
    expect(make({ angle: 150, next: 60 }).next).toBe(30)
    expect(make({ start: 'any', from: 120, angle: 75 }).from).toBe(105)
    // A first ray's reading is only held to the angle when it's used.
    expect(make({ start: 'right', from: 120, angle: 75 }).from).toBe(120)
  })

  it('read nonsense as the defaults', () => {
    const s = protractorSettings.fromParams(new URLSearchParams('angle=abc&start=up&marks=2&cap=star'))
    expect(s).toEqual(protractorSettings.defaults)
  })

  it('pick random angles on the marks, with room left', () => {
    let i = 0
    const randoms = [0, 0.5, 0.999999]
    for (const marks of ['1', '5', '10'] as const) {
      for (const r of randoms) {
        const a = randomAngle(make({ marks }), () => r)
        expect(a % Number(marks)).toBe(0)
        expect(a).toBeGreaterThanOrEqual(10)
        expect(a).toBeLessThanOrEqual(170)
        i++
      }
    }
    expect(randomAngle(make({ start: 'any', from: 100 }), () => 0.999999)).toBeLessThanOrEqual(70)
    expect(i).toBe(9)
  })
})

describe('labels on thin angles', () => {
  type Label = { part: string; cx: number; cy: number; box: { w: number; asc: number; desc: number } }
  const overlap = (a: Label, b: Label) =>
    Math.abs(a.cx - b.cx) < (a.box.w + b.box.w) / 2 && Math.abs(a.cy - b.cy) < (a.box.asc + a.box.desc + b.box.asc + b.box.desc) / 2
  const clashes = (labels: Label[]) => labels.flatMap((a, i) => labels.slice(i + 1).filter((b) => overlap(a, b)).map((b) => `${a.part} ${b.part}`))

  it('keeps two thin angles’ measures apart', () => {
    const { labels } = buildProtractor(make({ angle: 3, next: 5, label: 'measure' }))
    expect(labels.filter((l) => l.part.startsWith('angle:'))).toHaveLength(2)
    expect(clashes(labels)).toEqual([])
  })

  it('keeps the names of points on rays close together apart', () => {
    const { labels } = buildProtractor(make({ angle: 6, next: 2, points: true, p1: 'A', vertex: 'B', p2: 'C', p3: 'D' }))
    expect(clashes(labels)).toEqual([])
  })
})

describe('each angle’s arc and label', () => {
  const angleLabels = (s: ProtractorSettings) => buildProtractor(s).labels.filter((l) => l.part.startsWith('angle:')).map((l) => l.part)

  it('follow the first angle’s in an old link', () => {
    const s = protractorSettings.fromParams(new URLSearchParams('next=40&label=text'))
    expect(angleStyle(s, 1)).toEqual({ arc: true, label: 'text', text: 'y' })
    expect(angleLabels(s)).toEqual(['angle:1', 'angle:2'])
    expect(answerLine(s)).toBe('x = 65°, on the inner scale · y = 40° · x + y = 105°')
  })

  it('are set apart when the first angle changes', () => {
    const s = make({ next: 40, label: 'text' })
    const changed = make({ ...s, ...styleAngle(s, 0, { label: 'measure' }) })
    expect(angleStyle(changed, 0).label).toBe('measure')
    expect(angleStyle(changed, 1)).toEqual({ arc: true, label: 'text', text: 'y' })
    // With no second angle, nothing else goes in the address.
    expect(styleAngle(make(), 0, { label: 'measure' })).toEqual({ arc: true, label: 'measure' })
  })

  it('are each their own', () => {
    const s = make({ next: 40, ...styleAngle(make({ next: 40 }), 1, { label: 'measure' }) })
    expect(angleStyle(s, 0).label).toBe('none')
    expect(angleLabels(s)).toEqual(['angle:2'])
    const back = protractorSettings.fromParams(new URLSearchParams(protractorSettings.toQuery(s)))
    expect(back).toEqual(s)
  })

  it('bring the arc with a label, and take the label with the arc', () => {
    const s = make({ arc: false })
    expect(styleAngle(s, 0, { label: 'text' })).toMatchObject({ arc: true, label: 'text' })
    expect(styleAngle(make({ label: 'measure' }), 0, { arc: false })).toMatchObject({ arc: false, label: 'none' })
    expect(styleAngle(s, 1, { arc: false })).toEqual({ arc2: 'off', label2: 'none' })
  })
})

describe('what can be clicked', () => {
  const pick = (s: ProtractorSettings) => buildProtractor(s).pick

  it('is each angle, and a place for a point on each ray and at the vertex', () => {
    expect(pick(make({ next: 40 })).angles.map((a) => [a.key, a.measure])).toEqual([['1', 65], ['2', 40]])
    expect(pick(make({ next: 40 })).spots.map((p) => p.key)).toEqual(['v', 'p1', 'p2', 'p3'])
    expect(pick(make({ mode: 'draw' })).angles).toEqual([])
    expect(pick(make({ mode: 'draw' })).spots.map((p) => p.key)).toEqual(['v', 'p1'])
  })

  it('takes in a label beside a thin angle, and opens its popup there', () => {
    const s = make({ angle: 3, next: 5, label: 'measure' })
    const f = buildProtractor(s)
    for (const [i, a] of f.pick.angles.entries()) {
      const label = f.labels.find((l) => l.part === `angle:${i + 1}`)!
      expect(a.anchor).toEqual([label.cx, label.cy])
      expect(a.wedge).toContain(' M')
    }
    // A label between the rays is inside the wedge already.
    expect(buildProtractor(make({ label: 'measure' })).pick.angles[0].wedge).not.toContain(' M')
  })

  it('puts a point’s place where its point is drawn', () => {
    const f = buildProtractor(make({ points: true }))
    expect(f.pick.spots.slice(1).map((p) => p.at)).toEqual(f.pointSpots)
  })
})
