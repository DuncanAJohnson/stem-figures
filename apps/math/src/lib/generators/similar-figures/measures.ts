// Which of the first figure's measures a part on the figure edits, from its
// popup, and how a copy's length is written in terms of the first figure's.
//
// The settings keep only the first figure's measures (the ones in the
// sidebar). A part of the first figure edits its own measure, or, for a
// quadrilateral's side that's equal to a given one (a square's BC), that one.
// A copy's part edits the first figure's part it matches: a copy's angle is
// the same angle, so it edits it as is; a copy's side is the first one times
// the scale factor, so a length typed for it is divided by the scale factor
// and kept on the first figure. The scale factor stays as the teacher typed
// it, so the copy's side reads what was typed and every other part keeps its
// size, just as when the first figure's side is edited.

import { parseNumber } from '$lib/shared/math.js'
import { kindOf, type KindId } from '$lib/shapes/quadrilateral/kinds.js'
import type { AnglePart, LayoutId, LengthPart, ShapeId } from './parts.js'
import { measuresOf, type MeasureKey } from './settings.js'

/** The measure a part's popup edits, and whether the part is that measure times the scale factor. */
export type Editable = { key: MeasureKey; scaled: boolean }

export function editableOf(layout: LayoutId, shape: ShapeId, p: LengthPart | AnglePart): Editable | null {
  const angle = 'at' in p
  let source = p.copy ? p.match : p.id
  if (!source) return null
  // Outside side by side an angle's id is its corner with "a" before it: aA is ∠A.
  if (angle && layout !== 'side') source = source.replace(/^a/, '')
  if (!angle && layout === 'side' && shape !== 'triangle') source = kindOf(shape as KindId).equal?.[source as 'AB'] ?? source
  if (!(measuresOf(layout, shape) as string[]).includes(source)) return null
  return { key: source as MeasureKey, scaled: !angle && !!p.copy }
}

const DENOMINATORS = 100
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a))

/** A number as a teacher would type it: 8, 2.5, 2/3, 2sqrt(2)/3, 3pi/2, or rounded when it's none of those. */
export function numberText(v: number): string {
  if (!Number.isFinite(v)) return ''
  const sign = v < 0 ? '-' : ''
  const a = Math.abs(v)
  const decimal = Math.round(a * 1000) / 1000
  if (near(a, decimal)) return `${sign}${decimal}`
  for (let q = 2; q <= DENOMINATORS; q++) if (near(a * q, Math.round(a * q))) return `${sign}${Math.round(a * q)}/${q}`
  const over = (q: number) => (q > 1 ? `/${q}` : '')
  // c√n/q: a times q, squared, is a whole number.
  for (let q = 1; q <= 12; q++) {
    const n = Math.round((a * q) ** 2)
    if (n < 2 || !near((a * q) ** 2, n)) continue
    let [c, r] = [1, n]
    for (let f = 2; f * f <= r; f++) while (r % (f * f) === 0) [c, r] = [c * f, r / (f * f)]
    if (r > 1) return `${sign}${c > 1 ? c : ''}sqrt(${r})${over(q)}`
  }
  // cπ/q
  for (let q = 1; q <= 12; q++) {
    const c = Math.round((a / Math.PI) * q)
    if (c > 0 && near((a / Math.PI) * q, c)) return `${sign}${c > 1 ? c : ''}pi${over(q)}`
  }
  return `${sign}${Math.round(a * 10000) / 10000}`
}

/** A copy's length, as text, from the first figure's typed one: '' when there's none to show. */
export function copyLength(firstTyped: string, k: number | null): string {
  const v = parseNumber(firstTyped)
  return v === null || k === null ? '' : numberText(v * k)
}

/**
 * The first figure's length to keep for a length typed on the copy: the typed
 * one divided by the scale factor. Empty stays empty (the length is worked
 * out again), and text that isn't a number is kept as typed, so the sidebar
 * says what's wrong with it.
 */
export function firstLength(copyTyped: string, k: number): string {
  if (!copyTyped.trim()) return ''
  const v = parseNumber(copyTyped)
  return v === null ? copyTyped : numberText(v / k)
}
