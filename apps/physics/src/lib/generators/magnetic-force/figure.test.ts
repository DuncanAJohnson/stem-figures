import { describe, expect, test } from 'vitest'
import { buildFigure, HEIGHT, WIDTH, type MagneticFigure, type Piece } from './figure'
import { SETUPS, magneticSettings, type MagneticSettings } from './settings'

const make = (s: Partial<MagneticSettings>): MagneticFigure => buildFigure(magneticSettings.tidy({ ...magneticSettings.defaults, ...s }))
const of = <T extends Piece['t']>(f: MagneticFigure, t: T) => f.pieces.filter((p): p is Extract<Piece, { t: T }> => p.t === t)
const labelTexts = (f: MagneticFigure) => f.labels.map((l) => l.label.text)
/** The magnetic force: the vector that isn't the weight, normal force or tension, by its label. */
const forceVector = (f: MagneticFigure) => {
  const vectors = of(f, 'vector')
  return vectors[vectors.length - 1]
}
const dir = (v: { x1: number; y1: number; x2: number; y2: number }) => ({ x: Math.sign(Math.round(v.x2 - v.x1)), y: Math.sign(Math.round(v.y2 - v.y1)) })

describe('every setup', () => {
  test.each(SETUPS)('%s keeps its drawing and labels on the figure', (setup) => {
    const f = make({ setup })
    for (const p of f.extent) {
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThanOrEqual(WIDTH)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(HEIGHT)
    }
    expect(labelTexts(f)).toEqual(expect.arrayContaining(['I', 'B']))
  })
  test.each(SETUPS)('%s keeps it on the figure at the extremes of its angles', (setup) => {
    for (const s of [{ slope: 10, hangAngle: 5 }, { slope: 35, hangAngle: 40 }]) {
      for (const p of make({ setup, ...s }).extent) {
        expect(p.x).toBeGreaterThanOrEqual(0)
        expect(p.x).toBeLessThanOrEqual(WIDTH)
        expect(p.y).toBeGreaterThanOrEqual(0)
        expect(p.y).toBeLessThanOrEqual(HEIGHT)
      }
    }
  })
})

describe('the force as drawn', () => {
  test('points the true way, or the other way when reversed', () => {
    expect(dir(forceVector(make({})).v)).toEqual({ x: 0, y: -1 })
    expect(dir(forceVector(make({ forceShown: 'reverse' })).v)).toEqual({ x: 0, y: 1 })
    expect(dir(forceVector(make({ setup: 'rails' })).v)).toEqual({ x: 1, y: 0 })
    expect(dir(forceVector(make({ setup: 'rails', forceShown: 'reverse' })).v)).toEqual({ x: -1, y: 0 })
    expect(dir(forceVector(make({ setup: 'hanging' })).v)).toEqual({ x: -1, y: 0 })
    expect(dir(forceVector(make({ setup: 'poles', northOn: 'right' })).v)).toEqual({ x: 0, y: 1 })
  })
  test('is a circled dot or cross when it points through the page', () => {
    const f = make({ wireField: 'plane', fieldAngle: 90 })
    expect(of(f, 'vector')).toEqual([])
    expect(of(f, 'endOn').filter((p) => p.role === 'force').map((p) => p.mark)).toEqual(['dot'])
    expect(of(make({ wireField: 'plane', fieldAngle: 90, forceShown: 'reverse' }), 'endOn').map((p) => p.mark)).toEqual(['cross'])
  })
  test('is left off when hidden, and when there is none', () => {
    expect(of(make({ forceShown: 'hide' }), 'vector')).toEqual([])
    expect(labelTexts(make({ forceShown: 'hide' }))).not.toContain('F')
    const along = make({ wireField: 'plane', fieldAngle: 0 })
    expect(of(along, 'vector')).toEqual([])
    expect(of(along, 'endOn')).toEqual([])
  })
  test('swings the hanging rod out the way the true force points, even when its arrow is reversed', () => {
    const rodX = (f: MagneticFigure) => of(f, 'endOn').find((p) => p.role === 'current')!.at.x
    const pivotX = (f: MagneticFigure) => of(f, 'support')[0].support.line.x1 + 80
    const left = make({ setup: 'hanging' })
    expect(rodX(left)).toBeLessThan(pivotX(left))
    const right = make({ setup: 'hanging', hangCurrent: 'in' })
    expect(rodX(right)).toBeGreaterThan(pivotX(right))
    const reversed = make({ setup: 'hanging', forceShown: 'reverse' })
    expect(rodX(reversed)).toBeLessThan(pivotX(reversed))
  })
})

