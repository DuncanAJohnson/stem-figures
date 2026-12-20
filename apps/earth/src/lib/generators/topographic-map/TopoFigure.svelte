<script lang="ts">
  // The Topographic Map figure: the framed contour map (lines, labels in their
  // gaps, hachures, stream, hilltops, lettered points, line A–B or spot
  // elevations), the scale bars, north arrow and interval note under it, and
  // the profile grid below that. Black ink on white throughout.
  // Given `onpick`, a click on the map calls it with the spot in map pixels
  // (how the teacher places points); `pending` marks line A–B's first end
  // while the teacher is choosing the second.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import { INK, type Point } from '$lib/shared/geom'
  import { answerLines, buildTopo, describe, MAP_H, MAP_W, type TopoFigure } from './figure'
  import type { TopoSettings } from './settings'

  interface Props {
    settings: TopoSettings
    /** the figure already built from `settings`, to save building it twice */
    built?: TopoFigure
    svg?: SVGSVGElement
    onpick?: (at: Point) => void
    pending?: Point | null
  }
  let { settings, built, svg = $bindable(), onpick, pending = null }: Props = $props()

  const fig = $derived(built ?? buildTopo(settings))

  function pick(e: MouseEvent) {
    const target = e.currentTarget as SVGGraphicsElement
    const m = target.getScreenCTM()
    if (!m || !onpick) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    onpick({ x: p.x, y: p.y })
  }
  const answers = $derived(settings.answerKey ? answerLines(settings, fig) : [])
</script>

