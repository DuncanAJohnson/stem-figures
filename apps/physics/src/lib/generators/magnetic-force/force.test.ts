import { describe, expect, test } from 'vitest'
import { answerLines, cross, currentOf, fieldOf, forceOf, words, type Vec3 } from './force'
import { magneticSettings, type MagneticSettings } from './settings'

const make = (s: Partial<MagneticSettings>): MagneticSettings => magneticSettings.tidy({ ...magneticSettings.defaults, ...s })
const say = (s: Partial<MagneticSettings>) => {
  const settings = make(s)
  return words(forceOf(settings), settings.setup, settings.slope)
}

describe('the cross product', () => {
  test('is right-handed: x × y = z, y × z = x, z × x = y', () => {
    const X = { x: 1, y: 0, z: 0 }
    const Y = { x: 0, y: 1, z: 0 }
    const Z = { x: 0, y: 0, z: 1 }
    expect(cross(X, Y)).toEqual(Z)
    expect(cross(Y, Z)).toEqual(X)
    expect(cross(Z, X)).toEqual(Y)
  })
})

describe('straight wire, field through the page', () => {
  // Current along the page, field into it: the force is the current turned a quarter counterclockwise.
  const cases: [MagneticSettings['wireCurrent'], 'in' | 'out', string][] = [
    ['right', 'in', 'up'],
    ['right', 'out', 'down'],
    ['left', 'in', 'down'],
    ['left', 'out', 'up'],
    ['up', 'in', 'to the left'],
    ['up', 'out', 'to the right'],
    ['down', 'in', 'to the right'],
    ['down', 'out', 'to the left'],
  ]
  test.each(cases)('current %s, field %s: force %s', (wireCurrent, wireField, force) => {
    expect(say({ setup: 'straight', wireCurrent, wireField })).toBe(force)
  })

  test('the default is current to the right in a field into the page, pushed up', () => {
    expect(say({})).toBe('up')
  })
})

describe('straight wire, field along the page', () => {
  test('a field turned counterclockwise from the current pushes the wire out of the page', () => {
    for (const fieldAngle of [30, 60, 90, 150]) expect(say({ wireField: 'plane', wireCurrent: 'right', fieldAngle })).toBe('out of the page')
  })
  test('a field turned clockwise from the current pushes it into the page', () => {
    for (const fieldAngle of [210, 270, 330]) expect(say({ wireField: 'plane', wireCurrent: 'right', fieldAngle })).toBe('into the page')
  })
  test('the same holds whichever way the wire runs', () => {
    expect(say({ wireField: 'plane', wireCurrent: 'up', fieldAngle: 180 })).toBe('out of the page')
    expect(say({ wireField: 'plane', wireCurrent: 'left', fieldAngle: 45 })).toBe('into the page')
    expect(say({ wireField: 'plane', wireCurrent: 'down', fieldAngle: 0 })).toBe('out of the page')
  })
  test('a field along the wire, either way, gives no force', () => {
    expect(say({ wireField: 'plane', wireCurrent: 'right', fieldAngle: 0 })).toBe('none')
    expect(say({ wireField: 'plane', wireCurrent: 'right', fieldAngle: 180 })).toBe('none')
    expect(say({ wireField: 'plane', wireCurrent: 'up', fieldAngle: 270 })).toBe('none')
  })
})

describe('wire between poles', () => {
  // The field runs from N to S; the wire runs front to back.
  const cases: ['toward' | 'away', 'left' | 'right', string][] = [
    ['toward', 'left', 'up'],
    ['toward', 'right', 'down'],
    ['away', 'left', 'down'],
    ['away', 'right', 'up'],
  ]
  test.each(cases)('current %s you, N on the %s: force %s', (polesCurrent, northOn, force) => {
    expect(say({ setup: 'poles', polesCurrent, northOn })).toBe(force)
  })
  test('the field runs from N to S', () => {
    expect(fieldOf(make({ setup: 'poles', northOn: 'left' })).x).toBe(1)
    expect(fieldOf(make({ setup: 'poles', northOn: 'right' })).x).toBe(-1)
  })
})

