<script lang="ts">
  // The Unit Circle Generator's picture on the directory: the first quadrant
  // with its special angles, drawn by the same code the generator uses.
  import { buildUnitCircle } from './layout.js'
  import { cleanSettings } from './settings.js'
  import UnitCircle from './UnitCircle.svelte'

  const figure = buildUnitCircle(cleanSettings({ quadrant: '1', radians: 'hide' }))
</script>

<UnitCircle {figure} />
