<script lang="ts">
  // Flowcharts' picture on the directory: one decision with a box on each side.
  import FlowchartFigure from './FlowchartFigure.svelte'
  import { settings as flowchart } from './settings'

  const settings = flowchart.tidy({ ...flowchart.defaults, steps: 'if age >= 13\n  price = 9\nelse\n  price = 5' })
</script>

<FlowchartFigure {settings} />
