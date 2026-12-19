<script lang="ts">
  // The Moon Orbit and Phases figure in its frame, with the chart title and
  // the answer key. Wide enough for the answer key's longest line.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import { textBox } from '$lib/shared/placement'
  import MoonOrbitDrawing from './MoonOrbitDrawing.svelte'
  import { answerLines, buildMoonOrbit, describe } from './figure'
  import type { MoonOrbitSettings } from './settings'

  let { settings, svg = $bindable() }: { settings: MoonOrbitSettings; svg?: SVGSVGElement } = $props()

  const fig = $derived(buildMoonOrbit(settings))
  const answers = $derived(answerLines(settings))
  const title = $derived(settings.titleMode === 'text' ? settings.title.trim() : '')
  const width = $derived(
    Math.max(
      fig.width,
      settings.answerKey ? Math.max(...answers.map((a) => textBox(a, 18).halfWidth * 2)) : 0,
      title ? textBox(title, 22).halfWidth * 2 * 1.05 : 0,
    ),
  )
</script>

<FigureFrame bind:svg {width} height={fig.height} label={describe(settings)} {title} answerKey={settings.answerKey ? answers.join('\n') : ''}>
  <g transform="translate({(width - fig.width) / 2} 0)">
    <MoonOrbitDrawing {fig} />
  </g>
</FigureFrame>
