<script lang="ts">
  // The Tape Diagram Generator's picture on the directory: its opening
  // figure, drawn by the same code the generator uses.
  import TapeFigure from './TapeFigure.svelte'
  import { DEFAULT_SETTINGS } from './settings.js'
</script>

<TapeFigure settings={DEFAULT_SETTINGS} id="preview-tape-diagram" />
