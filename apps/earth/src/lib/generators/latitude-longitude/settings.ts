// Latitude and Longitude's settings, as they appear in the page address. The
// view (a globe, the view above a pole, a flat map or the Polaris diagram)
// comes first; the grid spacing, labels, continents and points are shared by
// the three map views, turning and callouts belong to the globe, and the
// observer's latitude to the Polaris diagram.

import { figureTextFields } from '$shared/figureText'
import { bool, choice, defineSettings, number, text } from '$shared/settings'
import { defineViews } from '$lib/shared/views'

const MAPS = ['globe', 'pole', 'flat'] as const

export const VIEWS = defineViews(
  {
    globe: { name: 'Globe', what: 'A sphere with latitude and longitude lines' },
    pole: { name: 'Above a pole', what: 'Looking straight down on the North or South Pole' },
    flat: { name: 'Flat map', what: 'A rectangular latitude–longitude grid' },
    polaris: { name: 'Polaris', what: 'An observer on Earth and the angle up to Polaris' },
  },
  {
    latStep: MAPS,
    lonStep: MAPS,
    bold: MAPS,
    special: MAPS,
    latLabels: MAPS,
    lonLabels: MAPS,
    continents: MAPS,
    points: MAPS,
    pointLabels: MAPS,
    lon0: ['globe'],
    tilt: ['globe'],
    back: ['globe'],
    callouts: ['globe'],
    pole: ['pole'],
    observer: ['polaris'],
    polarisAngles: ['polaris'],
    polarisLabels: ['polaris'],
  },
)
export type View = (typeof VIEWS.ids)[number]

/** Degrees between grid lines; 'none' leaves that set of lines off. */
export const LAT_STEPS = ['5', '10', '15', '20', '30', '45', 'none'] as const
export const LON_STEPS = ['10', '15', '20', '30', '45', '60', '90', 'none'] as const
export type LatStep = (typeof LAT_STEPS)[number]
export type LonStep = (typeof LON_STEPS)[number]
export const stepOf = (s: string) => (s === 'none' ? 0 : Number(s))

/** Degree labels on every line, every other line, or none. */
export const LABEL_EVERY = ['all', 'alternate', 'none'] as const
export type LabelEvery = (typeof LABEL_EVERY)[number]
export const LABEL_EVERY_NAMES: Record<LabelEvery, string> = { all: 'All', alternate: 'Every other', none: 'None' }

export const CONTINENTS = ['none', 'outline', 'filled'] as const
export type Continents = (typeof CONTINENTS)[number]
export const CONTINENT_NAMES: Record<Continents, string> = { none: 'None', outline: 'Outline', filled: 'Filled gray' }

/** What each plotted point is labeled with: its letter (a question), its coordinates (an answer), or both. */
export const POINT_LABELS = ['letter', 'coords', 'both'] as const
export type PointLabels = (typeof POINT_LABELS)[number]
export const POINT_LABEL_NAMES: Record<PointLabels, string> = { letter: 'Letter', coords: 'Coordinates', both: 'Both' }

/** The globe's callouts, each a leader line to a name. */
export const CALLOUTS = ['northPole', 'southPole', 'equator', 'primeMeridian', 'parallel', 'meridian', 'compass'] as const
export type Callout = (typeof CALLOUTS)[number]
export const CALLOUT_NAMES: Record<Callout, string> = {
  northPole: 'North Pole',
  southPole: 'South Pole',
  equator: 'Equator',
  primeMeridian: 'Prime Meridian',
  parallel: 'A parallel',
  meridian: 'A meridian',
  compass: 'N, S, E, W arrows',
}
/** Callouts written out, numbered for students to name, or left as blank lines. */
export const CALLOUT_MODES = ['text', 'numbers', 'blank'] as const
export type CalloutMode = (typeof CALLOUT_MODES)[number]
export const CALLOUT_MODE_NAMES: Record<CalloutMode, string> = { text: 'Text', numbers: 'Numbers', blank: 'Blank lines' }

export const POLES = ['north', 'south'] as const

