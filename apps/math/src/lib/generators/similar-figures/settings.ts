// Every choice the teacher makes about a pair of similar figures, with its
// default, and what those choices mean. The page address carries the layout
// (when it isn't side by side), the shape (when it isn't a triangle) and any
// values that differ from that layout's opening figure, so a figure can be
// bookmarked or shared.
//
// Measures are kept as the text the teacher typed ("6", "3sqrt(2)", "5/2");
// readSimilar() works out what they mean. Each layout names its own parts
// (see parts.ts), and keeps each part's label and markings under keys built
// from its id: `ABLabel`, `ABText`, `ABTicks`, `ABArrows`, `aAArcs`.

import { cleanLabelSize, type LabelSize } from '$shared/labelSize'
import { parseNumber } from '$lib/shared/math.js'
import {
  LINE_STYLES, MARKS, ROUNDING,
  cleanAgainst, oneOf, queryAgainst, readMoved, writeMoved,
  type LabelMode, type LineStyle, type RawSettings,
} from '$lib/shapes/parts.js'
import { kindOf, measure, type Corner as QuadCorner, type KindId, type Measure as QuadMeasure, type Point } from '$lib/shapes/quadrilateral/kinds.js'
import { fixedParts, solveTriangle, type Part as TrianglePart, type Solved } from '$lib/generators/triangle/solve.js'
import {
  ALL_ANGLES, ALL_LENGTHS, ALL_POINTS, LAYOUTS, SHAPES, TRIANGLE_MEASURES, partsOf, triangleFirst,
  type LayoutId, type ShapeId,
} from './parts.js'
import { namerOf } from './names.js'

export { LAYOUTS, SHAPES, readMoved, writeMoved }
export type { LayoutId, RawSettings, ShapeId }
export type { Offset } from '$lib/shapes/parts.js'

/** How a part is labeled here: its measure, typed text or nothing (there is no "auto"). */
export const PART_MODES = ['measure', 'text', 'none'] as const
/** Every measure a layout can ask for, by its key. */
export const MEASURES = ['A', 'B', 'C', 'D', 'AB', 'BC', 'CA', 'CD', 'DA', 'h', 'AD', 'BD', 'PQ', 'PR', 'PM'] as const
export type MeasureKey = (typeof MEASURES)[number]

export type Settings = { [K in MeasureKey]: string } & { [K in `name${string}`]: string } & { [K in `${string}Label`]: LabelMode } & {
  [K in `${string}Text`]: string
} & { [K in `${string}Ticks` | `${string}Arcs` | `${string}Arrows`]: number } & {
  layout: LayoutId
  shape: ShapeId
  k: string
  toScale: boolean
  note: string
  shared: boolean
  flip: boolean
  rotate: number
  copyFlip: boolean
  copyTurn: number
  swap: boolean
  rayStyle: LineStyle
  unit: string
  round: number
  square: boolean
  moved: string
  labelSize: LabelSize
}

const entries = <K extends string>(keys: readonly K[], make: (key: K) => [string, unknown][]) => Object.fromEntries(keys.flatMap(make))

/** A layout and shape with nothing labeled or marked, no names and no measures. */
function blank(layout: LayoutId, shape: ShapeId): Settings {
  return {
    layout,
    shape,
    ...entries(MEASURES, (m) => [[m, '']]),
    ...entries(ALL_POINTS, (p) => [[`name${p}`, '']]),
    ...entries(ALL_LENGTHS, (l) => [[`${l}Label`, 'none'], [`${l}Text`, ''], [`${l}Ticks`, 0], [`${l}Arrows`, 0]]),
    ...entries(ALL_ANGLES, (a) => [[`${a}Label`, 'none'], [`${a}Text`, ''], [`${a}Arcs`, 0]]),
    k: '2',
    toScale: true,
    note: 'Not drawn to scale',
    shared: false,
    flip: false,
    rotate: 0,
    copyFlip: false,
    copyTurn: 0,
    swap: false,
    rayStyle: 'dashed',
    unit: '',
    round: 1,
    square: true, // right-angle squares
    moved: '', // labels dragged from their spots: "AB:4,-6;vC:0,3"
    labelSize: 'medium',
  } as Settings
}