{#snippet halo(x: number, y: number, text: string, size: number, bold = false, anchor = 'middle')}
  <text {x} y={y + size * 0.36} text-anchor={anchor} font-size={size} font-weight={bold ? 700 : 400} fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round">{text}</text>
  <text {x} y={y + size * 0.36} text-anchor={anchor} font-size={size} font-weight={bold ? 700 : 400} fill={INK}>{text}</text>
{/snippet}

<FigureFrame
  bind:svg
  width={fig.width}
  height={fig.height}
  label={describe(settings)}
  title={settings.titleMode === 'text' ? settings.title : ''}
  answerKey={answers.join('\n')}
>
  <rect width={MAP_W} height={MAP_H} fill="#fff" />
  <g fill="none" stroke={INK} stroke-linejoin="round" stroke-linecap="round">
    {#each fig.contours as c, i (i)}
      <path d={c.d} stroke-width={c.index ? 2.3 : 1.1} />
    {/each}
    {#if fig.hachures}<path d={fig.hachures} stroke-width="1.1" />{/if}
    {#if fig.stream}
      <path d={fig.stream.d} stroke-width="1.9" stroke-dasharray="8 3" />
      {#if fig.stream.arrow}
        <path d={fig.stream.arrow.shaft} stroke-width="1.8" />
        <path d={fig.stream.arrow.head} fill={INK} stroke="none" />
      {/if}
    {/if}
    {#if fig.line}
      <line x1={fig.line.a.x} y1={fig.line.a.y} x2={fig.line.b.x} y2={fig.line.b.y} stroke-width="1.6" />
    {/if}
  </g>

  {#each fig.labels as l, i (i)}
    <g transform="translate({l.at.x} {l.at.y}) rotate({l.angle})">
      {#if l.text === null}
        <rect x={-l.width / 2} y="-8" width={l.width} height="16" fill="#fff" stroke={INK} stroke-width="1" />
      {:else}
        <text y="3.9" text-anchor="middle" font-size="11" font-weight="700" fill={INK}>{l.text}</text>
      {/if}
    </g>
  {/each}

  {#each fig.peaks as p, i (i)}
    <path d="M{p.at.x - 5.5} {p.at.y - 5.5}L{p.at.x + 5.5} {p.at.y + 5.5}M{p.at.x + 5.5} {p.at.y - 5.5}L{p.at.x - 5.5} {p.at.y + 5.5}" stroke={INK} stroke-width="2.4" />
    {#if p.elevation}{@render halo(p.elevation.at.x, p.elevation.at.y, p.elevation.text, 12)}{/if}
  {/each}

  {#each fig.spots as sp, i (i)}
    <circle cx={sp.anchor.x} cy={sp.anchor.y} r="2" fill={INK} />
    <text x={sp.at.x} y={sp.at.y + 4} text-anchor="middle" font-size="11" fill={INK}>{sp.text}</text>
  {/each}

  {#each fig.points as p (p.text)}
    <circle cx={p.anchor.x} cy={p.anchor.y} r="3.6" fill={INK} stroke="#fff" stroke-width="1" />
    {@render halo(p.at.x, p.at.y, p.text, 15, true)}
  {/each}

  {#if fig.line}
    {#each fig.line.labels as l (l.text)}
      <circle cx={l.anchor.x} cy={l.anchor.y} r="3" fill={INK} />
      {@render halo(l.at.x, l.at.y, l.text, 15, true)}
    {/each}
  {/if}

  <rect width={MAP_W} height={MAP_H} fill="none" stroke={INK} stroke-width="1.8" />

  {#if pending}
    <circle cx={pending.x} cy={pending.y} r="5" fill="none" stroke={INK} stroke-width="1.6" stroke-dasharray="3 2" />
  {/if}
  {#if onpick}
    <!-- The click target for placing points: clear, over the whole map. -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <rect class="pick" width={MAP_W} height={MAP_H} fill="transparent" onclick={pick} />
  {/if}

  {#each fig.scales as sc (sc.unit)}
    <g transform="translate(0 {sc.y})">
      {#each sc.segments as seg, i (i)}
        <rect x={seg.from} y="0" width={seg.to - seg.from} height="6" fill={seg.filled ? INK : '#fff'} stroke={INK} stroke-width="1" />
      {/each}
      {#each sc.ticks as t, i (i)}
        <text x={t.px} y="19" text-anchor="middle" font-size="11" fill={INK}>{t.label}</text>
      {/each}
      <text x={sc.ticks.at(-1)!.px + 10} y="7" font-size="11" fill={INK}>{sc.unit}</text>
    </g>
  {/each}

  {#if fig.north}
    {@const n = fig.north}
    <line x1={n.from.x} y1={n.from.y} x2={n.to.x} y2={n.to.y + 6} stroke={INK} stroke-width="1.8" />
    <path d="M{n.to.x} {n.to.y}L{n.to.x - 6} {n.to.y + 11}L{n.to.x + 6} {n.to.y + 11}Z" fill={INK} />
    <text x={n.n.x} y={n.n.y} text-anchor="middle" font-size="13" font-weight="700" fill={INK}>N</text>
  {/if}

  {#if fig.intervalNote}
    <text x={fig.intervalNote.at.x} y={fig.intervalNote.at.y} text-anchor="end" font-size="12.5" fill={INK}>{fig.intervalNote.text}</text>
  {/if}

  {#if fig.profile}
    {@const p = fig.profile}
    {#each p.rows as r, i (i)}
      <line x1={p.x} y1={r.y} x2={p.x + p.width} y2={r.y} stroke={INK} stroke-width="0.6" />
      {#if r.label !== null}
        <text x={p.x - 5} y={r.y + 3.8} text-anchor="end" font-size="11" fill={INK}>{r.label}</text>
      {/if}
    {/each}
    <rect x={p.x} y={p.y} width={p.width} height={p.height} fill="none" stroke={INK} stroke-width="1.3" />
    <text transform="translate({p.x - 46} {p.y + p.height / 2}) rotate(-90)" text-anchor="middle" font-size="12" fill={INK}>{p.axisTitle}</text>
    <text x={p.x} y={p.y + p.height + 18} text-anchor="middle" font-size="15" font-weight="700" fill={INK}>A</text>
    <text x={p.x + p.width} y={p.y + p.height + 18} text-anchor="middle" font-size="15" font-weight="700" fill={INK}>B</text>
    {#if p.curve}
      <path d={p.curve} fill="none" stroke={INK} stroke-width="2" stroke-linejoin="round" />
      {#each p.dots as d, i (i)}<circle cx={d.x} cy={d.y} r="2.6" fill={INK} />{/each}
    {/if}
  {/if}
</FigureFrame>

<style>
  .pick { cursor: crosshair; }
</style>
