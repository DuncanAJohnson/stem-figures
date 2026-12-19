// Earthquake Epicenter's About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Earthquake Epicenter',
  intro: [
    'Make a map of seismic stations for finding an earthquake’s epicenter, or a data table of the same stations’ arrival times and distances. Each station’s circle has its distance to the epicenter as its radius, so the circles meet at one point: the epicenter.',
    'Print the map with no circles for students to draw with a compass, or with the circles and a star as your answer key. The table and the map use the same earthquake, so you can give students both. Its S − P times come from the USGS travel times, which match the travel-time graph in the Earth Science Reference Tables.',
  ],
  settings: [
    'View: a map of the stations, or a data table of their times and distances.',
    'New earthquake: a new epicenter and new stations, spread so the circles cross clearly.',
    'Stations: 1 to 4, named A, B, C, numbered 1, 2, 3, or with names you type.',
    'Map: a grid or a plain frame, grid squares of 250, 500 or 1,000 km, and a scale bar two squares long.',
    'Circles: none, the first station’s, the first two, or all of them.',
    'Epicenter: not marked, a star, a star labeled Epicenter, or one of four lettered points A to D.',
    'Distance labels on each circle, or after a station’s name when its circle isn’t drawn.',
    'Data table: P-wave arrival, S-wave arrival, S − P time and distance, each shown, left blank or left out, plus an origin time line.',
    'Times rounded to 10 s, 20 s or 1 min, and the earthquake’s origin time.',
    'A chart title and an answer key with each distance and where the epicenter is.',
  ],
  faqs: [
    {
      q: 'Where do the S − P times come from?',
      a: 'From the USGS P-wave and S-wave travel times for a surface earthquake, which match the travel-time graph in the New York Earth Science Reference Tables to within one grid square. Each distance is a round 100 km whose S − P time lands on the rounding step, so students reading the graph get the table’s numbers back.',
    },
    {
      q: 'Will the three circles really meet at one point?',
      a: 'Yes. The epicenter is placed first and every distance is measured from it, so all the circles pass through it. Stations are spread around the epicenter so each pair of circles crosses at a clear angle and no other spot looks like a three-way meeting.',
    },
    {
      q: 'How do I make a matching map and table?',
      a: 'Make the map, then switch the view to Data table. Both use the same earthquake until you click New earthquake, so the stations, times and distances agree.',
    },
    {
      q: 'Why would I show only one or two stations?',
      a: 'To ask why it takes three. With one station the earthquake could be anywhere on its circle. With two it could be at either point where the circles cross. The third circle picks one.',
    },
    {
      q: 'Why are the stations numbered when I letter the epicenter choices?',
      a: 'The answer choices are lettered A to D, so stations named A, B and C would get mixed up with them. Type your own station names if you want something else.',
    },
  ],
  imageAlt: 'A map with three seismic stations on a grid, a circle around each one, and a star where the three circles meet at the earthquake’s epicenter.',
  educationalLevel: ['Middle school', 'High school'],
}
