// Moon Phase's drawing, worked out from the settings: where each Moon face
// sits, its phase angle (0° new, 90° first quarter, 180° full, 270° third
// quarter; see astro/lighting.ts) and which hemisphere it's seen from, and
// the words under each face. Also the answer key and the figure's
// description. Pure, so it can be tested without a browser.

import { angleFromDays, angleFromPercent, angleOf, fractionLit, phaseAt, type Hemisphere } from '../../astro/lighting'
import { textBox } from '../../shared/placement'
import { itemLabel, rowLayout } from '../../shared/row'
import { FACE_SLOTS, faceOf, type ItemLabelStyle, type MoonPhaseSettings, type Size } from './settings'

export interface Face {
  x: number
  y: number
  r: number
  angle: number
  hemisphere: Hemisphere
}

/** One line of words under a face, or a blank line for students to write on. */
export interface Words {
  x: number
  y: number
  text: string
  size: number
  bold?: boolean
  blank?: { x1: number; x2: number }
}

export interface MoonFigure {
  width: number
  height: number
  faces: Face[]
  words: Words[]
}

const ONE_RADIUS: Record<Size, number> = { small: 50, medium: 80, large: 110 }
const ROW_RADIUS: Record<Size, number> = { small: 18, medium: 30, large: 44 }
const ROW_TEXT: Record<Size, number> = { small: 11.5, medium: 13, large: 16 }
const ONE_TEXT = 18
const PAD = 4

/** The phase angle of the one face. */
export function oneAngle(s: MoonPhaseSettings): number {
  if (s.setBy === 'percent') return angleFromPercent(s.percent, s.waxing === 'waxing')
  if (s.setBy === 'days') return angleFromDays(s.days)
  return angleOf(s.phase)
}

/** The phase angle of each face in the row, in order. */
export function rowAngles(s: MoonPhaseSettings): number[] {
  return FACE_SLOTS.slice(0, s.count).map((i) => {
    const f = faceOf(s, i)
    return f.kind === 'percent' ? angleFromPercent(f.percent, f.waxing === 'waxing') : angleOf(f.kind)
  })
}

/** Percent lit as printed: whole percents, with a tenth near 0% and 100% so "1%" and "0.4%" stay true. */
export function percentText(angle: number): string {
  const p = fractionLit(angle) * 100
  const near = (p > 0 && p < 1) || (p > 99 && p < 100)
  const v = near ? Math.round(p * 10) / 10 : Math.round(p)
  // a sliver never rounds to "0%" or "100%"
  const shown = p > 0 && v === 0 ? 0.1 : p < 100 && v === 100 ? 99.9 : v
  return `${shown}%`
}

export const phaseName = (angle: number) => phaseAt(angle).name

const textWidth = (text: string, size: number) => textBox(text, size).halfWidth * 2

/** The label under row face `i`: text, or null for a blank line. */
export function rowLabel(style: ItemLabelStyle, i: number, angle: number): string | null {
  if (style === 'days') return `Day ${i + 1}`
  return itemLabel(style, i, phaseName(angle))
}

/** The words under each face, line by line (null is a blank line). */
function captionLines(s: MoonPhaseSettings, angle: number, hemisphere: Hemisphere | null): (string | null)[] {
  const lines: (string | null)[] = []
  if (hemisphere) lines.push(hemisphere === 'northern' ? 'Northern Hemisphere' : 'Southern Hemisphere')
  if (s.caption === 'name' || s.caption === 'both') lines.push(phaseName(angle))
  if (s.caption === 'percent') lines.push(`${percentText(angle)} lit`)
  if (s.caption === 'both') lines.push(`${percentText(angle)} lit`)
  if (s.caption === 'blank') lines.push(null)
  return lines
}

interface Item {
  angle: number
  hemisphere: Hemisphere
  lines: { text: string | null; bold?: boolean }[]
}

