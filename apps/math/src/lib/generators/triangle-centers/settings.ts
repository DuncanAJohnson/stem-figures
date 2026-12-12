// Every choice the teacher makes, with its default. The page address carries
// any non-default values so a figure can be bookmarked or shared.
//
// The triangle is set the Triangle Generator's way, from any three of its
// measures (readTriangle solves it), and one construction is drawn on it at a
// time. The defaults are an acute triangle (∠A = 50°, ∠B = 70°, AB = 10) with
// its perpendicular bisectors meeting at the circumcenter P.
//
// Segments of the construction can be labeled. Each has an id, used for its
// settings (`cALabel`, `cAText`) and for dragging its label:
//   ABa, ABb   the two parts of side AB, from A to the point on it and from there to B
//   cA         from corner A to the center
//   oAB        from the center to the point on AB
//   hA         the altitude from A (orthocenter)
//   mAB        the midsegment parallel to AB
//
// Each segment's ticks (`cATicks`) are -1 to mark it the construction's way
// (ticks on the halves of a side split at its midpoint, none elsewhere), or
// 0–3 as the teacher set them on the figure. The triangle's own angles can be
// labeled and given arcs (`ALabel`, `AArcs`), and a side without a point on
// it can have ticks (`ABTicks`), all set by clicking them on the figure.
//
// Right-angle squares show while Marks is on, except the ones the teacher
// clicked off (`noSquares`, "AB,C"): each is named by the side the line meets
// at 90° (AB), or by the corner for a right triangle's own right angle (C).

import { cleanLabelSize, type LabelSize } from '$shared/labelSize'
import {
  LABEL_MODES, LINE_STYLES, MARKS, ROUNDING,
  cleanAgainst, oneOf, queryAgainst, readMoved, writeMoved,
  type LabelMode, type LineStyle, type RawSettings,
} from '$lib/shapes/parts.js'
import { readTriangle } from '../triangle/settings.js'
import { ANGLES, SIDES, type Part, type Side, type Vertex } from '../triangle/solve.js'

export { ANGLES, SIDES, readMoved, readTriangle, writeMoved }
export type { RawSettings }
export type { Offset } from '$lib/shapes/parts.js'

/** The constructions, one drawn at a time. */
export const CENTERS = {
  circumcenter: 'Circumcenter',
  incenter: 'Incenter',
  centroid: 'Centroid',
  orthocenter: 'Orthocenter',
  midsegment: 'Midsegment',
} as const
export type Center = keyof typeof CENTERS
/** The four that meet at a point. */
export type Meeting = Exclude<Center, 'midsegment'>

/** Each center's letter, kept under its own key so switching keeps each one's usual letter. */
export const CENTER_NAME = { circumcenter: 'circumName', incenter: 'inName', centroid: 'centroidName', orthocenter: 'orthoName' } as const

/** How far the lines run: across to the opposite side, or only to the center. */
export const REACHES = ['side', 'center'] as const
export type Reach = (typeof REACHES)[number]

/** Which midsegment: the one parallel to a side, or all three. */
export const MIDSEGMENTS = ['AB', 'BC', 'CA', 'all'] as const
export type Midsegments = (typeof MIDSEGMENTS)[number]

export const SEGMENTS = [
  'ABa', 'ABb', 'BCa', 'BCb', 'CAa', 'CAb',
  'cA', 'cB', 'cC',
  'oAB', 'oBC', 'oCA',
  'hA', 'hB', 'hC',
  'mAB', 'mBC', 'mCA',
] as const
export type Segment = (typeof SEGMENTS)[number]

/** A segment's ticks: -1 for the construction's own, or 0–3 set by the teacher. */
export const SEGMENT_TICKS = [-1, 0, 1, 2, 3]

