<script lang="ts">
  // A network as SVG pieces, for the editor's page, its export and its
  // directory card: edges, arrowheads, vertex dots, then names and weights.
  // Colors and fonts are inline so it exports cleanly.
  import { INK } from '$lib/shapes/parts.js'
  import { SERIF } from '$lib/shared/mathSvg.js'
  import type { Vec } from '$lib/shapes/vec.js'
  import { DASH, DOT_R, type Drawn } from './figure'

  let { drawn }: { drawn: Drawn } = $props()

  const pts = (list: Vec[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
</script>

<g pointer-events="none">
  {#each drawn.edges as e (e.id)}
    <line
      x1={e.from[0].toFixed(1)} y1={e.from[1].toFixed(1)} x2={e.to[0].toFixed(1)} y2={e.to[1].toFixed(1)}
      stroke={INK} stroke-width={e.width} stroke-dasharray={e.dashed ? DASH : undefined} stroke-linecap={e.dashed ? 'butt' : 'round'}
    />
  {/each}
  {#each drawn.heads as h}<polygon points={pts(h)} fill={INK} stroke={INK} stroke-width="1" stroke-linejoin="round" />{/each}
  {#each drawn.dots as d (d.id)}<circle cx={d.at[0].toFixed(1)} cy={d.at[1].toFixed(1)} r={DOT_R} fill={INK} />{/each}
  {#each drawn.labels as l (l.key)}
    <g transform="translate({l.x.toFixed(1)} {l.y.toFixed(1)})">
      {#each l.box.items as it}
        {#if it.kind === 'text'}
          <text
            x={it.x.toFixed(1)} y={it.y.toFixed(1)} font-family={SERIF} font-size={it.size.toFixed(1)} font-style={it.italic ? 'italic' : undefined} fill={INK}
            xml:space="preserve"
          >{it.text}</text>
        {:else if it.kind === 'line'}
          <line x1={it.x1.toFixed(1)} y1={it.y1.toFixed(1)} x2={it.x2.toFixed(1)} y2={it.y2.toFixed(1)} stroke={INK} stroke-width={it.width} />
        {:else}
          <polyline points={it.points.map((q) => q.join(',')).join(' ')} fill="none" stroke={INK} stroke-width={it.width} stroke-linejoin="round" stroke-linecap="round" />
        {/if}
      {/each}
    </g>
  {/each}
</g>
