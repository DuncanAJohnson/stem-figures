<script lang="ts">
  // Draws the shapes buildMoonOrbit worked out, moved so Earth sits at the
  // figure's offset. Used inside the figure's frame and in the view buttons.
  import { INK, SANS } from '$lib/shared/geom'
  import type { MoonOrbitFigure } from './figure'

  let { fig }: { fig: MoonOrbitFigure } = $props()
</script>

<g transform="translate({fig.offset.x} {fig.offset.y})" font-family={SANS}>
  {#each fig.shapes as sh, i (i)}
    {#if sh.kind === 'circle'}
      <circle cx={sh.cx} cy={sh.cy} r={sh.r} fill={sh.fill} stroke={sh.stroke} stroke-width={sh.width} stroke-dasharray={sh.dash} />
    {:else if sh.kind === 'path'}
      <path d={sh.d} fill={sh.fill} stroke={sh.stroke} stroke-width={sh.width} stroke-dasharray={sh.dash} stroke-linecap="round" />
    {:else if sh.kind === 'blank'}
      <line x1={sh.x1} y1={sh.y} x2={sh.x2} y2={sh.y} stroke={INK} stroke-width="1.4" />
    {:else}
      {@const lh = sh.size + 2}
      <text x={sh.x} y={sh.y - ((sh.lines.length - 1) * lh) / 2 + sh.size * 0.35} font-size={sh.size} font-weight={sh.bold ? 700 : undefined} text-anchor={sh.anchor} fill="#111"
        >{#each sh.lines as line, k (k)}<tspan x={sh.x} dy={k ? lh : 0}>{line}</tspan>{/each}</text
      >
    {/if}
  {/each}
</g>
