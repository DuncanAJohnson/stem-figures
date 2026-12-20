// This generator's example figures, gathered in $lib/examples/examples.ts.
// All use the default earthquake (seed 1) so the maps and tables match, except
// the two-station one, whose seed puts both crossings inside the frame.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'earthquake-epicenter'>[] = [
  {
    slug: 'earthquake-epicenter-triangulation-three-seismic-stations',
    title: 'Earthquake epicenter triangulation with three seismic stations',
    alt: 'Map on a 500 km grid with a scale bar and three seismic stations, Station A, Station B and Station C, each with a circle labeled with its distance in km, and a star labeled Epicenter where the three circles cross',
    caption:
      'Three seismic stations on a grid of 500 km squares, each with a circle whose radius is its distance from the epicenter. The distance is written on each circle. All three circles cross at one point, marked with a star labeled Epicenter.',
    settings: { circles: 'all', mark: 'labeled', radiusLabels: true },
  },
  {
    slug: 'locate-earthquake-epicenter-worksheet-draw-circles-compass',
    title: 'Locate the earthquake epicenter worksheet (draw the circles)',
    alt: 'Map on a 500 km grid with a scale bar and three seismic stations, each labeled with its name and its distance to the epicenter in km, with no circles drawn and no epicenter marked',
    caption:
      'Three seismic stations on a grid of 500 km squares, with each station’s distance to the epicenter written after its name. No circles are drawn and the epicenter is not marked. Students set a compass to each distance using the scale bar and draw the circles to find where they meet.',
    settings: { radiusLabels: true },
  },
  {
    slug: 'measure-distance-to-epicenter-map-scale',
    title: 'Measure the distance to an earthquake epicenter with a map scale',
    alt: 'Plain map frame with a scale bar, three seismic stations, Station A, Station B and Station C, and a star marking the epicenter, with no circles and no distances given',
    caption:
      'Three seismic stations and the epicenter, marked with a star, on a plain map with a scale bar of 1,000 km squares. No distances are given. Students measure from each station to the star with the scale bar to find how far the earthquake was from each station.',
    settings: { base: 'plain', squareKm: '1000', mark: 'star' },
  },
  {
    slug: 'which-point-is-the-earthquake-epicenter-a-b-c-d',
    title: 'Which point is the earthquake epicenter? (A, B, C or D)',
    alt: 'Map on a 500 km grid with three seismic stations, Station 1, Station 2 and Station 3, a circle around each, and four lettered points A, B, C and D, one of which is where all three circles cross',
    caption:
      'Three numbered seismic stations on a grid of 500 km squares, each with its circle drawn. Four points are lettered A to D. Only one of them lies where all three circles cross, and that point is the epicenter.',
    settings: { circles: 'all', mark: 'candidates', naming: 'numbers' },
  },
  {
    slug: 'why-three-seismic-stations-two-circles-cross-twice',
    title: 'Why it takes three seismic stations to locate an epicenter',
    alt: 'Map on a 500 km grid with two seismic stations, Station A and Station B, each with a circle labeled with its distance in km, crossing at two points',
    caption:
      'Two seismic stations on a grid of 500 km squares, each with a circle labeled with its distance from the epicenter. The two circles cross at two points, so the earthquake could be at either one. A third station’s circle is needed to pick between them.',
    settings: { seed: 3, count: 2, circles: 'all', radiusLabels: true },
  },
  {
    slug: 'earthquake-s-p-time-data-table-find-distance',
    title: 'Earthquake data table: P-wave and S-wave arrival times, find the distance',
    alt: 'Table with columns Station, P-wave arrival, S-wave arrival, S − P time and Distance, filled in with arrival times for Station A, Station B and Station C, with the S − P time and distance cells left blank, and the earthquake origin time written above',
    caption:
      'A data table for three seismic stations with each station’s P-wave and S-wave arrival times filled in. The S − P time and distance columns are left blank for students to work out with the earthquake travel-time graph. The earthquake’s origin time is written above the table.',
    settings: { view: 'table', pCol: 'text', sCol: 'text', spCol: 'blank', kmCol: 'blank', originMode: 'text' },
  },
  {
    slug: 'earthquake-travel-time-table-s-p-interval-distance',
    title: 'S − P interval and distance to epicenter table',
    alt: 'Table with columns Station, P-wave arrival, S-wave arrival, S − P time and Distance, filled in for Station A, Station B and Station C, with the earthquake origin time written above',
    caption:
      'A data table for three seismic stations with every column filled in: P-wave arrival, S-wave arrival, the S − P time between them, and the distance to the epicenter in km. The earthquake’s origin time is written above the table. The distances match the circles on the map of the same earthquake.',
    settings: { view: 'table', pCol: 'text', sCol: 'text', originMode: 'text' },
  },
]
