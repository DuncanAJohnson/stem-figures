<script lang="ts">
  // The Polar Graph Generator's picture on the directory: a real polar graph,
  // drawn by the same code the generator uses.
  import PolarGraph from './PolarGraph.svelte'
  import { cleanSettings } from './settings.js'

  const settings = cleanSettings({ rings: 3, spokes: 12, angleLabels: 'axes', equations: [{ text: 'r=1+2cos(theta)', color: 'blue' }] })
</script>

<PolarGraph {settings} />
