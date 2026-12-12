<script lang="ts">
  // The double number line itself, as a self-contained SVG that prints crisply
  // and exports cleanly to PNG/SVG (fonts and colors are inline, no page CSS).
  import type { Cap } from '$shared/graph/caps'
  import { buildDouble, type DoubleLayout } from './layout.js'
  import { ANSWER_INK, INK, MARK_INK, type Settings } from './settings.js'

  // id: prefixes the end caps' ids, which have to be unique on the page.
  let {
    settings, layout, svg = $bindable(), id = 'dnl',
  }: { settings: Settings; layout?: DoubleLayout; svg?: SVGSVGElement; id?: string } = $props()

  const g = $derived(layout ?? buildDouble(settings))
  const cap = (c: Cap) => (c === 'none' ? undefined : `url(#${id}-${c})`)
  const SANS = 'Arial, Helvetica, sans-serif'
  const half = (n: { num: string; den: string }) => Math.max(n.num.length, n.den.length) * g.fs * 0.32
</script>

<svg
  bind:this={svg}
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 {g.width} {g.height}"
  width={g.width}
  height={g.height}
  role="img"
  aria-labelledby="{id}-title {id}-desc"
>
  <title id="{id}-title">Double number line</title>
  <desc id="{id}-desc">{g.description}</desc>
  <defs>
    <!-- The lines' end caps, as on the Dot Plot; each line runs from its start (left) to its end (right). -->
    <marker id="{id}-triangle" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill={INK} />
    </marker>
    <marker id="{id}-line" viewBox="0 0 10 10" refX="8.6" refY="5" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
      <path d="M1.5,1 L8.6,5 L1.5,9" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
    </marker>
    <marker id="{id}-circle" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse">
      <circle cx="5" cy="5" r="5" fill={INK} />
    </marker>
  </defs>

  <rect width={g.width} height={g.height} fill="#fff" />

  {#each g.axes as a}
    <line x1={a.x1} y1={a.y} x2={a.x2} y2={a.y} stroke={INK} stroke-width="2.4" marker-start={cap(settings.startCap)} marker-end={cap(settings.endCap)} />
  {/each}
  <g stroke={INK} stroke-width="2">
    {#each g.ticks as t}<line x1={t.x} y1={t.y1} x2={t.x} y2={t.y2} />{/each}
  </g>

  <!-- The marked pairs. -->
  <g stroke={MARK_INK} stroke-width="2.2" fill="none">
    {#each g.marks as m}
      {#if m.ring}
        <rect x={m.ring.x} y={m.ring.y} width={m.ring.w} height={m.ring.h} rx={m.ring.r} />
      {/if}
      {#each m.dashes as d}<line x1={d.x} y1={d.y1} x2={d.x} y2={d.y2} stroke-dasharray="6 5" />{/each}
    {/each}
  </g>

  <g fill="#fff" stroke={INK} stroke-width="1.6">
    {#each g.boxes as b}<rect x={b.x} y={b.y} width={b.w} height={b.h} rx="2" />{/each}
  </g>

  <g font-family={SANS} font-size={g.fs} font-weight="bold" text-anchor="middle">
    {#each g.numbers as n}
      {@const ink = n.answer ? ANSWER_INK : INK}
      {#if n.den !== undefined}
        <text x={n.x} y={n.numY} fill={ink}>{n.num}</text>
        <line x1={n.x - half(n) - 1} y1={n.barY} x2={n.x + half(n) + 1} y2={n.barY} stroke={ink} stroke-width="1.5" />
        <text x={n.x} y={n.denY} fill={ink}>{n.den}</text>
        {#if n.sign}<text x={n.x - half(n) - 3} y={n.barY + g.fs * 0.35} text-anchor="end" fill={ink}>{n.sign}</text>{/if}
      {:else}
        <text x={n.x} y={n.y} fill={ink}>{n.text}</text>
      {/if}
    {/each}
  </g>

  <!-- Each line's label on its left: its name, on more rows if it's long, and its unit under it. -->
  <g font-family={SANS} fill={INK} text-anchor="end">
    {#each g.labels as l}
      {#each l.rows as r}<text x={l.x} y={r.y} font-size={g.fs} font-weight="bold">{r.text}</text>{/each}
      {#if l.unit}<text x={l.x} y={l.unitY} font-size={g.unitFs}>{l.unit}</text>{/if}
    {/each}
  </g>
</svg>

<style>
  svg { display: block; width: 100%; height: auto; }
</style>