export type Settings = { [K in `name${Vertex}` | Part | `point${Side}`]: string } & { [K in `${Part}Label` | `${Segment}Label`]: LabelMode } & {
  [K in `${Part}Text` | `${Segment}Text`]: string
} & { [K in `${Vertex}Arcs` | `${Side}Ticks` | `${Segment}Ticks`]: number } & { [K in (typeof CENTER_NAME)[Meeting]]: string } & {
  center: Center
  reach: Reach
  midsegment: Midsegments
  circle: boolean
  spokes: boolean
  style: LineStyle
  spokeStyle: LineStyle
  marks: boolean
  unit: string
  round: number
  base: Side
  flip: boolean
  rotate: number
  other: boolean
  moved: string
  noSquares: string
  labelSize: LabelSize
}

const parts = <K extends string>(keys: readonly K[], make: (key: K) => [string, unknown][]) => Object.fromEntries(keys.flatMap(make))

export const DEFAULT_SETTINGS = {
  nameA: 'A',
  nameB: 'B',
  nameC: 'C',
  A: '50',
  B: '70',
  C: '',
  AB: '10',
  BC: '',
  CA: '',
  ...parts(SIDES, (k) => [[`${k}Label`, 'none'], [`${k}Text`, ''], [`${k}Ticks`, 0]]),
  ...parts(ANGLES, (k) => [[`${k}Label`, 'none'], [`${k}Text`, ''], [`${k}Arcs`, 0]]),
  ...parts(SEGMENTS, (k) => [[`${k}Label`, 'none'], [`${k}Text`, ''], [`${k}Ticks`, -1]]),
  pointBC: 'D', // the points on the sides: midpoints, feet or where the circle touches
  pointCA: 'E',
  pointAB: 'F',
  circumName: 'P',
  inName: 'I',
  centroidName: 'G',
  orthoName: 'H',
  center: 'circumcenter',
  reach: 'side',
  midsegment: 'AB',
  circle: false, // the circumscribed or inscribed circle
  spokes: false, // the circumcenter's segments to the corners, the incenter's to the sides
  style: 'solid', // the construction's lines
  spokeStyle: 'dashed',
  marks: true, // ticks, arcs, parallel arrows and right-angle squares
  unit: '',
  round: 1,
  base: 'AB',
  flip: false,
  rotate: 0,
  other: false, // the ambiguous case's second triangle
  moved: '', // labels dragged from their spots: "cA:4,-6;o:0,3"
  noSquares: '', // right-angle squares clicked off: "AB,C"
  labelSize: 'medium',
} as Settings

/** Settings that describe the figure itself, which is what a preset saves. */
export const FIGURE_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]

/** Tidy raw values (from a form, a link or a stored preset) into usable settings. */
export function cleanSettings(s: RawSettings): Settings {
  const d = DEFAULT_SETTINGS
  const out = cleanAgainst(d, s)
  for (const k of [...ANGLES, ...SIDES, ...SEGMENTS]) out[`${k}Label`] = oneOf(LABEL_MODES, out[`${k}Label`], 'none')
  for (const v of ANGLES) out[`${v}Arcs`] = oneOf(MARKS, out[`${v}Arcs`], 0)
  for (const side of SIDES) out[`${side}Ticks`] = oneOf(MARKS, out[`${side}Ticks`], 0)
  for (const k of SEGMENTS) out[`${k}Ticks`] = oneOf(SEGMENT_TICKS, out[`${k}Ticks`], -1)
  for (const v of ANGLES) out[`name${v}`] = out[`name${v}`].slice(0, 4)
  for (const side of SIDES) out[`point${side}`] = out[`point${side}`].slice(0, 4)
  for (const key of Object.values(CENTER_NAME)) out[key] = out[key].slice(0, 4)
  out.center = oneOf(Object.keys(CENTERS), out.center, d.center)
  out.reach = oneOf(REACHES, out.reach, d.reach)
  out.midsegment = oneOf(MIDSEGMENTS, out.midsegment, d.midsegment)
  out.style = oneOf(Object.keys(LINE_STYLES), out.style, d.style)
  out.spokeStyle = oneOf(Object.keys(LINE_STYLES), out.spokeStyle, d.spokeStyle)
  out.round = oneOf(ROUNDING, out.round, d.round)
  out.base = oneOf(SIDES, out.base, d.base)
  out.rotate = Math.max(-180, Math.min(180, Math.round(out.rotate)))
  out.moved = writeMoved(readMoved(out.moved))
  out.noSquares = writeSquares(readSquares(out.noSquares))
  out.labelSize = cleanLabelSize(out.labelSize)
  return out as Settings
}

