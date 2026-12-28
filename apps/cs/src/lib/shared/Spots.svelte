<script lang="ts" module>
  export interface Spot {
    key: string
    /** what a screen reader calls it: "Row 2, X: 1" */
    name: string
    x: number
    y: number
    w: number
    h: number
    /** already blanked or shaded */
    on?: boolean
    /** an SVG path to click instead of the box (a wire, a diamond); `line` for one with no inside */
    d?: string
    line?: boolean
  }
</script>

<script lang="ts">
  // The parts of a figure a teacher can click, drawn invisibly over it, last
  // inside the figure's own SVG. They light up blue under the mouse or
  // keyboard focus, and are left out of copies, downloads and printing.
  // onpick gets the spot's key and where it is on the screen, for ClickMenu.
  let { spots, onpick }: { spots: Spot[]; onpick: (key: string, box: DOMRect) => void } = $props()

  function pick(e: Event, key: string) {
    const el = (e.currentTarget as Element).querySelector('.shape')!
    onpick(key, el.getBoundingClientRect())
  }
</script>

<g data-no-export class="no-print spots">
  {#each spots as s (s.key)}
    <g
      role="button" tabindex="0" aria-label={s.name} aria-pressed={s.on === undefined ? undefined : s.on} class="spot"
      onclick={(e) => pick(e, s.key)}
      onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e, s.key) } }}
    >
      {#if s.d}
        <path class="shape" class:line={s.line} d={s.d} />
      {:else}
        <rect class="shape" x={s.x} y={s.y} width={s.w} height={s.h} />
      {/if}
    </g>
  {/each}
</g>

<style>
  .spot { cursor: pointer; outline: none; }
  .shape { fill: #2563eb; fill-opacity: 0; stroke: #2563eb; stroke-opacity: 0; stroke-width: 2.5; }
  .shape.line { fill: none; stroke-width: 12; stroke-linecap: round; pointer-events: stroke; }
  .spot:hover .shape { fill-opacity: 0.14; }
  .spot:hover .shape.line { stroke-opacity: 0.25; }
  .spot:focus-visible .shape { stroke-opacity: 1; }
  .spot:focus-visible .shape.line { stroke-opacity: 0.4; }
</style>
