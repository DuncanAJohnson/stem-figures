// Every choice the teacher makes for a unit circle figure, with its default.
// The page address carries any non-default values, so a figure can be
// bookmarked or shared.
//
// A figure is one of two views. The chart is the unit circle with a point at
// each angle of a family (multiples of π/6, of π/4, both, or every 15°), all
// four quadrants or one, labeled with any of the angle in degrees, in radians,
// the point's (cos θ, sin θ) and tan θ. Each kind of label is shown, blank or
// hidden, and clicking a label on the figure switches it between written and
// blank: the switched labels are kept as keys, a kind's letter (d, r, c or t)
// then the angle in degrees, like c45.
//
// The other view is one angle in standard position, given as an angle (in
// degrees, or radians when typed with π; negative turns clockwise, past 360°
// makes more than a turn) on a circle of radius r, or as a point (x, y) on its
// terminal side, whose distance from the origin is the radius. It can show
// the reference angle, the reference triangle and the point's coordinates.

import { cleanLabelSize, type LabelSize } from '$shared/labelSize'

export const VIEWS = { chart: 'Unit circle', angle: 'One angle' } as const
export const FAMILIES = { both: '30°, 45°', sixths: '30°', fourths: '45°', fifteen: '15°' } as const
export const QUADRANTS = { all: 'All', '1': 'I', '2': 'II', '3': 'III', '4': 'IV' } as const
/** The quadrant choices in order: JavaScript lists QUADRANTS' number keys before 'all'. */
export const QUADRANT_ORDER = ['all', '1', '2', '3', '4'] as const
export const SHOWS = { show: 'Show', blank: 'Blank', hide: 'Hide' } as const
export const FROMS = { angle: 'An angle', point: 'A point' } as const
export const ANGLE_LABELS = { measure: 'Measure', text: 'Letter', blank: 'Blank', none: 'Arc only' } as const
export const REF_LABELS = { off: 'Off', measure: 'Measure', text: 'Letter', blank: 'Blank', none: 'Arc' } as const
export const POINT_LABELS = {
  coords: 'Coordinates',
  both: 'Name and coordinates',
  name: 'Name',
  letters: 'Name and (x, y)',
  blank: 'Name and blanks',
  none: 'Nothing',
} as const
export const TRIANGLES = { none: 'None', outline: 'Outline', shaded: 'Shaded' } as const
export const SIDES = { values: 'Lengths', letters: 'x, y, r', blank: 'Blank', none: 'None' } as const

export type View = keyof typeof VIEWS
export type Family = keyof typeof FAMILIES
export type Quadrant = keyof typeof QUADRANTS
export type Show = keyof typeof SHOWS
export type From = keyof typeof FROMS
export type AngleLabel = keyof typeof ANGLE_LABELS
export type RefLabel = keyof typeof REF_LABELS
export type PointLabel = keyof typeof POINT_LABELS
export type Triangle = keyof typeof TRIANGLES
export type Sides = keyof typeof SIDES

/** The chart's kinds of label, by the letter that starts their keys. */
export const KINDS = { d: 'degrees', r: 'radians', c: 'coords', t: 'tan' } as const
export type Kind = keyof typeof KINDS

export type Settings = {
  view: View

  // The chart
  family: Family
  quadrant: Quadrant
  degrees: Show
  radians: Show
  coords: Show
  tan: Show
  /** labels clicked on the figure to the other of written and blank, by key (c45) */
  switched: string[]
  spokes: boolean
  /** a dashed leg from each special point down to the x-axis */
  triangles: boolean

  // One angle
  from: From
  /** the angle as typed: degrees (150, −120, 405°) or radians with π (5pi/6) */
  theta: string
  /** the circle's radius as typed, when the angle is given */
  radius: string
  /** the point on the terminal side, when it's given instead */
  x: string
  y: string
  circle: boolean
  angleLabel: AngleLabel
  angleText: string
  refLabel: RefLabel
  refText: string
  pointLabel: PointLabel
  pointName: string
  triangle: Triangle
  sides: Sides
  /** the triangle's other acute angle, at the point, labeled with its measure */
  otherAngle: boolean
  /** "initial side" and "terminal side" written along them */
  sideNames: boolean
  quadrantNames: boolean
  /** a tick at every whole number along the axes */
  ticks: boolean

  axisLabels: boolean
  labelSize: LabelSize
}
/** Settings as they may arrive: from a form, a link, or a preset stored by an older version. */
export type RawSettings = Record<string, any>

