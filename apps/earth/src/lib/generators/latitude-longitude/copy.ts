// Latitude and Longitude's About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Latitude and longitude figures: globes, polar maps, flat grid maps and Polaris',
  intro: [
    'Latitude and Longitude draws a globe with latitude and longitude lines at the spacing you choose, from every 5° to every 90°, with the Equator and Prime Meridian in bold. Turn the globe to bring any part of the world to the front and tilt it to show the North or South Pole. Lines, land and points on the far side are hidden, as on a real globe. The same grid can also be drawn looking straight down on a pole or as a flat rectangular map, and there is a fourth view for the Polaris diagram.',
    'Teachers use it for tests, worksheets and slides on locating places by latitude and longitude. Plot up to eight points by their coordinates and label them with a letter for students to read, or with their coordinates for an answer key. Add simplified continents, callouts for the poles, the Equator and the Prime Meridian as text, numbers or blank lines, and print the answer key under the figure.',
  ],
  settings: [
    'View: a globe, looking down on the North or South Pole, a flat map, or the Polaris diagram',
    'Latitude lines every 5°, 10°, 15°, 20°, 30° or 45°, and longitude lines every 10°, 15°, 20°, 30°, 45°, 60° or 90°, either set left off',
    'The longitude facing you and how far the globe tilts toward you, with faint dashed lines on the far side if you want a wire-frame look',
    'The Equator and Prime Meridian in bold, and the Tropics and the Arctic and Antarctic Circles as dashed lines',
    'Degree labels on every line, every other line or none, always written with N, S, E or W',
    'Continents as outlines or filled gray, or none',
    'Up to eight points, each a letter with its latitude and longitude, labeled by letter, coordinates or both',
    'Callouts on the globe for the North and South Poles, the Equator, the Prime Meridian, a parallel, a meridian and N, S, E and W arrows, as text, numbers or blank lines',
    'For Polaris: the observer’s latitude, whether the latitude or the altitude of Polaris is the question, and names as text or blank lines',
    'A chart title and an answer key with each point’s coordinates',
  ],
  faqs: [
    {
      q: 'How do I make a “which letter is at 30° S, 60° W?” question?',
      a: 'Choose lines every 30°, turn the degree labels off, add four or five points and label them by letter. Turn on the answer key to print each letter’s coordinates under the figure for your copy.',
    },
    {
      q: 'Why did one of my points disappear from the globe?',
      a: 'It is on the far side. The globe is drawn the way a photo of a real globe would show it, so only the half facing you can be seen. Turn the globe toward the point’s longitude and it comes back. In the view above a pole, points in the other hemisphere are left off for the same reason.',
    },
    {
      q: 'Which way does longitude run in the view above the North Pole?',
      a: 'The Prime Meridian points to the bottom of the page and east longitude runs counterclockwise, the way Earth turns when you look down on the North Pole. Above the South Pole, east runs clockwise.',
    },
    {
      q: 'How accurate are the continents?',
      a: 'They are simplified outlines drawn for this site, good enough to recognize each continent and its main islands at worksheet size. They are not meant for reading a coastline to the degree, so plot points by coordinates rather than on a coast.',
    },
    {
      q: 'What does the Polaris view show?',
      a: 'An observer on Earth, their horizon and the line of sight to Polaris, which is parallel to Earth’s axis. The angle from the northern horizon up to Polaris equals the observer’s latitude. You can give both angles, or put a question mark on either one for students to work out.',
    },
  ],
  imageAlt: 'A globe with latitude and longitude lines every 10 degrees, the Equator and Prime Meridian in bold, degree labels and a point labeled 40° N, 30° W',
  educationalLevel: ['Middle school', 'High school'],
}
