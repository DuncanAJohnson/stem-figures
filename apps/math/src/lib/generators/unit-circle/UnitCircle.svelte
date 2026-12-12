<script lang="ts">
  // A unit circle figure, as a self-contained SVG that prints crisply and
  // exports cleanly to PNG/SVG (fonts and colors are inline, no page CSS).
  // Only the figure: what the teacher can click on it is drawn over it by
  // PickLayer.svelte, so it never reaches an export.
  import FigureLabels from '$lib/shapes/FigureLabels.svelte'
  import { INK } from '$lib/shapes/parts.js'
  import { DOT, type Drawing, type Vec } from './layout.js'

  let { figure, svg = $bindable() }: { figure: Drawing; svg?: SVGSVGElement } = $props()

  const f = $derived(figure.frame)
  const pts = (list: Vec[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
</script>

{#snippet segment([a, b]: [Vec, Vec], width: number, dash?: string)}
  <line
    x1={a[0].toFixed(1)} y1={a[1].toFixed(1)} x2={b[0].toFixed(1)} y2={b[1].toFixed(1)}
    stroke={INK} stroke-width={width} stroke-dasharray={dash} stroke-linecap="round"
  />
{/snippet}

<svg
  bind:this={svg}
  xmlns="http://www.w3.org/2000/svg"
  viewBox="{f.x} {f.y} {f.w} {f.h}"
  width={f.w}
  height={f.h}
  role="img"
  aria-label={figure.alt}
>
  <rect x={f.x} y={f.y} width={f.w} height={f.h} fill="#fff" />

  {#each figure.shades as sh}<path d={sh.d} fill={sh.fill} />{/each}

  {#each figure.spokes as g}{@render segment(g, 1.1)}{/each}
  {#each figure.axes as g}{@render segment(g, 1.6)}{/each}
  {#each figure.ticks as g}{@render segment(g, 1.4)}{/each}
  {#each figure.heads as h}<polygon points={pts(h)} fill={INK} stroke={INK} stroke-width="1" stroke-linejoin="round" />{/each}
  {#if figure.circle}<path d={figure.circle} fill="none" stroke={INK} stroke-width="2.2" />{/if}
  {#each figure.dashed as g}{@render segment(g, 1.5, '6 5')}{/each}
  {#each figure.strong as g}{@render segment(g, 2.6)}{/each}

  <g fill="none" stroke={INK} stroke-width="1.6">
    {#each figure.arcs as d}<path {d} />{/each}
    {#each figure.squares as sq}<polyline points={pts(sq)} />{/each}
  </g>
  {#if figure.turn}
    <polyline points={pts(figure.turn.points)} fill="none" stroke={INK} stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" />
    <polygon points={pts(figure.turn.head)} fill={INK} stroke={INK} stroke-width="1" stroke-linejoin="round" />
  {/if}
  {#each figure.dots as [x, y]}<circle cx={x.toFixed(1)} cy={y.toFixed(1)} r={DOT} fill={INK} />{/each}

  <FigureLabels labels={figure.labels} ink={INK} />
</svg>

<style>
  svg { display: block; width: 100%; height: auto; user-select: none; -webkit-user-select: none; }
</style>
