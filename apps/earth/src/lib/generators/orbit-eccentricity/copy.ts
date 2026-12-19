// Orbit and Eccentricity's About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Orbit and Eccentricity',
  intro: [
    'Draw one orbit as an ellipse with the Sun at one focus, ready for an eccentricity lab or a test item. Type any eccentricity from 0 to 0.967, or pick a planet or Halley’s comet and get its value from the reference tables.',
    'The figure prints so the major axis is the length you choose, from 6 to 16 cm, and a 1 cm bar lets you check the printer kept the size. Students measure the distance between the foci (d) and the length of the major axis (L) with a ruler and work out e = d ÷ L, rounded to the thousandth.',
  ],
  settings: [
    'Eccentricity typed in, or a planet’s or Halley’s comet’s from the reference tables',
    'How long the major axis prints, in centimeters, with an optional 1 cm check bar',
    'The Sun at the left focus, the right focus or neither, and the foci as dots, × or +',
    'The major axis drawn as a dashed line, and arrows for d and L, with or without their lengths',
    '1 to 8 planet positions, lettered or with perihelion and aphelion named',
    'Two or three equal-area wedges for Kepler’s second law',
    'Horizontal, vertical or tilted',
    'Labels for the Sun, perihelion, aphelion, the foci and the major axis as text, a blank line or none',
    'A chart title and an answer key with e = d ÷ L worked out',
  ],
  faqs: [
    {
      q: 'Will students get the right eccentricity with a ruler?',
      a: 'Yes, if the page prints at 100%. The major axis comes out at the length you set, and the 1 cm bar under the orbit should measure 1 cm. Some eccentricities need a long major axis to read well: Earth’s foci are only 1.7 mm apart on a 10 cm orbit, so the panel tells you what a ruler to the nearest millimeter gives.',
    },
    {
      q: 'Why does Earth’s orbit look like a circle?',
      a: 'Because it nearly is one. Earth’s eccentricity is 0.017, so its orbit is drawn with the true shape and looks round. That is worth showing students, since many expect a stretched-out oval.',
    },
    {
      q: 'Are the equal-area wedges really equal?',
      a: 'Yes. Each wedge covers the path the planet travels in the same time, a twelfth of its orbit, worked out with Kepler’s equation. The wedge near perihelion is short and wide and the one near aphelion is long and thin, but their areas match.',
    },
    {
      q: 'Why doesn’t the answer key give d and L in centimeters?',
      a: 'If the figure is resized in a document, the centimeters change but the ratio does not. The answer key gives e = d ÷ L as a number so it stays right at any size. Choose “With lengths” for the arrows if you want the centimeters printed on the figure.',
    },
    {
      q: 'Can I put several orbits in one figure?',
      a: 'No, it draws one orbit at a time. Make each orbit separately and place them side by side in your document.',
    },
  ],
  imageAlt: 'An elliptical orbit with the Sun at one focus and two shaded wedges of equal area, one near perihelion and one near aphelion.',
  educationalLevel: ['Middle school', 'High school'],
}
