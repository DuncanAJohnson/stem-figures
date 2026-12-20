// Topographic Map's About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Topographic Map',
  intro: [
    'Make a contour map of a hill, two peaks with a saddle, a ridge, a stream valley, a hill with a depression in it, or a hill with one steep side. Index contours are bold and labeled, the hilltop gets an ×, and depression contours get hachures. New map gives a different piece of land of the same kind, and a link to the page reopens the same map.',
    'Switch to the Map and profile view to add line A–B and a profile grid under the map. Leave the grid blank for students, or draw the profile for the answer key. The line runs across the middle of the land, or you can draw your own by clicking the map at A and then at B. Click the map to add lettered points. A click near a contour line lands on the line, so students can read the elevation exactly and work out the gradient between two points.',
  ],
  settings: [
    'View: the map alone, or the map with line A–B and a profile grid under it.',
    'Terrain: one hill, two peaks, ridge, stream valley, hill with a depression, steep side and gentle side, or random.',
    'New map, for different land of the same kind.',
    'Contour interval (5 to 100) in meters or feet, the base elevation and how many contours of relief.',
    'Index contours every 5th or 4th line, or none, and contour labels on index lines, all lines, some left blank, or none.',
    'Steep side (north, east, south or west) for the steep-side terrain; the stream and a flow arrow for the valley.',
    'Lettered points, up to 8, placed by clicking the map. Each one is listed with its elevation and a button to remove it, and Clear points removes them all. In Map and profile they start at C, since A and B are the ends of the profile line.',
    'Line A–B: across the middle of the land, or drawn by clicking the map where A and B go.',
    'Profile: line A–B only, a blank grid, or the profile drawn with a dot at each contour crossing.',
    'Spot elevations only, for students to draw the contour lines themselves.',
    'Scale bar in km, miles or both, a north arrow, the contour interval note, and the hilltop × with or without its elevation.',
    'Chart title and an answer key with the interval, point elevations, the gradient and the highest possible hilltop elevation.',
  ],
  faqs: [
    {
      q: 'What if I click between two contour lines?',
      a: 'A click close to a line lands on it. A point farther from any line stays where you clicked, and the answer key gives its elevation as between the contours on either side, like between 140 and 160 m. That suits questions that ask students to estimate an elevation.',
    },
    {
      q: 'How is the gradient in the answer key worked out?',
      a: 'It is the difference in elevation between the first two lettered points (A and B, or C and D in Map and profile) divided by the straight-line distance between them on the map. The map is 2 km across when the units are meters and 2 miles across when they are feet, so the answer comes out in m/km or ft/mi and matches the scale bar. Both points need to be on contour lines for the key to give a gradient.',
    },
    {
      q: 'Which contours are index contours?',
      a: 'Every 5th line counted from zero elevation, so with a 20 m interval they are 100 m, 200 m and so on. You can switch to every 4th line or turn index contours off.',
    },
    {
      q: 'Which way do the V’s point on the stream valley?',
      a: 'Upstream. The land slopes down to the south, the stream runs south down the valley floor, and each contour bends into a V that points north where it crosses the stream.',
    },
    {
      q: 'What is the highest possible elevation of the hilltop?',
      a: 'One unit less than the next contour above the highest one drawn. With a 20 m interval and 160 m as the top contour, the hilltop could be as high as 179 m. Choose the × only to hide the hilltop’s elevation and ask this question.',
    },
    {
      q: 'Does the profile grid always fit the line?',
      a: 'Yes, wherever you draw line A–B. Its rows are one contour interval apart and run from below the lowest point on A–B to above the highest, so every crossing can be plotted.',
    },
  ],
  imageAlt: 'A topographic map of a hill with bold labeled index contours, a hilltop marked with an ×, lettered points A and B, a scale bar and a north arrow.',
  educationalLevel: ['Middle school', 'High school'],
}
