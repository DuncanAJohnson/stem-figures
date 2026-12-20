// This generator's example figures, gathered in $lib/examples/examples.ts.
// Each lists only the settings that differ from the defaults.

import type { ExampleSpec } from '$lib/examples/types'
import type { MoonPhaseSettings } from './settings'

/** The eight phases in order, new moon first. */
const EIGHT: Partial<MoonPhaseSettings> = {
  f1: 'new', f2: 'waxingCrescent', f3: 'firstQuarter', f4: 'waxingGibbous',
  f5: 'full', f6: 'waningGibbous', f7: 'thirdQuarter', f8: 'waningCrescent',
}

// A week of waxing Moon, a few days past first quarter: percent lit each night.
const WEEK = [43, 54, 64, 74, 83, 90, 95]
const week = Object.fromEntries(WEEK.flatMap((p, i) => [[`f${i + 1}`, 'percent'], [`p${i + 1}`, p]])) as Partial<MoonPhaseSettings>

export const EXAMPLES: ExampleSpec<'moon-phase'>[] = [
  {
    slug: 'eight-phases-of-the-moon-diagram',
    title: 'The eight phases of the Moon diagram',
    alt: 'Eight Moon faces in two rows of four, each labeled with its phase name: New moon, Waxing crescent, First quarter, Waxing gibbous, then Full moon, Waning gibbous, Third quarter, Waning crescent, with the lit part white and the dark part gray',
    caption:
      'The eight phases of the Moon in order, as seen from the Northern Hemisphere, starting at new moon. The lit part grows on the right through waxing crescent, first quarter and waxing gibbous to full moon, then shrinks from the right through waning gibbous, third quarter and waning crescent. First and third quarter are each exactly half lit.',
    settings: { view: 'row', count: 8, ...EIGHT, itemLabels: 'names', rows: '2' },
  },
  {
    slug: 'name-the-moon-phase-waxing-gibbous',
    title: 'Name the Moon phase: waxing gibbous',
    alt: 'One large Moon face, mostly lit with a thin gray dark part on the left, and a blank line under it to write the phase name',
    caption:
      'A single Moon at waxing gibbous, 85% lit, as seen from the Northern Hemisphere: lit on the right, with a sliver of dark on the left. A blank line under the face is for students to write the name of the phase.',
    settings: { phase: 'waxingGibbous', caption: 'blank' },
  },
  {
    slug: 'moon-phase-multiple-choice-answer-choices',
    title: 'Moon phase multiple-choice answer choices (1)–(4)',
    alt: 'Four Moon faces in a row labeled (1), (2), (3) and (4): a crescent lit on the right, a crescent lit on the left, a gibbous lit on the right and a gibbous lit on the left',
    caption:
      'Four answer choices for a Regents-style moon phase question, as seen from the Northern Hemisphere. Choice (1) is a waxing crescent, (2) a waning crescent, (3) a waxing gibbous and (4) a waning gibbous, so each crescent and gibbous appears lit on either side.',
    settings: { view: 'row' },
  },
  {
    slug: 'moon-phases-blank-circles-to-shade-worksheet',
    title: 'Moon phases worksheet: blank circles to shade',
    alt: 'Four empty outlined circles in a row, labeled Waxing crescent, First quarter, Waxing gibbous and Third quarter, for students to shade the dark part',
    caption:
      'Four empty circles with a phase name under each: waxing crescent, first quarter, waxing gibbous and third quarter. Students shade the dark part of each Moon as it looks from the Northern Hemisphere.',
    settings: {
      view: 'row', f1: 'waxingCrescent', f2: 'firstQuarter', f3: 'waxingGibbous', f4: 'thirdQuarter',
      itemLabels: 'names', dark: 'outline',
    },
  },
  {
    slug: 'moon-phases-southern-hemisphere',
    title: 'Moon phases from the Southern Hemisphere',
    alt: 'Eight Moon faces in two rows of four, labeled New moon, Waxing crescent, First quarter, Waxing gibbous, Full moon, Waning gibbous, Third quarter and Waning crescent, with the waxing faces lit on the left',
    caption:
      'The eight phases of the Moon as seen from the Southern Hemisphere, in places like Australia or Argentina. Every face is the mirror image of the Northern Hemisphere view: the waxing Moon is lit on the left and the waning Moon on the right.',
    settings: { view: 'row', count: 8, ...EIGHT, itemLabels: 'names', rows: '2', hemisphere: 'southern' },
  },
  {
    slug: 'waxing-crescent-northern-vs-southern-hemisphere',
    title: 'Waxing crescent Moon: Northern vs. Southern Hemisphere',
    alt: 'Two Moon faces side by side, both waxing crescents 30% lit: the left one labeled Northern Hemisphere is lit on the right, the right one labeled Southern Hemisphere is lit on the left',
    caption:
      'The same waxing crescent Moon, 30% lit, on the same night from each hemisphere. From the Northern Hemisphere it is lit on the right; from the Southern Hemisphere the face is flipped and lit on the left.',
    settings: { setBy: 'percent', percent: 30, hemisphere: 'both' },
  },
  {
    slug: 'moon-1-percent-illuminated-waning-crescent',
    title: 'Moon 1% illuminated: a waning crescent',
    alt: 'One large gray Moon face with a very thin lit sliver along its left edge, labeled Waning crescent and 1% lit',
    caption:
      'The Moon 1% lit and waning, a day or so before new moon, as seen from the Northern Hemisphere. Only a thin sliver on the left edge is lit. The phase name and percent lit are printed under the face.',
    settings: { setBy: 'percent', percent: 1, waxing: 'waning', caption: 'both' },
  },
  {
    slug: 'moon-phase-calendar-week-icons',
    title: 'Moon phase calendar: a week of Moon icons',
    alt: 'Seven small Moon faces in a row labeled Day 1 to Day 7, going from just under half lit on the right to nearly full',
    caption:
      'Seven nights of a waxing Moon, one small face per day, as in a tide table or calendar. The Moon goes from 43% lit on Day 1, through first quarter, to 95% lit, a waxing gibbous, on Day 7.',
    settings: { view: 'row', count: 7, ...week, itemLabels: 'days', size: 'small' },
  },
]
