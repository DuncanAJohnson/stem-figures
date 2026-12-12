<script lang="ts">
  // The Double Number Line Generator's picture on the directory: a real double
  // number line, drawn by the same code the generator uses.
  import DoubleNumberLine from './DoubleNumberLine.svelte'
  import { cleanSettings } from './settings.js'

  const settings = cleanSettings({
    lines: [{ label: 'miles', step: '60' }, { label: 'hours', step: '1', shows: 'nnbnn' }],
    marked: [1],
  })
</script>

<DoubleNumberLine {settings} id="preview-double-number-line" />
