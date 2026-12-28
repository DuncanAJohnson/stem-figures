<script lang="ts">
  // The Karnaugh map's clickable squares, like Spots.svelte but with dragging:
  // a click picks a square, and a press-drag loops the squares it crosses. A
  // drag past an edge carries on from the opposite side. By keyboard, Enter
  // picks a square, Shift with the arrow keys stretches a loop from it and
  // Enter draws it (Shift+Enter loops the one square), and Escape gives up.
  import { loopBetween, loopKey, loopPath, type MapFigure } from './figure'
  import { LOOP_COLOR } from './settings'

  let { map, onpick, onloop }: { map: MapFigure; onpick: (key: string) => void; onloop: (key: string) => void } = $props()

  type Square = [number, number]
  let group = $state<SVGGElement>()
  let press: { from: Square; x: number; y: number; id: number } | null = null
  let from = $state<Square | null>(null)
  let to = $state<Square>([0, 0])
  /** a drag just ended, so the click that follows it isn't one */
  let dragged = false

  const loop = $derived(from && loopBetween(from, to, map.cols, map.rows))

  function finish() {
    if (loop) onloop(loopKey(loop))
    from = null
  }

  function down(e: PointerEvent, at?: Square) {
    dragged = false
    if (!at || e.button !== 0 || !e.isPrimary) return
    press = { from: at, x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  function move(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return
    const m = group?.getScreenCTM()
    if (!m) return
    // A small wobble during a click isn't a drag.
    if (!dragged && Math.hypot(e.clientX - press.x, e.clientY - press.y) < Math.max(6, map.cw * m.a * 0.25)) return
    dragged = true
    from = press.from
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    // One square past the edge is far enough to wrap; farther reaches round.
    const near = (v: number, n: number) => Math.max(-n, Math.min(2 * n - 1, Math.floor(v)))
    to = [near((p.x - map.x) / map.cw, map.cols), near((p.y - map.y) / map.ch, map.rows)]
  }
  function up(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return
    press = null
    if (dragged) finish()
  }
  function cancel() {
    press = null
    from = null
  }

  const STEP: Record<string, Square> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }
  function key(e: KeyboardEvent, id: string, at?: Square) {
    const step = STEP[e.key]
    if (at && step && e.shiftKey) {
      e.preventDefault()
      if (!from) { from = at; to = at }
      const reach = (v: number, start: number, n: number) => Math.max(start - n + 1, Math.min(start + n - 1, v))
      to = [reach(to[0] + step[0], at[0], map.cols), reach(to[1] + step[1], at[1], map.rows)]
    } else if (e.key === 'Escape' && from) {
      e.preventDefault()
      cancel()
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (at && e.shiftKey && !from) { from = at; to = at }
      if (from) finish()
      else onpick(id)
    }
  }
</script>

<svelte:window onpointermove={move} onpointerup={up} onpointercancel={cancel} />

<g data-no-export class="no-print" bind:this={group}>
  {#each map.spots as s (s.key)}
    <g
      role="button" tabindex="0" aria-label={s.name} aria-pressed={!!s.on} class="spot" class:square={!!s.at}
      onpointerdown={(e) => down(e, s.at)}
      onclick={() => { if (!dragged) onpick(s.key); dragged = false }}
      onkeydown={(e) => key(e, s.key, s.at)}
      onblur={() => { if (!press) from = null }}
    >
      <rect x={s.x} y={s.y} width={s.w} height={s.h} />
    </g>
  {/each}
  {#if loop}<path d={loopPath(loop, map)} fill="none" stroke={LOOP_COLOR} stroke-width="3" stroke-dasharray="7 5" class="making" />{/if}
</g>

<style>
  .spot { cursor: pointer; outline: none; user-select: none; -webkit-user-select: none; }
  /* A finger dragging across squares loops them instead of scrolling the page. */
  .square { touch-action: none; }
  .spot rect { fill: #2563eb; fill-opacity: 0; stroke: #2563eb; stroke-opacity: 0; stroke-width: 2.5; }
  .spot:hover rect { fill-opacity: 0.14; }
  .spot:focus-visible rect { stroke-opacity: 1; }
  .making { pointer-events: none; }
</style>
