import { describe, expect, it } from 'vitest'
import { frontSymbols } from './fronts'
import { codePressure, codeTrend, coverShape, decodePressure, feathersFor, windBarb } from './station'

describe('station model', () => {
  it('codes and decodes pressure', () => {
    expect(codePressure(1019.6)).toBe('196')
    expect(codePressure(998.2)).toBe('982')
    expect(codePressure(1000.4)).toBe('004')
    expect(decodePressure('196')).toBeCloseTo(1019.6)
    expect(decodePressure('982')).toBeCloseTo(998.2)
  })
  it('codes the trend', () => {
    expect(codeTrend(1.9, 'rising')).toBe('+19/')
    expect(codeTrend(-1.2, 'falling')).toBe('−12\\')
  })
  it('counts feathers to the nearest 5 knots', () => {
    expect(feathersFor(15)).toEqual({ flags: 0, full: 1, half: 1 })
    expect(feathersFor(65)).toEqual({ flags: 1, full: 1, half: 1 })
    expect(feathersFor(2)).toEqual({ flags: 0, full: 0, half: 0 })
  })
  it('points the staff toward where the wind comes from', () => {
    const b = windBarb({ x: 0, y: 0 }, 10, 225, 15)
    if (b.calm) throw new Error('not calm')
    // From the southwest: down and to the left on the page.
    expect(b.staff[1].x).toBeLessThan(0)
    expect(b.staff[1].y).toBeGreaterThan(0)
    expect(windBarb({ x: 0, y: 0 }, 10, 0, 1).calm).toBe(true)
  })
  it('fills the circle for the sky cover', () => {
    expect(coverShape({ x: 0, y: 0 }, 10, 0).kind).toBe('none')
    expect(coverShape({ x: 0, y: 0 }, 10, 0.75).kind).toBe('wedge')
    expect(coverShape({ x: 0, y: 0 }, 10, 1).kind).toBe('full')
    expect(coverShape({ x: 0, y: 0 }, 10, -1).kind).toBe('x')
  })
})

describe('fronts', () => {
  const line = [{ x: 0, y: 0 }, { x: 200, y: 0 }]
  it('puts symbols on the side asked', () => {
    const below = frontSymbols(line, 'cold', 1)
    expect(below.length).toBeGreaterThan(4)
    // The triangle's tip is its middle point; side 1 looking along +x is down the page.
    expect(Number(below[0].d.split('L')[1].split(' ')[1])).toBeGreaterThan(0)
    const above = frontSymbols(line, 'cold', -1)
    expect(Number(above[0].d.split('L')[1].split(' ')[1])).toBeLessThan(0)
  })
  it('alternates shapes on stationary and occluded fronts', () => {
    expect(frontSymbols(line, 'stationary').map((s) => s.shape).slice(0, 4)).toEqual(['triangle', 'half', 'triangle', 'half'])
    expect(frontSymbols(line, 'occluded').map((s) => s.shape).slice(0, 2)).toEqual(['triangle', 'half'])
    expect(frontSymbols(line, 'warm').every((s) => s.shape === 'half')).toBe(true)
  })
})
