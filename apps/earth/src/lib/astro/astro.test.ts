import { describe, expect, it } from 'vitest'
import { angleFromPercent, darkHalfPath, fractionLit, isWaxing, litFacePath, phaseAt, PHASES } from './lighting'
import { formatLat, formatLon, meridian, parallel, project, projectPolar, specialParallels, type GlobeView } from './sphere'
import { moonOrbitAngle, positionLetters, ringSpots } from './ring'
import { eccentricityFrom, equalAreaWedges, orbit, pointAt, polygonArea, trueAnomaly } from './ellipse'

describe('lighting', () => {
  it('lights the right fraction at each named phase', () => {
    const lit = Object.fromEntries(PHASES.map((p) => [p.id, fractionLit(p.angle)]))
    expect(lit.new).toBeCloseTo(0)
    expect(lit.firstQuarter).toBeCloseTo(0.5)
    expect(lit.full).toBeCloseTo(1)
    expect(lit.thirdQuarter).toBeCloseTo(0.5)
    expect(lit.waxingCrescent).toBeCloseTo(0.146, 3)
    expect(lit.waxingGibbous).toBeCloseTo(0.854, 3)
  })
  it('turns a percent and waxing or waning back into an angle', () => {
    const a = angleFromPercent(1, false)
    expect(fractionLit(a)).toBeCloseTo(0.01)
    expect(isWaxing(a)).toBe(false)
    expect(phaseAt(a).id).toBe('waningCrescent')
    expect(phaseAt(angleFromPercent(25, true)).id).toBe('waxingCrescent')
    expect(phaseAt(angleFromPercent(62, false)).id).toBe('waningGibbous')
  })
  it('lights a waxing Moon on the right from the north and on the left from the south', () => {
    const c = { x: 0, y: 0 }
    // The limb arc's sweep flag: 1 goes round the right side.
    expect(litFacePath(c, 10, 45, 'northern')).toMatch(/A10 10 0 0 1/)
    expect(litFacePath(c, 10, 45, 'southern')).toMatch(/A10 10 0 0 0/)
    expect(litFacePath(c, 10, 0)).toBe('')
    expect(litFacePath(c, 10, 180)).toBeNull()
  })
  it('shades the half away from the Sun', () => {
    // Sunlight from the right: the dark half runs from the bottom round the left to the top.
    expect(darkHalfPath({ x: 0, y: 0 }, 10, 0)).toBe('M0 10A10 10 0 0 1 0 -10Z')
  })
})

describe('sphere', () => {
  const v: GlobeView = { cx: 0, cy: 0, r: 100, lon0: 0, tilt: 0, roll: 0 }
  it('puts the North Pole at the top and the Prime Meridian in the middle', () => {
    const np = project(90, 0, v)
    expect(np.x).toBeCloseTo(0)
    expect(np.y).toBeCloseTo(-100)
    expect(project(0, 0, v)).toMatchObject({ x: 0, y: 0, front: true })
    expect(project(0, 180, v).front).toBe(false)
  })
  it('leans the axis right when rolled', () => {
    expect(project(90, 0, { ...v, roll: 23.5 }).x).toBeGreaterThan(30)
  })
  it('shows only the front half of a parallel', () => {
    const runs = parallel(0, v)
    expect(runs).toHaveLength(1)
    expect(Math.min(...runs[0].map((p) => p.x))).toBeCloseTo(-100, 0)
    expect(meridian(90, v)[0].every((p) => Math.abs(p.x - 100) < 1e-6 || p.x <= 100)).toBe(true)
  })
  it('moves the Tropics and polar circles with the tilt', () => {
    expect(specialParallels(40)).toEqual({ tropicOfCancer: 40, tropicOfCapricorn: -40, arcticCircle: 50, antarcticCircle: -50 })
  })
  it('names the hemisphere', () => {
    expect([formatLat(40), formatLat(-15), formatLat(0)]).toEqual(['40° N', '15° S', '0°'])
    expect([formatLon(-30), formatLon(60), formatLon(180), formatLon(-180)]).toEqual(['30° W', '60° E', '180°', '180°'])
  })
  it('puts 0° at the bottom with east counterclockwise above the North Pole', () => {
    const pv = { cx: 0, cy: 0, r: 90, pole: 'north' as const, reachDeg: 90 }
    const zero = projectPolar(0, 0, pv)
    expect(zero.x).toBeCloseTo(0)
    expect(zero.y).toBeCloseTo(90)
    expect(projectPolar(0, 90, pv).x).toBeCloseTo(90)
  })
})

describe('ring', () => {
  it('puts new moon toward the Sun and first quarter a quarter turn counterclockwise', () => {
    expect(moonOrbitAngle(0, 'left')).toBeCloseTo(Math.PI)
    // From the left, a quarter turn counterclockwise on the page is the bottom.
    const a = moonOrbitAngle(90, 'left')
    expect(Math.sin(a)).toBeCloseTo(1)
  })
  it('letters positions from any start', () => {
    expect(positionLetters(4, 2)).toEqual(['C', 'D', 'A', 'B'])
    expect(positionLetters(4, 0, 'clockwise')).toEqual(['A', 'D', 'C', 'B'])
  })
  it('goes counterclockwise on the page', () => {
    const s = ringSpots({ x: 0, y: 0 }, 10, 10, 4, 0)
    expect(s[1].at.y).toBeCloseTo(-10)
  })
})

describe('ellipse', () => {
  it('rounds e = d / L to the thousandth', () => {
    const o = orbit({ x: 0, y: 0 }, 378, 0.4)
    expect(eccentricityFrom(2 * o.c, 2 * o.a)).toBe(0.4)
    expect(eccentricityFrom(3, 7)).toBe(0.429)
  })
  it('puts perihelion nearest the Sun', () => {
    const o = orbit({ x: 0, y: 0 }, 200, 0.5)
    expect(pointAt(o, 0).x).toBeCloseTo(o.perihelion.x)
    expect(pointAt(o, 180).x).toBeCloseTo(o.aphelion.x)
  })
  it('sweeps equal areas in equal times', () => {
    const o = orbit({ x: 0, y: 0 }, 300, 0.55)
    const [a, b] = equalAreaWedges(o, [-15, 165], 30, 200).map(polygonArea)
    expect(Math.abs(a - b) / a).toBeLessThan(0.01)
    expect(trueAnomaly(0, 77)).toBeCloseTo(77)
  })
})
