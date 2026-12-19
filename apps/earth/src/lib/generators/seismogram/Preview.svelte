<script lang="ts">
  // Seismogram's picture on the directory: one station's trace with big P
  // and S arrows over it and minute ticks under it, drawn bold enough to
  // read at the card's size.
  import { INK } from '$lib/shared/geom'
  import { buildSeismogram } from './figure'
  import { startSettings } from './settings'

  const fig = buildSeismogram(startSettings({ view: 'one', name1: '', km1: 3000, arrivals: 'ps', span: '15' }))
  const row = fig.rows[0]
  const marks = row.arrows.map((a, i) => ({ x: a.from.x, tip: a.to.y, text: i ? 'S' : 'P' }))
</script>

<svg viewBox="0 -40 {fig.axis.x2 + 10} {fig.axis.y + 70}" role="img" aria-label="A seismogram with P and S arrivals marked">
  <path d={row.d} fill="none" stroke={INK} stroke-width="2.6" stroke-linejoin="round" />
  {#each marks as m (m.text)}
    <line x1={m.x} y1="8" x2={m.x} y2={m.tip - 14} stroke={INK} stroke-width="4" />
    <polygon points="{m.x},{m.tip} {m.x - 9},{m.tip - 18} {m.x + 9},{m.tip - 18}" fill={INK} />
    <text x={m.x} y="0" text-anchor="middle" font-size="46" font-weight="700" font-family="Arial, Helvetica, sans-serif" fill={INK}>{m.text}</text>
  {/each}
  <line x1={fig.axis.x1} y1={fig.axis.y} x2={fig.axis.x2} y2={fig.axis.y} stroke={INK} stroke-width="4" />
  {#each fig.ticks.filter((t) => t.long) as t, i (i)}
    <line x1={t.x} y1={fig.axis.y} x2={t.x} y2={fig.axis.y + 22} stroke={INK} stroke-width="4" />
  {/each}
</svg>