/** What a right-angle square is named by: the side a line meets at 90°, or a right angle's corner. */
export type SquareId = Side | Vertex
const SQUARE_IDS: readonly SquareId[] = [...SIDES, ...ANGLES]

/** The squares clicked off, from `noSquares`; anything else in it is ignored. */
export const readSquares = (text: string): Set<SquareId> =>
  new Set(text.split(',').map((t) => t.trim()).filter((t): t is SquareId => (SQUARE_IDS as readonly string[]).includes(t)))
const writeSquares = (off: Set<SquareId>) => SQUARE_IDS.filter((id) => off.has(id)).join(',')

/** `noSquares` with one square clicked on or off. */
export function toggleSquare(noSquares: string, id: SquareId): string {
  const off = readSquares(noSquares)
  if (off.has(id)) off.delete(id)
  else off.add(id)
  return writeSquares(off)
}

/** Do two settings draw the same figure? */
export function sameFigure(a: RawSettings, b: RawSettings): boolean {
  const ca = cleanSettings(a)
  const cb = cleanSettings(b)
  return FIGURE_KEYS.every((k) => ca[k] === cb[k])
}

export function settingsToQuery(s: Settings): string {
  return queryAgainst(DEFAULT_SETTINGS, s)
}

export function settingsFromParams(params: URLSearchParams): Settings {
  const s: RawSettings = { ...DEFAULT_SETTINGS }
  for (const key of Object.keys(DEFAULT_SETTINGS)) if (params.has(key)) s[key] = params.get(key)
  return cleanSettings(s)
}

/** The letter at the center being drawn, or '' for a midsegment. */
export const centerName = (s: Settings) => (s.center === 'midsegment' ? '' : s[CENTER_NAME[s.center]].trim())

/** The midsegments drawn, each named by the side it's parallel to. */
export const midsegmentsOf = (s: Settings): Side[] => (s.center !== 'midsegment' ? [] : s.midsegment === 'all' ? [...SIDES] : [s.midsegment])

/** The sides that have a named point on them in this construction (midpoints, feet or where the circle touches). */
export function sidesWithPoints(s: Settings): Side[] {
  if (s.center === 'midsegment') return SIDES.filter((side) => midsegmentsOf(s).some((m) => m !== side))
  if (s.center === 'incenter') return s.spokes || s.circle ? [...SIDES] : []
  return [...SIDES]
}

/** The segments that can carry a label in this construction, in the order the settings list them. */
export function segmentsOf(s: Settings): Segment[] {
  const halves = (sides: Side[]) => sides.flatMap((side) => [`${side}a`, `${side}b`] as Segment[])
  const toCorners: Segment[] = ['cA', 'cB', 'cC']
  const toSides: Segment[] = ['oBC', 'oCA', 'oAB']
  switch (s.center) {
    case 'circumcenter':
      return [...(s.spokes ? toCorners : []), ...toSides, ...halves([...SIDES])]
    case 'incenter':
      return [...toCorners, ...(s.spokes ? [...toSides, ...halves([...SIDES])] : [])]
    case 'centroid':
      return [...toCorners, ...(s.reach === 'side' ? toSides : []), ...halves([...SIDES])]
    case 'orthocenter':
      return ['hA', 'hB', 'hC']
    case 'midsegment':
      return [...midsegmentsOf(s).map((m) => `m${m}` as Segment), ...halves(sidesWithPoints(s))]
  }
}

/** The sides split into two labeled parts in this construction (AF and FB, say), which are clicked instead of the whole side. */
export const sidesInParts = (s: Settings): Side[] => SIDES.filter((side) => segmentsOf(s).includes(`${side}a` as Segment))
