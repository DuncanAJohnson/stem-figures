<script lang="ts">
  // The hatched dark fill: close diagonal lines on white, so the dark part
  // photocopies cleanly. Goes in an SVG's <defs>.
  import { INK } from '../../shared/geom'

  let { id, spacing = 5 }: { id: string; spacing?: number } = $props()
</script>

<pattern {id} patternUnits="userSpaceOnUse" width={spacing} height={spacing} patternTransform="rotate(45)">
  <rect width={spacing} height={spacing} fill="#fff" />
  <line x1="0" y1="0" x2="0" y2={spacing} stroke={INK} stroke-width="1.6" />
</pattern>
