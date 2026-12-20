// This generator's example figures, gathered in $lib/examples/examples.ts.
// The first is the generator's social card.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'seasons'>[] = [
  {
    slug: 'reasons-for-the-seasons-diagram-earth-orbit-solstices-equinoxes',
    title: 'Reasons for the seasons diagram: Earth’s orbit with the solstices and equinoxes',
    alt: 'Earth at four places around the Sun, each tilted 23.5° the same way with its night side shaded and the Equator drawn, labeled Summer solstice, Autumnal equinox, Winter solstice and Vernal equinox, with N at each North Pole, an arrow marked To Polaris on the back Earth’s axis and arrows going counterclockwise around the orbit',
    caption:
      'Earth at four places on its orbit around the Sun, seen from the side, with the axis tilted 23.5° and pointing the same way in space, toward Polaris, at every position. The North Pole leans toward the Sun at the June (summer) solstice on the left and away from it at the December (winter) solstice on the right. The labels are the Northern Hemisphere’s season names, and the arrows show Earth going counterclockwise.',
    settings: { polaris: true },
  },
  {
    slug: 'seasons-test-question-earth-lettered-positions-a-b-c-d',
    title: 'Seasons test question: Earth at lettered positions A, B, C and D',
    alt: 'Earth at four places around the Sun labeled A, B, C and D, each tilted the same way with its night side shaded, with N at each North Pole, orbit arrows going counterclockwise, and an answer key below',
    caption:
      'Earth at four places around the Sun with letters instead of season names, for a test or worksheet question. A is the June solstice, and the letters go on counterclockwise the way Earth moves. The answer key below gives the date and both hemispheres’ seasons at each letter.',
    settings: { labels: 'letters', answerKey: true },
  },
  {
    slug: 'northern-and-southern-hemisphere-seasons-diagram-perihelion-aphelion',
    title: 'Northern and Southern Hemisphere seasons diagram with perihelion and aphelion',
    alt: 'Earth at four places around the Sun, each labeled with both hemispheres’ seasons, such as North: summer, South: winter, with perihelion marked near the December position and aphelion near the June position',
    caption:
      'Earth at four places around the Sun, with both hemispheres’ seasons under each Earth: when it is summer in the north it is winter in the south. Perihelion, where Earth is closest to the Sun in early January, is marked near the December solstice, and aphelion near the June solstice, which shows that distance from the Sun doesn’t cause the seasons.',
    settings: { names: 'both', perihelion: true },
  },
  {
    slug: 'earth-orbit-from-above-north-pole-eight-positions-arctic-circle',
    title: 'Earth’s orbit from above the North Pole, eight positions',
    alt: 'Earth’s orbit seen from above the North Pole with Earth at eight places around the Sun labeled A to H, each with its night side shaded, the North Pole marked by a dot, the Arctic Circle drawn, and orbit arrows going counterclockwise',
    caption:
      'Earth’s orbit seen from above the North Pole, with Earth at the solstices and equinoxes and the four dates halfway between, lettered A to H counterclockwise from the June solstice. The North Pole dot is offset the same way on every Earth because the axis always points the same way in space. The Arctic Circle shows the Arctic lit all day in June and dark all day in December.',
    settings: { view: 'above', positions: '8', labels: 'letters', polar: true, answerKey: true },
  },
  {
    slug: 'summer-solstice-sun-angle-diagram-june-21-direct-ray-tropic-of-cancer',
    title: 'Summer solstice sun angle diagram (June 21)',
    alt: 'One Earth in the Sun’s parallel rays on June 21, tilted 23.5° with the North Pole leaning toward the Sun, the direct ray in bold hitting the Tropic of Cancer, the Equator, Tropics and Arctic and Antarctic Circles drawn, the night side shaded, and lettered points A, B, C and D at 70° N, 40° N, the Equator and 40° S',
    caption:
      'Earth in the Sun’s parallel rays on the June solstice, with the North Pole tilted 23.5° toward the Sun. The direct ray, drawn in bold, strikes the Tropic of Cancer at 23.5° N, and everything inside the Arctic Circle is in daylight. The answer key gives the day length and the noon Sun’s height at each lettered latitude.',
    settings: { view: 'one', rays: 'direct', tropics: true, polar: true, calloutEquator: false, lats: 'A 70N, B 40N, C 0, D 40S', answerKey: true },
  },
  {
    slug: 'winter-solstice-diagram-december-21-direct-ray-tropic-of-capricorn',
    title: 'Winter solstice diagram (December 21): direct ray on the Tropic of Capricorn',
    alt: 'One Earth in the Sun’s parallel rays on December 21, tilted 23.5° with the North Pole leaning away from the Sun, the direct ray in bold hitting the Tropic of Capricorn, the Equator, Tropics and Arctic and Antarctic Circles drawn, the North Pole and Equator labeled, and the Arctic in darkness',
    caption:
      'Earth in the Sun’s parallel rays on the December solstice, with the North Pole tilted away from the Sun. The direct ray, drawn in bold, strikes the Tropic of Capricorn at 23.5° S. The whole Arctic Circle is on the night side and the whole Antarctic Circle is in daylight.',
    settings: { view: 'one', date: 'dec', rays: 'direct', tropics: true, polar: true },
  },
  {
    slug: 'equinox-diagram-direct-ray-equator-circle-of-illumination',
    title: 'Equinox diagram: direct ray on the Equator and the circle of illumination',
    alt: 'One Earth in the Sun’s parallel rays on March 21, its axis straight up and down because the 23.5° tilt leans toward the viewer, the direct ray in bold hitting the Equator, the night side shaded, and the Equator and circle of illumination labeled',
    caption:
      'Earth in the Sun’s parallel rays on the March equinox. The axis leans neither toward nor away from the Sun, so the direct ray, drawn in bold, strikes the Equator. The circle of illumination, the line between day and night, runs through both poles, so every place has about 12 hours of daylight.',
    settings: { view: 'one', date: 'mar', rays: 'direct', calloutCircle: true },
  },
  {
    slug: 'what-if-earth-had-no-tilt-seasons-comparison-0-vs-23-5-degrees',
    title: 'What if Earth had no tilt? Seasons with 23.5° and 0° tilt',
    alt: 'Two Earths side by side in the Sun’s parallel rays on June 21: the left one captioned Tilt 23.5° with its North Pole leaning toward the Sun and the Tropics and polar circles drawn, the right one captioned Tilt 0° with its axis straight up and the night side a straight half',
    caption:
      'Two Earths in the Sun’s rays on June 21: Earth as it is, tilted 23.5°, and an Earth with no tilt. With the tilt, the direct ray falls on the Tropic of Cancer and the Arctic stays in daylight. With no tilt, the direct ray stays on the Equator and every place has 12 hours of daylight all year, so there would be no seasons.',
    settings: { view: 'one', compare: true, tilt2: 0, rays: 'direct', tropics: true, polar: true, calloutEquator: false },
  },
]
