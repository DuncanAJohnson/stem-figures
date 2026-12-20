// This generator's example figures, gathered in $lib/examples/examples.ts.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'seismogram'>[] = [
  {
    slug: 'seismogram-p-wave-s-wave-surface-waves-labeled',
    title: 'Seismogram with P waves, S waves and surface waves labeled',
    alt: 'A seismograph trace for Station A on a clock-time axis from 10:00 with a tick every 20 seconds. The line is quiet, then small sharp wiggles start under an arrow labeled P, bigger wiggles start under an arrow labeled S, and the largest, slowest wiggles start under an arrow labeled Surface waves. A bracket under the trace from P to S is labeled S − P = 4:20.',
    caption:
      'One seismogram from Station A, 2,600 km from the epicenter of an earthquake that started at 10:00:00. The P wave arrives at 10:05:00, the S wave at 10:09:20 and the surface waves after that, each bigger than the last. The bracket marks the S − P gap of 4 minutes 20 seconds, the time students take to the travel-time graph to find the distance.',
    settings: { arrivals: 'pss', gap: 'text' },
  },
  {
    slug: 's-minus-p-interval-seismogram-minutes-after-earthquake',
    title: 'Read the S − P interval from a seismogram',
    alt: 'A seismograph trace on an axis labeled in minutes after the earthquake, with a tick every 10 seconds and light lines up from every minute. Arrows mark P and S, and a bracket from P to S has a blank line for the S − P time.',
    caption:
      'A station 4,000 km from the epicenter, timed in minutes after the earthquake. P arrives at 7:00 and S at 12:40, so the blank under the bracket is 5 minutes 40 seconds. Ticks every 10 seconds and the minute lines let students read both arrivals exactly.',
    settings: { name1: 'Station', km1: 4000, axis: 'elapsed', minor: '10', grid: true, arrivals: 'ps', gap: 'blank' },
  },
  {
    slug: 'three-seismograph-stations-same-earthquake-one-clock',
    title: 'Seismograms from three stations for the same earthquake',
    alt: 'Three seismograph traces stacked on one clock-time axis starting at 10:00, labeled Station A, Station B and Station C, each with arrows marking P and S. Station B’s waves arrive first, then Station A’s, then Station C’s, and the gap between P and S is widest at Station C.',
    caption:
      'One earthquake at 10:00:00 recorded at three stations on the same clock. Station B, 1,600 km away, gets the P wave first at 10:03:20; Station A, 2,600 km away, at 10:05:00; and Station C, 4,400 km away, at 10:07:20. The S − P gaps are 2:40, 4:20 and 6:00, so students can rank the stations by distance or find each one on the travel-time graph.',
    settings: { view: 'stacked', arrivals: 'ps' },
  },
  {
    slug: 'near-and-far-seismograph-stations-s-p-interval-compared',
    title: 'Near and far seismograph stations: S − P interval compared',
    alt: 'Two seismograph traces stacked on one clock-time axis, Station A and Station B, each with arrows marking P and S and a bracket under it with the S − P time. Station A’s bracket reads S − P = 1:40 and Station B’s, much wider, reads S − P = 7:40.',
    caption:
      'Two stations for the same earthquake at 10:00:00: Station A, 1,000 km from the epicenter, and Station B, 6,000 km away. P reaches A at 10:02:00 and B at 10:09:20. The S − P gap is 1:40 at the near station and 7:40 at the far one, because S waves fall further behind P waves the farther they travel.',
    settings: { view: 'stacked', count: 2, km1: 1000, km2: 6000, arrivals: 'ps', gap: 'text', surface: false },
  },
  {
    slug: 's-p-interval-increases-with-distance-four-seismograms',
    title: 'S − P interval increases with distance: four seismograms',
    alt: 'Four seismograph traces stacked on an axis in minutes after the earthquake, labeled Station A to Station D, with no arrows. A bracket under each trace gives its S − P time: 1:40, 4:40, 6:20 and 9:20, getting longer from top to bottom.',
    caption:
      'Four stations at 1,000, 3,000, 5,000 and 8,000 km from the epicenter, timed in minutes after the earthquake. The first waves arrive later at each station down the stack, at 2:00, 5:40, 8:20 and 11:20, and the S − P gap grows from 1:40 to 4:40, 6:20 and 9:20. Surface waves are left off so only P and S show.',
    settings: { view: 'stacked', count: 4, km1: 1000, km2: 3000, km3: 5000, km4: 8000, axis: 'elapsed', gap: 'text', surface: false },
  },
  {
    slug: 'label-the-p-wave-and-s-wave-seismogram-worksheet',
    title: 'Label the P wave and S wave: seismogram worksheet',
    alt: 'A seismograph trace for Station A on a clock-time axis from 14:05. Three arrows point to where the P wave, the S wave and the surface waves start, each with a blank line for a label, and a bracket from P to S has a blank line for the S − P time.',
    caption:
      'A seismogram for students to label. Station A is 3,200 km from an earthquake at 14:05:30. The blanks are, in order, the P wave at 14:11:20, the S wave at 14:16:20 and the surface waves, and the S − P gap is 5 minutes. Turn on the answer key to print the times under the figure.',
    settings: { km1: 3200, origin: '14:05:30', arrivals: 'blank', gap: 'blank' },
  },
  {
    slug: 'unlabeled-seismogram-find-epicenter-distance-and-origin-time',
    title: 'Unlabeled seismogram: find the epicenter distance and origin time',
    alt: 'A seismograph trace for Station A on a clock-time axis in EST starting at 8:12, with a tick every 20 seconds and light lines up from every minute. Nothing is labeled: the line is quiet, then a small P wave, a larger S wave and large surface waves.',
    caption:
      'A seismogram with no labels, for students to read on their own. P arrives at 8:21:20 and S at 8:28:20, an S − P gap of 7:00, which the travel-time graph puts at 5,400 km. From there, subtracting the P travel time from the P arrival gives the origin time, 8:12:40.',
    settings: { km1: 5400, origin: '08:12:40', zone: 'EST', grid: true },
  },
]
