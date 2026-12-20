<script lang="ts">
  // Topographic Map's picture on the directory: one hill's contours with the
  // index contour bold, the hilltop × and two lettered points, drawn with
  // heavier lines than the full figure so it reads at the card's size.
  import { INK } from '$lib/shared/geom'
  import { buildTopo, MAP_H, MAP_W } from './figure'
  import { topoSettings } from './settings'

  const fig = buildTopo(topoSettings.tidy({ ...topoSettings.defaults, seed: 4, points: '160x230_420x190', labels: 'none', hilltop: 'mark', relief: 7 }))
</script>

<svg viewBox="-6 -6 {MAP_W + 12} {MAP_H + 12}" role="img" aria-label="Topographic Map: contour lines around a hill">
  <rect width={MAP_W} height={MAP_H} fill="#fff" stroke={INK} stroke-width="6" />
  {#each fig.contours as c, i (i)}
    <path d={c.d} fill="none" stroke={INK} stroke-width={c.index ? 7 : 3} />
  {/each}
  {#each fig.peaks as p, i (i)}
    <path d="M{p.at.x - 14} {p.at.y - 14}L{p.at.x + 14} {p.at.y + 14}M{p.at.x + 14} {p.at.y - 14}L{p.at.x - 14} {p.at.y + 14}" stroke={INK} stroke-width="7" />
  {/each}
  {#each fig.points as p (p.text)}
    <circle cx={p.anchor.x} cy={p.anchor.y} r="10" fill={INK} />
  {/each}
</svg>
