// Weather Map's About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Weather Map',
  intro: [
    'Make a weather map for a test or worksheet in one click: a low with a cold front and a warm front, a high and a low, or a low on its own, with isobars or isotherms. You set the numbers: the pressure at the L and the H, the coldest and warmest temperatures, and how far apart the lines are. Press New map for a different layout with the same numbers.',
    'Every map comes from one pressure field and one temperature field, so the lines, the central pressures and any plotted numbers always agree with each other and with your numbers. Turn a piece off to make it the question, or switch to plotted values and have students draw the lines themselves.',
  ],
  settings: [
    'View: a map with its lines drawn, or plotted values only for students to connect.',
    'Weather: a low with fronts, a high and a low, or a low only, and New map for another layout.',
    'Lines: isobars, or dashed isotherms.',
    'Numbers: for isobars, the central pressure of the low and the high in millibars, and isobars every 2 or 4 mb. For isotherms, the coldest and warmest temperatures on the map in °F, and isotherms every 5 or 10 °F.',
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
      a: 'Yes. The L is the lowest point on the map and reads exactly the pressure you set, and the H is the highest. Every isobar is a multiple of the interval between them, so with a 990 mb low and 4 mb isobars the innermost ring is 992 mb.',
    },
    {
      q: 'Can I make the map match a test question?',
      a: 'Yes. Type the central pressures, or the coldest and warmest temperatures, and pick the interval. The lines, their labels, the plotted values and the answer key all follow from those numbers. New map moves the systems around but keeps your numbers.',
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
  imageAlt: 'A weather map with isobars every 4 mb around a 986 mb low with a cold front and a warm front, cP and mT air masses, and a 1028 mb high to the south-east.',
  educationalLevel: ['Middle school', 'High school'],
}