/** The Polaris diagram's two angles (the latitude at Earth's center, the altitude at the observer): their values, a question mark, or nothing. */
export const POLARIS_ANGLES = ['both', 'altitude', 'latitude', 'none'] as const
export type PolarisAngles = (typeof POLARIS_ANGLES)[number]
export const POLARIS_ANGLE_NAMES: Record<PolarisAngles, string> = {
  both: 'Both given',
  altitude: 'Ask for altitude',
  latitude: 'Ask for latitude',
  none: 'Both blank',
}
export const POLARIS_LABELS = ['text', 'blank', 'none'] as const
export type PolarisLabels = (typeof POLARIS_LABELS)[number]

export const MAX_POINTS = 8

export const latLonSettings = defineSettings(
  {
    view: VIEWS.field,
    latStep: choice(LAT_STEPS, '10'),
    lonStep: choice(LON_STEPS, '10'),
    /** the meridian facing the viewer, degrees east */
    lon0: number({ min: -180, max: 180, fallback: 0 }),
    /** how far the North Pole leans toward the viewer */
    tilt: number({ min: -40, max: 40, fallback: 20 }),
    bold: bool(true),
    special: bool(false),
    latLabels: choice(LABEL_EVERY, 'all'),
    lonLabels: choice(LABEL_EVERY, 'all'),
    continents: choice(CONTINENTS, 'none'),
    /** "A 40N 30W; B 30S 60E": a letter and coordinates for each point */
    points: text('A 40N 30W', 200),
    pointLabels: choice(POINT_LABELS, 'letter'),
    /** the callouts drawn, comma separated, in CALLOUTS order */
    callouts: text('northPole,equator,primeMeridian', 120),
    calloutMode: choice(CALLOUT_MODES, 'text'),
    back: bool(false),
    pole: choice(POLES, 'north'),
    observer: number({ min: 0, max: 90, fallback: 42 }),
    polarisAngles: choice(POLARIS_ANGLES, 'altitude'),
    polarisLabels: choice(POLARIS_LABELS, 'text'),
    ...figureTextFields(),
  },
  (s) => ({
    ...s,
    lon0: Math.round(s.lon0),
    tilt: Math.round(s.tilt),
    observer: Math.round(s.observer),
    callouts: calloutsOf(s.callouts).join(','),
  }),
)

export type LatLonSettings = typeof latLonSettings.defaults

/** The callouts switched on, in their fixed order. */
export function calloutsOf(text: string): Callout[] {
  const on = new Set(text.split(',').map((t) => t.trim()))
  return CALLOUTS.filter((c) => on.has(c))
}

// ---- Points ----

export interface PlotPoint {
  name: string
  lat: number
  lon: number
}

const ITEM = /^([A-Za-z]{0,2})\s*(-?\d+(?:\.\d+)?)\s*°?\s*([NSns]?)\s*,?\s*(-?\d+(?:\.\d+)?)\s*°?\s*([EWew]?)$/

/**
 * Reads "A 40N 30W; B 30S 60E" (or "40 N, 30 W", or "-30 60"): each point's
 * letter and coordinates. A point with no letter gets the next unused one;
 * anything unreadable or off the globe is skipped.
 */
export function parsePoints(text: string): PlotPoint[] {
  const out: PlotPoint[] = []
  for (const raw of text.split(/[;\n]/)) {
    const m = ITEM.exec(raw.trim())
    if (!m) continue
    let lat = Number(m[2])
    let lon = Number(m[4])
    if (m[3].toUpperCase() === 'S') lat = -Math.abs(lat)
    if (m[5].toUpperCase() === 'W') lon = -Math.abs(lon)
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) continue
    out.push({ name: m[1].toUpperCase(), lat, lon })
    if (out.length === MAX_POINTS) break
  }
  const used = new Set(out.map((p) => p.name))
  let next = 0
  for (const p of out) {
    if (p.name) continue
    while (used.has(String.fromCharCode(65 + next))) next++
    p.name = String.fromCharCode(65 + next)
    used.add(p.name)
  }
  return out
}

const num = (n: number) => String(Number(Math.abs(n).toFixed(2)))

/** Writes points back as "A 40N 30W; B 30S 60E" for the address. */
export const formatPoints = (points: PlotPoint[]) =>
  points
    .map((p) => `${p.name} ${num(p.lat)}${p.lat < 0 ? 'S' : 'N'} ${num(p.lon)}${p.lon < 0 ? 'W' : 'E'}`)
    .join('; ')
