<script lang="ts">
  // The Linked Lists figure: nodes with their pointers drawn as arrows, any
  // change marked on them, and the pointer table. Give it `onpick` to make its
  // parts clickable.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import Spots from '$lib/shared/Spots.svelte'
  import Table from '$lib/shared/Table.svelte'
  import WrittenText from '$lib/shared/WrittenText.svelte'
  import { INK, r2 } from '$lib/shared/text'
  import { CHANGE, buildFigure } from './figure'
  import type { Settings } from './settings'

  let { settings, svg = $bindable(), onpick }: {
    settings: Settings
    svg?: SVGSVGElement
    onpick?: (key: string, box: DOMRect) => void
  } = $props()

  const fig = $derived(buildFigure(settings))
</script>

<FigureFrame bind:svg width={fig.width} height={fig.height} label={fig.label} interactive={!!onpick}>
  <g transform="translate({fig.dx} {fig.dy})">
    {#each fig.boxes as b, i (i)}
      <rect x={r2(b.x)} y={r2(b.y)} width={r2(b.w)} height={r2(b.h)} fill="#fff" stroke={INK} stroke-width="1.5" stroke-dasharray={b.splits ? '5 4' : undefined} />
      {#each b.splits ?? [] as x (x)}<path d="M{r2(x)} {r2(b.y)}v{r2(b.h)}" stroke={INK} stroke-width="1.5" stroke-dasharray="5 4" />{/each}
    {/each}
    {#if fig.table}
      <g transform="translate({r2(fig.table.x)} {r2(fig.table.y)})"><Table table={fig.table.layout} /></g>
    {/if}
    {#each fig.lines as l (l.key)}
      <path d={l.d} fill="none" stroke={l.color} stroke-width={l.width} stroke-linejoin="round" stroke-dasharray={l.dashed ? '4 4' : undefined} />
      {#if l.head}<path d={l.head} fill={l.color} />{/if}
    {/each}
    {#each fig.dots as d, i (i)}<circle cx={r2(d.x)} cy={r2(d.y)} r="3.3" fill={INK} />{/each}
    {#each fig.labels as l, i (i)}
      <WrittenText of={l.text} x={l.x} y={l.y} size={l.size} anchor={l.anchor} fill={l.fill} bold={l.bold} />
    {/each}
    {#each fig.crosses as c, i (i)}
      <path d={c.flat ? `M${r2(c.x - c.r)} ${r2(c.y)}h${r2(2 * c.r)}` : `M${r2(c.x - c.r)} ${r2(c.y - c.r)}l${r2(2 * c.r)} ${r2(2 * c.r)}m0 ${r2(-2 * c.r)}l${r2(-2 * c.r)} ${r2(2 * c.r)}`} stroke={CHANGE} stroke-width="2.2" fill="none" />
    {/each}
    {#if onpick}<Spots spots={fig.spots} {onpick} />{/if}
  </g>
</FigureFrame>
