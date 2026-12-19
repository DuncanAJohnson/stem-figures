<script lang="ts">
  // Weather Map's picture on the directory: a low with its cold and warm
  // fronts, a high to the east and isobars round both, without numbers so it
  // reads at the card's size.
  import MapDrawing from './MapDrawing.svelte'
  import { MAP_H, MAP_W, buildWeatherMap } from './figure'
  import { weatherSettings } from './settings'

  const map = buildWeatherMap({ ...weatherSettings.defaults, lineLabels: false })
</script>

<svg viewBox="-4 -4 {MAP_W + 8} {MAP_H + 8}" role="img" aria-label="Weather map with isobars, H and L, a cold front and a warm front" font-family="Arial, Helvetica, sans-serif">
  <MapDrawing {map} note={false} />
</svg>
