import { describe, expect, test } from 'vitest'
import { exampleDetails } from '$lib/examples/details.server'
import { EXAMPLES } from '$lib/examples/examples'
import { len, sub, type Vec } from '$lib/shapes/vec.js'
import { radiansText, surdOf, trigOf, valueMath, valueText } from './exact.js'
import { buildUnitCircle, toward } from './layout.js'
import { chartAngles, labelState, readAngle } from './read.js'
import { DEFAULT_SETTINGS, QUADRANT_ORDER, QUADRANTS, cleanSettings, settingsFromParams, settingsToQuery, type Settings } from './settings.js'

const params = (q: string) => settingsFromParams(new URLSearchParams(q))
const make = (patch: Partial<Settings>) => cleanSettings({ ...DEFAULT_SETTINGS, ...patch })
const one = (patch: Partial<Settings>) => make({ view: 'angle', ...patch })

describe('exact values', () => {
  test('every special angle’s coordinates are exact, with the signs of their quadrant', () => {
    const coords = (deg: number) => {
      const { cos, sin } = trigOf(deg)
      return `(${valueText(cos)}, ${valueText(sin)})`
    }
    expect([0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330].map(coords)).toEqual([
      '(1, 0)', '(√3/2, 1/2)', '(√2/2, √2/2)', '(1/2, √3/2)', '(0, 1)', '(−1/2, √3/2)', '(−√2/2, √2/2)', '(−√3/2, 1/2)',
      '(−1, 0)', '(−√3/2, −1/2)', '(−√2/2, −√2/2)', '(−1/2, −√3/2)', '(0, −1)', '(1/2, −√3/2)', '(√2/2, −√2/2)', '(√3/2, −1/2)',
    ])
  })

  test('tan is written with the root on top, and is undefined on the y-axis', () => {
    expect([0, 30, 45, 60, 120, 150].map((d) => valueText(trigOf(d).tan!))).toEqual(['0', '√3/3', '1', '√3', '−√3', '−√3/3'])
    expect([trigOf(90).tan, trigOf(270).tan]).toEqual([null, null])
  })

  test('radians are in lowest terms and keep their sign', () => {
    expect([30, 150, 330, 225, 360, -120, 405, 0, 180, 15].map(radiansText)).toEqual(['π/6', '5π/6', '11π/6', '5π/4', '2π', '−2π/3', '9π/4', '0', 'π', 'π/12'])
  })

  test('a value that isn’t a fraction times a root is rounded to hundredths', () => {
    expect(valueMath(Math.cos((100 * Math.PI) / 180))).toBe('-0.17')
    expect(valueMath((5 * Math.sqrt(3)) / 2)).toBe('5sqrt(3)/2')
    expect(surdOf(Math.sqrt(12))).toEqual({ p: 2, q: 1, rad: 3 })
  })
})

describe('the chart', () => {
  test('each family has its angles, and one quadrant has both its ends', () => {
    const count = (family: Settings['family']) => chartAngles({ family, quadrant: 'all' }).length
    expect([count('both'), count('sixths'), count('fourths'), count('fifteen')]).toEqual([16, 12, 8, 24])
    expect(chartAngles({ family: 'both', quadrant: '4' })).toEqual([270, 300, 315, 330, 360])
    expect(chartAngles({ family: 'fourths', quadrant: '2' })).toEqual([90, 135, 180])
  })

  test('a clicked label switches to the other of written and blank; coordinates only at special angles', () => {
    const s = make({ family: 'fifteen', coords: 'blank', switched: ['c0', 'd30'] })
    expect([labelState(s, 'c', 0), labelState(s, 'c', 30), labelState(s, 'd', 30), labelState(s, 'd', 45)]).toEqual(['show', 'blank', 'blank', 'show'])
    expect([labelState(s, 'c', 15), labelState(s, 'd', 15)]).toEqual(['hide', 'show'])
  })

  test('every point is on the circle at its angle', () => {
    for (const q of ['', 'family=fifteen', 'quadrant=3']) {
      const s = params(q)
      const d = buildUnitCircle(s)
      const degs = chartAngles(s)
      const R = len(d.dots[0])
      d.dots.forEach((p, i) => {
        expect(len(p)).toBeCloseTo(R, 9)
        const [ux, uy] = toward(degs[i])
        expect(p[0] / R).toBeCloseTo(ux, 9)
        expect(p[1] / R).toBeCloseTo(uy, 9)
      })
    }
  })

  test('no two labels overlap, angles sit inside the circle and coordinates outside', () => {
    for (const q of ['', 'family=fifteen&tan=show', 'labelSize=large', 'degrees=blank&radians=blank&coords=blank', 'quadrant=1&triangles=1']) {
      const d = buildUnitCircle(params(q))
      const R = len(d.dots[0])
      const rects = d.labels.map((l) => ({ part: l.part, l: l.cx - l.box.w / 2, r: l.cx + l.box.w / 2, t: l.y - l.box.asc, b: l.y + l.box.desc }))
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const [a, b] = [rects[i], rects[j]]
          expect(a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b, `${q}: ${a.part} and ${b.part}`).toBe(false)
        }
        const far = Math.max(...[[rects[i].l, rects[i].t], [rects[i].r, rects[i].t], [rects[i].l, rects[i].b], [rects[i].r, rects[i].b]].map((c) => Math.hypot(c[0], c[1])))
        if (/^[dr]/.test(rects[i].part)) expect(far, `${q}: ${rects[i].part}`).toBeLessThan(R)
        if (/^c/.test(rects[i].part)) expect(Math.hypot(d.labels[i].cx, d.labels[i].cy), `${q}: ${rects[i].part}`).toBeGreaterThan(R)
      }
    }
  })

  test('each reference triangle’s leg drops straight to the x-axis', () => {
    const d = buildUnitCircle(params('quadrant=1&triangles=1'))
    const xs = d.dots.slice(1, -1).map((p) => p[0])
    for (const x of xs) {
      const legs = d.dashed.filter(([a, b]) => Math.abs(a[0] - x) < 1e-9 && Math.abs(b[0] - x) < 1e-9)
      expect(legs.length).toBeGreaterThan(0)
      expect(Math.max(...legs.flat().map((p) => p[1]))).toBeCloseTo(0, 9)
    }
    expect(d.squares).toHaveLength(3)
  })
})

