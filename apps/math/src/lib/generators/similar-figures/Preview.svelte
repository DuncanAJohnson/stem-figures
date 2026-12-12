<script lang="ts">
  // The Similar Figures Generator's picture on the directory: the pair of
  // triangles it opens with, drawn by the same code the generator uses.
  import { buildSimilar } from './layout.js'
  import { DEFAULT_SETTINGS, cleanSettings, readSimilar } from './settings.js'
  import SimilarFigure from './SimilarFigure.svelte'

  const settings = cleanSettings(DEFAULT_SETTINGS)
  const read = readSimilar(settings)
  const figure = buildSimilar(settings, read.base!, read.k!) // the opening figure always works out
</script>

<SimilarFigure {figure} label="Similar triangles" />
