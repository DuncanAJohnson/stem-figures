<script lang="ts">
  // The tape diagram itself, as a self-contained SVG that prints crisply and
  // exports cleanly to PNG/SVG (fonts and colors are inline, no page CSS).
  // With `onpart` and `onbrace`, clicking a part or a brace (a box, or a
  // curly brace with its label) reports it and where it is on the screen, to
  // open its popup; Enter or Space does the same from the keyboard.
  import FigureLabels from '$lib/shapes/FigureLabels.svelte'
  import FillPatterns from '$lib/stats/FillPatterns.svelte'
  import { isPattern, paint, type Fill } from '$lib/stats/fills'
  import { buildTapes, OUTLINE } from './layout.js'
  import type { Settings, Shade } from './settings.js'

  let {
    settings, svg = $bindable(), id = 'tape', onpart, onbrace,
  }: {
    settings: Settings; svg?: SVGSVGElement; id?: string
    onpart?: (tape: number, part: number, at: DOMRect) => void
    onbrace?: (brace: number, at: DOMRect) => void
  } = $props()

  const g = $derived(buildTapes(settings))
  const INK = '#111827'
  // Light tints, so labels stay easy to read on them.
  const TINTS: Record<string, string> = { none: '#fff', gray: '#d1d5db', blue: '#bfdbfe', yellow: '#fde68a' }
  const fillOf = (shade: Shade) => (isPattern(shade as Fill) ? paint(shade as Fill, id) : TINTS[shade])
  const where = (e: Event) => (e.currentTarget as Element).getBoundingClientRect()
  const keyed = (e: KeyboardEvent, go: () => void) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    go()
  }
  const patterns = $derived([...new Set([...g.parts, ...g.boxes].map((p) => p.shade as Fill).filter(isPattern))])
</script>

<svg
  bind:this={svg}
  xmlns="http://www.w3.org/2000/svg"
  viewBox="{g.frame.x} {g.frame.y} {g.frame.w} {g.frame.h}"
  width={g.frame.w}
  height={g.frame.h}
  role="img"
  aria-labelledby="{id}-title {id}-desc"
>
  <title id="{id}-title">Tape diagram</title>
  <desc id="{id}-desc">{g.description}</desc>
  {#if patterns.length}<defs><FillPatterns {id} fills={patterns} /></defs>{/if}
  <rect x={g.frame.x} y={g.frame.y} width={g.frame.w} height={g.frame.h} fill="#fff" />

  <g stroke="none">
    {#each g.parts as p}
      {#if onpart}
        <rect
          x={p.x} y={p.y} width={p.w} height={p.h} fill={fillOf(p.shade)} class="pick" role="button" tabindex="0" aria-label="Part {p.part + 1} of tape {p.tape + 1}"
          onclick={(e) => onpart(p.tape, p.part, where(e))} onkeydown={(e) => keyed(e, () => onpart(p.tape, p.part, where(e)))}
        />
      {:else if p.shade !== 'none'}
        <rect x={p.x} y={p.y} width={p.w} height={p.h} fill={fillOf(p.shade)} />
      {/if}
    {/each}
    {#each g.boxes as b}
      {#if onbrace}
        <rect
          x={b.x} y={b.y} width={b.w} height={b.h} fill={fillOf(b.shade)} class="pick" role="button" tabindex="0" aria-label="Box {b.brace + 1}"
          onclick={(e) => onbrace(b.brace, where(e))} onkeydown={(e) => keyed(e, () => onbrace(b.brace, where(e)))}
        />
      {:else if b.shade !== 'none'}
        <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={fillOf(b.shade)} />
      {/if}
    {/each}
    {#if onbrace}
      {#each g.hits as h}
        <rect
          x={h.x} y={h.y} width={h.w} height={h.h} fill="#fff" fill-opacity="0" class="pick" role="button" tabindex="0" aria-label="Brace {h.brace + 1}"
          onclick={(e) => onbrace(h.brace, where(e))} onkeydown={(e) => keyed(e, () => onbrace(h.brace, where(e)))}
        />
      {/each}
    {/if}
  </g>
  <g stroke={INK} fill="none" stroke-linecap="butt" pointer-events="none">
    {#each g.lines as l}
      <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke-width={l.width} />
    {/each}
    {#each g.boxes as r}<rect x={r.x} y={r.y} width={r.w} height={r.h} stroke-width={OUTLINE} stroke-linejoin="miter" />{/each}
    {#each g.outlines as r}<rect x={r.x} y={r.y} width={r.w} height={r.h} stroke-width={OUTLINE} stroke-linejoin="miter" />{/each}
  </g>
  <g stroke={INK} fill="none" stroke-linecap="round" pointer-events="none">
    {#each g.braces as d}<path {d} stroke-width="1.6" stroke-linejoin="round" />{/each}
    {#each g.blanks as b}<line x1={b.x1.toFixed(1)} y1={b.y.toFixed(1)} x2={b.x2.toFixed(1)} y2={b.y.toFixed(1)} stroke-width="1.5" />{/each}
  </g>
  <g pointer-events="none"><FigureLabels labels={g.labels} ink={INK} /></g>
</svg>

<style>
  svg { display: block; width: 100%; height: auto; }
  .pick { cursor: pointer; outline: none; }
  .pick:hover, .pick:focus-visible { stroke: #2563eb; stroke-width: 3; stroke-opacity: 0.6; }
</style>
