<script lang="ts">
  // The Binary Trees figure: the tree, and its pointer table or array. Give it
  // `onpick` to make the nodes, cells and boxes clickable.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import Spots from '$lib/shared/Spots.svelte'
  import Table from '$lib/shared/Table.svelte'
  import WrittenText from '$lib/shared/WrittenText.svelte'
  import { INK, SHADE, r2 } from '$lib/shared/text'
  import { buildFigure } from './figure'
  import type { Settings } from './settings'

  let { settings, svg = $bindable(), onpick }: {
    settings: Settings
    svg?: SVGSVGElement
    onpick?: (key: string, box: DOMRect) => void
  } = $props()

  const fig = $derived(buildFigure(settings))
</script>

<FigureFrame bind:svg width={fig.width} height={fig.height} label={fig.label} interactive={!!onpick}>
  {#each fig.lines as l, i (i)}
    <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={INK} stroke-width={l.path ? 3.6 : 1.5} />
  {/each}
  <!-- A shaded node's heavier outline still shows when a photocopier loses the blue. -->
  {#each fig.nodes as n (n.key)}
    <ellipse cx={n.x} cy={n.y} rx={fig.rx} ry={fig.ry} fill={n.shaded ? SHADE : '#fff'} stroke={INK} stroke-width={n.shaded ? 2.6 : 1.5} />
    {#if !n.blank}<WrittenText of={n.text} x={n.x} y={n.y} size={fig.size} />{/if}
  {/each}
  {#if fig.table}
    <g transform="translate({fig.table.x} {fig.table.y})"><Table table={fig.table.layout} /></g>
  {/if}
  {#if fig.array}
    {@const a = fig.array}
    {#each a.boxes as b (b.key)}
      <rect x={b.x} y={a.y} width={a.w} height={r2(a.h)} fill="#fff" stroke={INK} stroke-width="1.5" />
      {#if b.text && !b.blank}<WrittenText of={b.text} x={b.x + a.w / 2} y={a.y + a.h / 2} size={fig.size} />{/if}
      <WrittenText of={String(b.index)} x={b.x + a.w / 2} y={a.y + a.h + 5 + a.small / 2} size={a.small} fill="#444" />
    {/each}
  {/if}
  {#if onpick}<Spots spots={fig.spots} {onpick} />{/if}
</FigureFrame>