/** Lays items out in rows of `perRow`, each face with its lines of words under it. */
function layout(items: Item[], r: number, size: number, perRow: number): MoonFigure {
  const lineH = size * 1.35
  const blankW = Math.max(2 * r, size * 6)
  const widest = Math.max(
    2 * r,
    ...items.flatMap((it) => it.lines.map((l) => (l.text === null ? blankW : textWidth(l.text, size)))),
  )
  const gap = Math.max(16, r * 0.6)
  const { width, rows, items: spots } = rowLayout(items.length, widest, gap, perRow)
  const lineCount = Math.max(0, ...items.map((it) => it.lines.length))
  const wordsH = lineCount ? size * 0.5 + lineCount * lineH : 0
  const rowH = 2 * r + wordsH
  const rowGap = Math.max(14, r * 0.5)
  const faces: Face[] = []
  const words: Words[] = []
  items.forEach((it, i) => {
    const x = PAD + spots[i].x
    const top = PAD + spots[i].row * (rowH + rowGap)
    faces.push({ x, y: top + r, r, angle: it.angle, hemisphere: it.hemisphere })
    it.lines.forEach((l, k) => {
      // the baseline: a line's text sits under the face; a blank line a little lower, to write on
      const y = top + 2 * r + size * 0.5 + (k + 1) * lineH - size * 0.3
      if (l.text === null) words.push({ x, y: y + size * 0.15, text: '', size, blank: { x1: x - blankW / 2, x2: x + blankW / 2 } })
      else words.push({ x, y, text: l.text, size, bold: l.bold })
    })
  })
  return { width: width + 2 * PAD, height: rows * rowH + (rows - 1) * rowGap + 2 * PAD, faces, words }
}

export function buildMoonFace(s: MoonPhaseSettings): MoonFigure {
  if (s.view === 'one') {
    const angle = oneAngle(s)
    const both = s.hemisphere === 'both'
    const hemispheres: Hemisphere[] = both ? ['northern', 'southern'] : [s.hemisphere === 'southern' ? 'southern' : 'northern']
    const items = hemispheres.map((h) => ({
      angle,
      hemisphere: h,
      lines: captionLines(s, angle, both ? h : null).map((text) => ({ text })),
    }))
    return layout(items, ONE_RADIUS[s.size], ONE_TEXT, items.length)
  }
  const size = ROW_TEXT[s.size]
  const hemisphere: Hemisphere = s.hemisphere === 'southern' ? 'southern' : 'northern'
  const bold = s.itemLabels === 'parens' || s.itemLabels === 'letters' || s.itemLabels === 'numbers'
  const items = rowAngles(s).map((angle, i) => {
    const lines: Item['lines'] = []
    if (s.itemLabels !== 'none') lines.push({ text: rowLabel(s.itemLabels, i, angle), bold })
    if (s.showPercent) lines.push({ text: `${percentText(angle)} lit` })
    return { angle, hemisphere, lines }
  })
  const perRow = s.rows === '2' ? Math.ceil(items.length / 2) : items.length
  return layout(items, ROW_RADIUS[s.size], size, perRow)
}

/** The answer key: each face's phase and its percent lit. */
export function answerLines(s: MoonPhaseSettings): string[] {
  const one = (angle: number) => `${phaseName(angle)}, ${percentText(angle)} lit`
  if (s.view === 'one') return [one(oneAngle(s))]
  const parts = rowAngles(s).map((angle, i) => {
    const label = rowLabel(s.itemLabels, i, angle)
    const named = s.itemLabels === 'names' || s.itemLabels === 'none' || s.itemLabels === 'blank' ? `${i + 1}` : label
    return `${named}: ${one(angle)}`
  })
  // two to a line, so a long row's key stays readable
  const lines: string[] = []
  for (let i = 0; i < parts.length; i += 2) lines.push(parts.slice(i, i + 2).join('; '))
  return lines
}

/** What the figure shows, for screen readers. */
export function describe(s: MoonPhaseSettings): string {
  const view = s.hemisphere === 'southern' ? ' as seen from the Southern Hemisphere' : ''
  if (s.view === 'one') {
    const angle = oneAngle(s)
    const both = s.hemisphere === 'both' ? ', seen from the Northern and Southern Hemispheres side by side' : view
    return `The Moon at ${phaseName(angle).toLowerCase()}, ${percentText(angle)} lit${both}.`
  }
  const angles = rowAngles(s)
  return `${angles.length} Moon faces in a row${view}: ${angles.map((a) => `${phaseName(a).toLowerCase()} (${percentText(a)} lit)`).join(', ')}.`
}
