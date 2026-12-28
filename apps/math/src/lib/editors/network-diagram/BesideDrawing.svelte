<script lang="ts">
  // The adjacency matrix or list beside a network, as SVG pieces, from its top
  // left corner. Colors and fonts are inline so it exports cleanly.
  import { INK } from '$lib/shapes/parts.js'
  import Boxed from './Boxed.svelte'
  import type { Beside } from './beside'

  let { table }: { table: Beside } = $props()
</script>

<g pointer-events="none">
  {#each table.cells as c}
    <rect x={c.x} y={c.y} width={c.w} height={c.h} fill={c.fill ?? '#fff'} stroke={INK} stroke-width="1.2" />
    {#each c.parts as p}<Boxed box={p.box} x={p.x} y={p.y} bold={c.heading} />{/each}
  {/each}
</g>
