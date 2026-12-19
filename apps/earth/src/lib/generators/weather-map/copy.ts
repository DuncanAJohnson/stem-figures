// Weather Map's About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Weather Map',
  intro: [
    'Make a weather map for a test or worksheet in one click: a low with a cold front and a warm front, a high and a low, or a low on its own, with isobars every 4 mb or isotherms every 10 °F. Press New map for a different one.',
    'Every map comes from one pressure field and one temperature field, so the lines, the H and L, the central pressures and any plotted numbers always agree. Turn a piece off to make it the question, or switch to plotted values and have students draw the lines themselves.',
  ],
  settings: [
    'View: a map with its lines drawn, or plotted values only for students to connect.',
    'Weather: a low with fronts, a high and a low, or a low only, and New map for another layout.',
    'Lines: isobars every 4 mb, or dashed isotherms every 10 °F.',
    'Show: H and L, the cold and warm fronts, the cP and mT air masses, and the numbers on the lines (with the central pressures).',
    'Lettered points: up to four, placed so one sits where the isobars crowd together.',
    'A chart title, and an answer key that names the fronts and air masses, gives each point’s reading and says where the wind is fastest.',
  ],
  faqs: [
    {
      q: 'Can the isobars ever cross?',
      a: 'No. All the lines are traced from the same pressure field, so two isobars can’t cross or touch. They close around the H and L or run off the edge of the map.',
    },
    {
      q: 'Which way do the front symbols point?',
      a: 'Toward where the front is moving. The cold front’s triangles face east and south-east, and the warm front’s half circles face north. The symbols are black shapes, so the map works on a black and white copier.',
    },
    {
      q: 'Does the central pressure match the isobars?',
      a: 'Yes. The number by the L is always lower than the innermost isobar around it and higher than the next 4 mb value down, and the H works the same way the other direction.',
    },
    {
      q: 'How do the lettered points help with wind questions?',
      a: 'One point is always placed where the isobars are closest together and the others where they are spread out, so “Where is the wind fastest?” has one clear answer. The answer key names it.',
    },
    {
      q: 'Can I put station models on the map?',
      a: 'Not on this map. Make them with the Station Model generator and set them beside the map on your page.',
    },
  ],
  imageAlt: 'A weather map with isobars every 4 mb, a low with a cold front and a warm front, and a high to the east.',
  educationalLevel: ['Middle school', 'High school'],
}
