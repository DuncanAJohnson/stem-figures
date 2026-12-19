<script lang="ts">
  // One Moon as seen from Earth: the disc in the dark fill, the lit part in
  // white over it (bounded by the limb and a half-ellipse terminator), and
  // the outline on top, so a new moon is still an outlined circle. "Outline
  // only" leaves the circle empty for students to shade. `tilt` turns the
  // lit part counterclockwise, for the tipped crescent seen near the Equator.
  // A hatched fill needs a pattern with `hatchId` in the same SVG. The
  // outline sits just outside the disc, so it never hides a thin sliver.
  import { DARK_GRAY, litFacePath, type DarkFill, type Hemisphere } from '../../astro/lighting'
  import { INK } from '../../shared/geom'

  interface Props {
    x: number
    y: number
    r: number
    angle: number
    hemisphere: Hemisphere
    dark: DarkFill
    tilt?: number
    hatchId?: string
    stroke?: number
  }
  let { x, y, r, angle, hemisphere, dark, tilt = 0, hatchId = '', stroke = 1.5 }: Props = $props()

  const lit = $derived(litFacePath({ x, y }, r, angle, hemisphere))
  const fill = $derived(dark === 'black' ? '#000' : dark === 'hatched' ? `url(#${hatchId})` : DARK_GRAY)
</script>

{#if dark === 'outline'}
  <circle cx={x} cy={y} r={r + stroke / 2} fill="#fff" stroke={INK} stroke-width={stroke} />
{:else}
  <circle cx={x} cy={y} {r} fill={lit === null ? '#fff' : fill} />
  {#if lit}
    <path d={lit} fill="#fff" transform={tilt ? `rotate(${-tilt} ${x} ${y})` : undefined} />
  {/if}
  <circle cx={x} cy={y} r={r + stroke / 2} fill="none" stroke={INK} stroke-width={stroke} />
{/if}