describe('the field as drawn', () => {
  test('a field into the page is crosses, out of it dots, reversed the other', () => {
    const marks = (f: MagneticFigure) => new Set(of(f, 'fieldMark').map((p) => p.mark))
    expect(marks(make({}))).toEqual(new Set(['cross']))
    expect(marks(make({ wireField: 'out' }))).toEqual(new Set(['dot']))
    expect(marks(make({ fieldShown: 'reverse' }))).toEqual(new Set(['dot']))
    expect(of(make({ fieldShown: 'hide' }), 'fieldMark')).toEqual([])
    expect(labelTexts(make({ fieldShown: 'hide' }))).not.toContain('B')
  })
  test('between poles runs from N to S, or the other way when reversed', () => {
    const heads = (f: MagneticFigure) => new Set(of(f, 'head').filter((h) => h.role === 'field').map((h) => h.angle))
    expect(heads(make({ setup: 'poles' }))).toEqual(new Set([0]))
    expect(heads(make({ setup: 'poles', northOn: 'right' }))).toEqual(new Set([180]))
    expect(heads(make({ setup: 'poles', fieldShown: 'reverse' }))).toEqual(new Set([180]))
  })
})

describe('the current as drawn', () => {
  test('on a rod seen end-on is a dot or a cross, or nothing when hidden', () => {
    const rod = (f: MagneticFigure) => of(f, 'endOn').find((p) => p.role === 'current')!.mark
    expect(rod(make({ setup: 'incline' }))).toBe('cross')
    expect(rod(make({ setup: 'incline', currentShown: 'reverse' }))).toBe('dot')
    expect(rod(make({ setup: 'incline', currentShown: 'hide' }))).toBe('none')
  })
  test('hidden on the Laplace rails, takes the battery’s + and − with it', () => {
    expect(of(make({ setup: 'rails' }), 'sign')).toHaveLength(2)
    expect(of(make({ setup: 'rails', currentShown: 'hide' }), 'sign')).toEqual([])
    expect(of(make({ setup: 'rails', currentShown: 'hide' }), 'head').filter((h) => h.role === 'current')).toEqual([])
  })
  test('reversed on the rails, turns its arrow but keeps the battery as it is', () => {
    const plus = (f: MagneticFigure) => of(f, 'sign').find((p) => p.plus)!.at.y
    const minus = (f: MagneticFigure) => of(f, 'sign').find((p) => !p.plus)!.at.y
    const shown = make({ setup: 'rails' })
    const reversed = make({ setup: 'rails', currentShown: 'reverse' })
    expect(plus(shown)).toBeLessThan(minus(shown))
    expect(plus(reversed)).toBeLessThan(minus(reversed))
    const angle = (f: MagneticFigure) => of(f, 'head').find((h) => h.role === 'current')!.angle
    expect(angle(shown)).toBe(90)
    expect(angle(reversed)).toBe(-90)
  })
})

describe('the poles', () => {
  test('are lettered and shaded, or drawn alike with no letters', () => {
    const lettered = make({ setup: 'poles' })
    expect(of(lettered, 'letter').map((l) => l.text)).toEqual(['N', 'S'])
    expect(new Set(of(lettered, 'poly').map((p) => p.fill))).toEqual(new Set(['north', 'south']))
    const plain = make({ setup: 'poles', poleLabels: false })
    expect(of(plain, 'letter')).toEqual([])
    expect(new Set(of(plain, 'poly').map((p) => p.fill))).toEqual(new Set(['object']))
  })
})

describe('labels', () => {
  test('take the vector notation on the field and forces, not the current', () => {
    const f = make({ setup: 'incline', notation: 'arrow' })
    expect(labelTexts(f)).toEqual(expect.arrayContaining(['I', '\\vec{B}', '\\vec{F}', '\\vec{mg}', '\\vec{F}_N']))
  })
  test('that are off are not placed', () => {
    expect(labelTexts(make({ currentLabel: { mode: 'none', text: 'I' } }))).not.toContain('I')
  })
})

describe('the address', () => {
  test('round-trips every setting', () => {
    const s = magneticSettings.tidy({
      ...magneticSettings.defaults,
      setup: 'incline',
      slope: 30,
      inclineField: 'awayFromRails',
      currentShown: 'hide',
      forceShown: 'reverse',
      fieldLabel: { mode: 'text', text: 'B = 0.2 T' },
      notation: 'bold',
    })
    const back = magneticSettings.fromParams(new URLSearchParams(magneticSettings.toQuery(s)))
    expect(magneticSettings.keyOf(back)).toBe(magneticSettings.keyOf(s))
  })
})
