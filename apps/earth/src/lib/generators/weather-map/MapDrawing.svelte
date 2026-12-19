<script lang="ts">
  // The weather map itself, at (0, 0): the frame, the isobars or isotherms
  // with their numbers, the fronts and their symbols, H and L, air masses,
  // lettered points or plotted values, and the note under the map. Used by
  // the figure and, without its note, by the view buttons.
  import { INK } from '$lib/shared/geom'
  import { AIR_SIZE, CENTER_P_SIZE, CENTER_SIZE, LINE_SIZE, MAP_H, MAP_W, POINT_SIZE, VALUE_SIZE, type WeatherMap } from './figure'

  let { map, note = true }: { map: WeatherMap; note?: boolean } = $props()
</script>

<rect width={MAP_W} height={MAP_H} fill="#fff" />
{#each map.lines as line (line.level + line.d[0])}
  {#each line.d as d, i (i)}
    <path {d} fill="none" stroke={INK} stroke-width="1.3" stroke-dasharray={map.dashed ? '7 4' : undefined} stroke-linejoin="round" />
  {/each}
{/each}
{#each map.lineLabels as l, i (i)}
  <text x={l.at.x} y={l.at.y} transform="rotate({l.angle} {l.at.x} {l.at.y})" dy="0.35em" text-anchor="middle" font-size={LINE_SIZE} fill={INK}>{l.text}</text>
{/each}
{#each map.fronts as f, i (i)}
  <path d={f.d} fill="none" stroke={INK} stroke-width="2.6" stroke-linejoin="round" />
  {#each f.symbols as sym, k (k)}<path d={sym.d} fill={INK} />{/each}
{/each}
{#each map.centers as c, i (i)}
  <!-- A white edge round the letters, so a tight innermost isobar breaks round them. -->
  <text x={c.at.x} y={c.at.y} dy="0.36em" text-anchor="middle" font-size={CENTER_SIZE} font-weight="700" fill={INK} stroke="#fff" stroke-width="6" paint-order="stroke" stroke-linejoin="round">{c.kind}</text>
  {#if c.pressure}
    <text x={c.pressure.at.x} y={c.pressure.at.y} dy="0.35em" text-anchor="middle" font-size={CENTER_P_SIZE} fill={INK} stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">{c.pressure.text}</text>
  {/if}
{/each}
{#each map.airMasses as m, i (i)}
  <text x={m.at.x} y={m.at.y} dy="0.35em" text-anchor="middle" font-size={AIR_SIZE} font-weight="700" font-style="italic" fill={INK}>{m.text}</text>
{/each}
{#each map.values as v, i (i)}
  <circle cx={v.at.x} cy={v.at.y} r="2" fill={INK} />
  <text x={v.label.x} y={v.label.y} dy="0.35em" text-anchor="middle" font-size={VALUE_SIZE} fill={INK}>{v.text}</text>
{/each}
{#each map.points as p (p.letter)}
  <circle cx={p.at.x} cy={p.at.y} r="4" fill={INK} />
  <text x={p.label.x} y={p.label.y} dy="0.35em" text-anchor="middle" font-size={POINT_SIZE} font-weight="700" fill={INK}>{p.letter}</text>
{/each}
<rect width={MAP_W} height={MAP_H} fill="none" stroke={INK} stroke-width="1.6" />
{#if note}
  <text x={MAP_W} y={MAP_H + 20} text-anchor="end" font-size="13" fill={INK}>{map.note}</text>
{/if}
