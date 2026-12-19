<script lang="ts">
  // Moon Orbit and Phases' picture on the directory: the eight positions
  // lettered, sunlight from the left, without the small print.
  import MoonOrbitDrawing from './MoonOrbitDrawing.svelte'
  import { buildMoonOrbit } from './figure'
  import { settingsFrom } from './settings'

  const fig = buildMoonOrbit(settingsFrom({ labels: 'letters', notToScale: false, sunLabel: false }))
</script>

<svg viewBox="0 0 {fig.width} {fig.height}" role="img" aria-label="The Moon at eight lettered places around Earth, each half lit from the left">
  <rect width={fig.width} height={fig.height} fill="#fff" />
  <MoonOrbitDrawing {fig} />
</svg>
