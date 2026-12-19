<script lang="ts">
  // The Orbit and Eccentricity figure: the orbit at its true printed size, any
  // equal-area wedges under it, the major axis, the Sun and the foci, the d
  // and L arrows, planet positions, the labels and the 1 cm check bar, in the
  // chart title and answer key frame. Black and white throughout.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import { INK } from '$lib/shared/geom'
  import { answerLines, buildOrbit, describe, frameWidth, type Label } from './figure'
  import type { OrbitSettings } from './settings'

  let { settings, svg = $bindable() }: { settings: OrbitSettings; svg?: SVGSVGElement } = $props()

  const fig = $derived(buildOrbit(settings))
  const answers = $derived(answerLines(settings))
  /** Wide enough for the title and the answer key, with the drawing in the middle. */
  const width = $derived(frameWidth(settings, fig))
  const dx = $derived((width - fig.width) / 2)
</script>

{#snippet label(l: Label)}
  {#if l.blank}
    <line x1={l.at.x - l.blank / 2} y1={l.at.y + l.size * 0.45} x2={l.at.x + l.blank / 2} y2={l.at.y + l.size * 0.45} stroke={INK} stroke-width="1.3" />
  {:else}
    {#if l.backed}
      <rect x={l.at.x - l.text.length * l.size * 0.28 - 3} y={l.at.y - l.size * 0.6} width={l.text.length * l.size * 0.56 + 6} height={l.size * 1.2} fill="#fff" />
    {/if}
    <text
      x={l.at.x}
      y={l.at.y + l.size * 0.35}
      text-anchor="middle"
      font-size={l.size}
      font-weight={l.bold ? 700 : undefined}
      font-style={l.italic ? 'italic' : undefined}
      fill="#111">{l.text}</text
    >
  {/if}
{/snippet}

<FigureFrame
  bind:svg
  {width}
  height={fig.height}
  label={describe(settings)}
  title={settings.titleMode === 'text' ? settings.title : ''}
  answerKey={settings.answerKey ? answers.join('\n') : ''}
>
  <g transform="translate({dx + fig.shift.x} {fig.shift.y})">
    {#each fig.wedges as w, i (i)}
      <path d={w} fill="#d4d4d4" stroke={INK} stroke-width="1" stroke-linejoin="round" />
    {/each}
    {#if fig.axis}
      <path d={fig.axis} stroke={INK} stroke-width="1.1" stroke-dasharray="6 4" />
    {/if}
    <path d={fig.orbit} fill="none" stroke={INK} stroke-width="2" />

    {#if fig.extensions}
      <path d={fig.extensions} stroke={INK} stroke-width="0.8" stroke-dasharray="2 2" />
    {/if}
    {#each fig.shafts as d, i (i)}<path {d} stroke={INK} stroke-width="1.2" />{/each}
    {#each fig.heads as d, i (i)}<path {d} fill={INK} />{/each}

    {#each fig.foci as f, i (i)}
      {#if fig.sun && i === 0}
        <!-- the Sun's focus: a small dot at its middle to measure from -->
        {#if fig.sun.rays}<path d={fig.sun.rays} stroke={INK} stroke-width="1.5" stroke-linecap="round" />{/if}
        <circle cx={f.x} cy={f.y} r={fig.sun.r} fill="#fff" stroke={INK} stroke-width="1.6" />
        <circle cx={f.x} cy={f.y} r="1.3" fill={INK} />
      {:else if fig.focusMark === 'dot'}
        <circle cx={f.x} cy={f.y} r="2.6" fill={INK} />
      {:else if fig.focusMark === 'x'}
        <path d="M{f.x - 3.5} {f.y - 3.5}L{f.x + 3.5} {f.y + 3.5}M{f.x - 3.5} {f.y + 3.5}L{f.x + 3.5} {f.y - 3.5}" stroke={INK} stroke-width="1.3" />
      {:else}
        <path d="M{f.x - 4.5} {f.y}H{f.x + 4.5}M{f.x} {f.y - 4.5}V{f.y + 4.5}" stroke={INK} stroke-width="1.3" />
      {/if}
    {/each}

    {#each fig.planets as p, i (i)}
      <circle cx={p.x} cy={p.y} r="5" fill={INK} />
    {/each}

    {#each fig.labels as l, i (i)}{@render label(l)}{/each}

    {#if fig.checkBar}
      {@const b = fig.checkBar}
      <path d="M{b.from.x} {b.from.y - 5}V{b.from.y + 5}M{b.from.x} {b.from.y}H{b.to.x}M{b.to.x} {b.to.y - 5}V{b.to.y + 5}" stroke={INK} stroke-width="1.5" />
      {@render label(b.label)}
    {/if}
  </g>
</FigureFrame>
