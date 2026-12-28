<script lang="ts">
  // The Flowcharts figure: lines first, then the boxes over their ends, then
  // the words. Give it `onpick` to make boxes and arrow labels clickable.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import Spots from '$lib/shared/Spots.svelte'
  import { INK } from '$lib/shared/text'
  import { buildFigure } from './figure'
  import type { Settings } from './settings'

  let { settings, svg = $bindable(), onpick }: {
    settings: Settings
    svg?: SVGSVGElement
    onpick?: (key: string) => void
  } = $props()

  const fig = $derived(buildFigure(settings))
</script>

<FigureFrame bind:svg width={fig.width} height={fig.height} label={fig.label} interactive={!!onpick && fig.spots.length > 0}>
  {#if fig.frame}<path d={fig.frame} fill="none" stroke={INK} stroke-width="1.4" />{/if}
  {#each fig.lines as l, i (i)}
    <path d={l.d} fill="none" stroke={INK} stroke-width="1.6" stroke-linejoin="round" />
    {#if l.tip}<path d={l.tip} fill={INK} />{/if}
  {/each}
  {#each fig.boxes as b (b.key)}
    <path d={b.d} fill="#fff" stroke={INK} stroke-width="1.6" stroke-linejoin="round" />
  {/each}
  {#each fig.texts as t, i (i)}
    <text x={t.x} y={t.y} text-anchor={t.anchor} font-size={fig.size} fill={INK}>{t.text}</text>
  {/each}
  {#if onpick && fig.spots.length}<Spots spots={fig.spots} {onpick} />{/if}
</FigureFrame>