describe('one angle', () => {
  test('in degrees or radians, with its quadrant, reference angle and point', () => {
    const a = readAngle(one({ theta: '150' }))
    expect([a.degrees, a.radians, a.quadrant, a.reference, a.xMath, a.yMath]).toEqual([150, false, 2, 30, '-sqrt(3)/2', '1/2'])
    const b = readAngle(one({ theta: '5pi/6' }))
    expect([b.degrees, b.radians, b.reference]).toEqual([150, true, 30])
    expect(readAngle(one({ theta: '150°' })).degrees).toBe(150)
  })

  test('negative and past a turn, measured to the x-axis', () => {
    const neg = readAngle(one({ theta: '-120' }))
    expect([neg.final, neg.quadrant, neg.reference]).toEqual([240, 3, 60])
    const big = readAngle(one({ theta: '405' }))
    expect([big.final, big.quadrant, big.reference]).toEqual([45, 1, 45])
    expect(readAngle(one({ theta: '330' })).reference).toBe(30)
    expect(readAngle(one({ theta: '90' })).reference).toBeNull()
  })

  test('on a circle of radius r, the point’s coordinates are r times the unit circle’s', () => {
    const a = readAngle(one({ theta: '30', radius: '5' }))
    expect([a.xMath, a.yMath, a.rMath]).toEqual(['5sqrt(3)/2', '5/2', '5'])
  })

  test('from a point, the radius is its distance from the origin', () => {
    const a = readAngle(one({ from: 'point', x: '-3', y: '4' }))
    expect([a.r, a.quadrant, a.xMath, a.yMath]).toEqual([5, 2, '-3', '4'])
    expect(a.degrees).toBeCloseTo(126.8699, 4)
    expect(readAngle(one({ from: 'point', x: '1', y: '1' })).rMath).toBe('sqrt(2)')
  })

  test('what to fix', () => {
    expect(readAngle(one({ theta: '' })).problems.theta).toMatch(/Type an angle/)
    expect(readAngle(one({ theta: 'abc' })).problems.theta).toMatch(/degrees/)
    expect(readAngle(one({ theta: '2000' })).problems.theta).toMatch(/three turns/)
    expect(readAngle(one({ radius: '0' })).problems.radius).toMatch(/more than 0/)
    expect(readAngle(one({ from: 'point', x: '0', y: '0' })).problems.x).toMatch(/origin/)
  })

  test('the point is on the circle, on the terminal side, and its triangle’s leg meets the x-axis at a right angle', () => {
    const d = buildUnitCircle(one({ theta: '150', triangle: 'outline' }))
    const P = d.dots[0]
    expect(len(P)).toBeCloseTo(150, 9)
    expect(Math.atan2(-P[1], P[0]) * (180 / Math.PI)).toBeCloseTo(150, 9)
    const leg = d.strong.find(([a, b]) => a === P && b[1] === 0)!
    expect(leg[1][0]).toBeCloseTo(P[0], 9)
    const [s0, corner, s2] = d.squares[0]
    const [u, v]: Vec[] = [sub(s0, corner), sub(s2, corner)]
    expect(u[0] * v[0] + u[1] * v[1]).toBeCloseTo(0, 9)
  })

  test('the ticks stop short of the arrowheads, so the last one doesn’t crowd a tip', () => {
    const f = buildUnitCircle(params('view=angle&from=point&x=-3&y=4&ticks=1'))
    const tip = Math.max(...f.axes.flat().map(([x]) => x))
    const lastTick = Math.max(...f.ticks.map(([[x]]) => x))
    expect(tip - lastTick).toBeGreaterThan(12 + 8 - 1e-9)
    expect(f.ticks.length).toBe(20)
  })

  test('the turn arrow ends at the terminal side, clockwise for a negative angle, and opens out past a whole turn', () => {
    const end = (q: string) => {
      const t = buildUnitCircle(params(q)).turn!
      return [Math.atan2(-t.head[1][1], t.head[1][0]) * (180 / Math.PI), len(t.head[1])]
    }
    const [dir, r] = end('view=angle&theta=-120')
    expect(dir).toBeCloseTo(-120, 6)
    expect(r).toBeCloseTo(24, 6)
    const [dir2, r2] = end('view=angle&theta=405')
    expect(dir2).toBeCloseTo(45, 6)
    expect(r2).toBeGreaterThan(30)
  })
})

