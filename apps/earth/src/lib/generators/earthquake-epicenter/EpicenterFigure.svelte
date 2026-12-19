<script lang="ts">
  // The Earthquake Epicenter figure: the map (grid, circles clipped to the
  // frame, station triangles and names, the star or lettered points, scale
  // bar) or the data table, inside the shared frame with the chart title and
  // answer key. Black and white throughout, for a copier.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import { INK } from '$lib/shared/geom'
  import { RADIUS_SIZE, STATION_SIZE, TABLE_SIZE, answerLines, buildEpicenter, describe, starPath, trianglePath, type PlacedText } from './figure'
  import type { EpicenterSettings } from './settings'

  let { settings, svg = $bindable(), bare = false }: { settings: EpicenterSettings; svg?: SVGSVGElement; bare?: boolean } = $props()

  const fig = $derived(buildEpicenter(settings))
  const answers = $derived(answerLines(settings))
  const title = $derived(!bare && settings.titleMode === 'text' ? settings.title : '')
  const key = $derived(!bare && settings.answerKey ? answers.join('\n') : '')
  // Wide enough for the title and the answer key, with the drawing centered.
  const width = $derived(
    Math.max(fig.width, title ? title.length * 22 * 0.55 : 0, ...(key ? answers.map((a) => a.length * 18 * 0.52) : [0])),
  )
  const dx = $derived((width - fig.width) / 2)
  const uid = $props.id()
  const clipId = `epi-clip-${uid}`
</script>

{#snippet halo(t: PlacedText, size: number, weight = 400)}
  <rect x={t.box.left} y={t.box.top} width={t.box.right - t.box.left} height={t.box.bottom - t.box.top} fill="#fff" />
  <text x={t.at.x} y={t.at.y + size * 0.36} text-anchor="middle" font-size={size} font-weight={weight} fill={INK}>{t.text}</text>
{/snippet}

<FigureFrame bind:svg {width} height={fig.height} label={describe(settings)} {title} answerKey={key}>
  <g transform="translate({dx} 0)">
    {#if fig.kind === 'map'}
      {@const f = fig.frame}
      <defs>
        <clipPath id={clipId}><rect x={f.left} y={f.top} width={f.width} height={f.height} /></clipPath>
      </defs>
      {#if fig.grid}
        {#each fig.grid.xs as x (x)}<line x1={x} y1={f.top} x2={x} y2={f.top + f.height} stroke="#b5b5b5" stroke-width="0.7" />{/each}
        {#each fig.grid.ys as y (y)}<line x1={f.left} y1={y} x2={f.left + f.width} y2={y} stroke="#b5b5b5" stroke-width="0.7" />{/each}
      {/if}
      <g clip-path="url(#{clipId})">
        {#each fig.circles as c, i (i)}
          <circle cx={c.c.x} cy={c.c.y} r={c.r} fill="none" stroke={INK} stroke-width="1.6" stroke-dasharray={c.dash || undefined} />
        {/each}
      </g>
      <rect x={f.left} y={f.top} width={f.width} height={f.height} fill="none" stroke={INK} stroke-width="1.5" />
      {#each fig.radiusLabels as t, i (i)}{@render halo(t, RADIUS_SIZE)}{/each}
      {#each fig.candidates as c (c.letter)}
        <circle cx={c.at.x} cy={c.at.y} r="3.6" fill={INK} />
        <text x={c.label.at.x} y={c.label.at.y + 15 * 0.36} text-anchor="middle" font-size="15" font-weight="700" fill={INK}>{c.letter}</text>
      {/each}
      {#if fig.star}
        <path d={starPath(fig.star)} fill={INK} stroke="#fff" stroke-width="0.8" />
      {/if}
      {#if fig.epicenterLabel}{@render halo(fig.epicenterLabel, STATION_SIZE, 700)}{/if}
      {#each fig.stations as st (st.name + st.at.x)}
        <path d={trianglePath(st.at)} fill={INK} stroke="#fff" stroke-width="0.8" />
        {@render halo(st.label, STATION_SIZE)}
      {/each}
      <g transform="translate(0 {fig.scale.y})">
        {#each fig.scale.segments as seg, i (i)}
          <rect x={seg.from} y="0" width={seg.to - seg.from} height="6" fill={seg.filled ? INK : '#fff'} stroke={INK} stroke-width="1" />
        {/each}
        {#each fig.scale.ticks as t, i (i)}
          <text x={t.px} y="20" text-anchor="middle" font-size="11.5" fill={INK}>{t.label}</text>
        {/each}
        <text x={fig.scale.px + 22} y="20" font-size="11.5" fill={INK}>km</text>
      </g>
    {:else}
      {@const rows = fig.columns[0].cells.length}
      {@const tableH = fig.headH + fig.rowH * rows}
      {#each fig.columns as col, ci (ci)}
        {@const x = fig.columns.slice(0, ci).reduce((sum, c) => sum + c.width, 0)}
        <rect x={x} y="0" width={col.width} height={fig.headH} fill="#ececec" />
        <text x={x + col.width / 2} y={col.head[1] ? 20 : 29} text-anchor="middle" font-size="13" font-weight="700" fill={INK}>{col.head[0]}</text>
        {#if col.head[1]}<text x={x + col.width / 2} y="37" text-anchor="middle" font-size="12" fill={INK}>{col.head[1]}</text>{/if}
        {#each col.cells as cell, ri (ri)}
          {#if cell !== null}
            <text x={x + col.width / 2} y={fig.headH + fig.rowH * ri + fig.rowH / 2 + TABLE_SIZE * 0.36} text-anchor="middle" font-size={TABLE_SIZE} fill={INK}>{cell}</text>
          {/if}
        {/each}
        {#if ci > 0}<line x1={x} y1="0" x2={x} y2={tableH} stroke={INK} stroke-width="1" />{/if}
      {/each}
      {#each Array.from({ length: rows }, (_, i) => i) as ri (ri)}
        <line x1="0" y1={fig.headH + fig.rowH * ri} x2={fig.width} y2={fig.headH + fig.rowH * ri} stroke={INK} stroke-width={ri === 0 ? 1.5 : 1} />
      {/each}
      <rect x="0" y="0" width={fig.width} height={tableH} fill="none" stroke={INK} stroke-width="1.5" />
      {#if fig.origin}
        <text x="0" y={tableH + 26} font-size={TABLE_SIZE} fill={INK}>Earthquake origin time: {fig.origin.text ?? '________________'}</text>
      {/if}
    {/if}
  </g>
</FigureFrame>
