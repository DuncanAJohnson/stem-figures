<script lang="ts">
  // A pair of similar figures, as a self-contained SVG that prints crisply and
  // exports cleanly to PNG/SVG (fonts and colors are inline, no page CSS).
  // Each figure, or the one figure of a layout like nested triangles, is a
  // piece drawn at its place, all with the same line weights and label sizes.
  // With `onmove`, labels can be dragged; the frame holds still while one is,
  // so the figure doesn't rescale under the pointer. A `frame` given is drawn
  // instead of the figure's own (held still by a page that drags labels itself).
  import FigureLabels from '$lib/shapes/FigureLabels.svelte'
  import { INK, type LineStyle, type Offset } from '$lib/shapes/parts.js'
  import { SERIF } from '$lib/shared/mathSvg.js'
  import type { Vec } from '$lib/shapes/vec.js'
  import { dimBars } from './compose.js'
  import type { SimilarLayout } from './layout.js'

  let {
    figure, svg = $bindable(), label, onmove = null, frame = null,
  }: {
    figure: SimilarLayout; svg?: SVGSVGElement; label: string; onmove?: ((part: string, offset: Offset) => void) | null
    frame?: SimilarLayout['frame'] | null
  } = $props()

  let frozen = $state<SimilarLayout['frame'] | null>(null)
  const f = $derived(frame ?? frozen ?? figure.frame)

  const DASH: Record<LineStyle, string | undefined> = { solid: undefined, dashed: '7 5', dotted: '0.01 5' }
  const WIDTH: Record<LineStyle, number> = { solid: 2.4, dashed: 1.8, dotted: 2.4 }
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

  {#each figure.pieces as { dx, dy, piece }}
    <g transform="translate({dx.toFixed(1)} {dy.toFixed(1)})">
      {#each piece.extensions as [p, q]}
        <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={INK} stroke-width="1.6" stroke-dasharray="6 5" />
      {/each}
      {#each piece.lines as l}
        <line
          x1={l.from[0].toFixed(1)} y1={l.from[1].toFixed(1)} x2={l.to[0].toFixed(1)} y2={l.to[1].toFixed(1)} stroke={INK} stroke-width={WIDTH[l.style]}
          stroke-dasharray={DASH[l.style]} stroke-linecap={l.style === 'dashed' ? 'butt' : 'round'}
        />
      {/each}

      <g fill="none" stroke={INK} stroke-width="1.6">
        {#each piece.squares as sq}<polyline points={pts(sq)} />{/each}
        {#each piece.arcs as d}<path {d} />{/each}
        {#each piece.ticks as [p, q]}<line x1={p[0].toFixed(1)} y1={p[1].toFixed(1)} x2={q[0].toFixed(1)} y2={q[1].toFixed(1)} stroke-width="1.8" />{/each}
        {#each piece.arrows as a}<polyline points={pts(a)} stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" />{/each}
        {#each piece.dims as dim}
          <line x1={dim[0][0].toFixed(1)} y1={dim[0][1].toFixed(1)} x2={dim[1][0].toFixed(1)} y2={dim[1][1].toFixed(1)} stroke-width="1.2" />
          {#each dimBars(dim) as [p, q]}<line x1={p[0].toFixed(1)} y1={p[1].toFixed(1)} x2={q[0].toFixed(1)} y2={q[1].toFixed(1)} stroke-width="1.2" />{/each}
        {/each}
      </g>

      {#each piece.polygons as poly}
        <polygon points={pts(poly)} fill="none" stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
      {/each}
      {#each piece.dots as [x, y]}<circle cx={x.toFixed(1)} cy={y.toFixed(1)} r="3.5" fill={INK} />{/each}

      <FigureLabels labels={piece.labels} ink={INK} {onmove} ondrag={(on) => (frozen = on ? figure.frame : null)} />
    </g>
  {/each}

  {#if figure.note}
    <g transform="translate({figure.note.x.toFixed(1)} {figure.note.y.toFixed(1)})">
      {#each figure.note.box.items as it}
        {#if it.kind === 'text'}
          <text x={it.x.toFixed(1)} y={it.y.toFixed(1)} font-family={SERIF} font-size={it.size} font-style="italic" fill={INK} xml:space="preserve">{it.text}</text>
        {/if}
      {/each}
    </g>
  {/if}
</svg>

<style>
  svg { display: block; width: 100%; height: auto; user-select: none; -webkit-user-select: none; }
</style>
