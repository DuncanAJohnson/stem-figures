<script lang="ts">
  // Latitude and Longitude's picture on the directory: a globe with lines
  // every 30°, gray continents and one lettered point, with no degree labels
  // so it reads at the card's size.
  import LatLonFigure from './LatLonFigure.svelte'
  import { latLonSettings } from './settings'

  const settings = latLonSettings.tidy({
    ...latLonSettings.defaults, latStep: '30', lonStep: '30', latLabels: 'none', lonLabels: 'none', continents: 'filled',
    lon0: -40, tilt: 22, points: 'A 40N 70W', callouts: '',
  })
</script>

<LatLonFigure {settings} framed={false} />
