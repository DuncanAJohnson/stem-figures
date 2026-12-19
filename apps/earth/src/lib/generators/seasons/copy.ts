// Seasons's About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Seasons',
  intro: [
    'Draw Earth at four or eight places around the Sun, seen from the side or from above the North Pole, or one Earth up close in the Sun’s rays on a solstice or equinox. Every axis points the same way in space, so the North Pole leans toward the Sun in June, away from it in December and sideways at the equinoxes.',
    'Change the axial tilt to ask what would happen if it were 0° or 40°. The Tropics and the Arctic and Antarctic Circles move with it, and the answer key gives both hemispheres’ seasons, so a student can’t get by with one season for the whole Earth.',
  ],
  settings: [
    'View: around the Sun from the side, the orbit from above the North Pole, or one Earth in the Sun’s rays.',
    'Axial tilt from 0° to 90° in half degrees, with a second Earth at another tilt beside the first on the one-Earth view.',
    'The date on the one-Earth view: Mar 21, Jun 21, Sep 23 or Dec 21.',
    '4 positions, or 8 with the dates halfway between.',
    'Position labels: solstice and equinox names, dates, letters, blank lines or none. Names can be for the Northern Hemisphere, the Southern Hemisphere or both, and you choose which date gets the letter A.',
    'Night side shading, the Equator, the Tropics, the Arctic and Antarctic Circles, the axis and an arrow toward Polaris.',
    'Parallel Sun’s rays, with the direct ray drawn in bold if you like.',
    'Lettered latitudes, such as A 66.5N, B 23.5N, C 0, D 40S. The answer key gives each one’s day length and how high the noon Sun is.',
    'Callouts for the North Pole, the Equator and the circle of illumination.',
    'Orbit arrows (counterclockwise from above the North Pole) and perihelion and aphelion marks.',
    'A chart title and an answer key.',
  ],
  faqs: [
    {
      q: 'Why is the orbit almost a circle?',
      a: 'Because Earth’s orbit is almost a circle. A stretched oval suggests that being closer to the Sun causes summer. Earth is actually closest to the Sun in early January, during the Northern Hemisphere’s winter. Turn on the perihelion and aphelion marks to ask about that.',
    },
    {
      q: 'Which way does Earth go around the Sun?',
      a: 'Counterclockwise, seen from above the North Pole. Both orbit views draw it that way: March at the back (or top), June on the left, September at the front and December on the right, with the orbit arrows pointing the same way.',
    },
    {
      q: 'Can I make a Southern Hemisphere version?',
      a: 'Yes. Set Season names for to Southern and June becomes the winter solstice, December the summer solstice. Both puts the two hemispheres’ seasons under each Earth. The answer key always lists both.',
    },
    {
      q: 'What happens to the lines when I change the tilt?',
      a: 'The Tropics are drawn at the tilt and the Arctic and Antarctic Circles at 90° minus the tilt, so at 40° the Tropics sit at 40° N and S and the polar circles at 50°. The direct ray in June lands on the Tropic of Cancer at any tilt. At 0° there are no Tropics or polar circles to draw.',
    },
    {
      q: 'How are day length and the noon Sun worked out?',
      a: 'For a lettered latitude, day length comes from the Sun’s position on the chosen date on a plain sphere, without the small extra daylight the atmosphere adds. The noon Sun’s height is 90° minus the distance in degrees between the latitude and the direct ray.',
    },
  ],
  imageAlt: 'Earth at four positions around the Sun, each axis leaning the same way and each night side shaded, labeled with the solstices and equinoxes.',
  educationalLevel: ['Middle school', 'High school'],
}
