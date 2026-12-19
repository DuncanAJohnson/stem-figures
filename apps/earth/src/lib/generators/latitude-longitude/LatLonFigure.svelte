<script lang="ts">
  // The Latitude and Longitude figure: the globe, polar map, flat map or
  // Polaris diagram from ./figure.ts, in black and white, inside the shared
  // frame with the chart title and answer key.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import { INK } from '$lib/shared/geom'
  import { answerLines, buildLatLon, describe } from './figure'
  import type { LatLonSettings } from './settings'

  let { settings, svg = $bindable(), framed = true }: { settings: LatLonSettings; svg?: SVGSVGElement; framed?: boolean } = $props()

  const uid = $props.id()
  const fig = $derived(buildLatLon(settings))
  const answers = $derived(answerLines(settings))
  const titleText = $derived(settings.titleMode === 'text' ? settings.title.trim() : '')
  const keyText = $derived(settings.answerKey ? answers.join('\n') : '')
  // Wide enough for the title and the answer key.
  const width = $derived(
    Math.max(fig.width, titleText.length * 22 * 0.56, ...(keyText ? answers.map((a) => a.length * 18 * 0.53) : [0])),
  )
  const landFill = $derived(fig.landStyle === 'filled' ? '#d4d4d4' : '#fff')
  const landInk = $derived(fig.landStyle === 'filled' ? '#555' : '#333')
</script>

{#snippet drawing()}
  <g transform="translate({(width - fig.width) / 2 + fig.dx} {fig.dy})">
    {#if fig.base.kind === 'circle'}
      <circle cx={fig.base.cx} cy={fig.base.cy} r={fig.base.r} fill="#fff" />
    {:else}
      <rect x={fig.base.x} y={fig.base.y} width={fig.base.w} height={fig.base.h} fill="#fff" />
    {/if}
    {#if fig.clip}
      <clipPath id="{uid}-clip"><circle cx={fig.clip.cx} cy={fig.clip.cy} r={fig.clip.r} /></clipPath>
    {/if}
    <!-- Land and lines stay inside the globe's or polar map's rim. -->
    <g clip-path={fig.clip ? `url(#${uid}-clip)` : undefined} stroke-linejoin="round">
      {#each fig.land as d, i (i)}<path {d} fill={landFill} />{/each}
      {#each fig.seas as d, i (i)}<path {d} fill="#fff" />{/each}
      {#each fig.coasts as d, i (i)}<path {d} fill="none" stroke={landInk} stroke-width="1" />{/each}
      {#each fig.back as l, i (i)}
        <path d={l.d} fill="none" stroke="#9ca3af" stroke-width={l.width} stroke-dasharray={l.dash} />
      {/each}
      {#each fig.lines as l, i (i)}
        <path d={l.d} fill="none" stroke={INK} stroke-width={l.width} stroke-dasharray={l.dash} />
      {/each}
    </g>
    {#each fig.rim as l, i (i)}
      <path d={l.d} fill="none" stroke={INK} stroke-width={l.width} />
    {/each}
    {#each fig.leaders as l, i (i)}
      <path d={l.d} fill="none" stroke={INK} stroke-width={l.width} />
    {/each}
    {#each fig.heads as d, i (i)}<path {d} fill={INK} />{/each}
    {#each fig.stars as d, i (i)}<path {d} fill={INK} />{/each}
    {#each fig.dots as p, i (i)}<circle cx={p.x} cy={p.y} r="4.5" fill={INK} stroke="#fff" stroke-width="1" />{/each}
    {#each fig.labels as l, i (i)}
      <text
        x={l.x}
        y={l.y + l.size * 0.35}
        text-anchor="middle"
        font-size={l.size}
        font-weight={l.bold ? 700 : undefined}
        font-style={l.italic ? 'italic' : undefined}
        fill={INK}
        stroke={l.halo ? '#fff' : undefined}
        stroke-width={l.halo ? 3.5 : undefined}
        stroke-linejoin={l.halo ? 'round' : undefined}
        paint-order={l.halo ? 'stroke' : undefined}
        transform={l.rotate ? `rotate(${l.rotate} ${l.x} ${l.y})` : undefined}>{l.text}</text
      >
    {/each}
    {#each fig.blanks as b, i (i)}
      <line x1={b.x1} y1={b.y} x2={b.x2} y2={b.y} stroke={INK} stroke-width="1.5" />
    {/each}
  </g>
{/snippet}

{#if framed}
  <FigureFrame bind:svg {width} height={fig.height} label={describe(settings)} title={titleText} answerKey={keyText}>
    {@render drawing()}
  </FigureFrame>
{:else}
  <svg viewBox="0 0 {fig.width} {fig.height}" role="img" aria-label={describe(settings)} font-family="Arial, Helvetica, sans-serif">
    {@render drawing()}
  </svg>
{/if}
