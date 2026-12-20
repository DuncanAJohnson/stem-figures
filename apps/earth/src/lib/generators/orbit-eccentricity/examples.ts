// This generator's example figures, gathered in $lib/examples/examples.ts.
// The first is the generator's social card.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'orbit-eccentricity'>[] = [
  {
    slug: 'eccentricity-of-an-ellipse-foci-major-axis-d-and-l',
    title: 'Eccentricity of an ellipse diagram with foci and major axis',
    alt: 'An elliptical orbit with the Sun at the left focus and the empty right focus labeled Focus, a dashed line labeled Major axis, and arrows under the orbit marking d = 4.0 cm between the foci and L = 10.0 cm along the major axis',
    caption:
      'An orbit with an eccentricity of 0.400, drawn so the major axis prints 10 cm long. The Sun sits at one focus and the other focus is empty. Arrows mark the distance between the foci, d = 4.0 cm, and the length of the major axis, L = 10.0 cm, so e = d ÷ L can be worked out from the figure.',
    settings: { axis: true, measure: 'values', fociMode: 'text', axisMode: 'text' },
  },
  {
    slug: 'measure-eccentricity-with-a-ruler-orbit-worksheet',
    title: 'Measure the eccentricity of an orbit with a ruler (worksheet)',
    alt: 'An elliptical orbit with the Sun at the left focus and a dot at the empty right focus, a chart title reading Measure d and L, then find the eccentricity, and a 1 cm check bar under the orbit',
    caption:
      'An orbit with an eccentricity of 0.600, printed so its major axis is 12 cm long. Only the Sun and the empty focus are marked, so students find the major axis, measure d and L with a ruler and work out e = d ÷ L. The 1 cm bar under the orbit checks that the page printed at full size.',
    settings: { e: 0.6, cm: 12, titleMode: 'text', title: 'Measure d and L, then find the eccentricity' },
  },
  {
    slug: 'earth-orbit-eccentricity-nearly-circular',
    title: 'Earth’s orbit eccentricity diagram (nearly a circle)',
    alt: 'Earth’s orbit drawn to its true shape, an ellipse that looks like a circle, with a small Sun at the left focus very close to the empty focus, labeled Sun, Perihelion and Aphelion',
    caption:
      'Earth’s orbit drawn with its real eccentricity from the reference tables, 0.017, on a 12 cm major axis. At true shape it looks almost exactly like a circle, and the two foci are only 2 mm apart. Perihelion, the closest point to the Sun, and aphelion, the farthest, are labeled.',
    settings: { planet: 'earth', e: 0.017, cm: 12, periMode: 'text', aphMode: 'text' },
  },
  {
    slug: 'halley-comet-orbit-very-eccentric-ellipse',
    title: 'Halley’s comet orbit diagram (very eccentric ellipse)',
    alt: 'A long, thin elliptical orbit for Halley’s comet with the Sun near its left end, labeled Sun, Perihelion and Aphelion, and a dashed major axis',
    caption:
      'The orbit of Halley’s comet, with an eccentricity of 0.967 from the reference tables. The ellipse is long and narrow, and the Sun sits very close to one end of it. Perihelion, where the comet passes close to the Sun, and aphelion, far out at the other end, are labeled along the dashed major axis.',
    settings: { planet: 'halley', e: 0.967, cm: 12, axis: true, periMode: 'text', aphMode: 'text' },
  },
  {
    slug: 'perihelion-and-aphelion-orbit-diagram',
    title: 'Perihelion and aphelion diagram of a planet’s orbit',
    alt: 'An elliptical orbit with the Sun at the left focus and four planet positions: Perihelion next to the Sun, Aphelion at the far end, and positions A below and B above',
    caption:
      'An orbit with an eccentricity of 0.500 and four planet positions placed at equal angles around the Sun. The position closest to the Sun is named perihelion and the farthest is named aphelion; the other two are lettered. Students can use it to compare a planet’s speed and the pull of gravity at each spot.',
    settings: { e: 0.5, positions: 4, positionLabels: 'names' },
  },
  {
    slug: 'planet-positions-orbit-fastest-slowest-speed',
    title: 'Planet positions in an elliptical orbit: where is it fastest?',
    alt: 'An elliptical orbit with the Sun at the left focus and six planet positions lettered A to F counterclockwise, starting with A next to the Sun',
    caption:
      'An orbit with an eccentricity of 0.450 and six planet positions, lettered A to F in the direction the planet moves. Position A is closest to the Sun and position D is farthest. The answer key says where the planet moves fastest and slowest.',
    settings: { e: 0.45, positions: 6, answerKey: true },
  },
  {
    slug: 'kepler-second-law-equal-areas-orbit-diagram',
    title: 'Kepler’s second law diagram: equal areas in equal times',
    alt: 'An elliptical orbit with the Sun at the left focus and two shaded wedges labeled Area 1 and Area 2, a short wide one near the Sun and a long thin one at the far end of the orbit',
    caption:
      'An orbit with an eccentricity of 0.550 and two shaded wedges, each swept out by the planet in the same time, one twelfth of its orbit. The wedge near perihelion is short and wide and the one near aphelion is long and thin, but their areas are equal. That is Kepler’s second law: a planet moves fastest when it is closest to the Sun.',
    settings: { e: 0.55, wedges: true },
  },
  {
    slug: 'label-the-parts-of-an-orbit-worksheet',
    title: 'Label the parts of an orbit worksheet',
    alt: 'An elliptical orbit with the Sun at the left focus, a dashed major axis, and blank lines to label the Sun, perihelion, aphelion, the empty focus and the major axis',
    caption:
      'An orbit with an eccentricity of 0.350 and its dashed major axis drawn in. Blank lines sit next to the Sun, perihelion, aphelion, the empty focus and the major axis for students to fill in.',
    settings: { e: 0.35, axis: true, sunMode: 'blank', periMode: 'blank', aphMode: 'blank', fociMode: 'blank', axisMode: 'blank' },
  },
]
