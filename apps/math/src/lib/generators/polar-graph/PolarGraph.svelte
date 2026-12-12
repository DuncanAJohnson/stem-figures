<script lang="ts">
  // The polar graph itself: rings, spokes and angles, what the teacher graphed
  // on it, and the graph of r against θ beside it when asked for. One
  // self-contained SVG (fonts and colors inline), so it prints and exports
  // cleanly, drawn the way the coordinate grid draws its lines, points and labels.
  import { INK, SANS, SERIF } from '$shared/graph/grid'
  import { buildPolar } from './layout.js'
  import type { Settings } from './settings.js'

  let { settings, svg = $bindable() }: { settings: Settings; svg?: SVGSVGElement } = $props()

  const g = $derived(buildPolar(settings))
  const p = $derived(g.polar)
  const r = $derived(g.rGraph)
</script>

{#snippet line(l: (typeof g.lines)[number])}
  <path d={l.d} fill="none" stroke={l.color} stroke-width={l.width} stroke-dasharray={l.dash} stroke-linecap={l.cap} stroke-linejoin="round" />
  {#each l.heads as d}<path {d} fill={l.color} />{/each}
{/snippet}

<svg
  bind:this={svg}
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 {g.width} {g.height}"
  width={g.width}
  height={g.height}
  role="img"
  aria-label={settings.title.trim() || 'Polar graph'}
>
  <rect width={g.width} height={g.height} fill="#fff" />

  {#if g.title}
    <text x={g.title.x} y={g.title.y} text-anchor="middle" font-family={SANS} font-size={g.fs * 1.6} font-weight="bold" fill={INK}>{g.title.text}</text>
  {:else if g.titleBlank}
    <line x1={g.titleBlank.x1} y1={g.titleBlank.y} x2={g.titleBlank.x2} y2={g.titleBlank.y} stroke={INK} stroke-width="1.5" />
  {/if}

  {#if r}
    <!-- The graph of r against θ: a coordinate grid laid out by $shared/graph. -->
    <g transform="translate({r.origin.x} {r.origin.y})">
      {#if p.gridlines}
        <g stroke={p.line.color} stroke-width={p.line.width} stroke-linecap="square">
          {#each r.vLines as x}<line x1={x} y1={r.grid.y} x2={x} y2={r.grid.y + r.grid.h} />{/each}
          {#each r.hLines as y}<line x1={r.grid.x} y1={y} x2={r.grid.x + r.grid.w} y2={y} />{/each}
        </g>
      {:else}
        <g stroke={INK} stroke-width="1.5">
          {#each r.vLines as x}<line x1={x} y1={r.xAxis.y - 5} x2={x} y2={r.xAxis.y + 5} />{/each}
          {#each r.hLines as y}<line x1={r.yAxis.x - 5} y1={y} x2={r.yAxis.x + 5} y2={y} />{/each}
        </g>
      {/if}
      <g stroke={INK} stroke-width="2.4">
        <line x1={r.xAxis.x1} y1={r.xAxis.y} x2={r.xAxis.x2 - 8} y2={r.xAxis.y} />
        <line x1={r.yAxis.x} y1={r.yAxis.y1 + (r.heads.length > 2 ? -8 : 0)} x2={r.yAxis.x} y2={r.yAxis.y2 + 8} />
      </g>
      {#each r.heads as d}<path {d} fill={INK} />{/each}
      {#each r.lines as l}{@render line(l)}{/each}
      <g font-family={SANS} font-size={r.fs} font-weight="bold" fill={INK} stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">
        {#each r.numbers as n}<text x={n.x} y={n.y} text-anchor={n.anchor}>{n.text}</text>{/each}
      </g>
      {#each r.labels as l}
        <text x={l.x} y={l.y} text-anchor={l.anchor} font-family={SERIF} font-style="italic" font-weight="bold" font-size={r.fs * 1.4} fill={INK}>{l.text}</text>
      {/each}
    </g>
  {/if}

  <g transform="translate({p.origin.x} {p.origin.y})">
    {#if p.gridlines}
      <g fill="none" stroke={p.line.color} stroke-width={p.line.width}>
        {#each p.rings as d}<path {d} />{/each}
        <path d={p.spokes} />
      </g>
    {:else}
      <path d={p.ticks} fill="none" stroke={INK} stroke-width="1.5" />
    {/if}
    <path d={p.axes} fill="none" stroke={INK} stroke-width={p.line.axisWidth} stroke-linecap="square" />

    <!-- A point's r and θ, under everything graphed. -->
    <g fill="none" stroke-width="1.6">
      {#each g.guides as l}<path d={l.d} stroke={l.color} stroke-dasharray={l.dashed ? '5 4' : undefined} />{/each}
    </g>
    {#each g.guideHeads as h}<path d={h.d} fill={h.color} />{/each}

    {#each g.lines as l}{@render line(l)}{/each}
    {#each g.dots as d}
      {#if d.cross}
        <path d="M{d.x - 5.5},{d.y - 5.5} L{d.x + 5.5},{d.y + 5.5} M{d.x - 5.5},{d.y + 5.5} L{d.x + 5.5},{d.y - 5.5}" stroke={d.color} stroke-width="2.4" stroke-linecap="round" />
      {:else}
        <circle cx={d.x} cy={d.y} r="4.5" fill={d.color} />
      {/if}
    {/each}

    <g font-family={SANS} font-size={g.fs} font-weight="bold" fill={INK} stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">
      {#each p.ringNumbers as n}<text x={n.x} y={n.y} text-anchor={n.anchor}>{n.text}</text>{/each}
      {#each p.angleLabels as n}<text x={n.x} y={n.y} text-anchor={n.anchor}>{n.text}</text>{/each}
    </g>

    <!-- Letters: point labels and r, θ, x and y in italic serif, like the axis labels; coordinates upright. -->
    <g font-size={g.fs * 1.2} font-weight="bold" stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">
      {#each g.guideMarks as m}
        <text x={m.x} y={m.y} text-anchor={m.anchor} fill={m.color} font-family={SERIF} font-style="italic">{m.text}</text>
      {/each}
      {#each g.pointNames as n}
        <text x={n.x} y={n.y} fill={n.color}
          ><tspan font-family={SERIF} font-style="italic">{n.name}</tspan
          >{#if n.coords}<tspan font-family={SANS} font-size={g.fs}>{n.coords}</tspan>{/if}</text
        >
      {/each}
    </g>
  </g>
</svg>

<style>
  svg { display: block; width: 100%; height: auto; }
</style>
