<script lang="ts">
  // A box of unit cubes, as a self-contained SVG that prints crisply and
  // exports cleanly to PNG/SVG (fonts and colors are inline, no page CSS).
  // Drawn as the Prism Generator draws a box: hidden edges dashed underneath,
  // then the cubes back to front, each face solid, then the box's own edges.
  import FigureLabels from '$lib/shapes/FigureLabels.svelte'
  import type { CubesLayout, Vec } from './layout.js'
  import { INK } from './settings.js'

  let { figure, svg = $bindable(), label = 'Unit cubes' }: { figure: CubesLayout; svg?: SVGSVGElement; label?: string } = $props()

  const f = $derived(figure.frame)
  const pts = (list: Vec[]) => list.map(([x, y]) => `${x},${y}`).join(' ')
  const DASH = '6 5'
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

  <g fill="none" stroke={INK} stroke-width="1.6" stroke-dasharray={DASH}>
    {#each figure.edges.filter((e) => e.hidden) as e}<line x1={e.a[0]} y1={e.a[1]} x2={e.b[0]} y2={e.b[1]} />{/each}
  </g>
  <g stroke={INK} stroke-width="1.3" stroke-linejoin="round">
    {#each figure.faces as face}<polygon points={pts(face.pts)} fill={face.fill} />{/each}
  </g>
  <g fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    {#each figure.edges.filter((e) => !e.hidden) as e}<line x1={e.a[0]} y1={e.a[1]} x2={e.b[0]} y2={e.b[1]} />{/each}
  </g>
  <g stroke={INK} stroke-width="1.5">
    {#each figure.blanks as b}<line x1={b.x1} y1={b.y} x2={b.x2} y2={b.y} />{/each}
  </g>

  <FigureLabels labels={figure.labels} ink={INK} />
</svg>

<style>
  svg { display: block; width: 100%; height: auto; user-select: none; -webkit-user-select: none; }
</style>
