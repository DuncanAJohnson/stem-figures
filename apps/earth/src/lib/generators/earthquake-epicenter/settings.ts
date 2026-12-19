// Earthquake Epicenter's settings, as they appear in the page address. The
// view (a map of the stations, or a table of their times and distances), the
// seed that places a new epicenter and stations, and what each view shows.
// Every distance and time comes from the one epicenter (./quake.ts).

import { figureTextFields } from '$shared/figureText'
import { bool, choice, defineSettings, number, text } from '$shared/settings'
import { defineViews } from '$lib/shared/views'

export const VIEWS = defineViews(
  {
    map: { name: 'Map', what: 'Stations on a grid with a scale, circles optional' },
    table: { name: 'Data table', what: 'The same stations as a table of S − P times and distances' },
  },
  {
    base: ['map'],
    squareKm: ['map'],
    circles: ['map'],
    mark: ['map'],
    radiusLabels: ['map'],
    pCol: ['table'],
    sCol: ['table'],
    spCol: ['table'],
    kmCol: ['table'],
    origin: ['table'],
    originMode: ['table'],
    round: ['table'],
  },
)
export type View = (typeof VIEWS.ids)[number]

/** A plain frame, or one with a distance grid. */
export const BASES = ['grid', 'plain'] as const
export const BASE_NAMES = { grid: 'Grid', plain: 'Plain' }

/** How many km one grid square is (and half the scale bar). */
export const SQUARE_KMS = ['250', '500', '1000'] as const
export type SquareKm = (typeof SQUARE_KMS)[number]

/** Which stations get their circle: none, the first one, the first two, or all. */
export const CIRCLES = ['none', 'one', 'two', 'all'] as const
export type Circles = (typeof CIRCLES)[number]

/** How the epicenter shows: not at all, a star, a star named "Epicenter", or as one of four lettered points. */
export const MARKS = ['none', 'star', 'labeled', 'candidates'] as const
export type Mark = (typeof MARKS)[number]
export const MARK_NAMES: Record<Mark, string> = { none: 'None', star: 'Star', labeled: 'Labeled star', candidates: 'Letters A–D' }

/** Station names: Station A, B, C…; Station 1, 2, 3…; or the teacher's own. */
export const NAMINGS = ['letters', 'numbers', 'custom'] as const
export type Naming = (typeof NAMINGS)[number]

/** A table column written in, left blank for students, or left out. */
export const COLUMN_MODES = ['text', 'blank', 'none'] as const
export type ColumnMode = (typeof COLUMN_MODES)[number]

/** What times are rounded to, in seconds: what the reference-table graph can resolve. */
export const ROUNDS = ['10', '20', '60'] as const
export const ROUND_NAMES = { '10': '10 s', '20': '20 s', '60': '1 min' }

export const MAX_STATIONS = 4
export const MAX_SEED = 999999

export const epicenterSettings = defineSettings(
  {
    view: VIEWS.field,
    seed: number({ min: 1, max: MAX_SEED, fallback: 1 }),
    count: number({ min: 1, max: MAX_STATIONS, fallback: 3 }),
    naming: choice(NAMINGS, 'letters'),
    /** the teacher's station names, comma-separated */
    names: text('', 120),
    round: choice(ROUNDS, '20'),
    base: choice(BASES, 'grid'),
    squareKm: choice(SQUARE_KMS, '500'),
    circles: choice(CIRCLES, 'none'),
    mark: choice(MARKS, 'none'),
    radiusLabels: bool(false),
    pCol: choice(COLUMN_MODES, 'none'),
    sCol: choice(COLUMN_MODES, 'none'),
    spCol: choice(COLUMN_MODES, 'text'),
    kmCol: choice(COLUMN_MODES, 'text'),
    /** the earthquake's origin time, h:mm:ss */
    origin: text('10:00:00', 8),
    originMode: choice(COLUMN_MODES, 'none'),
    ...figureTextFields(),
  },
  (s) => ({
    ...s,
    seed: Math.round(s.seed),
    count: Math.round(s.count),
    // Candidates are lettered A–D, so lettered stations would clash: number them.
    naming: s.mark === 'candidates' && s.naming === 'letters' ? 'numbers' : s.naming,
  }),
)

export type EpicenterSettings = typeof epicenterSettings.defaults

/** A seed for a new earthquake. */
export const newSeed = () => 1 + Math.floor(Math.random() * MAX_SEED)

/** The stations' names, in order. */
export function stationNames(s: Pick<EpicenterSettings, 'naming' | 'names' | 'count'>): string[] {
  const typed = s.names.split(',').map((n) => n.trim())
  return Array.from({ length: s.count }, (_, i) => {
    if (s.naming === 'custom' && typed[i]) return typed[i]
    return s.naming === 'numbers' ? `Station ${i + 1}` : `Station ${String.fromCharCode(65 + i)}`
  })
}

/** How many stations get their circle drawn. */
export const circleCount = (s: Pick<EpicenterSettings, 'circles' | 'count'>) =>
  ({ none: 0, one: 1, two: 2, all: s.count })[s.circles]
