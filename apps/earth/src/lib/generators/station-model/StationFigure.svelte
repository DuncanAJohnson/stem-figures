<script lang="ts">
  // The Station Model figure: each model (sky cover, wind barb, values and
  // weather symbol) scaled into place, the leader lines and their labels for
  // the labeled diagram, and the choice letters or times under a row. All in
  // black and white.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import { INK } from '$lib/shared/geom'
  import { SIZE } from './model'
  import { UNDER_SIZE, answerLines, buildFigure, describe } from './figure'
  import type { StationSettings } from './settings'
  import { weatherSymbol } from './symbols'

  let { settings, svg = $bindable() }: { settings: StationSettings; svg?: SVGSVGElement } = $props()

  const fig = $derived(buildFigure(settings))
  const answers = $derived(answerLines(settings))
  const title = $derived(settings.titleMode === 'text' ? settings.title : '')
  // Wide enough for the chart title and the answer key, with the drawing centered.
  const width = $derived(
    Math.max(fig.width, settings.answerKey ? Math.max(...answers.map((a) => a.length * 18 * 0.52 + 16)) : 0, title ? title.length * 22 * 0.56 + 16 : 0),
  )
  const dx = $derived((width - fig.width) / 2)
</script>

<FigureFrame bind:svg {width} height={fig.height} label={describe(settings)} {title} answerKey={settings.answerKey ? answers.join('\n') : ''}>
  <g transform="translate({dx} 0)">
    {#each fig.models as p, i (i)}
      {@const m = p.model}
      <g transform="translate({p.x} {p.y}) scale({p.k})">
        <circle r="11" fill="#fff" stroke={INK} stroke-width="1.4" />
        {#if m.cover}
          {#if m.cover.kind === 'wedge'}
            <path d={m.cover.d} fill={INK} />
          {:else if m.cover.kind === 'full'}
            <circle r="11" fill={INK} />
          {:else if m.cover.kind === 'fullWithGap'}
            <circle r="11" fill={INK} />
            <path d={m.cover.d} stroke="#fff" stroke-width="2.6" />
          {:else if m.cover.kind === 'bar'}
            <path d={m.cover.d} stroke={INK} stroke-width="2.2" />
          {:else if m.cover.kind === 'x'}
            <path d={m.cover.d} stroke={INK} stroke-width="1.6" />
          {/if}
        {/if}
        {#if m.barb?.calm}
          <circle r={m.barb.ring.r} fill="none" stroke={INK} stroke-width="1.2" />
        {:else if m.barb}
          {@const [a, b] = m.barb.staff}
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK} stroke-width="1.7" stroke-linecap="round" />
          {#each m.barb.lines as [u, v], j (j)}
            <line x1={u.x} y1={u.y} x2={v.x} y2={v.y} stroke={INK} stroke-width="1.7" stroke-linecap="round" />
          {/each}
          {#each m.barb.triangles as t, j (j)}
            <path d="M{t.map((q) => `${q.x} ${q.y}`).join('L')}Z" fill={INK} stroke={INK} stroke-width="0.8" stroke-linejoin="round" />
          {/each}
        {/if}
        {#each m.values as v (v.id)}
          {@const g = v.glyph}
          {#if g.kind === 'text'}
            <text x={g.x} y={g.y} font-size={SIZE} text-anchor={g.anchor} fill={INK}>{g.text}</text>
          {:else if g.kind === 'blank'}
            <line x1={g.x1} y1={g.y} x2={g.x2} y2={g.y} stroke={INK} stroke-width="1.1" />
          {:else}
            {@const sym = weatherSymbol(g.wx)}
            <g transform="translate({g.x} {g.y})">
              {#each sym.strokes as d, j (j)}<path {d} fill="none" stroke={INK} stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />{/each}
              {#each sym.fills as d, j (j)}<path {d} fill={INK} />{/each}
              {#each sym.dots as c, j (j)}<circle cx={c.x} cy={c.y} r={c.r} fill={INK} />{/each}
            </g>
          {/if}
        {/each}
      </g>
    {/each}

    {#each fig.leaders as l, i (i)}
      <line x1={l.from.x} y1={l.from.y} x2={l.to.x} y2={l.to.y} stroke={INK} stroke-width="0.9" />
      {#if l.label.kind === 'text'}
        <text x={l.label.x} y={l.label.y} font-size="15" text-anchor={l.label.anchor} font-weight={l.label.bold ? 700 : 400} fill={INK}>{l.label.text}</text>
      {:else}
        <line x1={l.label.x1} y1={l.label.y} x2={l.label.x2} y2={l.label.y} stroke={INK} stroke-width="1.1" />
      {/if}
    {/each}

    {#each fig.unders as u, i (i)}
      {#if u.text === null}
        <line x1={u.x - 24} y1={u.y} x2={u.x + 24} y2={u.y} stroke={INK} stroke-width="1.1" />
      {:else if u.text}
        <text x={u.x} y={u.y} font-size={UNDER_SIZE} font-weight="700" text-anchor="middle" fill={INK}>{u.text}</text>
      {/if}
    {/each}
  </g>
</FigureFrame>
