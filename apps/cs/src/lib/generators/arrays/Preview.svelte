<script lang="ts">
  // Arrays' picture on the directory: a short array with an index over each
  // box and two pointers under it.
  import ArrayFigure from './ArrayFigure.svelte'
  import { settings as arrays } from './settings'

  const settings = arrays.tidy({ ...arrays.defaults, rows: '15, 21, 28, 36, 44', pointers: 'low 0, mid 2, high 4', shade: ['r0c2'] })
</script>

<ArrayFigure {settings} />
