<script lang="ts">
  // Binary and Hex's picture on the directory: 178 in boxes under its place values.
  import NumberFigure from './NumberFigure.svelte'
  import { settings } from './settings'
</script>

<NumberFigure settings={{ ...settings.defaults, labelSize: 'large' }} />
