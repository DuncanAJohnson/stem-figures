// This generator's example figures, gathered in $lib/examples/examples.ts.
// The first is the generator's social card.

import type { ExampleSpec } from '$lib/examples/types'
import type { StationSettings } from './settings'

/** A snowy winter reading on the 2011 tables, which draw every value: 28 °F, 1019.6 mb rising 1.9, SW at 15 knots. */
const SNOW: Partial<StationSettings> = {
  key: 'esrt2011', temp1: 28, dew1: 27, mb1: 1019.6, change1: 1.9, dir1: 'SW', speed1: 15, cover1: 75, wx1: 'snow', vis1: '1/2', precip1: 0.25,
}

export const EXAMPLES: ExampleSpec<'station-model'>[] = [
  {
    slug: 'station-model-practice-decode-snow',
    title: 'Station model practice: decode every value',
    alt: 'A weather station model with a circle three quarters filled in; 28 upper left, a snow symbol and ½ to its left, 27 lower left, 196 upper right, +19/ right, .25 lower right, and a wind barb pointing southwest with one full and one half feather',
    caption:
      'A station model drawn as on the 2011 New York Earth Science Reference Tables. It shows a temperature of 28 °F, a dew point of 27 °F, snow with ½ mile visibility, 75% cloud cover, an air pressure of 1019.6 mb (written 196) that rose 1.9 mb in the last 3 hours, a wind from the southwest at 15 knots, and .25 inch of precipitation.',
    settings: { ...SNOW },
  },
  {
    slug: 'station-model-fill-in-the-blanks-dew-point-air-pressure',
    title: 'Station model fill in the blanks: dew point, air pressure and trend',
    alt: 'A station model with a circle eight tenths filled in, 74 upper left, a haze symbol and 5 to its left, a south wind barb with one full and one half feather, and blank lines where the dew point, the air pressure and the pressure trend go',
    caption:
      'A station model on the 2024 Reference Tables with three values left as blank lines: the dew point, the air pressure and the pressure change. The rest are drawn: 74 °F, haze with 5 miles visibility, 8/10 sky cover and a south wind at 15 knots. Students write in the missing values from a table of readings.',
    settings: { dew: 'blank', pressure: 'blank', trend: 'blank' },
  },
  {
    slug: 'blank-station-model-template-worksheet',
    title: 'Blank station model template for students to fill in',
    alt: 'An empty station circle with blank lines around it where the temperature, dew point, present weather, visibility, air pressure and pressure trend go, and no wind barb or sky cover',
    caption:
      'A station circle with a blank line in the place of each value: temperature and dew point on the left, present weather and visibility out to the left, air pressure and the pressure trend on the right. There is no wind barb and the circle is empty, so students draw the wind and shade the sky cover themselves.',
    settings: { temp: 'blank', dew: 'blank', weather: 'blank', visibility: 'blank', pressure: 'blank', trend: 'blank', wind: 'off', cover: 'off' },
  },
  {
    slug: 'station-model-labeled-diagram-parts',
    title: 'Station model labeled diagram',
    alt: 'A station model with leader lines to each part, labeled Temperature (°F), Dew point (°F), Present weather, Visibility (mi), Air pressure (mb), Pressure trend (3 h), Precipitation (in, 6 h), Wind direction and speed, and Sky cover',
    caption:
      'The parts of a station model, each named at the end of a leader line, drawn as on the 2011 Earth Science Reference Tables. Temperature, dew point, present weather and visibility are on the left; air pressure, the 3-hour pressure trend and precipitation are on the right. The wind barb and the sky cover in the circle are labeled too.',
    settings: { ...SNOW, view: 'labeled' },
  },
  {
    slug: 'label-the-parts-of-a-station-model-worksheet',
    title: 'Label the parts of a station model worksheet',
    alt: 'A station model on the 2024 Reference Tables with leader lines from the temperature, dew point, present weather, visibility, air pressure, pressure trend, wind barb and sky cover out to blank lines',
    caption:
      'A station model with a leader line from each part to a blank line for students to write its name on. It is drawn as on the 2024 Reference Tables for Earth and Space Sciences, which have no precipitation value: 74 °F, dew point 66 °F, haze, 5 miles visibility, 1009.8 mb falling 1.2 mb, a south wind at 15 knots and 8/10 sky cover.',
    settings: { view: 'labeled', labels: 'blank' },
  },
  {
    slug: 'station-models-cold-front-passing-over-time',
    title: 'Station models as a cold front passes',
    alt: 'Four station models of one station at 12 PM, 3 PM, 6 PM and 9 PM: the wind turns from south to west-northwest, the pressure falls from 098 to 061 then rises to 090, rain showers then a thunderstorm symbol appear, and the temperature drops from 76 to 60',
    caption:
      'One station every 3 hours as a cold front passes. Ahead of the front it is warm and humid on a south wind, with the pressure falling: 1009.8 mb at noon, 1007.9 mb at 3 PM with rain showers, 1006.1 mb at 6 PM in a thunderstorm. By 9 PM the front has passed: the wind has turned to the west-northwest, the pressure is rising (1009.0 mb), the sky is clearing and the temperature has dropped to 60 °F with a dew point of 52 °F.',
    settings: { view: 'time' },
  },
  {
    slug: 'station-models-warm-front-approaching-over-time',
    title: 'Station models as a warm front approaches',
    alt: 'Four station models of one station at 6 AM, 12 PM, 6 PM and 12 AM the next day: an east wind turns southeast then south, the sky clouds over with rain and then drizzle, the pressure falls from 182 to 099, and the temperature rises from 45 to 62',
    caption:
      'One station every 6 hours as a warm front comes and goes. The wind blows from the east and southeast while the clouds thicken and the pressure falls, from 1018.2 mb at 6 AM to 1011.0 mb at 6 PM, with steady rain and then drizzle that cuts the visibility to 1 mile. By midnight the front has passed: the wind is from the south, it is 62 °F with a dew point of 58 °F, and the pressure has almost stopped falling.',
    settings: {
      view: 'time', hours: 6, start: 6,
      temp1: 45, dew1: 36, mb1: 1018.2, change1: -1, dir1: 'E', speed1: 10, cover1: 30, wx1: 'none', vis1: '10',
      temp2: 47, dew2: 42, mb2: 1014.6, change2: -1.8, dir2: 'ESE', speed2: 15, cover2: 100, wx2: 'rain', vis2: '3',
      temp3: 50, dew3: 48, mb3: 1011, change3: -1.8, dir3: 'SE', speed3: 15, cover3: 100, wx3: 'drizzle', vis3: '1',
      temp4: 62, dew4: 58, mb4: 1009.9, change4: -0.4, dir4: 'S', speed4: 10, cover4: 60, wx4: 'none', vis4: '7',
    },
  },
  {
    slug: 'station-models-snowstorm-clearing-over-time',
    title: 'Station models as a snowstorm clears',
    alt: 'Five station models of one station labeled Hour 0, Hour 3, Hour 6, Hour 9 and Hour 12: snow with a strong northeast wind turns to snow showers and then clear skies on a northwest wind, the pressure rises from 964 to 075, and the temperature falls from 30 to 20',
    caption:
      'One station every 3 hours as a snowstorm moves away. At hour 0 it is snowing hard on a 30-knot northeast wind, with ¼ mile visibility and the pressure at 996.4 mb. As the storm leaves, the wind backs to the north and then the northwest and eases, the snow turns to snow showers and stops, the sky clears, and the pressure climbs to 1007.5 mb. The air behind the storm is colder and much drier: 20 °F with a dew point of 5 °F.',
    settings: {
      view: 'time', stations: 5, start: -1,
      temp1: 30, dew1: 28, mb1: 996.4, change1: -2, dir1: 'NE', speed1: 30, cover1: 100, wx1: 'snow', vis1: '1/4',
      temp2: 29, dew2: 26, mb2: 997.5, change2: 1.1, dir2: 'N', speed2: 30, cover2: 100, wx2: 'snow', vis2: '1/2',
      temp3: 27, dew3: 23, mb3: 1000.6, change3: 3.1, dir3: 'NNW', speed3: 25, cover3: 90, wx3: 'snowShowers', vis3: '2',
      temp4: 24, dew4: 12, mb4: 1004.2, change4: 3.6, dir4: 'NW', speed4: 20, cover4: 50, wx4: 'none', vis4: '10',
      temp5: 20, dew5: 5, mb5: 1007.5, change5: 3.3, dir5: 'NW', speed5: 15, cover5: 10, wx5: 'none', vis5: '10',
    },
  },
]
