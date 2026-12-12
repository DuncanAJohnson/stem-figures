// Every choice the teacher makes for a box of unit cubes, with its default.
// The page address carries any non-default values so a figure can be
// bookmarked or shared.

import { cleanLabelSize, type LabelSize } from '$shared/labelSize'
import { INK, cleanAgainst, oneOf, queryAgainst, type RawSettings } from '$lib/shapes/parts.js'

export { INK, type RawSettings }

/** The most cubes along any edge. */
export const MAX_CUBES = 10
export const SIZES = Array.from({ length: MAX_CUBES }, (_, i) => i + 1)

/** Which cubes are drawn: every one, the bottom layers and a column inside the box, or a row along each edge. */
export const FILLS = { all: 'Full', layers: 'Partly filled', edges: 'Along the edges' }
export type Fill = keyof typeof FILLS

/** What's written along every edge: its cube count ("4 cubes"), its length with a unit ("4 cm"), or nothing. */
export const EDGE_LABELS = { count: 'Cube counts', length: 'Lengths', none: 'None' }
export type EdgeLabel = keyof typeof EDGE_LABELS

/** How an edge left for students to work out is shown: a blank line to write on, or a question mark. */
export const MISSING = { line: 'Blank line', question: '?' }
export type Missing = keyof typeof MISSING

/** The three edges, in the order the box is given: length × width × height. */
export const EDGES = ['length', 'width', 'height'] as const
export type Edge = (typeof EDGES)[number]

export const UNITS = ['cm', 'm', 'mm', 'in', 'ft', 'yd', 'units']

export type Settings = { [K in Edge]: number } & {
  /** What's written on the edges, all three alike. */
  labels: EdgeLabel
  /** The edges left for students to work out, comma separated in length, width, height order ('' for none). */
  blank: string
  /** How those edges are shown. */
  missing: Missing
  fill: Fill
  /** How many layers are filled from the bottom, when partly filled. */
  layers: number
  /** A column of cubes up the front left corner to show the height, when partly filled. */
  column: boolean
  /** The rows of cubes along the labeled edges tinted, so students see what was counted. */
  highlight: boolean
  unit: string
  labelSize: LabelSize
}

export const DEFAULT_SETTINGS: Settings = {
  length: 4,
  width: 3,
  height: 3,
  labels: 'count',
  blank: '',
  missing: 'line',
  fill: 'all',
  layers: 1,
  column: true,
  highlight: false,
  unit: 'cm',
  labelSize: 'medium',
}

/** Each edge used to have its own label setting; these old page addresses and presets still open. */
const OLD_LABELS = EDGES.map((k) => `${k}Label`)

/** An old per-edge label setting as the one setting for all three: lengths if any edge had one, else counts, else nothing; blank edges stay blank. */
function fromOldLabels(s: RawSettings): RawSettings {
  if (s.labels !== undefined || !OLD_LABELS.some((k) => s[k] !== undefined)) return s
  const old = EDGES.map((k) => String(s[`${k}Label`] ?? 'count'))
  const labels = (['length', 'count', 'none'] as const).find((m) => old.includes(m)) ?? 'count'
  return { ...s, labels, blank: EDGES.filter((_, n) => old[n] === 'blank').join(',') }
}

/** The edges left blank, tidied: known edges only, each once, in length, width, height order. */
export const blankEdges = (s: { blank: string }): Edge[] => {
  const list = String(s.blank ?? '').split(',').map((v) => v.trim())
  return EDGES.filter((k) => list.includes(k))
}

const size = (v: number, fallback: number) => (Number.isInteger(v) && v >= 1 && v <= MAX_CUBES ? v : fallback)

/** Tidy raw values (from a form, a link or a stored preset) into usable settings. */
export function cleanSettings(s: RawSettings): Settings {
  const d = DEFAULT_SETTINGS
  const out = cleanAgainst(d, fromOldLabels(s))
  for (const k of EDGES) out[k] = size(out[k], d[k])
  out.labels = oneOf(Object.keys(EDGE_LABELS), out.labels, d.labels)
  out.blank = blankEdges(out as Settings).join(',')
  out.missing = oneOf(Object.keys(MISSING), out.missing, d.missing)
  out.fill = oneOf(Object.keys(FILLS), out.fill, d.fill)
  out.layers = size(out.layers, d.layers)
  out.unit = oneOf(UNITS, out.unit, d.unit)
  out.labelSize = cleanLabelSize(out.labelSize)
  return out as Settings
}

export function settingsToQuery(s: Settings): string {
  return queryAgainst(DEFAULT_SETTINGS, s)
}

export function settingsFromParams(params: URLSearchParams): Settings {
  const s: RawSettings = {}
  for (const key of [...Object.keys(DEFAULT_SETTINGS), ...OLD_LABELS]) if (params.has(key)) s[key] = params.get(key)
  return cleanSettings(s)
}

/** The layers filled when partly filled: at least one, and never more than the box holds. */
export const layersOf = (s: Settings) => Math.min(s.layers, s.height)
