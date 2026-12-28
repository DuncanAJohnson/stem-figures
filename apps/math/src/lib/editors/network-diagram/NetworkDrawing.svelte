<script lang="ts">
  // A network as SVG pieces, for the editor's page, its export and its
  // directory card: edges, arrowheads, vertex dots or circles, then names and weights.
  // Colors and fonts are inline so it exports cleanly.
  import { INK } from '$lib/shapes/parts.js'
  import type { Vec } from '$lib/shapes/vec.js'
  import Boxed from './Boxed.svelte'
  import { CIRCLE_W, DASH, DOT_R, DOUBLE_GAP, LINE_W, type Drawn } from './figure'

  let { drawn }: { drawn: Drawn } = $props()

  const pts = (list: Vec[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
</script>

<g pointer-events="none">
  {#each drawn.edges as e (e.id)}
    <path
      d={e.d} fill="none" stroke={INK} stroke-width={e.width} stroke-dasharray={e.dashed ? DASH : undefined} stroke-linecap={e.dashed ? 'butt' : 'round'}
    />
  {/each}
  {#each drawn.heads as h}<polygon points={pts(h)} fill={INK} stroke={INK} stroke-width="1" stroke-linejoin="round" />{/each}
  {#if drawn.circles}
    {@const { r, double, starts } = drawn.circles}
    {#each starts as s (s.id)}<path d={s.d} fill="none" stroke={INK} stroke-width={LINE_W} stroke-linecap="round" />{/each}
    {#each drawn.dots as d (d.id)}
      {@const [x, y] = d.at.map((v) => v.toFixed(1))}
      <circle cx={x} cy={y} r={r - CIRCLE_W / 2} fill="#fff" stroke={INK} stroke-width={CIRCLE_W} />
      {#if double.has(d.id)}<circle cx={x} cy={y} r={r - DOUBLE_GAP} fill="none" stroke={INK} stroke-width={CIRCLE_W} />{/if}
    {/each}
  {:else}
    {#each drawn.dots as d (d.id)}<circle cx={d.at[0].toFixed(1)} cy={d.at[1].toFixed(1)} r={DOT_R} fill={INK} />{/each}
  {/if}
  {#each drawn.labels as l (l.key)}
    <Boxed box={l.box} x={l.x} y={l.y} />
  {/each}
</g>
