// Topographic Map's settings, as they appear in the page address: the view
// (the map alone, or the map with a profile along A–B under it), the terrain
// and its seed, the contour interval and relief, how contours are labeled,
// the stream, lettered points, the profile, and the map's furniture.

import { figureTextFields } from '$shared/figureText'
import { bool, choice, defineSettings, number } from '$shared/settings'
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
  points: number({ min: 0, max: 6, fallback: 3 }),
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
  points: Math.round(s.points),
  // The base sits on a contour, so the lowest line is one interval above it.
  base: Math.round(s.base / Number(s.interval)) * Number(s.interval),
}))

export type TopoSettings = typeof topoSettings.defaults

/** Starting points, grouped by view: each lists only what differs from the defaults. */
export const STARTERS: { name: string; settings: Partial<TopoSettings> }[] = [
  { name: 'Hill with lettered points', settings: { hilltop: 'mark' } },
  { name: 'Stream valley', settings: { terrain: 'valley', seed: 3, interval: '20', base: 300, relief: 10, points: 2, flowArrow: false } },
  { name: 'Depression inside a hill', settings: { terrain: 'depression', seed: 5, relief: 9, points: 1, labels: 'all' } },
  { name: 'Steep side and gentle side', settings: { terrain: 'steep', steepSide: 'east', seed: 11, relief: 9, points: 2 } },
  { name: 'Spot elevations to contour', settings: { spots: true, points: 0 } },
  { name: 'Profile along A–B', settings: { view: 'profile', seed: 4, relief: 9, points: 0, profile: 'drawn' } },
]
export const startersFor = (view: View) => STARTERS.filter((p) => (p.settings.view ?? 'map') === view)
