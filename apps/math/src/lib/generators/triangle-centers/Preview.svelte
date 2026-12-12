<script lang="ts">
  // The Triangle Centers Generator's picture on the directory: the figure it
  // opens with, drawn by the same code the generator uses.
  import ShapeFigure from '$lib/shapes/ShapeFigure.svelte'
  import { buildCenters } from './layout.js'
  import { DEFAULT_SETTINGS, cleanSettings, readTriangle } from './settings.js'

  const settings = cleanSettings(DEFAULT_SETTINGS)
  const { triangle, given } = readTriangle(settings)
  const figure = buildCenters(settings, triangle!, given) // the opening triangle always solves
</script>

<ShapeFigure {figure} label="Triangle with its perpendicular bisectors meeting at the circumcenter" />
