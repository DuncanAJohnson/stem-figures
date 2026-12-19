<script lang="ts">
  // The Seismogram figure: each station's name and trace, the arrows over
  // its arrivals and the S − P bracket under it, then one time axis with a
  // big tick every minute and small ticks between, all in black ink.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import { INK } from '$lib/shared/geom'
  import { answerLines, blankLine, buildSeismogram, describe, type Label } from './figure'
  import type { SeismogramSettings } from './settings'

  let { settings, svg = $bindable() }: { settings: SeismogramSettings; svg?: SVGSVGElement } = $props()

  const fig = $derived(buildSeismogram(settings))
  const answers = $derived(answerLines(settings))
  const wordsWidth = (text: string, size: number) => text.length * size * 0.56
  // Wide enough for the title and answer key, with the drawing in the middle.
  const width = $derived(
    Math.max(
      fig.width,
      settings.answerKey ? Math.max(...answers.map((a) => wordsWidth(a, 18))) : 0,
      settings.titleMode === 'text' ? wordsWidth(settings.title, 22) : 0,
    ),
  )
  const dx = $derived((width - fig.width) / 2)
</script>

{#snippet words(l: Label)}
  {#if l.blank}
    {@const b = blankLine(l)}
    {#if l.text}
      <text x={b.textX} y={l.at.y} text-anchor="middle" font-size={l.size} fill={INK}>{l.text}</text>
    {/if}
    <line x1={b.x1} y1={l.at.y + 1} x2={b.x2} y2={l.at.y + 1} stroke={INK} stroke-width="1.3" />
  {:else}
    <text x={l.at.x} y={l.at.y} text-anchor={l.anchor} font-size={l.size} font-weight={l.bold ? 700 : undefined} fill={INK}>{l.text}</text>
  {/if}
{/snippet}

<FigureFrame
  bind:svg
  {width}
  height={fig.height}
  label={describe(settings)}
  title={settings.titleMode === 'text' ? settings.title : ''}
  answerKey={settings.answerKey ? answers.join('\n') : ''}
>
  <g transform="translate({dx} 0)">
    {#each fig.grid as g, i (i)}
      <line x1={g.x} y1={g.y1} x2={g.x} y2={g.y2} stroke="#b5b5b5" stroke-width="0.8" stroke-dasharray="3 3" />
    {/each}
    {#each fig.rows as row, i (i)}
      {#if row.name}{@render words(row.name)}{/if}
      <path d={row.d} fill="none" stroke={INK} stroke-width="1.1" stroke-linejoin="round" />
      {#each row.arrows as a, k (k)}
        <line x1={a.from.x} y1={a.from.y} x2={a.to.x} y2={a.to.y - 8} stroke={INK} stroke-width="1.3" />
        <polygon points="{a.to.x},{a.to.y} {a.to.x - 4},{a.to.y - 9} {a.to.x + 4},{a.to.y - 9}" fill={INK} />
      {/each}
      {#if row.bracket}<path d={row.bracket} fill="none" stroke={INK} stroke-width="1.3" />{/if}
      {#each row.labels as l, k (k)}{@render words(l)}{/each}
    {/each}
    <line x1={fig.axis.x1} y1={fig.axis.y} x2={fig.axis.x2} y2={fig.axis.y} stroke={INK} stroke-width="1.3" />
    {#each fig.ticks as t, i (i)}
      <line x1={t.x} y1={fig.axis.y} x2={t.x} y2={fig.axis.y + (t.long ? 9 : 5)} stroke={INK} stroke-width={t.long ? 1.3 : 1} />
    {/each}
    {#each fig.tickLabels as l, i (i)}{@render words(l)}{/each}
    {@render words(fig.title)}
  </g>
</FigureFrame>
