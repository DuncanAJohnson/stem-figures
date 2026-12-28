<script lang="ts">
  // The Binary and Hex figure: boxes, a sum or a conversion table. Give it
  // `onpick` to make its bits, digits, headings and cells clickable.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import Spots from '$lib/shared/Spots.svelte'
  import Table from '$lib/shared/Table.svelte'
  import WrittenText from '$lib/shared/WrittenText.svelte'
  import { INK, r2 } from '$lib/shared/text'
  import { buildFigure } from './figure'
  import type { Settings } from './settings'

  let { settings, svg = $bindable(), onpick }: { settings: Settings; svg?: SVGSVGElement; onpick?: (key: string, box: DOMRect) => void } = $props()

  const fig = $derived(buildFigure(settings))
</script>

<FigureFrame bind:svg width={r2(fig.width)} height={r2(fig.height)} label={fig.label} interactive={!!onpick}>
  {#if fig.table}<Table table={fig.table} />{/if}
  {#each fig.boxes as b, i (i)}
    <rect x={r2(b.x)} y={r2(b.y)} width={r2(b.w)} height={r2(b.h)} fill="#fff" stroke={INK} stroke-width={b.thin ? 1 : 1.6} />
  {/each}
  {#each fig.rules as l, i (i)}
    <line x1={l.x1} x2={r2(l.x2)} y1={r2(l.y)} y2={r2(l.y)} stroke={INK} stroke-width="1.8" />
  {/each}
  {#each fig.dots as d, i (i)}<circle cx={r2(d.x)} cy={r2(d.y)} r={r2(d.r)} fill={INK} />{/each}
  {#each fig.texts as t, i (i)}
    <WrittenText of={t.text} x={t.x} y={t.y} size={t.size} bold={t.bold} anchor={t.anchor} />
  {/each}
  {#if onpick}<Spots spots={fig.spots} {onpick} />{/if}
</FigureFrame>