const names = (pairs: string) => Object.fromEntries(pairs.split(' ').map((p) => [`name${p[0]}`, p.slice(1)]))
const measured = (ids: string) => Object.fromEntries(ids.split(' ').map((id) => [`${id}Label`, 'measure']))
const unknown = (id: string, text = 'x') => ({ [`${id}Label`]: 'text', [`${id}Text`]: text })

/** The figure each layout (and, side by side, each shape) opens with. */
export function defaultsFor(layout: LayoutId, shape: ShapeId = 'triangle'): Settings {
  const d = blank(layout, layout === 'side' ? shape : 'triangle')
  if (layout === 'side' && shape === 'triangle') {
    return {
      ...d, ...names('AA BB CC PD QE RF'), AB: '6', BC: '4', CA: '5', k: '3/2',
      ...measured('AB BC CA PQ QR'), ...unknown('RP'), AArcs: 1, PArcs: 1, BArcs: 2, QArcs: 2,
    }
  }
  if (layout === 'side') {
    // The kind's own measures, its given sides labeled on the first figure
    // and matched on the copy, where the last is x.
    const kind = kindOf(shape)
    const sides = kind.givens.filter((m) => m.length === 2)
    const angles = kind.givens.filter((m) => m.length === 1 && m !== 'h')
    const copy = (side: string) => COPY_SIDE[side]
    return {
      ...d, ...names('AA BB CC DD PE QF RG SH'), ...kind.sample, k: '2',
      ...measured([...sides, ...angles].join(' ')), ...(sides.length > 1 ? measured(sides.slice(0, -1).map(copy).join(' ')) : {}), ...unknown(copy(sides.at(-1)!)),
    }
  }
  if (layout === 'nested') {
    return { ...d, ...names('AA BB CC DD EE'), AB: '6', BC: '7', CA: '8', k: '3/2', ...measured('AB BD BC'), ...unknown('DE'), BCArrows: 1, DEArrows: 1 }
  }
  if (layout === 'bowtie') {
    return {
      ...d, ...names('AA BB CC DD EE'), AB: '6', BC: '4', CA: '5', k: '3/2',
      ...measured('AB AD BC'), ...unknown('DE'), BCArrows: 1, DEArrows: 1, aAArcs: 1, aPArcs: 1,
    }
  }
  if (layout === 'altitude') return { ...d, ...names('AA BB CC DD'), AD: '4', BD: '9', ...measured('AD BD'), ...unknown('CD') }
  if (layout === 'shadow') return { ...d, PQ: '6', PR: '4', k: '5', unit: 'ft', ...measured('PQ PR SU'), ...unknown('ST'), aRArcs: 1, aUArcs: 1 }
  return { ...d, ...names('MM'), PQ: '5', PM: '4', k: '3', unit: 'ft', ...measured('PQ PM SM'), ...unknown('ST'), aMQArcs: 1, aMTArcs: 1 }
}

/** A quadrilateral's side and the copy's side across from it. */
const COPY_SIDE: Record<string, string> = { AB: 'PQ', BC: 'QR', CD: 'RS', DA: 'SP' }

export const DEFAULT_SETTINGS = defaultsFor('side', 'triangle')

/** What carries over when the teacher picks another layout. */
const KEPT_ON_LAYOUT = ['round', 'square', 'toScale', 'note', 'labelSize'] as const
/** And another shape, side by side: the copy's place too, and the scale factor and unit. */
const KEPT_ON_SHAPE = [...KEPT_ON_LAYOUT, 'k', 'unit', 'copyFlip', 'copyTurn', 'swap'] as const

/** A new layout's (or, side by side, shape's) opening figure, keeping what carries over from the current settings. */
export function switchTo(s: Settings, layout: LayoutId, shape: ShapeId = 'triangle'): Settings {
  const next = defaultsFor(layout, shape) as RawSettings
  for (const k of layout === s.layout ? KEPT_ON_SHAPE : KEPT_ON_LAYOUT) next[k] = s[k]
  return next as Settings
}

