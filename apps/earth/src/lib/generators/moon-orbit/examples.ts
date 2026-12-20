// This generator's example figures, gathered in $lib/examples/examples.ts.
// The first is the generator's social card.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'moon-orbit'>[] = [
  {
    slug: 'moon-phases-diagram-orbit-and-view-from-earth',
    title: 'Moon phases diagram: the orbit and the view from Earth',
    alt: 'Earth seen from above the North Pole with sunlight arrows from the left and the Moon at eight places on a dotted orbit, each half lit toward the Sun and labeled New moon, Waxing crescent, First quarter, Waxing gibbous, Full moon, Waning gibbous, Third quarter and Waning crescent, with an outer ring showing how each Moon looks from Earth',
    caption:
      'The classic Moon phases diagram, seen from above the North Pole with sunlight coming from the left. The inner ring shows the Moon at eight places on its counterclockwise orbit, always half lit on the side facing the Sun. The outer ring shows how much of that lit half we see from Earth at each place, as seen from the Northern Hemisphere, from the dark new moon to the round full moon.',
    settings: { view: 'ring' },
  },
  {
    slug: 'moon-orbit-diagram-eight-positions-phase-names',
    title: 'Moon orbit diagram with the eight phases labeled',
    alt: 'Earth in the middle with its night side shaded, an N at the North Pole and a rotation arrow, and the Moon at eight places on a dotted counterclockwise orbit, each half lit by sunlight from the left and labeled with its phase name',
    caption:
      'Earth and the Moon\'s orbit seen from above the North Pole, with sunlight from the left. The Moon sits at eight places, each half lit on the side facing the Sun and labeled with its phase name. New moon is between Earth and the Sun, first quarter is a quarter turn counterclockwise at the bottom, and full moon is on the far side of Earth.',
    settings: {},
  },
  {
    slug: 'blank-moon-phases-worksheet-shade-and-label',
    title: 'Blank Moon phases worksheet for students to shade and label',
    alt: 'Moon phases diagram with sunlight from the left, eight empty circles on the orbit around Earth, eight empty circles in an outer ring and a blank line beside each position for writing the phase name',
    caption:
      'A blank Moon phases worksheet with sunlight from the left. Students shade the dark half of each Moon on the orbit, shade each face in the outer ring the way it looks from Earth, and write the phase name on the blank line. Turn on the answer key to print a copy with each place\'s phase.',
    settings: { view: 'ring', labels: 'blank', moons: 'blank', faces: 'blank' },
  },
  {
    slug: 'moon-phases-lettered-positions-a-h-sunlight-from-right',
    title: 'Moon phases quiz diagram with positions lettered A to H',
    alt: 'The Moon at eight half-lit places around Earth, seen from above the North Pole, with sunlight arrows coming from the right and the positions lettered A through H counterclockwise starting at the Moon between Earth and the Sun, with an answer key below',
    caption:
      'The Moon\'s orbit with sunlight from the right, so students can\'t rely on the textbook picture. The eight positions are lettered A to H counterclockwise, starting with A between Earth and the Sun. The answer key under the figure lists the phase at each letter.',
    settings: { sun: 'right', labels: 'letters', rotation: false, answerKey: true },
  },
  {
    slug: 'match-moon-position-to-phase-seen-from-earth',
    title: 'Match each Moon position to the phase seen from Earth',
    alt: 'Moon phases diagram with sunlight from the top, the Moon at eight half-lit places on the orbit lettered A through H starting at waxing gibbous, and an outer ring of the eight faces seen from Earth drawn but not labeled',
    caption:
      'Sunlight comes from the top of the page, and the eight places on the orbit are lettered A to H starting at the waxing gibbous Moon. The outer ring shows the face seen from Earth at each place, so students can match each letter to its face and name the phase. The answer key lists the phase at each letter.',
    settings: { view: 'ring', sun: 'top', labels: 'letters', first: 'waxingGibbous', answerKey: true },
  },
  {
    slug: 'lunar-eclipse-diagram-sun-earth-moon-positions',
    title: 'Lunar eclipse diagram: Sun, Earth and Moon positions',
    alt: 'Earth with sunlight from the left and the Moon at the four quarter positions, with Earth\'s shadow stretching to the right and the full Moon inside it shaded gray and highlighted',
    caption:
      'The Sun, Earth and Moon lined up for a lunar eclipse, seen from above the North Pole. Earth\'s shadow stretches away from the Sun, and the full Moon on the far side of Earth sits inside it, shaded gray. The other three quarter positions show where the Moon is the rest of the month, outside the shadow.',
    settings: { positions: '4', eclipse: 'lunar', highlight: 'full' },
  },
  {
    slug: 'solar-eclipse-diagram-new-moon-shadow-on-earth',
    title: 'Solar eclipse diagram: the new Moon\'s shadow on Earth',
    alt: 'Earth with sunlight from the left and the Moon at the four quarter positions, with the highlighted new Moon between Earth and the Sun casting a shadow onto Earth',
    caption:
      'The Sun, Moon and Earth lined up for a solar eclipse, seen from above the North Pole. The new Moon sits between Earth and the Sun, and its shadow falls on Earth\'s day side. A solar eclipse can only happen at new moon, when the Moon is on the Sun\'s side of Earth.',
    settings: { positions: '4', eclipse: 'solar', highlight: 'new' },
  },
  {
    slug: 'tides-diagram-moon-position-tidal-bulges',
    title: 'Tides and the Moon diagram with tidal bulges',
    alt: 'Earth with an oval of ocean stretched into two tidal bulges, one toward the highlighted full Moon on the right and one on the opposite side, with sunlight from the left and the Moon at the four quarter positions',
    caption:
      'Earth\'s oceans pulled into two tidal bulges by the Moon, seen from above the North Pole with sunlight from the left. The bulges line up with the highlighted full Moon: one on the side facing the Moon and one on the far side. With the Sun, Earth and Moon in a line, this is the time of spring tides.',
    settings: { positions: '4', tides: true, highlight: 'full' },
  },
]
