// Every choice the teacher makes, with its default. The page address carries
// any non-default values so a pair can be bookmarked or shared.
//
// The first triangle's measures are kept as typed, by role: a1 to a3 its
// angles and s12, s23, s31 its sides, solved by the Triangle Generator's own
// solver. Marks come from the shortcut (SSS, SAS…) unless it's "custom", when
// each pair keeps its own (S12Marks…). Labels belong to each part: the first
// triangle's (S12Label1) and the second's (S12Label2), so the two can say
// different things, like 2x + 4 and 3x − 1.
//
// The defaults are the pair the generator opens with: two separate triangles,
// the second a flipped copy, marked for SAS.

import { cleanLabelSize, type LabelSize } from '$shared/labelSize'
import { parseNumber } from '$lib/shared/math.js'
import {
  LABEL_MODES, MARKS, ROUNDING,
  cleanAgainst, oneOf, queryAgainst, readMoved, writeMoved,
  type LabelMode, type RawSettings,
} from '$lib/shapes/parts.js'
import { fixedParts, solveTriangle, type Part as TrianglePart } from '../triangle/solve.js'
import { LAYOUTS, PAIRS, TRIANGLES, buildPair, layoutProblem, type LayoutId, type PairGeometry, type PairId, type Shape, type SidePairId } from './pair.js'
import { SHORTCUTS, shortcutMarks, type Shortcut } from './shortcuts.js'

export { readMoved, writeMoved }
export type { RawSettings }
export type { Offset } from '$lib/shapes/parts.js'

export const MEASURES = ['a1', 'a2', 'a3', 's12', 's23', 's31'] as const
export type Measure = (typeof MEASURES)[number]
export const SLOTS = [1, 2, 3, 4, 5, 6] as const
type Slot = (typeof SLOTS)[number]
export const ARROW_PAIRS: SidePairId[] = ['S12', 'S23', 'S31', 'P']

export type Settings = { layout: LayoutId } & { [K in Measure]: string } & { [K in `name${Slot}`]: string } & {
  shortcut: Shortcut | 'custom'
  free: boolean
  marks: boolean
  square: boolean
} & { [K in `${PairId}Marks`]: number } & { [K in `${SidePairId}Arrows`]: number } & {
  [K in `${PairId}Label${1 | 2}`]: LabelMode
} & { [K in `${PairId}Text${1 | 2}`]: string } & {
  copyFlip: boolean
  copyTurn: number
  flip: boolean
  rotate: number
  unit: string
  round: number
  note: boolean
  moved: string
  labelSize: LabelSize
}

const each = <K extends string | number>(keys: readonly K[], make: (key: K) => [string, unknown][]) => Object.fromEntries(keys.flatMap(make))

/** What a layout starts with: a first triangle that suits it, its usual shortcut, and parallel arrows where it has parallel sides. */
const LAYOUT_DEFAULTS: Record<LayoutId, Partial<Settings>> = {
  separate: { a1: '50', s12: '7', s31: '5', shortcut: 'SAS', copyFlip: true },
  right: { a3: '90', s12: '10', s31: '6', shortcut: 'HL', copyTurn: 90 },
  shared: { s12: '5', s23: '6', s31: '9', shortcut: 'SSS' },
  vertical: { a3: '55', s23: '5', s31: '6', shortcut: 'SAS' },
  parallel: { a1: '30', a2: '100', s12: '6', shortcut: 'ASA', S12Arrows: 1 },
  parallelogram: { a1: '65', s12: '8', s31: '5', shortcut: 'SAS', S12Arrows: 1, S31Arrows: 2 },
  overlap: { a1: '40', s12: '9', s31: '5', shortcut: 'SAS' },
}

/** Everything a layout resets: the triangle, its marks and labels, and how it's placed. */
const PER_LAYOUT = {
  ...each(MEASURES, (k) => [[k, '']]),
  shortcut: 'SAS',
  free: false,
  ...each(PAIRS, (p) => [[`${p}Marks`, 0], [`${p}Label1`, 'none'], [`${p}Text1`, ''], [`${p}Label2`, 'none'], [`${p}Text2`, '']]),
  ...each(ARROW_PAIRS, (p) => [[`${p}Arrows`, 0]]),
  copyFlip: false,
  copyTurn: 0,
  flip: false,
  rotate: 0,
  moved: '', // labels dragged from their spots: "sax:4,-6;va:0,3"
}

export const DEFAULT_SETTINGS = {
  layout: 'separate',
  ...each(SLOTS, (i) => [[`name${i}`, 'ABCDEF'[i - 1]]]),
  marks: true, // off for a blank copy students mark themselves
  square: true, // right-angle squares
  unit: '',
  round: 1,
  note: false, // "Not drawn accurately" under the figure
  labelSize: 'medium',
  ...PER_LAYOUT,
  ...LAYOUT_DEFAULTS.separate,
} as Settings

/** Settings that describe the figure itself, which is what a preset saves. */
export const FIGURE_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]

const clamp = (v: number) => Math.max(-180, Math.min(180, Math.round(v)))

