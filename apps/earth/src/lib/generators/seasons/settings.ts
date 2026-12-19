// Seasons' settings, as they appear in the page address. Three views: Earth
// at 4 or 8 places around the Sun seen from the side, the same orbit seen from
// above the North Pole, or one Earth up close in the Sun's rays on one date.
// The panel shows only the settings the chosen view uses (VIEWS.shows).

import { figureTextFields } from '$shared/figureText'
import { bool, choice, defineSettings, number, text } from '$shared/settings'
import { defineViews } from '$lib/shared/views'

export const SEASON_VIEWS = defineViews(
  {
    around: { name: 'Around the Sun', what: 'Earth at 4 or 8 places on its orbit, seen from the side' },
    above: { name: 'From above', what: 'The orbit seen from above the North Pole' },
    one: { name: 'One Earth', what: 'One Earth up close in the Sun’s rays on one date' },
  },
  {
    date: ['one'],
    rays: ['one'],
    lats: ['one'],
    calloutEquator: ['one'],
    calloutCircle: ['one'],
    compare: ['one'],
    tilt2: ['one'],
    positions: ['around', 'above'],
    labels: ['around', 'above'],
    first: ['around', 'above'],
    names: ['around', 'above'],
    arrows: ['around', 'above'],
    perihelion: ['around', 'above'],
    polaris: ['around', 'one'],
    equator: ['around', 'one'],
    tropics: ['around', 'one'],
    calloutPole: ['around', 'one'],
  },
)
export type SeasonView = (typeof SEASON_VIEWS.ids)[number]

/** The four dates, in orbit order from the March equinox. */
export const DATES = ['mar', 'jun', 'sep', 'dec'] as const
export type DateId = (typeof DATES)[number]
export const DATE_NAMES: Record<DateId, string> = { mar: 'Mar 21', jun: 'Jun 21', sep: 'Sep 23', dec: 'Dec 21' }

export const POSITIONS = ['4', '8'] as const

/** What each Earth on the orbit is labeled with. */
export const LABELS = ['names', 'dates', 'letters', 'blank', 'none'] as const
export type LabelMode = (typeof LABELS)[number]
export const LABEL_NAMES: Record<LabelMode, string> = { names: 'Seasons', dates: 'Dates', letters: 'Letters', blank: 'Blank', none: 'None' }

/** Whose season names the labels use. */
export const HEMISPHERES = ['north', 'south', 'both'] as const
export type Hemispheres = (typeof HEMISPHERES)[number]
export const HEMISPHERE_NAMES: Record<Hemispheres, string> = { north: 'Northern', south: 'Southern', both: 'Both' }

/** The Sun's rays on the one-Earth view: none, parallel arrows, or parallel arrows with the direct ray in bold. */
export const RAYS = ['off', 'parallel', 'direct'] as const
export type RaysMode = (typeof RAYS)[number]
export const RAY_NAMES: Record<RaysMode, string> = { off: 'Off', parallel: 'Parallel', direct: 'Direct ray' }

export const MAX_TILT = 90

/** Tilts go in half degrees. */
export const roundHalf = (n: number) => Math.round(n * 2) / 2

export const seasonsSettings = defineSettings(
  {
    view: SEASON_VIEWS.field,
    tilt: number({ min: 0, max: MAX_TILT, fallback: 23.5 }),
    date: choice(DATES, 'jun'),
    positions: choice(POSITIONS, '4'),
    labels: choice(LABELS, 'names'),
    /** the date that gets the letter A; the rest follow counterclockwise */
    first: choice(DATES, 'jun'),
    names: choice(HEMISPHERES, 'north'),
    night: bool(true),
    equator: bool(true),
    tropics: bool(false),
    polar: bool(false),
    axis: bool(true),
    polaris: bool(false),
    rays: choice(RAYS, 'parallel'),
    /** lettered points on the one-Earth view, e.g. "A 66.5N, B 23.5N, C 0, D 40S" */
    lats: text('', 80),
    calloutPole: bool(true),
    calloutEquator: bool(true),
    calloutCircle: bool(false),
    arrows: bool(true),
    perihelion: bool(false),
    /** a second Earth beside the first at another tilt */
    compare: bool(false),
    tilt2: number({ min: 0, max: MAX_TILT, fallback: 40 }),
    ...figureTextFields(),
  },
  (s) => ({ ...s, tilt: roundHalf(s.tilt), tilt2: roundHalf(s.tilt2) }),
)

export type SeasonsSettings = typeof seasonsSettings.defaults

/** A ready-made starting point: the settings that differ from the defaults. */
export interface Starter {
  name: string
  view: SeasonView
  settings: Partial<SeasonsSettings>
}

export const STARTERS: Starter[] = [
  { name: 'Orbit with the four seasons', view: 'around', settings: {} },
  { name: 'Lettered positions for a test item', view: 'around', settings: { labels: 'letters', answerKey: true } },
  { name: 'Top-down orbit, eight positions', view: 'above', settings: { view: 'above', positions: '8', labels: 'letters', answerKey: true } },
  {
    name: 'One Earth at the June solstice',
    view: 'one',
    settings: { view: 'one', tropics: true, polar: true, calloutEquator: false, lats: 'A 70N, B 40N, C 0, D 40S' },
  },
  { name: 'December solstice, Equator called out', view: 'one', settings: { view: 'one', date: 'dec', tropics: true, answerKey: true } },
  { name: 'What if the tilt changed?', view: 'one', settings: { view: 'one', compare: true, tropics: true, polar: true, calloutEquator: false } },
]

export const starterSettings = (st: Starter) => seasonsSettings.tidy({ ...seasonsSettings.defaults, ...st.settings })
