<script lang="ts">
  // The Unit Cubes Generator's picture on the directory: the box it opens
  // with, drawn by the same code the generator uses.
  import { buildCubes } from './layout.js'
  import { DEFAULT_SETTINGS } from './settings.js'
  import UnitCubes from './UnitCubes.svelte'

  const figure = buildCubes({ ...DEFAULT_SETTINGS, highlight: true })
</script>

<UnitCubes {figure} />