/** Tidy raw values (from a form, a link or a stored preset) into usable settings. */
export function cleanSettings(raw: RawSettings): Settings {
  const layout = oneOf(LAYOUTS, raw.layout, 'side')
  const shape = layout === 'side' ? oneOf(SHAPES, raw.shape, 'triangle') : 'triangle'
  const d = defaultsFor(layout, shape)
  const out = cleanAgainst(d, raw)
  Object.assign(out, { layout, shape })
  const fallback = (key: string, list: readonly unknown[]) => (out[key] = oneOf(list, out[key], (d as RawSettings)[key]))
  for (const l of ALL_LENGTHS) {
    fallback(`${l}Label`, PART_MODES)
    fallback(`${l}Ticks`, MARKS)
    fallback(`${l}Arrows`, MARKS)
  }
  for (const a of ALL_ANGLES) {
    fallback(`${a}Label`, PART_MODES)
    fallback(`${a}Arcs`, MARKS)
  }
  // Only the layout's own measures are kept.
  const own = measuresOf(layout, shape)
  for (const m of MEASURES) if (!own.includes(m)) out[m] = ''
  for (const p of ALL_POINTS) out[`name${p}`] = out[`name${p}`].slice(0, 4)
  out.note = out.note.slice(0, 60)
  fallback('rayStyle', Object.keys(LINE_STYLES))
  out.round = oneOf(ROUNDING, out.round, d.round)
  out.rotate = Math.max(-180, Math.min(180, Math.round(out.rotate)))
  out.copyTurn = Math.max(-180, Math.min(180, Math.round(out.copyTurn)))
  out.moved = writeMoved(readMoved(out.moved))
  out.labelSize = cleanLabelSize(out.labelSize)
  return out as Settings
}

export function settingsToQuery(s: Settings): string {
  const query = queryAgainst(defaultsFor(s.layout, s.shape), s)
  const head = [s.layout !== 'side' ? `layout=${s.layout}` : '', s.shape !== 'triangle' ? `shape=${s.shape}` : '']
  return [...head, query].filter(Boolean).join('&')
}

export function settingsFromParams(params: URLSearchParams): Settings {
  const { layout, shape } = cleanSettings({ layout: params.get('layout'), shape: params.get('shape') })
  const s: RawSettings = { ...defaultsFor(layout, shape) }
  for (const key of Object.keys(s)) if (params.has(key)) s[key] = params.get(key)
  return cleanSettings(s)
}

/** The measures a layout (and shape) asks for, in the order the panel lists them. */
export function measuresOf(layout: LayoutId, shape: ShapeId = 'triangle'): MeasureKey[] {
  if (triangleFirst(layout, shape)) return [...TRIANGLE_MEASURES]
  if (layout === 'side') return kindOf(shape).givens as MeasureKey[]
  if (layout === 'altitude') return ['AD', 'BD']
  if (layout === 'shadow') return ['PQ', 'PR']
  return ['PQ', 'PM']
}

/** A layout's first figure, worked out: a triangle, a quadrilateral, or the two numbers the others start from. */
export type Base =
  | { kind: 'triangle'; triangle: Solved }
  | { kind: 'quadrilateral'; corners: Record<QuadCorner, Point>; angles: Record<QuadCorner, number>; sides: Record<string, number> }
  | { kind: 'pair'; a: number; b: number }

/**
 * What the settings mean: the scale factor, each measure as a number, the
 * first figure, and anything the teacher should fix, as messages for the
 * settings panel. `base` is null when the settings don't make a figure.
 */
export type SimilarRead = {
  k: number | null
  base: Base | null
  given: Partial<Record<MeasureKey, number | null>>
  problems: Partial<Record<MeasureKey | 'k', string>>
  problem: string | null
  field: MeasureKey | 'k' | null
}

const NUMBER = 'Type a number, like 12, 2.5, 5/2 or 3√2.'
const DEGREES = 'Type a number of degrees, like 60 or 67.5.'

/** Names as the panel and messages write them: the teacher's, or the part's own letter. */
export const nameOf = (s: Settings, point: string) => s[`name${point}`]?.trim() || point

/**
 * What the messages call a measure's part, as its row in the settings does: by
 * its points' names (AB, ∠A) when the teacher has given them, else by what or
 * where it is ("side 2", "angle 1"), never by the letters it's kept under.
 * `opening` starts a message with a capital when it starts with such a name.
 */
