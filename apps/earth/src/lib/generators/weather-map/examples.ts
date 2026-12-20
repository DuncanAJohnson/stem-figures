// This generator's example figures, gathered in $lib/examples/examples.ts.
// The first is the generator's social card.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'weather-map'>[] = [
  {
    slug: 'mid-latitude-cyclone-weather-map-isobars-cold-front-warm-front',
    title: 'Mid-latitude cyclone weather map with isobars, a cold front and a warm front',
    alt: 'Weather map with an L labeled 986 mb inside closed isobars every 4 mb, a cold front with triangles trailing south-west from the low, a warm front with half circles running east, cP to the north-west and mT to the south, and an H labeled 1028 mb to the south-east',
    caption:
      'A low-pressure system with a central pressure of 986 mb and a high of 1028 mb to its south-east, with isobars every 4 mb labeled in millibars. The cold front (triangles) trails south-west from the low and the warm front (half circles) runs east, each with its symbols on the side it is moving toward. Continental polar air (cP) sits north-west of the low and maritime tropical air (mT) in the warm sector to the south.',
    settings: { lowP: 986, airMasses: true },
  },
  {
    slug: 'isobar-map-high-and-low-pressure-lettered-points-wind-speed',
    title: 'Isobar map with high and low pressure and lettered points for wind speed questions',
    alt: 'Weather map with isobars every 4 mb around an L labeled 994 mb and an H labeled 1032 mb, with points A, B, C and D marked between them, and an answer key below',
    caption:
      'Isobars every 4 mb around a low of 994 mb and a high of 1032 mb, with four lettered points. One point sits where the isobars are closest together and the others where they are spread out, so a question about where the wind is fastest has one answer. The answer key gives the pressure range at each point and names the point with the fastest wind.',
    settings: { setup: 'highAndLow', lowP: 994, highP: 1032, points: 4, answerKey: true },
  },
  {
    slug: 'low-pressure-system-isobars-every-2-mb',
    title: 'Low-pressure system with isobars every 2 mb',
    alt: 'Weather map with an L labeled 996 mb at the center of closed, labeled isobars every 2 mb from 998 to 1014 mb',
    caption:
      'A single low-pressure center of 996 mb with closed isobars every 2 mb, rising to 1014 mb toward the edge of the map. There are no fronts, so students can focus on reading the isobars and on air pressure rising away from the low. The note under the map gives the interval.',
    settings: { setup: 'lowOnly', lowP: 996, isobarStep: '2', fronts: false },
  },
  {
    slug: 'isotherm-map-cold-front-warm-front-temperatures',
    title: 'Isotherm map with a cold front and a warm front',
    alt: 'Weather map with dashed isotherms every 10 °F from 30 °F in the north to 70 °F in the south, bending north between a cold front with triangles and a warm front with half circles that meet at an L',
    caption:
      'Dashed isotherms every 10 °F across a mid-latitude low, from 30 °F in the north to 70 °F in the south, on a map whose temperatures run from 25 °F to 75 °F. The isotherms bulge north in the warm sector between the cold front and the warm front, where warm, humid air is pushed in from the south.',
    settings: { lines: 'isotherms', coldT: 25, warmT: 75 },
  },
  {
    slug: 'draw-isobars-plotted-air-pressure-values-worksheet',
    title: 'Draw the isobars: plotted air pressure values worksheet',
    alt: 'Map of plotted air pressure readings in millibars, about 40 dots each with a number from 998 to 1022, with no lines drawn, and an answer key below',
    caption:
      'Air pressure readings in millibars plotted across a map with a low to the north-west and a high to the south-east, for students to draw isobars through. The low’s center is 998 mb and the high’s is 1022 mb, so there are isobars to draw from 1000 to 1020 mb every 4 mb. The answer key gives the isobars to draw and the pressures at the L and H.',
    settings: { view: 'values', setup: 'highAndLow', lowP: 998, highP: 1022, answerKey: true },
  },
  {
    slug: 'draw-isotherms-plotted-temperatures-worksheet',
    title: 'Draw the isotherms: plotted temperatures worksheet',
    alt: 'Map of plotted temperatures in °F, about 40 dots each with a number from the 40s to the upper 80s, colder in the north and warmer in the south, with no lines drawn',
    caption:
      'Temperatures in °F plotted across a map, from the 40s in the north to the upper 80s in the south, for students to connect with isotherms every 10 °F, from 50 °F to 80 °F. The numbers come from one smooth temperature field, so the isotherms students draw never cross. The answer key gives the isotherms to draw.',
    settings: { view: 'values', setup: 'highAndLow', lines: 'isotherms', coldT: 40, warmT: 90, answerKey: true },
  },
  {
    slug: 'weather-map-label-the-fronts-and-pressure-centers',
    title: 'Weather map to label the fronts and pressure centers',
    alt: 'Weather map with unlabeled isobars around a low and a high, a front with triangles and a front with half circles meeting at the low, and no H, L or numbers, with an answer key below',
    caption:
      'Isobars around a low and a high with a cold front and a warm front drawn, but no H, L, numbers or air masses, so students mark the pressure centers and name the fronts. The answer key gives the central pressures, 990 mb and 1028 mb, and names each front.',
    settings: { centers: false, lineLabels: false, answerKey: true },
  },
]
