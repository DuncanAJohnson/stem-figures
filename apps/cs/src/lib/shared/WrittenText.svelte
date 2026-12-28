<script lang="ts">
  // A line of text centered on (x, y), y being its middle, with any NOT bars
  // drawn over it (what $shared/logic's write returns). Plain text works too.
  import type { Written } from '$shared/logic/logic'
  import { INK, r2, textWidth } from './text'

  let { of, x, y, size, bold = false, anchor = 'middle', fill = INK }: {
    of: Written | string; x: number; y: number; size: number; bold?: boolean; anchor?: 'start' | 'middle' | 'end'; fill?: string
  } = $props()

  const w = $derived(typeof of === 'string' ? { text: of, bars: [] } : of)
  const width = $derived(textWidth(w.text, size, bold))
  const left = $derived(anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2)
  const at = (n: number) => left + textWidth(w.text.slice(0, n), size, bold)
  // Capitals reach 0.36 of the size above the middle.
  const barY = (level: number) => y - size * (0.47 + 0.16 * level)
</script>

<!-- Set to the width it was measured at when bars must line up with letters.
     Without bars the browser centers it, so a font with other widths stays centered. -->
<text
  x={r2(w.bars.length ? left : x)} text-anchor={w.bars.length || anchor === 'start' ? undefined : anchor} y={r2(y + size * 0.358)} font-size={r2(size)} font-weight={bold ? 700 : undefined} {fill} xml:space="preserve"
  textLength={w.bars.length ? r2(width) : undefined}
>{w.text}</text>
{#each w.bars as b, i (i)}
  <line x1={r2(at(b.from) + size * 0.04)} x2={r2(at(b.to) - size * 0.04)} y1={r2(barY(b.level))} y2={r2(barY(b.level))} stroke={fill} stroke-width={r2(size * (bold ? 0.09 : 0.07))} />
{/each}
