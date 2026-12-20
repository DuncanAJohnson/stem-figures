<script lang="ts">
  // A view's small picture for the View buttons: just its traces, with no
  // words, so it reads at button size.
  import { INK } from '$lib/shared/geom'
  import { buildSeismogram } from './figure'
  import { startSettings, type SeismogramSettings, type View } from './settings'

  let { view }: { view: View } = $props()

  const SHOWN: Record<View, Partial<SeismogramSettings>> = { one: { view: 'one' }, stacked: { view: 'stacked', count: 3 } }
  const blank = { name1: '', name2: '', name3: '', name4: '', arrivals: 'none', gap: 'none' } as const
  const fig = $derived(buildSeismogram(startSettings({ ...SHOWN[view], ...blank })))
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
