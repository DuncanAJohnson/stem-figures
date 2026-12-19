<script lang="ts">
  // A view's small picture for the View buttons: a few contour rings round a
  // hill, and for the profile view the line A–B with the profile under it.
  import { allIsolines } from '$lib/contour/contour'
  import { bumpsField, profile } from '$lib/contour/field'
  import { pathThrough } from '$lib/shared/geom'
  import type { View } from './settings'

  let { view }: { view: View } = $props()

  const field = bumpsField(40, 24, [{ x: 19, y: 12, sx: 11, sy: 7, h: 100 }, { x: 28, y: 14, sx: 5, sy: 4, h: 30 }])
  const rings = allIsolines(field, [15, 35, 55, 75, 95]).map((l) => ({ d: pathThrough(l.points.map((p) => ({ x: p.x * 3, y: p.y * 3 })), l.closed), bold: l.level === 55 }))
  const along = profile(field, { x: 3, y: 12 }, { x: 36, y: 12 }, 40)
  const curve = pathThrough(along.map((p, i) => ({ x: 9 + (i / 40) * 99, y: 112 - p.value * 0.36 })))
</script>

<svg viewBox="0 {view === 'profile' ? -4 : 0} 117 {view === 'profile' ? 122 : 69}" xmlns="http://www.w3.org/2000/svg">
  <rect width="117" height="69" fill="#fff" stroke="#111" stroke-width="1.5" />
  {#each rings as r, i (i)}<path d={r.d} fill="none" stroke="#111" stroke-width={r.bold ? 2 : 1} />{/each}
  {#if view === 'profile'}
    <line x1="9" y1="36" x2="108" y2="36" stroke="#111" stroke-width="1.5" />
    <rect x="9" y="76" width="99" height="40" fill="none" stroke="#111" stroke-width="1" />
    <path d={curve} fill="none" stroke="#111" stroke-width="2" />
  {/if}
</svg>
