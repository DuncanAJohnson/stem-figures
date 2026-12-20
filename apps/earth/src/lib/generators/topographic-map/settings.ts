// Topographic Map's settings, as they appear in the page address: the view
// (the map alone, or the map with a profile along A–B under it), the terrain
// and its seed, the contour interval and relief, how contours are labeled,
// the stream, the lettered points the teacher places by clicking the map,
// line A–B and the profile, and the map's furniture.

import { figureTextFields } from '$shared/figureText'
import { bool, choice, defineSettings, number, text } from '$shared/settings'
import { defineViews } from '$lib/shared/views'

export const VIEWS = defineViews(
  {
    map: { name: 'Map', what: 'A contour map with scale, interval and north arrow' },
    profile: { name: 'Map and profile', what: 'The map with line A–B and a profile grid under it' },
  },
  { profile: ['profile'], spots: ['map'] },
)
export type View = (typeof VIEWS.ids)[number]

/** The land to draw. Random picks one of the others from the seed. */
export const TERRAIN_NAMES = {
  hill: 'One hill',
  twoPeaks: 'Two peaks with a saddle',
  ridge: 'Ridge',
  valley: 'Stream valley',
  depression: 'Hill with a depression',
  steep: 'Steep side and gentle side',
  random: 'Random',
} as const
export type TerrainChoice = keyof typeof TERRAIN_NAMES
export const TERRAIN_CHOICES = Object.keys(TERRAIN_NAMES) as TerrainChoice[]

export const INTERVALS = ['5', '10', '20', '25', '50', '100'] as const
export const UNITS = { m: 'Meters', ft: 'Feet' } as const
export type Unit = keyof typeof UNITS

export const INDEX_EVERY = { '5': 'Every 5th', '4': 'Every 4th', none: 'None' } as const
export const CONTOUR_LABELS = { index: 'Index only', all: 'All', blank: 'Some blank', none: 'None' } as const
export type ContourLabels = keyof typeof CONTOUR_LABELS

export const STEEP_SIDES = { north: 'North', east: 'East', south: 'South', west: 'West' } as const

/** The profile under the map: the line A–B only, a blank grid for students, or the profile drawn (answer key). */
export const PROFILES = { line: 'Line A–B only', blank: 'Blank grid', drawn: 'Drawn profile' } as const
export type ProfileMode = keyof typeof PROFILES

export const SCALES = { km: 'km', mi: 'mi', both: 'Both', none: 'None' } as const
export type ScaleChoice = keyof typeof SCALES

/** The hilltop: an × with its elevation, the × alone, or nothing. */
export const HILLTOPS = { elevation: '× and elevation', mark: '× only', none: 'None' } as const
export type Hilltop = keyof typeof HILLTOPS

export const MAX_SEED = 999999
export const newSeed = () => 1 + Math.floor(Math.random() * MAX_SEED)

/** The map's size in figure pixels (figure.ts draws it this size), and how close to its edge a point may sit. */
export const MAP_WIDTH = 600
export const MAP_HEIGHT = 418
const EDGE = 6
/** At most this many lettered points. */
export const MAX_POINTS = 8

export interface Spot {
  x: number
  y: number
}

/** Spots on the map as they're written in the address: "312x140_400x220", whole pixels from the map's top left. */
export function readSpots(written: string, max = MAX_POINTS): Spot[] {
  const out: Spot[] = []
  for (const pair of written.split('_')) {
    const m = /^(-?\d+(?:\.\d+)?)x(-?\d+(?:\.\d+)?)$/.exec(pair.trim())
    if (!m || out.length >= max) continue
    out.push({
      x: Math.min(MAP_WIDTH - EDGE, Math.max(EDGE, Math.round(Number(m[1])))),
      y: Math.min(MAP_HEIGHT - EDGE, Math.max(EDGE, Math.round(Number(m[2])))),
    })
  }
  return out
}
/** Spots written for the address, rounded and kept on the map. */
export const writeSpots = (spots: Spot[], max = MAX_POINTS) =>
  readSpots(spots.map((p) => `${p.x}x${p.y}`).join('_'), max).map((p) => `${p.x}x${p.y}`).join('_')

export const topoSettings = defineSettings({
  view: VIEWS.field,
  terrain: choice(TERRAIN_CHOICES, 'hill'),
  seed: number({ min: 1, max: MAX_SEED, fallback: 7 }),
  interval: choice(INTERVALS, '20'),
  unit: choice(Object.keys(UNITS) as Unit[], 'm'),
  base: number({ min: 0, max: 2000, fallback: 0 }),
  relief: number({ min: 3, max: 15, fallback: 8 }),
  indexEvery: choice(Object.keys(INDEX_EVERY) as (keyof typeof INDEX_EVERY)[], '5'),
  labels: choice(Object.keys(CONTOUR_LABELS) as ContourLabels[], 'index'),
  showInterval: bool(true),
  steepSide: choice(Object.keys(STEEP_SIDES) as (keyof typeof STEEP_SIDES)[], 'east'),
  stream: bool(true),
  flowArrow: bool(false),
  /** Lettered points, in the order placed: A, B, C… (from C in Map and profile). */
  points: text('', 200),
  /** Line A–B's ends, or empty for a line across the middle of the land. */
  line: text('', 40),
  profile: choice(Object.keys(PROFILES) as ProfileMode[], 'blank'),
  scale: choice(Object.keys(SCALES) as ScaleChoice[], 'km'),
  north: bool(true),
  hilltop: choice(Object.keys(HILLTOPS) as Hilltop[], 'elevation'),
  spots: bool(false),
  ...figureTextFields(),
}, (s) => ({
  ...s,
  seed: Math.round(s.seed),
  relief: Math.round(s.relief),
  points: writeSpots(readSpots(s.points)),
  line: lineOf(s.line),
  // The base sits on a contour, so the lowest line is one interval above it.
  base: Math.round(s.base / Number(s.interval)) * Number(s.interval),
}))

export type TopoSettings = typeof topoSettings.defaults

/** Line A–B as written: two ends, or nothing. */
function lineOf(written: string): string {
  const ends = readSpots(written, 2)
  return ends.length === 2 ? writeSpots(ends) : ''
}
