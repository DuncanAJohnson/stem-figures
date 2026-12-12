<script lang="ts">
  // A congruent pair itself, as a self-contained SVG that prints crisply and
  // exports cleanly to PNG/SVG (fonts and colors are inline, no page CSS),
  // drawn with the same lines and marks as ShapeFigure. With `onmove`, its
  // labels can be dragged; the frame holds still while one is, so the figure
  // doesn't rescale under the pointer. On the page they're dragged from
  // handles over it instead (see Generator.svelte), which hold it still with `frame`.
  import FigureLabels from '$lib/shapes/FigureLabels.svelte'
  import { INK, type Offset } from '$lib/shapes/parts.js'
  import type { Vec } from '$lib/shapes/vec.js'
  import { SERIF } from '$lib/shared/mathSvg.js'
  import type { PairLayout } from './layout.js'

  let {
    figure, svg = $bindable(), label, onmove = null, frame = null,
  }: {
    figure: PairLayout; svg?: SVGSVGElement; label: string; onmove?: ((part: string, offset: Offset) => void) | null
    /** A frame to draw in instead of the figure's own, held while a label is dragged. */
    frame?: PairLayout['frame'] | null
  } = $props()

  let frozen = $state<PairLayout['frame'] | null>(null)
  const f = $derived(frame ?? frozen ?? figure.frame)
  const pts = (list: Vec[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
</script>

<svg
  bind:this={svg}
  xmlns="http://www.w3.org/2000/svg"
  viewBox="{f.x} {f.y} {f.w} {f.h}"
  width={f.w}
  height={f.h}
  role="img"
  aria-label={label}
>
  <rect x={f.x} y={f.y} width={f.w} height={f.h} fill="#fff" />

  <g fill="none" stroke={INK} stroke-width="1.6">
    {#each figure.squares as sq}<polyline points={pts(sq)} />{/each}
    {#each figure.arcs as d}<path {d} />{/each}
    {#each figure.ticks as [p, q]}<line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke-width="1.8" />{/each}
    {#each figure.arrows as a}<polyline points={pts(a)} stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" />{/each}
  </g>

  {#each figure.triangles as t}
    <polygon points={pts(t)} fill="none" stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
  {/each}

  <FigureLabels labels={figure.labels} ink={INK} {onmove} ondrag={(on) => (frozen = on ? figure.frame : null)} />

  {#if figure.note}
    <text x={figure.note.x} y={figure.note.y} font-family={SERIF} font-size={figure.note.size} font-style="italic" text-anchor="end" fill={INK}>{figure.note.text}</text>
  {/if}
</svg>

<style>
  svg { display: block; width: 100%; height: auto; user-select: none; -webkit-user-select: none; }
</style>