describe('Laplace rails', () => {
  // + on top: the current runs along the top rail and down the rod.
  const cases: ['top' | 'bottom', 'in' | 'out', string][] = [
    ['top', 'in', 'to the right'],
    ['top', 'out', 'to the left'],
    ['bottom', 'in', 'to the left'],
    ['bottom', 'out', 'to the right'],
  ]
  test.each(cases)('+ on the %s, field %s: force %s', (batteryPlus, railsField, force) => {
    expect(say({ setup: 'rails', batteryPlus, railsField })).toBe(force)
  })
  test('the current runs down the rod from the + rail', () => {
    expect(currentOf(make({ setup: 'rails', batteryPlus: 'top' })).y).toBe(-1)
    expect(currentOf(make({ setup: 'rails', batteryPlus: 'bottom' })).y).toBe(1)
  })
})

describe('inclined rails', () => {
  // The slope rises to the right; the rod is seen end-on.
  const cases: [MagneticSettings['inclineField'], 'in' | 'out', string][] = [
    ['up', 'in', 'to the right'],
    ['up', 'out', 'to the left'],
    ['down', 'in', 'to the left'],
    ['down', 'out', 'to the right'],
    ['awayFromRails', 'in', 'up the slope, along the rails'],
    ['awayFromRails', 'out', 'down the slope, along the rails'],
    ['intoRails', 'in', 'down the slope, along the rails'],
    ['intoRails', 'out', 'up the slope, along the rails'],
  ]
  test.each(cases)('field %s, current %s: force %s', (inclineField, inclineCurrent, force) => {
    for (const slope of [10, 25, 35]) expect(say({ setup: 'incline', inclineField, inclineCurrent, slope })).toBe(force)
  })
})

describe('hanging rod', () => {
  const cases: ['up' | 'down', 'in' | 'out', string][] = [
    ['up', 'in', 'to the right'],
    ['up', 'out', 'to the left'],
    ['down', 'in', 'to the left'],
    ['down', 'out', 'to the right'],
  ]
  test.each(cases)('field %s, current %s: force %s', (hangField, hangCurrent, force) => {
    expect(say({ setup: 'hanging', hangField, hangCurrent })).toBe(force)
  })
})

describe('the force is always at right angles to the current and the field', () => {
  const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z
  test('in every setup', () => {
    const samples: Partial<MagneticSettings>[] = [
      { wireField: 'plane', fieldAngle: 37 },
      { setup: 'poles', polesCurrent: 'away' },
      { setup: 'rails', railsField: 'out' },
      { setup: 'incline', inclineField: 'awayFromRails', slope: 17 },
      { setup: 'hanging', hangField: 'down' },
    ]
    for (const s of samples) {
      const settings = make(s)
      const f = forceOf(settings)
      expect(Math.abs(dot(f, currentOf(settings)))).toBeLessThan(1e-9)
      expect(Math.abs(dot(f, fieldOf(settings)))).toBeLessThan(1e-9)
    }
  })
})

describe('the answer key', () => {
  test('with nothing to find, it gives the force', () => {
    expect(answerLines(make({}))).toEqual(['Force: up'])
  })
  test('gives the true direction of whatever is hidden', () => {
    expect(answerLines(make({ currentShown: 'hide' }))).toEqual(['Current: to the right'])
    expect(answerLines(make({ fieldShown: 'hide', forceShown: 'hide' }))).toEqual(['Field: into the page', 'Force: up'])
  })
  test('says which arrow is reversed, with its true direction', () => {
    expect(answerLines(make({ forceShown: 'reverse' }))).toEqual(['Force: up (shown reversed)'])
    expect(answerLines(make({ setup: 'rails', currentShown: 'reverse' }))).toEqual(['Current: down the page (shown reversed)'])
  })
  test('names the poles when their letters are off', () => {
    expect(answerLines(make({ setup: 'poles', poleLabels: false }))).toEqual(['Poles: N on the left, S on the right'])
  })
  test('says there is no force when the current runs along the field', () => {
    expect(answerLines(make({ wireField: 'plane', fieldAngle: 0 }))).toEqual(['Force: none, the current runs along the field'])
  })
  test('words the poles and the slope the way their figures show them', () => {
    expect(answerLines(make({ setup: 'poles', currentShown: 'hide' }))).toEqual(['Current: toward you, out of the page'])
    expect(answerLines(make({ setup: 'incline', inclineField: 'awayFromRails', fieldShown: 'hide' }))).toEqual([
      'Field: at right angles to the rails, away from them',
    ])
    expect(answerLines(make({ wireField: 'plane', fieldAngle: 60, fieldShown: 'hide', forceShown: 'hide' }))).toEqual([
      'Field: 60° counterclockwise from the right',
      'Force: out of the page',
    ])
  })
})