describe('the page address', () => {
  test('the opening figure has a bare address', () => {
    expect(settingsToQuery(cleanSettings({}))).toBe('')
  })

  test('a link comes back the same', () => {
    for (const q of [
      'family=fifteen&quadrant=3&degrees=blank&tan=show&spokes=0&triangles=1&labelSize=large&switch=d180%7Cc210',
      'view=angle&from=point&x=sqrt%283%29&y=-1&circle=0&angleLabel=text&angleText=%CE%B1&refLabel=blank&pointLabel=letters&pointName=Q&triangle=shaded&sides=blank&otherAngle=1&sideNames=1&quadrantNames=1&ticks=1&axisLabels=0',
      'view=angle&theta=-13pi%2F6&radius=3',
    ]) {
      expect(settingsToQuery(params(q))).toBe(q)
    }
  })

  test('the quadrant choices are listed All, then I to IV, and cover every quadrant setting', () => {
    expect(QUADRANT_ORDER.map((q) => QUADRANTS[q])).toEqual(['All', 'I', 'II', 'III', 'IV'])
    expect([...QUADRANT_ORDER].sort()).toEqual(Object.keys(QUADRANTS).sort())
  })

  test('unknown choices and labels that can’t be on a chart are dropped', () => {
    const s = params('family=thirds&quadrant=5&switch=d30|x45|c400|d17|d30')
    expect([s.family, s.quadrant, s.switched]).toEqual(['both', 'all', ['d30']])
  })
})

describe('examples', () => {
  const answers: Record<string, string[] | undefined> = {
    'unit-circle-chart-with-degrees-radians-and-coordinates': undefined,
    'blank-unit-circle-to-fill-in': [
      '30° · π/6 · (√3/2, 1/2)', '45° · π/4 · (√2/2, √2/2)', '60° · π/3 · (1/2, √3/2)', '120° · 2π/3 · (−1/2, √3/2)',
      '135° · 3π/4 · (−√2/2, √2/2)', '150° · 5π/6 · (−√3/2, 1/2)', '210° · 7π/6 · (−√3/2, −1/2)', '225° · 5π/4 · (−√2/2, −√2/2)',
      '240° · 4π/3 · (−1/2, −√3/2)', '300° · 5π/3 · (1/2, −√3/2)', '315° · 7π/4 · (√2/2, −√2/2)', '330° · 11π/6 · (√3/2, −1/2)',
    ],
    'first-quadrant-of-the-unit-circle-with-special-right-triangles': undefined,
    '150-degrees-in-standard-position-with-reference-angle-and-triangle': [
      'θ = 150°, turning counterclockwise', 'Terminal side in quadrant II', 'Reference angle: 30°', 'Point: (−√3/2, 1/2), r = 1',
      'sin θ = 1/2, cos θ = −√3/2, tan θ = −√3/3', 'Coterminal angles: 510° and −210°',
    ],
    'point-p-minus-3-4-on-a-circle-of-radius-5': [
      'θ = 126.87°, turning counterclockwise', 'Terminal side in quadrant II', 'Reference angle: 53.13°', 'Point: (−3, 4), r = 5',
      'sin θ = 4/5, cos θ = −3/5, tan θ = −4/3', 'Coterminal angles: 486.87° and −233.13°',
    ],
    'coterminal-angle-405-degrees-with-a-spiral-arrow': [
      'θ = 405°, turning counterclockwise', 'Terminal side in quadrant I', 'Reference angle: 45°', 'Point: (√2/2, √2/2), r = 1',
      'sin θ = √2/2, cos θ = √2/2, tan θ = 1', 'Coterminal with 45°',
    ],
  }

  test('there are six, each drawn as written, with its answer key', () => {
    const examples = EXAMPLES.filter((e) => e.generator === 'unit-circle')
    expect(examples.map((e) => e.slug)).toEqual(Object.keys(answers))
    for (const e of examples) expect([e.slug, exampleDetails(e).answer?.lines]).toEqual([e.slug, answers[e.slug]])
  })
})
