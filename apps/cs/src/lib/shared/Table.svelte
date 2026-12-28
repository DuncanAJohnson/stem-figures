<script lang="ts">
  // Draws a table laid out by layoutTable (table.ts), at (0, 0).
  import WrittenText from './WrittenText.svelte'
  import { INK, r2 } from './text'
  import type { TableLayout } from './table'

  let { table }: { table: TableLayout } = $props()
</script>

{#each table.cells as c, i (i)}
  <rect x={r2(c.x)} y={r2(c.y)} width={r2(c.w)} height={r2(c.h)} fill={c.fill ?? '#fff'} stroke={INK} stroke-width="1.4" />
{/each}
{#each table.cells as c, i (i)}
  {#if !c.blank && c.text}
    {@const bars = typeof c.text === 'string' || !c.text.bars.length ? 0 : Math.max(...c.text.bars.map((b) => b.level)) + 1}
    <WrittenText
      of={c.text} size={table.size} bold={c.bold} anchor={c.align ?? 'middle'}
      x={c.align === 'start' ? c.x + table.size * 0.55 : c.x + c.w / 2} y={c.y + c.h / 2 + bars * table.size * 0.09}
    />
  {/if}
{/each}
{#each table.side as s, i (i)}<WrittenText of={s.text} x={s.x} y={s.y} size={table.size} anchor="end" fill="#374151" />{/each}
