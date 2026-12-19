// Moon Phase's About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Moon Phase',
  intro: [
    'Draw the Moon as it looks from Earth. Pick a phase by name, type a percent lit with waxing or waning, or give the number of days since new moon. You get one large face, or a row of 2 to 8 faces for multiple-choice answers, all eight phases in order, or a week of small icons for a calendar.',
    'The lit part is worked out the same way every time: the fraction lit is (1 − cos E) ÷ 2, where E is the angle from new moon, so first and third quarter are exactly half lit. The edge of the lit part is half of an ellipse. From the Northern Hemisphere a waxing Moon is lit on the right; switch to the Southern Hemisphere and the face flips.',
  ],
  settings: [
    'One face or a row of 2 to 8 faces, in one row or two',
    'The phase by name, by percent lit (waxing or waning), or by days since new moon',
    'Each face in the row as a phase name or a percent lit',
    'Northern or Southern Hemisphere view, or both side by side for one face',
    'Labels under the faces: (1)–(4), A–D, 1–4, phase names, Day 1, Day 2…, blank lines or none',
    'Phase name or percent lit under the face, or a blank line',
    'Dark part in gray, black, hatched for photocopies, or outline only for students to shade',
    'Face size, and a tilt for the tipped crescent seen near the Equator',
    'A chart title and an answer key that names each face and its percent lit',
  ],
  faqs: [
    {
      q: 'Can I make a Moon that is 1% lit?',
      a: 'Yes. Set the phase by percent lit, type 1 and choose waxing or waning. A percent alone does not say which side is lit, so the waxing or waning choice is needed. Any percent from 0 to 100 works, decimals included.',
    },
    {
      q: 'Why is a quarter moon half lit?',
      a: 'First and third quarter are a quarter of the way through the cycle, not a quarter lit. At those points we see half of the Moon’s face lit, and the generator always draws them that way.',
    },
    {
      q: 'How do I make Regents-style answer choices?',
      a: 'Choose Row of faces, set four faces and pick (1), (2), (3), (4) for the item labels. Turn on the answer key to print which phase each choice shows.',
    },
    {
      q: 'What does the Southern Hemisphere view change?',
      a: 'It mirrors each face left to right. A waxing crescent lit on the right in New York is lit on the left in Sydney. For one face you can show both views side by side.',
    },
    {
      q: 'Can students shade the faces themselves?',
      a: 'Yes. Set the dark part to outline only and each Moon is an empty circle. Put the phase names under them and students shade the dark part.',
    },
  ],
  imageAlt: 'The eight Moon phases in two rows of four, from new moon through waxing crescent, first quarter and full moon to waning crescent.',
  educationalLevel: ['Middle school', 'High school'],
}
