// Moon Orbit and Phases' drawing, worked out from the settings as plain
// shapes: Earth in the middle seen from above the North Pole, the Moon at 8
// (or 4) places on its orbit, each half lit on the side facing the Sun, and
// parallel sunlight arrows from one side of the page. The second view adds an
// outer ring with the face we see from Earth at each place. Nothing here
// knows about Svelte; MoonOrbitDrawing.svelte draws the shapes.
//
// Angles are screen angles (0 = right, y down), so counterclockwise on the
// page is a falling angle. New moon sits between Earth and the Sun, and the
// Moon's angle is the sunlight's angle minus E (ring.ts moonOrbitAngle).

import { DARK_GRAY, PHASES, SUNLIGHT_FROM, darkHalfPath, fractionLit, litFacePath, type PhaseId } from '$lib/astro/lighting'
import { orbitArrows, orbitPhaseAngles, positionLetters, ringSpots } from '$lib/astro/ring'
import { INK, arrow, arrowHead, pathThrough, r1, type Point } from '$lib/shared/geom'
import { textBox } from '$lib/shared/placement'
import type { MoonOrbitSettings } from './settings'

export type Shape =
  | { kind: 'circle'; cx: number; cy: number; r: number; fill: string; stroke?: string; width?: number; dash?: string }
  | { kind: 'path'; d: string; fill: string; stroke?: string; width?: number; dash?: string; opacity?: number }
  | { kind: 'text'; x: number; y: number; lines: string[]; size: number; bold?: boolean; anchor: 'start' | 'middle' | 'end' }
  | { kind: 'blank'; x1: number; x2: number; y: number }

export interface MoonOrbitFigure {
  width: number
  height: number
  /** where Earth's center goes in the frame */
  offset: Point
  shapes: Shape[]
}

/** One place on the orbit: its phase, where the Moon is, and its label. */
export interface Position {
  phase: (typeof PHASES)[number]
  /** screen angle from Earth, radians */
  angle: number
  at: Point
  /** the letter or number, counting counterclockwise from the first */
  mark: string
}

export const EARTH_R = 30
export const MOON_R = 14
export const FACE_R = 15
const NIGHT = '#555'
const SHADOW = '#c8c8c8'
/** The Moon's lit half inside Earth's shadow during a lunar eclipse. */
const ECLIPSED = '#9a9a9a'
const LINE = 14 // line height of two-line names
const NAME_SIZE = 12
const MARK_SIZE = 16

/** The orbit's radius: a little wider when the times of day sit round Earth. */
export const orbitRadius = (s: MoonOrbitSettings) => (s.times ? 124 : 112)
/** How far out the outer ring's faces sit. */
export const faceRadius = (s: MoonOrbitSettings) => orbitRadius(s) + 68

/** The positions in order counterclockwise from new moon, with Earth at (0, 0). */
export function positionsOf(s: MoonOrbitSettings): Position[] {
  const count = Number(s.positions) as 4 | 8
  const R = orbitRadius(s)
  const spots = ringSpots({ x: 0, y: 0 }, R, R, count, SUNLIGHT_FROM[s.sun])
  const phases = orbitPhaseAngles(count).map((a) => PHASES.find((p) => p.angle === a)!)
  const first = Math.max(0, phases.findIndex((p) => p.id === s.first))
  const letters = positionLetters(count, first)
  return spots.map((spot, i) => ({
    phase: phases[i],
    angle: spot.angle,
    at: spot.at,
    mark: s.labels === 'numbers' ? String(((i - first + count) % count) + 1) : letters[i],
  }))
}

/** Which side of Earth a screen angle points to, in words. */
export function sideOf(angle: number): string {
  const x = Math.round(Math.cos(angle))
  const y = Math.round(Math.sin(angle))
  const v = y < 0 ? 'top' : y > 0 ? 'bottom' : ''
  const h = x < 0 ? 'left' : x > 0 ? 'right' : ''
  if (v && h) return `${v === 'top' ? 'upper' : 'lower'} ${h}`
  return v ? `the ${v}` : `the ${h}`
}

