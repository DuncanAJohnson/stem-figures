<script lang="ts">
  // The circuit: wires first, then the gates over them, so a wire ends exactly
  // on a gate's edge. With onpick, a click on a gate or a wire's value reports
  // its key.
  import Spots, { type Spot } from '$lib/shared/Spots.svelte'
  import { HEAD_FILL, INK, r2, textWidth } from '$lib/shared/text'
  import FigureFrame from '$shared/FigureFrame.svelte'
  import { buildFigure, labelWidth, type Label } from './figure'
  import type { Settings } from './settings'

  let { settings, svg = $bindable(), onpick }: { settings: Settings; svg?: SVGSVGElement; onpick?: (key: string) => void } = $props()

  const fig = $derived(buildFigure(settings))
  const spots = $derived<Spot[]>([
    ...fig.gates.map((g) => ({ key: g.key, name: `${g.name}, hidden behind a question mark`, ...g.box, on: g.hidden })),
    ...fig.values.map((v) => ({ key: v.key, name: `${v.name}, left blank`, x: v.x, y: v.y, w: v.w, h: v.h, on: v.blank })),
  ])
</script>

{#snippet word(l: Label, bold = true)}
  {@const width = labelWidth(l, l.size)}
  {@const x = l.anchor === 'start' ? l.x : l.anchor === 'end' ? l.x - width : l.x - width / 2}
  <text x={r2(x)} y={r2(l.y + l.size * 0.358)} font-size={r2(l.size)} font-weight={bold ? 700 : undefined} fill={INK}>{l.text}</text>
  {#if l.sub}
    <text x={r2(x + textWidth(l.text, l.size, bold))} y={r2(l.y + l.size * 0.56)} font-size={r2(l.size * 0.72)} font-weight={bold ? 700 : undefined} fill={INK}>{l.sub}</text>
  {/if}
{/snippet}

<FigureFrame width={fig.width} height={fig.height} label={fig.label} bind:svg interactive={!!onpick && spots.length > 0}>
  {#if fig.none}
    <text data-no-export x={fig.width / 2} y={fig.height / 2 + 5} text-anchor="middle" font-size="15" fill="#6b7280">Type an expression to draw its circuit</text>
  {/if}
  {#if fig.frame}
    <rect x={fig.frame.x} y={fig.frame.y} width={fig.frame.w} height={fig.frame.h} fill="none" stroke={INK} stroke-width="1.5" />
  {/if}
  {#each fig.segments as s, i (i)}
    <path d="M{s.x1},{s.y1}L{s.x2},{s.y2}" fill="none" stroke={INK} stroke-width="1.5" stroke-linecap="square" />
  {/each}
  {#each fig.dots as d, i (i)}
    <circle cx={d.x} cy={d.y} r="3.4" fill={INK} />
  {/each}
  {#each fig.gates as g (g.key)}
    {#each g.shapes as d (d)}
      <path {d} fill="#fff" stroke={INK} stroke-width="1.7" stroke-linejoin="round" stroke-dasharray={g.hidden ? '5 4' : undefined} />
    {/each}
    {#each g.lines as d (d)}
      <path {d} fill="none" stroke={INK} stroke-width="1.7" stroke-linecap="round" />
    {/each}
    {#if g.bubble}<circle cx={g.bubble.x} cy={g.bubble.y} r={g.bubble.r} fill="#fff" stroke={INK} stroke-width="1.7" />{/if}
    {#each g.labels as l, i (i)}{@render word(l)}{/each}
  {/each}
  {#each fig.values as v (v.key)}
    <rect x={v.x} y={v.y} width={v.w} height={v.h} rx="3" fill={v.blank ? '#fff' : HEAD_FILL} stroke={INK} stroke-width="1.3" />
    {#if v.text}{@render word({ text: v.text, sub: '', x: v.x + v.w / 2, y: v.y + v.h / 2, size: v.size, anchor: 'middle' }, false)}{/if}
  {/each}
  {#each fig.labels as l, i (i)}{@render word(l)}{/each}
  {#if onpick && spots.length}<Spots {spots} {onpick} />{/if}
</FigureFrame>
