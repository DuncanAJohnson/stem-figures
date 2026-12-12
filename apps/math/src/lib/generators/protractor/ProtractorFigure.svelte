<script lang="ts">
  // The Protractor figure for a set of settings: a 180° protractor, light
  // gray like Length Reading's ruler, with the rays, arcs, points and labels
  // drawn over it in black, inside the frame that carries the chart title
  // and answer key.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import FigureLabels from '$lib/shapes/FigureLabels.svelte'
  import { INK } from '$lib/shapes/parts.js'
  import { DOT, NUMBER_FS, buildProtractor, type Vec } from './layout'
  import { answerLine, figureLabel, type ProtractorSettings } from './settings'

  let { settings, svg = $bindable() }: { settings: ProtractorSettings; svg?: SVGSVGElement } = $props()

  const f = $derived(buildProtractor(settings))
  const pts = (list: Vec[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
</script>

<FigureFrame
  bind:svg
  width={f.frame.w}
  height={f.frame.h}
  label={figureLabel(settings)}
  title={settings.titleMode === 'text' ? settings.title : ''}
  answerKey={settings.answerKey ? answerLine(settings) : ''}
>
  <g transform="translate({-f.frame.x} {-f.frame.y})">
    <path d={f.body} fill="#f4f4f4" stroke="#111" stroke-width="2" stroke-linejoin="round" />
    <path d={f.innerArc} fill="none" stroke="#111" stroke-width="1" />
    <g stroke="#111" stroke-linecap="butt">
      <line x1={f.baseline[0][0]} y1={f.baseline[0][1]} x2={f.baseline[1][0]} y2={f.baseline[1][1]} stroke-width="1.2" />
      <line x1={f.centerMark[0][0]} y1={f.centerMark[0][1]} x2={f.centerMark[1][0]} y2={f.centerMark[1][1]} stroke-width="1.2" />
      {#each f.ticks as t, i (i)}
        <line x1={t.from[0].toFixed(1)} y1={t.from[1].toFixed(1)} x2={t.to[0].toFixed(1)} y2={t.to[1].toFixed(1)} stroke-width={t.major ? 1.4 : 0.9} />
      {/each}
    </g>
    {#each f.numbers as n, i (i)}
      <text
        transform="translate({n.at[0].toFixed(1)} {n.at[1].toFixed(1)}) rotate({n.rotate})"
        y={NUMBER_FS * 0.35} text-anchor="middle" font-size={NUMBER_FS} fill="#111"
      >{n.text}</text>
    {/each}

    <g fill="none" stroke={INK} stroke-width="1.6">
      {#each f.arcs as d, i (i)}<path {d} />{/each}
    </g>
    <g stroke={INK} stroke-width="2.2" stroke-linecap="round">
      {#each f.rays as r, i (i)}
        <line x1={r.from[0].toFixed(1)} y1={r.from[1].toFixed(1)} x2={r.to[0].toFixed(1)} y2={r.to[1].toFixed(1)} />
      {/each}
    </g>
    {#each f.heads as h, i (i)}<polygon points={pts(h)} fill={INK} stroke={INK} stroke-width="1" stroke-linejoin="round" />{/each}
    {#each f.openHeads as h, i (i)}
      <polyline points={pts(h)} fill="none" stroke={INK} stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" />
    {/each}
    {#each f.dots as [x, y], i (i)}<circle cx={x.toFixed(1)} cy={y.toFixed(1)} r={DOT} fill={INK} />{/each}
    <FigureLabels labels={f.labels} ink={INK} />
  </g>
</FigureFrame>
