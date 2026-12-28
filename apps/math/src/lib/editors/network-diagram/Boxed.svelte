<script lang="ts">
  // A laid-out name, weight or cell as SVG: its text, fraction bars and root
  // signs, from its left end on its baseline.
  import { INK } from '$lib/shapes/parts.js'
  import { SERIF, type MathBox } from '$lib/shared/mathSvg.js'

  let { box, x, y, bold = false }: { box: MathBox; x: number; y: number; bold?: boolean } = $props()
</script>

<g transform="translate({x.toFixed(1)} {y.toFixed(1)})" font-weight={bold ? 'bold' : undefined}>
  {#each box.items as it}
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
