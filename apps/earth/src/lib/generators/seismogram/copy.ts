// Seismogram's About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Seismogram',
  intro: [
    'Draw a seismograph trace for a station at any distance from an earthquake, from 0 to 10,000 km. The trace starts as a quiet line, then shows a small, sharp P wave, a bigger S wave and, last, the largest and slowest surface waves.',
    'The P and S arrival times come from the station’s distance and the origin time through the same travel-time table as the Earth Science Reference Tables graph, so students who read the trace and then the graph get the right distance. Stack 2 to 4 stations on one time axis to ask which one felt the earthquake first, or how the S − P gap grows with distance.',
  ],
  settings: [
    'View: one trace, or 2 to 4 stacked traces on one shared time axis.',
    'Each station’s name and distance from the epicenter, in km.',
    'The time axis: clock time from an origin time you type, with a time zone if you like, or minutes after the earthquake.',
    'Small ticks every 10, 20 or 30 seconds between the minute ticks, and how many minutes the axis covers.',
    'Arrivals on ticks: draws P and S on the nearest small tick so they can be read exactly.',
    'Arrival arrows for P and S (and surface waves), blank lines for students to label, or none.',
    'An S − P bracket under each trace with its time, with a blank line, or left off.',
    'Surface waves on or off, low or medium background noise, light minute lines across the traces, and new wiggles.',
    'A chart title and an answer key with the origin time and each station’s P and S times, S − P gap and distance.',
  ],
  faqs: [
    {
      q: 'Will the arrival times match the travel-time graph in the reference tables?',
      a: 'Yes. The times come from the USGS travel-time table that the reference-table graph is drawn from, and they agree with the graph to within one grid square. Students reading the S − P gap off the trace and then the graph should land within about 200 km of the distance you set.',
    },
    {
      q: 'Why are the arrivals sometimes a few seconds off the exact table time?',
      a: 'With “Arrivals on ticks” on, P and S are moved to the nearest small tick so students can read them exactly. That moves each one by at most half a tick. Turn it off to draw the exact times; the answer key always gives the times as drawn.',
    },
    {
      q: 'Can students work out the origin time?',
      a: 'Yes. Use a clock-time axis and leave the answer key off. Students read the P arrival, find the P travel time for the distance on the reference-table graph and subtract. The answer key starts with the origin time.',
    },
    {
      q: 'Why does a very close station look odd?',
      a: 'Under about 300 km, P and S arrive less than half a minute apart, so they are hard to tell apart on any trace. The generator warns you when a station is that close.',
    },
    {
      q: 'Can I use the same stations as an epicenter map?',
      a: 'Type the same station names and distances here as on the Earthquake Epicenter map, and the arrival times will agree with its circles.',
    },
  ],
  imageAlt: 'A seismogram with a small P wave, a larger S wave and large surface waves on a clock-time axis.',
  educationalLevel: ['Middle school', 'High school'],
}
