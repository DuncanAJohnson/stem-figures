<script lang="ts">
  // A view's small picture for the View buttons: just the traces of its
  // first starting point, with no words, so it reads at button size.
  import { INK } from '$lib/shared/geom'
  import { buildSeismogram } from './figure'
  import { STARTS, startSettings, type View } from './settings'

  let { view }: { view: View } = $props()

  const fig = $derived(buildSeismogram(startSettings({ ...STARTS[view][0].settings, name1: '', name2: '', name3: '', name4: '', arrivals: 'none', gap: 'none' })))
</script>

<svg viewBox="0 -4 {fig.axis.x2 + 8} {fig.axis.y + 18}" preserveAspectRatio="xMidYMid meet">
  {#each fig.rows as row, i (i)}
    <path d={row.d} fill="none" stroke={INK} stroke-width="2.2" stroke-linejoin="round" />
  {/each}
  <line x1={fig.axis.x1} y1={fig.axis.y} x2={fig.axis.x2} y2={fig.axis.y} stroke={INK} stroke-width="3" />
  {#each fig.ticks.filter((t) => t.long) as t, i (i)}
    <line x1={t.x} y1={fig.axis.y} x2={t.x} y2={fig.axis.y + 14} stroke={INK} stroke-width="3" />
  {/each}
</svg>
