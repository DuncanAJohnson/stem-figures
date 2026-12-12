// Every choice the teacher makes on a polar graph, with its default. The page
// address carries any non-default values, and one eq= per row, so a polar
// graph can be bookmarked or shared. Rows are written the coordinate grid's
// way: "r=2cos(theta)|color=red|dir=end".

import { cleanLabelSize, type LabelSize } from '$shared/labelSize'
import { GRIDLINES, type Gridlines } from '$shared/graph/grid'
import { numberingOf } from '$shared/graph/numbering'
import { COLORS, LABEL_STYLES, LINE_STYLES, POINT_STYLES, THICKNESSES, type Color, type LabelStyle, type LineStyle, type PointStyle, type Thickness } from '$lib/shared/rowStyle.js'
import { parseNumber } from '$lib/shared/math.js'
import type { AngleUnit } from './polar.js'

/** How the angles around the edge are written: radians, degrees, or both (each spoke's degrees beside its radians). */
export const UNITS = { radians: 'Radians', degrees: 'Degrees', both: 'Radians and degrees' }
/** How many spokes a full turn has, with the angle between them. */
export const SPOKES: Record<number, { radians: string; degrees: string }> = {
  4: { radians: 'π/2', degrees: '90°' },
  8: { radians: 'π/4', degrees: '45°' },
  12: { radians: 'π/6', degrees: '30°' },
  16: { radians: 'π/8', degrees: '22.5°' },
  24: { radians: 'π/12', degrees: '15°' },
  36: { radians: 'π/18', degrees: '10°' },
  72: { radians: 'π/36', degrees: '5°' },
}
/** Which spokes get an angle written at their end. */
export const ANGLE_LABELS = { all: 'Every spoke', second: 'Every 2nd spoke', third: 'Every 3rd spoke', axes: 'Only the axes', none: 'No angles' }
/** How much of the circle is drawn. */
export const SECTORS = { full: 'Full circle', half: 'Top half (0 to π)', quarter: 'First quadrant (0 to π/2)' }
/** Which way from the pole the rings are numbered. */
export const RING_SIDES = { right: 'Along 0', up: 'Along π/2', left: 'Along π', down: 'Along 3π/2' }
export const RING_EVERY = [1, 2, 0] // number every ring, every 2nd, or none
export const MAX_RINGS = 12
export const TITLE_MODES = ['text', 'blank', 'none'] as const
/** The graph of r against θ, drawn on a coordinate grid beside the polar graph, or not. */
export const R_GRAPHS = { none: 'No', beside: 'Beside the polar graph' }
export { GRIDLINES }

/** Direction arrows on a curve, for the way it's traced as θ grows: none, one at its end, or three along it. */
export const DIRECTIONS = { none: 'No arrows', end: 'At the end', along: 'Along the curve' }
/** What's drawn with a point: nothing more, r and θ from the pole, or the right triangle to x and y. */
export const GUIDES = { none: 'Just the point', polar: 'r and θ', triangle: 'Triangle to x and y' }

export type Unit = keyof typeof UNITS
export type AngleLabels = keyof typeof ANGLE_LABELS
export type Sector = keyof typeof SECTORS
export type RingSide = keyof typeof RING_SIDES
export type TitleMode = (typeof TITLE_MODES)[number]
export type RGraph = keyof typeof R_GRAPHS
export type Direction = keyof typeof DIRECTIONS
export type Guide = keyof typeof GUIDES

/** One row: what's typed, and how it's drawn. `dir` is for curves, `guide` for points. */
export type Row = {
  text: string; color: Color; line: LineStyle; width: Thickness; point: PointStyle; names: LabelStyle; dir: Direction; guide: Guide
}
export const ROW_DEFAULTS: Row = { text: '', color: 'black', line: 'solid', width: 'medium', point: 'dot', names: 'name', dir: 'none', guide: 'none' }
const STYLE_KEYS = {
  color: COLORS, line: LINE_STYLES, width: THICKNESSES, point: POINT_STYLES, names: LABEL_STYLES, dir: DIRECTIONS, guide: GUIDES,
}
type StyleKey = keyof typeof STYLE_KEYS

export type Settings = {
  unit: Unit
  spokes: number
  angleLabels: AngleLabels
  rings: number
  ringStep: string
  ringEvery: number
  ringSide: RingSide
  sector: Sector
  gridlines: Gridlines
  rGraph: RGraph
  title: string
  titleMode: TitleMode
  labelSize: LabelSize
  equations: Row[]
}
/** Settings as they may arrive: from a form, a link, or a preset stored by an older version. */
export type RawSettings = Record<string, any>

export const DEFAULT_SETTINGS: Settings = {
  unit: 'radians',
  spokes: 24, // every π/12
  angleLabels: 'second', // every π/6
  rings: 5,
  ringStep: '1', // what each ring adds to r, as typed
  ringEvery: 1,
  ringSide: 'right',
  sector: 'full',
  gridlines: 'light', // gray, so what's graphed stands out
  rGraph: 'none',
  title: '',
  titleMode: 'none',
  labelSize: 'medium',
  equations: [],
}

