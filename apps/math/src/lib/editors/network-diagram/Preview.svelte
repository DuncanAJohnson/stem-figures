<script lang="ts">
  // The Network Diagram Editor's directory card: the weighted example with its
  // minimum spanning tree highlighted, drawn the way the editor draws it.
  import NetworkDrawing from './NetworkDrawing.svelte'
  import { drawNetwork } from './figure'
  import { exampleNetwork } from './network'

  const drawn = drawNetwork(exampleNetwork('spanning-tree'), 'medium')
  const crop = drawn.crop!
</script>

<svg xmlns="http://www.w3.org/2000/svg" viewBox="{crop.x} {crop.y} {crop.w} {crop.h}">
  <NetworkDrawing {drawn} />
</svg>
