// Station Model's About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Station Model',
  intro: [
    'Make a weather station model from real readings: temperature and dew point in °F, air pressure in millibars, the pressure change over 3 hours, wind direction and speed, sky cover, present weather and visibility. You type the pressure as 1019.6 and the figure writes 196, the way students see it on a test.',
    'Show one model to decode, leave some values as blank lines for students to fill in, label every part with leader lines, or put 2 to 4 models side by side as answer choices or as one station over a few hours while a front passes.',
  ],
  settings: [
    'View: one model, a labeled diagram, or 2 to 4 models side by side.',
    'Readings: temperature, dew point, air pressure, 3-hour change, wind from 16 compass points, wind speed, sky cover, present weather, visibility and (2011 tables only) precipitation.',
    'Each value shown, left as a blank line, or left off; the wind barb and sky cover drawn or left off.',
    'Reference tables: the 2011 New York Earth Science Reference Tables (sky cover in percent, with precipitation) or the 2024 Reference Tables for Earth and Space Sciences (sky cover in tenths).',
    'Wind speed typed in knots or mph; the barb is always drawn in knots.',
    'Labeled diagram: leader lines ending in names, letters A to I, or blank lines, with the readings added to the names if you like.',
    'Side by side: answer choices where the wrong ones change only the wind direction, wind speed, pressure or sky cover, or one station at up to four times.',
    'Chart title and an answer key that decodes the values in words.',
  ],
  faqs: [
    {
      q: 'How is the air pressure written?',
      a: 'As the last three digits of the pressure in tenths of a millibar, with the decimal point dropped. 1019.6 mb is written 196 and 998.2 mb is written 982. To read it back, put a 10 in front of a code under 500 and a 9 in front of one over 500.',
    },
    {
      q: 'Which way does the wind barb point?',
      a: 'Toward where the wind comes from. A wind from the southwest has its staff pointing down and to the left. The feathers are in knots: a half feather is 5, a full one 10 and a flag 50. Under 3 knots the wind is calm, drawn as a circle round the station.',
    },
    {
      q: 'Can the dew point be higher than the temperature?',
      a: 'No. Air can’t hold more water vapor than it takes to saturate it, so the dew point is at most the temperature. If you type a higher one, the figure uses the temperature and tells you.',
    },
    {
      q: 'How are the wrong answer choices made?',
      a: 'Each wrong choice is the same model with one value changed: the wind turned 90 or 180 degrees, the speed changed by a feather or two, the pressure changed by 10 or 1 mb, or the sky cover moved a step. You choose which value changes and which choice is right, and the panel shows a question that fits.',
    },
    {
      q: 'Why are there two sets of reference tables?',
      a: 'New York replaced its 2011 Earth Science Reference Tables with the 2024 Reference Tables for Earth and Space Sciences, and the station model changed a little between them. Pick the one your students use so the figure matches what they have in front of them.',
    },
  ],
  imageAlt: 'A weather station model: 28 °F temperature, 27 °F dew point, snow, 196 coded pressure, a +19/ trend and a southwest wind barb at 15 knots.',
  educationalLevel: ['Middle school', 'High school'],
}
