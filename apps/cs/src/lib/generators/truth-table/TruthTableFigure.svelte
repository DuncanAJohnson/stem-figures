<script lang="ts">
  // The Truth Tables figure: the ruled table with any step arrows over it, or
  // the Karnaugh map with its loops. Give it `onpick` to make cells clickable,
  // and `onloop` to make groups on the map by dragging.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import Spots from '$lib/shared/Spots.svelte'
  import Table from '$lib/shared/Table.svelte'
  import WrittenText from '$lib/shared/WrittenText.svelte'
  import { INK } from '$lib/shared/text'
  import MapSpots from './MapSpots.svelte'
  import { buildFigure } from './figure'
  import { LOOP_COLOR, type Settings } from './settings'

  let { settings, svg = $bindable(), onpick, onloop, onunloop }: {
    settings: Settings
    svg?: SVGSVGElement
    onpick?: (key: string) => void
    onloop?: (key: string) => void
    onunloop?: (key: string) => void
  } = $props()

  const fig = $derived(buildFigure(settings))
</script>

<FigureFrame bind:svg width={fig.width} height={fig.height} label={fig.label} interactive={!!onpick}>
  {#if fig.kind === 'table'}
    {#each fig.arrows as a, i (i)}
      <!-- A white edge, so where two lines cross, one clearly passes over the other. -->
      <path d={a.d} fill="none" stroke="#fff" stroke-width="5" />
      <path d={a.d} fill="none" stroke={a.color} stroke-width="1.7" stroke-linecap="square" />
      <path d={a.head} fill={a.color} />
    {/each}
    <g transform="translate(0 {fig.top})"><Table table={fig.table} /></g>
    {#if onpick}<Spots spots={fig.spots} {onpick} />{/if}
  {:else}
    <path d={fig.slant} stroke={INK} stroke-width="1.4" />
    {#each fig.labels as l, i (i)}
      {#if !l.blank}<WrittenText of={l.text} x={l.x} y={l.y} size={fig.size} anchor={l.anchor} bold={l.bold} />{/if}
    {/each}
    <g transform="translate({fig.x} {fig.y})"><Table table={fig.table} /></g>
    {#each fig.loops as l (l.key)}
      <path d={l.d} fill="none" stroke={LOOP_COLOR} stroke-width="2.4" stroke-linecap="round" />
    {/each}
    {#if onpick && onloop && onunloop}
      <MapSpots map={fig} {onpick} {onloop} />
      <Spots spots={fig.loops.map((l) => ({ key: l.key, name: l.name, x: 0, y: 0, w: 0, h: 0, d: l.d, line: true }))} onpick={onunloop} />
    {/if}
  {/if}
</FigureFrame>