/** Tidy raw values (from a form, a link or a stored preset) into usable settings. */
export function cleanSettings(s: RawSettings): Settings {
  const d = DEFAULT_SETTINGS
  const out = cleanAgainst(d, s)
  out.layout = oneOf(LAYOUTS, out.layout, d.layout)
  out.shortcut = oneOf([...SHORTCUTS, 'custom'], out.shortcut, d.shortcut)
  for (const p of PAIRS) {
    out[`${p}Marks`] = oneOf(MARKS, out[`${p}Marks`], 0)
    for (const t of [1, 2]) out[`${p}Label${t}`] = oneOf(LABEL_MODES, out[`${p}Label${t}`], 'none')
  }
  for (const p of ARROW_PAIRS) out[`${p}Arrows`] = oneOf(MARKS, out[`${p}Arrows`], 0)
  for (const i of SLOTS) out[`name${i}`] = out[`name${i}`].slice(0, 4)
  out.round = oneOf(ROUNDING, out.round, d.round)
  out.copyTurn = clamp(out.copyTurn)
  out.rotate = clamp(out.rotate)
  out.moved = writeMoved(readMoved(out.moved))
  out.labelSize = cleanLabelSize(out.labelSize)
  return out as Settings
}

export function settingsToQuery(s: Settings): string {
  return queryAgainst(DEFAULT_SETTINGS, s)
}

export function settingsFromParams(params: URLSearchParams): Settings {
  const s: RawSettings = { ...DEFAULT_SETTINGS }
  for (const key of Object.keys(DEFAULT_SETTINGS)) if (params.has(key)) s[key] = params.get(key)
  return cleanSettings(s)
}

/** The settings for another layout: its own triangle, shortcut and arrows, keeping the names, unit, label size and so on. */
export function switchLayout(s: Settings, layout: LayoutId): Settings {
  return cleanSettings({ ...s, ...PER_LAYOUT, ...LAYOUT_DEFAULTS[layout], layout })
}

/** The name at each slot, or its usual letter when left blank. */
export const namesOf = (s: Settings) => SLOTS.map((i) => s[`name${i}`].trim() || 'ABCDEF'[i - 1])

// The solver's names for the first triangle's measures.
const SOLVER: Record<Measure, TrianglePart> = { a1: 'A', a2: 'B', a3: 'C', s12: 'AB', s23: 'BC', s31: 'CA' }

/**
 * What the settings mean: each measure as a number, the first triangle
 * solved, the two triangles placed, and anything the teacher should fix.
 * `pair` is null when the measures don't make a pair.
 */
export type PairRead = {
  pair: PairGeometry | null
  shape: Shape | null
  sized: boolean
  given: Record<Measure, number | null>
  problems: Partial<Record<Measure, string>>
  problem: string | null
  field: Measure | null
}

export function readPair(s: Settings): PairRead {
  const problems: Partial<Record<Measure, string>> = {}
  const given = {} as Record<Measure, number | null>
  for (const k of MEASURES) {
    const typed = s.layout === 'right' && k === 'a3' ? '90' : s[k].trim()
    given[k] = typed ? parseNumber(typed) : null
    if (typed && given[k] === null) problems[k] = k.startsWith('a') ? 'Type a number of degrees, like 40 or 67.5.' : 'Type a number, like 12, 2.5, 5/2 or 3√2.'
  }
  const fail = (problem: string | null, field: Measure | null = null): PairRead => ({ pair: null, shape: null, sized: false, given, problems, problem, field })
  if (Object.keys(problems).length) return fail(null)

  const names = namesOf(s)
  const roles = TRIANGLES[s.layout][0]
  const solved = solveTriangle(
    Object.fromEntries(MEASURES.map((k) => [SOLVER[k], given[k]])) as Record<TrianglePart, number | null>,
    { names: { A: names[roles[0]], B: names[roles[1]], C: names[roles[2]] } },
  )
  if (solved.problem !== null) {
    const field = MEASURES.find((k) => SOLVER[k] === solved.field) ?? null
    return fail(solved.problem, field)
  }
  const shape: Shape = { angles: [solved.angles.A, solved.angles.B, solved.angles.C], sides: { S12: solved.sides.AB, S23: solved.sides.BC, S31: solved.sides.CA } }
  const problem = layoutProblem(s.layout, shape, names)
  if (problem) return fail(problem)
  const pair = buildPair(s.layout, shape, { flip: s.copyFlip, turn: s.copyTurn })
  return { pair, shape, sized: solved.sized, given, problems, problem: null, field: null }
}

/** The measures the given ones already fix (see fixedParts), by the first triangle's measure names. */
export function fixedMeasures(given: Record<Measure, number | null>): Measure[] {
  const fixed = fixedParts(Object.fromEntries(MEASURES.map((k) => [SOLVER[k], given[k]])) as Record<TrianglePart, number | null>)
  return MEASURES.filter((k) => fixed.includes(SOLVER[k]))
}

/** The role (0–2) of the first triangle's right angle, or null when it has none. */
export const rightRole = (shape: Shape) => {
  const i = shape.angles.findIndex((a) => Math.abs(a - 90) < 1e-6)
  return i < 0 ? null : i
}

/** The ticks or arcs on each pair: from the shortcut, or as set by hand when it's custom. */
export function marksOf(s: Settings, shape: Shape | null): Record<PairId, number> {
  const marks = Object.fromEntries(PAIRS.map((p) => [p, s.shortcut === 'custom' ? s[`${p}Marks`] : 0])) as Record<PairId, number>
  if (s.shortcut === 'custom' || !shape) return marks
  return { ...marks, ...shortcutMarks(s.shortcut, s.layout, rightRole(shape), s.free) }
}

/** The settings to change to set marks by hand: the shortcut's marks become custom ones, with `pair` given `n` when asked. */
export function setMarks(s: Settings, shape: Shape | null, pair?: PairId, n = 0): Partial<Settings> {
  const marks = marksOf(s, shape)
  return { ...Object.fromEntries(PAIRS.map((p) => [`${p}Marks`, p === pair ? n : marks[p]])), shortcut: 'custom' }
}
