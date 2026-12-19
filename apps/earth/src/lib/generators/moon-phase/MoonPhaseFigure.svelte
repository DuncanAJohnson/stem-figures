<script lang="ts">
  // The Moon Phase figure: the faces from ./figure.ts with the words or blank
  // lines under each, inside the shared frame with the chart title and the
  // answer key.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import { INK, SANS } from '../../shared/geom'
  import { textBox } from '../../shared/placement'
  import HatchPattern from './HatchPattern.svelte'
  import MoonFace from './MoonFace.svelte'
  import { answerLines, buildMoonFace, describe } from './figure'
  import type { MoonPhaseSettings } from './settings'

  let { settings, svg = $bindable() }: { settings: MoonPhaseSettings; svg?: SVGSVGElement } = $props()

  const uid = $props.id()
  const hatchId = `moon-hatch-${uid}`
  const fig = $derived(buildMoonFace(settings))
  const answers = $derived(answerLines(settings))
  const title = $derived(settings.titleMode === 'text' ? settings.title : '')
  // Wide enough for the title and answer key, with the drawing in the middle.
  const width = $derived(
    Math.max(
      fig.width,
      settings.answerKey ? Math.max(...answers.map((a) => textBox(a, 18).halfWidth * 2)) : 0,
      title ? textBox(title, 22).halfWidth * 2 : 0,
    ),
  )
  const dx = $derived((width - fig.width) / 2)
</script>

<FigureFrame bind:svg {width} height={fig.height} label={describe(settings)} {title} answerKey={settings.answerKey ? answers.join('\n') : ''}>
  {#if settings.dark === 'hatched'}
    <defs><HatchPattern id={hatchId} /></defs>
  {/if}
  <g transform="translate({dx} 0)" font-family={SANS}>
    {#each fig.faces as f, i (i)}
      <MoonFace {...f} dark={settings.dark} tilt={settings.tilt} {hatchId} stroke={f.r < 24 ? 1.2 : 1.5} />
    {/each}
    {#each fig.words as w, i (i)}
      {#if w.blank}
        <line x1={w.blank.x1} y1={w.y} x2={w.blank.x2} y2={w.y} stroke={INK} stroke-width="1.3" />
      {:else}
        <text x={w.x} y={w.y} text-anchor="middle" font-size={w.size} font-weight={w.bold ? 700 : undefined} fill="#111">{w.text}</text>
      {/if}
    {/each}
  </g>
</FigureFrame>
