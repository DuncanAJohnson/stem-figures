<script lang="ts">
  // The Weather Map figure: the map in the shared frame, with the chart title
  // over it and the answer key under it, widened when the key is long.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import MapDrawing from './MapDrawing.svelte'
  import { buildWeatherMap } from './figure'
  import type { WeatherSettings } from './settings'

  let { settings, svg = $bindable() }: { settings: WeatherSettings; svg?: SVGSVGElement } = $props()

  const map = $derived(buildWeatherMap(settings))
  const key = $derived(settings.answerKey ? map.answer : [])
  // Arial at 18 px runs about 9.4 px a character.
  const width = $derived(Math.max(map.width, ...key.map((line) => line.length * 9.4)))
  const dx = $derived((width - map.width) / 2)
  const title = $derived(settings.titleMode === 'text' ? settings.title : '')
  const label = $derived(
    `Weather map with ${settings.view === 'values' ? `plotted ${settings.lines === 'isobars' ? 'pressures' : 'temperatures'}` : settings.lines}` +
      (map.centers.length ? ', H and L' : '') + (map.fronts.length ? ', a cold front and a warm front' : '') +
      (map.points.length ? `, points ${map.points.map((p) => p.letter).join(', ')}` : ''),
  )
</script>

<FigureFrame {width} height={map.height} {title} answerKey={key.join('\n')} {label} bind:svg>
  <g transform="translate({dx} 0)"><MapDrawing {map} /></g>
</FigureFrame>