function measureNamer(s: Settings) {
  const parts = partsOf(s.layout, s.shape, s.shared)
  const names = namerOf(s.layout, s.shape, parts, (p) => s[`name${p}`] ?? '')
  const old = (m: MeasureKey) => (m === 'h' ? 'the height' : m.length === 1 ? `∠${nameOf(s, m)}` : `${nameOf(s, m[0])}${nameOf(s, m[1])}`)
  const partOf = (m: MeasureKey) =>
    m.length === 1 ? parts.angles.find((a) => a.id === (s.layout === 'side' ? m : `a${m}`)) : parts.lengths.find((l) => l.id === m)
  const unnamed = new Set<string>()
  const name = (m: MeasureKey) => {
    const p = m === 'h' ? undefined : partOf(m)
    if (!p || names.named(p)) return old(m)
    const short = names.short(p)
    unnamed.add(short)
    return short
  }
  const opening = (problem: string) => ([...unnamed].some((n) => problem.startsWith(n)) ? problem[0].toUpperCase() + problem.slice(1) : problem)
  return { name, opening }
}

export function readSimilar(s: Settings): SimilarRead {
  const problems: SimilarRead['problems'] = {}
  const given: SimilarRead['given'] = {}
  const own = measuresOf(s.layout, s.shape)
  const isAngle = (m: string) => m.length === 1 && m !== 'h'
  const { name, opening } = measureNamer(s)
  const out = (base: Base | null, problem: string | null = null, field: SimilarRead['field'] = null): SimilarRead => ({ k, base, given, problems, problem, field })

  const k = s.layout === 'altitude' ? 1 : parseNumber(s.k)
  if (s.layout !== 'altitude') {
    if (!s.k.trim()) problems.k = 'Give a scale factor, like 2, 1/2 or 1.5.'
    else if (k === null) problems.k = NUMBER
    else if (k <= 0) problems.k = 'The scale factor has to be more than 0.'
    else if (s.layout === 'nested' && Math.abs(k - 1) < 1e-9) problems.k = 'At a scale factor of 1 the copy lies on top of the triangle. Use one bigger or smaller than 1.'
    else if (s.layout === 'shadow' && s.shared && Math.abs(k - 1) < 1e-9) problems.k = 'At a scale factor of 1 both objects stand in the same spot. Use one bigger or smaller than 1.'
  }
  for (const m of own) {
    const typed = s[m].trim()
    given[m] = typed ? parseNumber(typed) : null
    if (typed && given[m] === null) problems[m] = isAngle(m) ? DEGREES : NUMBER
  }
  if (Object.keys(problems).length) return out(null)

  if (triangleFirst(s.layout, s.shape)) {
    const solved = solveTriangle(given as Record<TrianglePart, number | null>, { partName: name })
    if (solved.problem) return out(null, opening(solved.problem), solved.field)
    return out({ kind: 'triangle', triangle: solved as Solved })
  }
  if (s.layout === 'side') {
    const kind = kindOf(s.shape as KindId)
    for (const m of own) {
      const v = given[m]
      if (v == null) problems[m] = isAngle(m) ? `Give ${name(m)} in degrees.` : `Give ${name(m)} a length.`
      else if (isAngle(m) && (v <= 0 || v >= 180)) problems[m] = opening(`${name(m)} has to be between 0° and 180°.`)
      else if (!isAngle(m) && v <= 0) problems[m] = opening(`${name(m).replace(/^t/, 'T')} has to be more than 0.`)
    }
    if (Object.keys(problems).length) return out(null)
    const corners = kind.corners(given as Record<QuadMeasure, number>, (m) => name(m as MeasureKey))
    if ('problem' in corners) return out(null, opening(corners.problem), corners.field as MeasureKey | null)
    return out({ kind: 'quadrilateral', corners, ...measure(corners) })
  }
  for (const m of own) {
    if (given[m] == null) problems[m] = 'Give this a length.'
    else if (given[m]! <= 0) problems[m] = 'This has to be more than 0.'
  }
  if (Object.keys(problems).length) return out(null)
  return out({ kind: 'pair', a: given[own[0]]!, b: given[own[1]]! })
}

/** The first triangle's measures the given ones already fix (see fixedParts); none for other figures. */
export function fixedMeasures(s: Settings, read: SimilarRead): MeasureKey[] {
  if (!triangleFirst(s.layout, s.shape)) return []
  const given = Object.fromEntries(TRIANGLE_MEASURES.map((m) => [m, read.given[m] ?? null])) as Record<TrianglePart, number | null>
  return fixedParts(given)
}

/** The parts a layout labels, for its settings. */
export { partsOf }
