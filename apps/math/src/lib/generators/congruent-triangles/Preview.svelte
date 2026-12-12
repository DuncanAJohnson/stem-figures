<script lang="ts">
  // The Congruent Triangles Generator's picture on the directory: the pair it
  // opens with, drawn by the same code the generator uses.
  import { buildPairFigure } from './layout.js'
  import PairFigure from './PairFigure.svelte'
  import { DEFAULT_SETTINGS, cleanSettings, readPair } from './settings.js'

  const settings = cleanSettings(DEFAULT_SETTINGS)
  const read = readPair(settings)
  const figure = buildPairFigure(settings, read as typeof read & { pair: NonNullable<typeof read.pair> }) // the opening pair always works out
</script>

<PairFigure {figure} label="Congruent triangles" />
