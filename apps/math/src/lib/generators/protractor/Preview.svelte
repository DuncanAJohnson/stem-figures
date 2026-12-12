<script lang="ts">
  // The Protractor Generator's figure on its directory card: the figure it
  // opens with, a 65° angle read from the right-hand 0.
  import ProtractorFigure from './ProtractorFigure.svelte'
  import { protractorSettings } from './settings'
</script>

<ProtractorFigure settings={protractorSettings.defaults} />