const phaseName = (id: PhaseId) => PHASES.find((p) => p.id === id)!.name

/** A phase name in one line, or two when it's long. */
const nameLines = (name: string) => (name.length > 9 && name.includes(' ') ? [name.slice(0, name.indexOf(' ')), name.slice(name.indexOf(' ') + 1)] : [name])

/** The answer key's lines. */
export function answerLines(s: MoonOrbitSettings): string[] {
  const positions = positionsOf(s)
  const lines: string[] = []
  if (s.labels === 'letters' || s.labels === 'numbers') {
    const ordered = [...positions].sort((a, b) => a.mark.localeCompare(b.mark, 'en', { numeric: true }))
    const items = ordered.map((p) => `${p.mark}: ${p.phase.name}`)
    for (let i = 0; i < items.length; i += 4) lines.push(items.slice(i, i + 4).join(', '))
  } else {
    const at = (id: PhaseId) => sideOf(positions.find((p) => p.phase.id === id)!.angle)
    lines.push(`New moon: ${at('new')}, first quarter: ${at('firstQuarter')}`)
    lines.push(`Full moon: ${at('full')}, third quarter: ${at('thirdQuarter')}`)
  }
  if (s.highlight !== 'none') {
    const pct = Math.round(fractionLit(PHASES.find((p) => p.id === s.highlight)!.angle) * 100)
    lines.push(`Highlighted Moon: ${phaseName(s.highlight)} (${pct}% of the face we see is lit)`)
  }
  return lines
}

/** The figure's description for screen readers. */
export function describe(s: MoonOrbitSettings): string {
  const ring = s.view === 'ring' ? ', with an outer ring showing each Moon as seen from Earth' : ''
  return `The Moon's orbit seen from above the North Pole: Earth in the middle and the Moon at ${s.positions} positions, sunlight from the ${s.sun}${ring}.`
}

/** A unit direction for a screen angle, rounded to the eight compass points, for pushing labels outward. */
const compass = (angle: number): [number, number] => [Math.round(Math.cos(angle)), Math.round(Math.sin(angle))]

