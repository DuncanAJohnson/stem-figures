// This generator's example figures, gathered in $lib/examples/examples.ts.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'latitude-longitude'>[] = [
  {
    slug: 'globe-latitude-longitude-lines-labeled',
    title: 'Globe with latitude and longitude lines labeled',
    alt: 'Globe with latitude and longitude lines every 30 degrees and outlined continents, the Equator and Prime Meridian in bold, degree labels such as 30° N and 60° W, and callouts naming the North Pole, Equator and Prime Meridian',
    caption:
      'A globe turned to face 30° W and tilted to show the North Pole, with latitude and longitude lines every 30°. The Equator and the Prime Meridian are bold, every line has its degree label with N, S, E or W, and the continents are drawn as simplified outlines. Callouts name the North Pole, the Equator and the Prime Meridian.',
    settings: { latStep: '30', lonStep: '30', lon0: -30, continents: 'outline', points: '' },
  },
  {
    slug: 'equator-prime-meridian-parallels-meridians-diagram',
    title: 'Equator, Prime Meridian, parallels and meridians diagram',
    alt: 'Globe with latitude and longitude lines every 20 degrees and callouts naming the North Pole, South Pole, Equator, Prime Meridian, a parallel and a meridian',
    caption:
      'A globe with lines every 20° and no degree labels, so the names stand out. Callouts point to the North Pole, the South Pole, the Equator, the Prime Meridian, one parallel of latitude and one meridian of longitude. The Equator and the Prime Meridian are drawn bold.',
    settings: {
      latStep: '20', lonStep: '20', latLabels: 'none', lonLabels: 'none', tilt: 0, points: '',
      callouts: 'northPole,southPole,equator,primeMeridian,parallel,meridian',
    },
  },
  {
    slug: 'label-the-globe-worksheet-equator-prime-meridian-poles-blank',
    title: 'Label the globe worksheet: Equator, Prime Meridian and poles',
    alt: 'Globe with latitude and longitude lines every 20 degrees and blank answer lines on callouts pointing to the North Pole, South Pole, Equator, Prime Meridian, a parallel and a meridian',
    caption:
      'The same globe as the parallels and meridians diagram, with each callout left as a blank line for students to fill in. The callouts point to the North Pole, the South Pole, the Equator, the Prime Meridian, a parallel and a meridian.',
    settings: {
      latStep: '20', lonStep: '20', latLabels: 'none', lonLabels: 'none', tilt: 0, points: '',
      callouts: 'northPole,southPole,equator,primeMeridian,parallel,meridian', calloutMode: 'blank',
    },
  },
  {
    slug: 'latitude-longitude-grid-lettered-points-practice',
    title: 'Latitude and longitude practice grid with lettered points',
    alt: 'Flat latitude and longitude grid from 90° N to 90° S and 180° W to 180° E with lines every 30 degrees, degree labels, a bold Equator and Prime Meridian, and five dots labeled A to E',
    caption:
      'A flat map grid with latitude and longitude lines every 30°, every latitude line and every other longitude line labeled. Five points, A to E, are plotted by their coordinates for students to read: some sit where lines cross and some fall halfway between lines. The Equator and the Prime Meridian are bold and named.',
    settings: {
      view: 'flat', latStep: '30', lonStep: '30', lonLabels: 'alternate',
      points: 'A 30N 60W; B 60S 120E; C 0N 90E; D 45N 150W; E 15S 15W',
    },
  },
  {
    slug: 'world-map-latitude-longitude-find-coordinates',
    title: 'World map with latitude and longitude to find coordinates',
    alt: 'Flat world map with gray continents, latitude lines every 15 degrees and longitude lines every 30 degrees, degree labels, and four dots labeled A, B, C and D on different continents',
    caption:
      'A flat world map with simplified gray continents, latitude lines every 15° and longitude lines every 30°. Four lettered points sit on land in North America, Africa, Asia and Australia for students to give the latitude and longitude of each.',
    settings: {
      view: 'flat', latStep: '15', lonStep: '30', lonLabels: 'alternate', continents: 'filled',
      points: 'A 40N 90W; B 0N 20E; C 45N 90E; D 25S 135E',
    },
  },
  {
    slug: 'blank-latitude-longitude-grid-for-plotting-points',
    title: 'Blank latitude and longitude grid for plotting points',
    alt: 'Empty flat latitude and longitude grid with lines every 15 degrees of latitude and 30 degrees of longitude, degree labels on the lines and a bold Equator and Prime Meridian',
    caption:
      'An empty flat grid for students to plot points on, with latitude lines every 15° and longitude lines every 30°. Every latitude line and every other longitude line has its degree label, and the Equator and the Prime Meridian are bold and named.',
    settings: { view: 'flat', latStep: '15', lonStep: '30', lonLabels: 'alternate', points: '' },
  },
  {
    slug: 'north-pole-view-latitude-longitude-map',
    title: 'Latitude and longitude map looking down on the North Pole',
    alt: 'Circular map centered on the North Pole with latitude circles every 30 degrees, longitude lines every 30 degrees as spokes, the Prime Meridian at the bottom, degree labels and one point labeled X',
    caption:
      'The Northern Hemisphere seen from straight above the North Pole. Latitude lines are circles every 30° and longitude lines are spokes every 30°, with the Prime Meridian pointing to the bottom of the page and east longitude running counterclockwise. One point, X, is plotted for students to locate.',
    settings: { view: 'pole', latStep: '30', lonStep: '30', points: 'X 40N 60E' },
  },
  {
    slug: 'altitude-of-polaris-equals-latitude-diagram',
    title: 'Altitude of Polaris equals latitude diagram',
    alt: 'Diagram of Earth with an observer at 42 degrees north, the horizon line, Earth’s axis pointing to Polaris and the line of sight to Polaris, with the 42 degree latitude angle at Earth’s center and the 42 degree altitude angle above the horizon',
    caption:
      'An observer at 42° N latitude looking at Polaris. The line of sight to Polaris is parallel to Earth’s axis, so the altitude of Polaris above the northern horizon, 42°, is the same as the observer’s latitude, the 42° angle measured from the Equator at Earth’s center. Polaris, the observer, the horizon, the Equator and the axis are named.',
    settings: { view: 'polaris', polarisAngles: 'both' },
  },
]
