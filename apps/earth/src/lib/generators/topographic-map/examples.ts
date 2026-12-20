// This generator's example figures, gathered in $lib/examples/examples.ts.
// Points are written as the page address holds them: map pixels from the
// top left, each on (or within a click of) a contour line.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'topographic-map'>[] = [
  {
    slug: 'topographic-map-hill-contour-lines-labeled',
    title: 'Topographic map of a hill with labeled contour lines',
    alt: 'A contour map of one hill with every contour line labeled from 20 to 160 meters, the 100 m index contour drawn bold, the hilltop marked with an × and 172, point A on the 60 m line, point B on the 140 m line, a kilometer scale bar, a north arrow and the note Contour interval = 20 meters.',
    caption:
      'A single hill drawn with a 20 meter contour interval. Every contour line is labeled and the 100 m line is a bold index contour. Point A sits on the 60 m line and point B on the 140 m line, so students can read both elevations and work out the gradient between them with the scale bar.',
    settings: { labels: 'all', points: '98x214_344x188' },
  },
  {
    slug: 'topographic-map-steep-side-gentle-side-contour-spacing',
    title: 'Contour map with a steep side and a gentle side',
    alt: 'A contour map of a hill whose contour lines are spread far apart on the west side and crowded close together on the east side, with points A and B on the 60 m and 140 m lines to the west and C and D on the 140 m and 60 m lines to the east, a scale bar, north arrow and contour interval note.',
    caption:
      'A hill with a gentle west side and a steep east side, 20 meter contour interval. A and B climb from 60 m to 140 m on the gentle side, and C and D drop through the same 80 m on the steep side, where the contour lines are much closer together. Students compare the distances to decide which side is steeper.',
    settings: { terrain: 'steep', seed: 11, relief: 9, points: '122x195_208x207_336x210_367x210' },
  },
  {
    slug: 'stream-valley-contour-lines-v-pointing-upstream',
    title: 'Stream valley contour map with V’s pointing upstream',
    alt: 'A contour map of a valley with a dashed stream running from north to south down its floor. Each contour line bends into a V where it crosses the stream, and the V’s point north, upstream. Index contours at 400 and 500 meters are bold and labeled, point A is on the 500 m line and point B on the 420 m line.',
    caption:
      'A stream valley with a 20 meter contour interval, from about 300 m up to 580 m. The stream runs south down the valley floor, and every contour bends into a V that points upstream, to the north. Points A and B give two elevations for a gradient question.',
    settings: { terrain: 'valley', seed: 3, base: 300, relief: 10, points: '186x154_438x317' },
  },
  {
    slug: 'topographic-profile-a-to-b-blank-grid',
    title: 'Topographic profile from A to B with a blank grid',
    alt: 'A contour map of two peaks joined by a saddle, with a straight line from A on the west edge to B on the east edge passing over both peaks. Under the map is a blank profile grid labeled Elevation (m) with one row every 20 meters and A and B at its ends.',
    caption:
      'Two peaks with a saddle between them and line A–B drawn across both hills, just south of their tops. The grid under the map is as wide as the line and has one row for each 20 meter contour, so students can mark where A–B crosses each contour and draw the profile.',
    settings: { view: 'profile', terrain: 'twoPeaks', seed: 4, relief: 9, line: '60x216_545x210' },
  },
  {
    slug: 'topographic-profile-drawn-answer-key',
    title: 'Drawn topographic profile of a hill (answer key)',
    alt: 'A contour map of a hill crossed by line A–B, with point C on the slope. Under it the profile along A–B is drawn as a smooth curve over a grid labeled Elevation (m), with a dot where the line crosses each contour. The answer key under the figure lists the contour interval, the elevation of C and the length of A–B.',
    caption:
      'The finished profile across a hill: the curve rises from A to the summit and falls to B, with a dot at each contour crossing. Point C is on the 140 m line. The answer key line gives the interval, C’s elevation and the distance from A to B.',
    settings: { view: 'profile', profile: 'drawn', points: '344x188', answerKey: true },
  },
  {
    slug: 'hill-with-depression-hachured-contours',
    title: 'Depression contours with hachures inside a hill',
    alt: 'A contour map of a hill with a closed depression near its top. The depression’s contour lines have short hachure marks pointing inward, downhill. The hill’s contours are labeled from 20 to 160 meters.',
    caption:
      'A hill with a depression in it, 20 meter contour interval. The two small rings around the depression carry hachures pointing into the low ground. The ground inside the hachured rings is lower than the hilltop around it.',
    settings: { terrain: 'depression', seed: 5, relief: 9, labels: 'all' },
  },
  {
    slug: 'spot-elevations-draw-contour-lines-worksheet',
    title: 'Spot elevations map for drawing contour lines',
    alt: 'A map of about fifty dots, each labeled with its elevation in meters, with no contour lines, a kilometer scale bar, a north arrow and the note Contour interval = 20 meters.',
    caption:
      'Elevations of a hill written at scattered points, with no lines drawn. Students connect points of equal elevation to draw contour lines every 20 meters. Open it in the generator to see the finished contours for the same hill.',
    settings: { spots: true },
  },
  {
    slug: 'ridge-contour-map-blank-labels-hilltop-elevation',
    title: 'Ridge contour map with blank contour labels',
    alt: 'A contour map of a long ridge with its summit marked by an × and no number. The bold index contour is labeled 100, and a few other contour lines have empty boxes for students to fill in.',
    caption:
      'A long ridge with a 20 meter contour interval. The index contour is labeled and some other lines have blank boxes, so students work out the missing elevations by counting lines. The summit is marked with an × only, for the highest possible elevation question.',
    settings: { terrain: 'ridge', seed: 8, labels: 'blank', hilltop: 'mark' },
  },
]