/** What trig and plain angles are read in: degrees on a figure labeled only in degrees, otherwise radians. */
export const angleUnit = (s: Pick<Settings, 'unit'>): AngleUnit => (s.unit === 'degrees' ? 'degrees' : 'radians')

/** What each ring adds to r, how its numbers are written, and a problem to fix, if any (then it's 1). */
export function ringStepOf(s: Pick<Settings, 'ringStep'>) {
  const v = parseNumber(s.ringStep)
  const problem = v === null ? 'Type a number, like 1, 2 or 0.5.' : v <= 0 ? 'Count by a number bigger than 0.' : null
  return { step: problem ? 1 : v!, numbering: problem ? ('decimal' as const) : numberingOf(s.ringStep), problem }
}

/** The axes the ring numbers can be written along on this shape, named the way its angles are written: "0", "π/2", or "90°". */
export function ringSideOptions(s: Pick<Settings, 'sector' | 'unit'>): [RingSide, string][] {
  const fits = (k: string) => s.sector === 'full' || (k !== 'down' && (s.sector === 'half' || k !== 'left'))
  const DEGREES: Record<RingSide, string> = { right: '0°', up: '90°', left: '180°', down: '270°' }
  return (Object.entries(RING_SIDES) as [RingSide, string][])
    .filter(([k]) => fits(k))
    .map(([k, name]) => [k, s.unit === 'degrees' ? DEGREES[k] : name.replace('Along ', '')])
}

const keyIn = <T extends string>(names: Record<T, string>, v: unknown, fallback: T): T => (typeof v === 'string' && v in names ? (v as T) : fallback)
const text = (v: unknown, fallback: string) => (v === undefined || v === null ? fallback : String(v))

/** A row from a form, a stored preset or a link. */
export function cleanRow(r: any): Row {
  if (typeof r !== 'object' || r === null) return { ...ROW_DEFAULTS, text: String(r ?? '') }
  const out: Row = { ...ROW_DEFAULTS, text: String(r.text ?? '') }
  for (const [k, list] of Object.entries(STYLE_KEYS) as [StyleKey, Record<string, string>][]) (out as Record<StyleKey, string>)[k] = keyIn(list, r[k], ROW_DEFAULTS[k])
  return out
}

/** A row as one value in the page address: "r=2cos(theta)", or "r=2cos(theta)|color=red|dir=end". */
export function rowToParam(r: Row): string {
  const style = (Object.keys(STYLE_KEYS) as StyleKey[]).filter((k) => r[k] !== ROW_DEFAULTS[k]).map((k) => `${k}=${r[k]}`)
  return [r.text.trim(), ...style].join('|')
}

export function rowFromParam(value: string): Row {
  // The style is the "key=value" parts at the end; anything before is the text, which may hold | of its own (|θ|).
  const parts = String(value).split('|')
  const style: string[][] = []
  const isStyle = (p: string) => p.includes('=') && p.split('=')[0] in STYLE_KEYS
  while (parts.length > 1 && isStyle(parts.at(-1)!)) style.unshift(parts.pop()!.split('='))
  return cleanRow({ text: parts.join('|'), ...Object.fromEntries(style) })
}

/** Tidy raw values (from a form, a link or a stored preset) into usable settings. */
export function cleanSettings(s: RawSettings): Settings {
  const d = DEFAULT_SETTINGS
  const rings = Math.round(Number(s.rings))
  return {
    unit: keyIn(UNITS, s.unit, d.unit),
    spokes: Number(s.spokes) in SPOKES ? Number(s.spokes) : d.spokes,
    angleLabels: keyIn(ANGLE_LABELS, s.angleLabels, d.angleLabels),
    rings: rings >= 1 && rings <= MAX_RINGS ? rings : d.rings,
    ringStep: text(s.ringStep, d.ringStep),
    ringEvery: RING_EVERY.includes(Number(s.ringEvery)) && String(s.ringEvery).trim() !== '' ? Number(s.ringEvery) : d.ringEvery,
    ringSide: keyIn(RING_SIDES, s.ringSide, d.ringSide),
    sector: keyIn(SECTORS, s.sector, d.sector),
    gridlines: keyIn(GRIDLINES, s.gridlines, d.gridlines),
    rGraph: keyIn(R_GRAPHS, s.rGraph, d.rGraph),
    title: text(s.title, d.title),
    titleMode: TITLE_MODES.includes(s.titleMode) ? s.titleMode : d.titleMode,
    labelSize: cleanLabelSize(s.labelSize),
    equations: Array.isArray(s.equations) ? s.equations.map(cleanRow) : [],
  }
}

// Settings written into the address one parameter each; the rows are written their own way.
const SCALARS = (Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]).filter((k) => k !== 'equations')

export function settingsToQuery(s: Settings): string {
  const params = new URLSearchParams()
  for (const key of SCALARS) if (s[key] !== DEFAULT_SETTINGS[key]) params.set(key, String(s[key]))
  for (const r of s.equations ?? []) if (r.text.trim()) params.append('eq', rowToParam(r))
  return params.toString()
}

export function settingsFromParams(params: URLSearchParams): Settings {
  const s: RawSettings = { equations: params.getAll('eq').map(rowFromParam) }
  for (const key of SCALARS) if (params.has(key)) s[key] = params.get(key)
  return cleanSettings(s)
}
