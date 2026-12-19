<script lang="ts">
  // The Seasons figure: the shapes figure.ts lays out, inside the shared
  // frame with the chart title and answer key. Black and white throughout.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import { INK } from '$lib/shared/geom'
  import { answerLines, buildSeasons, describe, textWidth } from './figure'
  import type { SeasonsSettings } from './settings'

  let { settings, svg = $bindable() }: { settings: SeasonsSettings; svg?: SVGSVGElement } = $props()

  const fig = $derived(buildSeasons(settings))
  const answers = $derived(answerLines(settings))
  const title = $derived(settings.titleMode === 'text' ? settings.title.trim() : '')
  // Wide enough for the title and the answer key, with the drawing in the middle.
  const width = $derived(
    Math.max(fig.width, settings.answerKey ? Math.max(...answers.map((a) => textWidth(a, 18) * 0.95)) : 0, title ? textWidth(title, 22) : 0),
  )
  const dx = $derived((width - fig.width) / 2)
</script>

<FigureFrame bind:svg {width} height={fig.height} label={describe(settings)} {title} answerKey={settings.answerKey ? answers.join('\n') : ''}>
  <g transform="translate({dx} 0)">
    {#each fig.shapes as sh, i (i)}
      {#if sh.kind === 'path'}
        <path
          d={sh.d}
          fill={sh.fill ?? 'none'}
          fill-opacity={sh.opacity}
          stroke={sh.stroke}
          stroke-width={sh.stroke ? sh.width : undefined}
          stroke-dasharray={sh.dash}
          stroke-linejoin="round"
        />
      {:else if sh.kind === 'text'}
        <text x={sh.x} y={sh.y} text-anchor={sh.anchor} font-size={sh.size} font-weight={sh.bold ? 700 : undefined} fill="#111">{sh.text}</text>
      {:else}
        <line x1={sh.x1} y1={sh.y} x2={sh.x2} y2={sh.y} stroke={INK} stroke-width="1.4" />
      {/if}
    {/each}
  </g>
</FigureFrame>