export const DEFAULT_SETTINGS: Settings = {
  view: 'chart',
  family: 'both',
  quadrant: 'all',
  degrees: 'show',
  radians: 'show',
  coords: 'show',
  tan: 'hide',
  switched: [],
  spokes: true,
  triangles: false,
  from: 'angle',
  theta: '150',
  radius: '1',
  x: '-3',
  y: '4',
  circle: true,
  angleLabel: 'measure',
  angleText: 'θ',
  refLabel: 'off',
  refText: 'θ′',
  pointLabel: 'coords',
  pointName: 'P',
  triangle: 'none',
  sides: 'values',
  otherAngle: false,
  sideNames: false,
  quadrantNames: false,
  ticks: false,
  axisLabels: true,
  labelSize: 'medium',
}

type Scalar = Exclude<keyof Settings, 'switched'>
const SCALARS = (Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]).filter((k): k is Scalar => k !== 'switched')

const text = (v: unknown, fallback: string, most = 30) => (v === undefined || v === null ? fallback : String(v).slice(0, most))
const oneOf = <T extends string>(names: Record<T, string>, v: any, fallback: T): T => (typeof v === 'string' && v in names ? (v as T) : fallback)
const bool = (v: unknown, fallback: boolean) => (v === undefined || v === null ? fallback : v === true || v === '1' || v === 'true')

/** A chart label's key: its kind's letter and its angle in degrees. */
export const labelKey = (kind: Kind, deg: number) => `${kind}${deg}`
const KEY = /^[drct](\d{1,3})$/
const isKey = (k: string) => {
  const m = KEY.exec(k)
  return !!m && Number(m[1]) % 15 === 0 && Number(m[1]) <= 360
}

/** Tidy raw values (from a form, a link or a stored preset) into usable settings. */
export function cleanSettings(s: RawSettings): Settings {
  const d = DEFAULT_SETTINGS
  const switched = Array.isArray(s.switched) ? [...new Set(s.switched.map(String))].filter(isKey) : []
  return {
    view: oneOf(VIEWS, s.view, d.view),
    family: oneOf(FAMILIES, s.family, d.family),
    quadrant: oneOf(QUADRANTS, s.quadrant === undefined ? undefined : String(s.quadrant), d.quadrant),
    degrees: oneOf(SHOWS, s.degrees, d.degrees),
    radians: oneOf(SHOWS, s.radians, d.radians),
    coords: oneOf(SHOWS, s.coords, d.coords),
    tan: oneOf(SHOWS, s.tan, d.tan),
    switched,
    spokes: bool(s.spokes, d.spokes),
    triangles: bool(s.triangles, d.triangles),
    from: oneOf(FROMS, s.from, d.from),
    theta: text(s.theta, d.theta),
    radius: text(s.radius, d.radius),
    x: text(s.x, d.x),
    y: text(s.y, d.y),
    circle: bool(s.circle, d.circle),
    angleLabel: oneOf(ANGLE_LABELS, s.angleLabel, d.angleLabel),
    angleText: text(s.angleText, d.angleText, 12),
    refLabel: oneOf(REF_LABELS, s.refLabel, d.refLabel),
    refText: text(s.refText, d.refText, 20),
    pointLabel: oneOf(POINT_LABELS, s.pointLabel, d.pointLabel),
    pointName: text(s.pointName, d.pointName, 4),
    triangle: oneOf(TRIANGLES, s.triangle, d.triangle),
    sides: oneOf(SIDES, s.sides, d.sides),
    otherAngle: bool(s.otherAngle, d.otherAngle),
    sideNames: bool(s.sideNames, d.sideNames),
    quadrantNames: bool(s.quadrantNames, d.quadrantNames),
    ticks: bool(s.ticks, d.ticks),
    axisLabels: bool(s.axisLabels, d.axisLabels),
    labelSize: cleanLabelSize(s.labelSize),
  }
}

/** The page address: every setting that isn't the default, and the switched labels as switch=d30|c45. */
export function settingsToQuery(s: Settings): string {
  const params = new URLSearchParams()
  for (const key of SCALARS) {
    const v = s[key]
    if (v === DEFAULT_SETTINGS[key]) continue
    params.set(key, typeof v === 'boolean' ? (v ? '1' : '0') : String(v))
  }
  if (s.switched.length) params.set('switch', s.switched.join('|'))
  return params.toString()
}

export function settingsFromParams(params: URLSearchParams): Settings {
  const s: RawSettings = { switched: params.get('switch')?.split('|').filter(Boolean) }
  for (const key of SCALARS) if (params.has(key)) s[key] = params.get(key)
  return cleanSettings(s)
}