export function buildMoonOrbit(s: MoonOrbitSettings): MoonOrbitFigure {
  const ring = s.view === 'ring'
  const R = orbitRadius(s)
  const RF = faceRadius(s)
  const sunAng = SUNLIGHT_FROM[s.sun]
  const u = { x: Math.round(Math.cos(sunAng)), y: Math.round(Math.sin(sunAng)) } // toward the Sun (the sunlight is always from a side)
  const p = { x: -u.y, y: u.x } // across the sunlight
  const C = { x: 0, y: 0 }
  const positions = positionsOf(s)
  const under: Shape[] = []
  const shapes: Shape[] = []
  const bounds = { left: -R - MOON_R, right: R + MOON_R, top: -R - MOON_R, bottom: R + MOON_R }
  const grow = (l: number, t: number, r: number, b: number) => {
    bounds.left = Math.min(bounds.left, l)
    bounds.top = Math.min(bounds.top, t)
    bounds.right = Math.max(bounds.right, r)
    bounds.bottom = Math.max(bounds.bottom, b)
  }
  /** Text centered on `at`, one or more lines, counted in the figure's size. */
  const label = (at: Point, lines: string[], size: number, bold = false) => {
    const half = Math.max(...lines.map((l) => textBox(l, size).halfWidth))
    const halfH = (lines.length * (size + 2)) / 2
    grow(at.x - half, at.y - halfH, at.x + half, at.y + halfH)
    shapes.push({ kind: 'text', x: at.x, y: at.y, lines, size, bold, anchor: 'middle' })
  }
  /** A label's middle, pushed outward from `anchor` so its box clears a circle of radius `gap`. */
  const beside = (anchor: Point, angle: number, halfW: number, halfH: number, gap: number): Point => {
    const [dx, dy] = compass(angle)
    return { x: anchor.x + dx * (halfW + gap), y: anchor.y + dy * (halfH + gap) }
  }

  // Tidal bulges: the oceans stretched toward the highlighted Moon, or new moon.
  const earthOut = s.tides ? EARTH_R + 14 : EARTH_R
  if (s.tides) {
    const target = positions.find((q) => q.phase.id === (s.highlight === 'none' ? 'new' : s.highlight)) ?? positions[0]
    const rx = EARTH_R + 14
    const ry = EARTH_R + 4
    const tilt = r1((target.angle * 180) / Math.PI)
    const a = { x: -rx * Math.cos(target.angle), y: -rx * Math.sin(target.angle) }
    under.push({
      kind: 'path',
      d: `M${r1(a.x)} ${r1(a.y)}A${rx} ${ry} ${tilt} 1 0 ${r1(-a.x)} ${r1(-a.y)}A${rx} ${ry} ${tilt} 1 0 ${r1(a.x)} ${r1(a.y)}Z`,
      fill: '#e6e6e6',
      stroke: INK,
      width: 1.2,
    })
  }

  // The orbit and its direction arrows, counterclockwise.
  under.push({ kind: 'circle', cx: 0, cy: 0, r: R, fill: 'none', stroke: INK, width: 1.3, dash: s.orbitLine === 'dotted' ? '2 4' : undefined })
  if (s.orbitArrows) {
    const count = positions.length
    orbitArrows(C, R, R, count, sunAng, 16)
      .filter((_, i) => count === 4 || i % 2 === 0)
      .forEach((a) => {
        under.push({ kind: 'path', d: pathThrough(a.points), fill: 'none', stroke: INK, width: 1.5 })
        under.push({ kind: 'path', d: arrowHead(a.tip, a.angle, 8), fill: INK })
      })
  }

  // Earth, its night side away from the Sun, the North Pole and its spin.
  shapes.push({ kind: 'circle', cx: 0, cy: 0, r: EARTH_R, fill: '#fff' })
  if (s.dayNight) shapes.push({ kind: 'path', d: darkHalfPath(C, EARTH_R, sunAng), fill: NIGHT })
  shapes.push({ kind: 'circle', cx: 0, cy: 0, r: EARTH_R, fill: 'none', stroke: INK, width: 2 })
  if (s.north) {
    shapes.push({ kind: 'circle', cx: 0, cy: 0, r: 9, fill: '#fff', stroke: INK, width: 1.2 })
    shapes.push({ kind: 'text', x: 0, y: 0, lines: ['N'], size: 11, bold: true, anchor: 'middle' })
  }
  if (s.rotation) {
    // A short counterclockwise arc on a diagonal, clear of the times of day.
    const rr = s.times ? earthOut + 30 : earthOut + 7
    const mid = sunAng + (3 * Math.PI) / 4
    const half = s.times ? 0.22 : 0.38
    const a0 = mid + half
    const a1 = mid - half
    const at = (a: number) => ({ x: rr * Math.cos(a), y: rr * Math.sin(a) })
    const start = at(a0)
    const end = at(a1)
    shapes.push({ kind: 'path', d: `M${r1(start.x)} ${r1(start.y)}A${rr} ${rr} 0 0 0 ${r1(end.x)} ${r1(end.y)}`, fill: 'none', stroke: INK, width: 1.5 })
    shapes.push({ kind: 'path', d: arrowHead(end, Math.atan2(-Math.cos(a1), Math.sin(a1)), 7), fill: INK })
  }
  if (s.times) {
    // Earth spins counterclockwise, so a place goes noon, sunset, midnight, sunrise.
    const times: [string, number][] = [
      ['Noon', sunAng],
      ['Sunset', sunAng - Math.PI / 2],
      ['Midnight', sunAng + Math.PI],
      ['Sunrise', sunAng + Math.PI / 2],
    ]
    for (const [name, a] of times) {
      const { halfWidth, halfHeight } = textBox(name, 11)
      label(beside(C, a, halfWidth, halfHeight, earthOut + 6), [name], 11)
    }
  }

  // The Moons, each half lit toward the Sun, whatever its phase.
  for (const q of positions) {
    if (s.moons === 'hidden') {
      shapes.push({ kind: 'circle', cx: r1(q.at.x), cy: r1(q.at.y), r: 2.5, fill: INK })
    } else {
      const eclipsed = s.eclipse === 'lunar' && q.phase.id === 'full'
      shapes.push({ kind: 'circle', cx: r1(q.at.x), cy: r1(q.at.y), r: MOON_R, fill: eclipsed && s.moons === 'lit' ? ECLIPSED : '#fff' })
      if (s.moons === 'lit') shapes.push({ kind: 'path', d: darkHalfPath(q.at, MOON_R, sunAng), fill: DARK_GRAY })
      shapes.push({ kind: 'circle', cx: r1(q.at.x), cy: r1(q.at.y), r: MOON_R, fill: 'none', stroke: INK, width: 1.4 })
    }
    if (q.phase.id === s.highlight) shapes.push({ kind: 'circle', cx: r1(q.at.x), cy: r1(q.at.y), r: MOON_R + 6, fill: 'none', stroke: INK, width: 2.2 })
  }

  // The outer ring: each Moon's face as seen from Earth, upright.
  if (ring) {
    for (const q of positions) {
      const c = { x: RF * Math.cos(q.angle), y: RF * Math.sin(q.angle) }
      grow(c.x - FACE_R, c.y - FACE_R, c.x + FACE_R, c.y + FACE_R)
      shapes.push({ kind: 'circle', cx: r1(c.x), cy: r1(c.y), r: FACE_R, fill: s.faces === 'blank' ? '#fff' : DARK_GRAY })
      if (s.faces === 'drawn') {
        const lit = litFacePath(c, FACE_R, q.phase.angle, s.hemisphere)
        if (lit === null) shapes.push({ kind: 'circle', cx: r1(c.x), cy: r1(c.y), r: FACE_R, fill: '#fff' })
        else if (lit) shapes.push({ kind: 'path', d: lit, fill: '#fff' })
      }
      shapes.push({ kind: 'circle', cx: r1(c.x), cy: r1(c.y), r: FACE_R, fill: 'none', stroke: INK, width: 1.4 })
      if (q.phase.id === s.highlight) shapes.push({ kind: 'circle', cx: r1(c.x), cy: r1(c.y), r: FACE_R + 6, fill: 'none', stroke: INK, width: 2.2 })
    }
  }

  // Position labels: outside each Moon, or in the ring view letters and
  // numbers between the Moon and its face, names and blanks outside the face.
  if (s.labels !== 'none') {
    for (const q of positions) {
      const short = s.labels === 'letters' || s.labels === 'numbers'
      const anchor = ring && !short ? { x: RF * Math.cos(q.angle), y: RF * Math.sin(q.angle) } : q.at
      // Clear the highlight ring (6 out from the Moon or face) when this position has one.
      const gap = (ring && !short ? FACE_R : MOON_R) + 8 + (q.phase.id === s.highlight ? 7 : 0)
      if (s.labels === 'blank') {
        const at = beside(anchor, q.angle, 24, 6, gap)
        grow(at.x - 24, at.y - 6, at.x + 24, at.y + 6)
        shapes.push({ kind: 'blank', x1: r1(at.x - 24), x2: r1(at.x + 24), y: r1(at.y + 5) })
      } else if (short) {
        const at = ring ? { x: (R + (RF - R) / 2) * Math.cos(q.angle), y: (R + (RF - R) / 2) * Math.sin(q.angle) } : beside(anchor, q.angle, 6, 8, gap)
        label(at, [q.mark], MARK_SIZE, true)
      } else {
        const lines = nameLines(q.phase.name)
        const halfW = Math.max(...lines.map((l) => textBox(l, NAME_SIZE).halfWidth))
        label(beside(anchor, q.angle, halfW, (lines.length * LINE) / 2, gap - 3), lines, NAME_SIZE)
      }
    }
  }

  // Eclipses: Earth's shadow behind it, or the Moon's shadow on Earth.
  // These are the only shadows drawn; phases come from lighting, not shadow.
  if (s.eclipse === 'lunar') {
    const far = R + MOON_R + 3
    const w = EARTH_R * 0.8
    under.push({
      kind: 'path',
      d: pathThrough(
        [
          { x: p.x * EARTH_R, y: p.y * EARTH_R },
          { x: -u.x * far + p.x * w, y: -u.y * far + p.y * w },
          { x: -u.x * far - p.x * w, y: -u.y * far - p.y * w },
          { x: -p.x * EARTH_R, y: -p.y * EARTH_R },
        ],
        true,
      ),
      fill: SHADOW,
    })
  } else if (s.eclipse === 'solar') {
    const moon = positions.find((q) => q.phase.id === 'new')!.at
    under.push({
      kind: 'path',
      d: pathThrough(
        [
          { x: moon.x + p.x * MOON_R, y: moon.y + p.y * MOON_R },
          { x: u.x * (EARTH_R - 1), y: u.y * (EARTH_R - 1) },
          { x: moon.x - p.x * MOON_R, y: moon.y - p.y * MOON_R },
        ],
        true,
      ),
      fill: SHADOW,
    })
  }

  // Parallel sunlight arrows past everything on the Sun's side.
  const reach = Math.max(bounds.right * u.x, bounds.left * u.x, bounds.bottom * u.y, bounds.top * u.y) + 22
  const len = 46
  const spread = ring ? 56 : 46
  const arrows = [-2, -1, 0, 1, 2].map((k) => {
    const from = { x: u.x * (reach + len) + p.x * k * spread, y: u.y * (reach + len) + p.y * k * spread }
    const to = { x: u.x * reach + p.x * k * spread, y: u.y * reach + p.y * k * spread }
    return { from, to }
  })
  for (const { from, to } of arrows) {
    const a = arrow(from, to, 11)
    shapes.push({ kind: 'path', d: a.shaft, fill: 'none', stroke: INK, width: 3 })
    shapes.push({ kind: 'path', d: a.head, fill: INK })
    grow(Math.min(from.x, to.x) - 6, Math.min(from.y, to.y) - 6, Math.max(from.x, to.x) + 6, Math.max(from.y, to.y) + 6)
  }
  if (s.sunLabel) {
    const mid = (u.x * (2 * reach + len)) / 2
    const midY = (u.y * (2 * reach + len)) / 2
    const { halfWidth } = textBox('Sunlight', 13)
    if (u.y === 0) label({ x: mid, y: 2 * spread + 22 }, ['Sunlight'], 13)
    else label({ x: 2 * spread + 12 + halfWidth, y: midY }, ['Sunlight'], 13)
  }

  // Notes above and below.
  if (ring) {
    const caption = `Outer ring: the Moon as seen from Earth${s.hemisphere === 'southern' ? ' (Southern Hemisphere)' : ''}`
    shapes.push({ kind: 'text', x: bounds.left, y: bounds.top - 14, lines: [caption], size: 12.5, anchor: 'start' })
    bounds.right = Math.max(bounds.right, bounds.left + textBox(caption, 12.5).halfWidth * 2)
    bounds.top -= 26
  }
  if (s.notToScale) {
    shapes.push({ kind: 'text', x: bounds.right, y: bounds.bottom + 14, lines: ['Not drawn to scale'], size: 11, anchor: 'end' })
    bounds.bottom += 24
  }

  // Everything above was drawn round Earth at (0, 0); the drawing moves it into the frame.
  const pad = 4
  return {
    width: Math.ceil(bounds.right - bounds.left + 2 * pad),
    height: Math.ceil(bounds.bottom - bounds.top + 2 * pad),
    offset: { x: r1(pad - bounds.left), y: r1(pad - bounds.top) },
    shapes: [...under, ...shapes],
  }
}
