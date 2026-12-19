// Moon Orbit and Phases's About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Moon Orbit and Phases',
  intro: [
    'Make the classic Moon phases diagram: Earth in the middle as seen from above the North Pole, and the Moon at eight places around it. Each Moon is half lit on the side facing the Sun, and parallel sunlight arrows come in from the left, right, top or bottom.',
    'Label the positions with phase names for teaching, or with letters, numbers or blank lines for a quiz. The second view adds an outer ring showing what each Moon looks like from Earth, so students can match a position to a face.',
  ],
  settings: [
    'View: the orbit alone, or the orbit with an outer ring of the faces seen from Earth.',
    'Sunlight from the left, right, top or bottom, and 8 positions or just the 4 quarters.',
    'Position labels: phase names, letters, numbers, blank lines or none, and which position gets A or 1.',
    'Moons half lit, empty circles for students to shade, or left off.',
    'Faces in the outer ring drawn or left empty, for the Northern or Southern Hemisphere.',
    'One position highlighted, for questions like "the Moon at position C".',
    'On Earth: the night side shaded, N at the North Pole, a rotation arrow and the times of day.',
    'A dotted or solid orbit with counterclockwise arrows, tidal bulges, and a lunar or solar eclipse shadow.',
    'A chart title and an answer key listing each position\'s phase.',
  ],
  faqs: [
    {
      q: 'Why does every Moon on the orbit look half lit?',
      a: 'The Sun always lights half of the Moon. From above, you can see that whole lit half at every position. The phase depends on how much of that lit half faces Earth, which is what the outer ring shows.',
    },
    {
      q: 'Which way does the Moon go around?',
      a: 'Counterclockwise, as seen from above the North Pole. New moon sits between Earth and the Sun, and first quarter is a quarter turn counterclockwise from there. Move the sunlight and the positions turn with it.',
    },
    {
      q: 'Does Earth\'s shadow cause the phases?',
      a: 'No. Phases come from which part of the lit half we see. Earth\'s shadow only reaches the Moon during a lunar eclipse, so the figure draws a shadow only when you choose an eclipse.',
    },
    {
      q: 'How do I make a version students can fill in?',
      a: 'Set Moons to empty circles so students shade the dark halves, or set the labels to blank lines so they write in the phase names. In the second view you can also leave the faces empty.',
    },
    {
      q: 'Can I show the view from the Southern Hemisphere?',
      a: 'Yes. In the orbit and view from Earth view, set the hemisphere to Southern and the faces in the outer ring are mirrored, so a waxing Moon is lit on the left.',
    },
  ],
  imageAlt: 'The Moon at eight places around Earth seen from above the North Pole, each half lit by sunlight from the left',
  educationalLevel: ['Middle school', 'High school'],
}
