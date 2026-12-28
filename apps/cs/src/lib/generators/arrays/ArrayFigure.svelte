<script lang="ts">
  // The Arrays, Stacks and Queues figure: boxes with index numbers, row labels
  // and pointers. Give it `onpick` to make the boxes clickable.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import Spots from '$lib/shared/Spots.svelte'
  import WrittenText from '$lib/shared/WrittenText.svelte'
  import { INK, SHADE } from '$lib/shared/text'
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
  {#each fig.boxes.filter((b) => !b.shaded) as b (b.key)}
    <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#fff" stroke={INK} stroke-width="1.5" />
  {/each}
  <!-- Shaded boxes go on top with a heavier outline, which still shows when a photocopier loses the blue. -->
  {#each fig.boxes.filter((b) => b.shaded) as b (b.key)}
    <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={SHADE} stroke={INK} stroke-width="2.8" />
  {/each}
  {#each fig.boxes as b (b.key)}
    {#if b.value && !b.blank}<WrittenText of={b.value} x={b.x + b.w / 2} y={b.y + b.h / 2} size={fig.size} />{/if}
  {/each}
  {#each fig.arrows as a, i (i)}
    <path d={a.d} fill="none" stroke={INK} stroke-width="1.6" />
    <path d={a.head} fill={INK} />
  {/each}
  {#each fig.labels as l, i (i)}
    <WrittenText of={l.text} x={l.x} y={l.y} size={l.size} anchor={l.anchor} fill={l.soft ? '#444' : INK} />
  {/each}
  {#if onpick}<Spots spots={fig.spots} {onpick} />{/if}
</FigureFrame>
