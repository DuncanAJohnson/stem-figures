<script lang="ts">
  // The Unit Circle Generator: presets, then a card choosing the chart (its
  // angles, quadrants and labels) or one angle (and what it's drawn from), the
  // rarer settings in collapsed sections under it, and the figure on the right. On the chart, clicking any label switches it between
  // written and blank. Settings are mirrored into the page address so a
  // bookmark or shared link brings back exactly this figure, and the server
  // renders that same figure on first load.
  import { CircleDot, Move, Triangle, Type } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import MathInput from '$lib/shared/MathInput.svelte'
  import PickLayer from '$lib/labeling/PickLayer.svelte'
  import type { Part } from '$lib/labeling/pick.js'
  import { degreesText, radiansText } from './exact.js'
  import { buildUnitCircle } from './layout.js'
  import { readAngle } from './read.js'
  import UnitCircle from './UnitCircle.svelte'
  import {
    ANGLE_LABELS, FAMILIES, FROMS, POINT_LABELS, QUADRANT_ORDER, QUADRANTS, REF_LABELS, SHOWS, SIDES, TRIANGLES, VIEWS,
    cleanSettings, settingsFromParams, settingsToQuery, type RawSettings, type Settings,
  } from './settings.js'

  const gen = generatorState(
    {
      tidy: (s) => cleanSettings(s as RawSettings),
      fromParams: settingsFromParams,
      toQuery: settingsToQuery,
      keyOf: settingsToQuery,
    },
    'unit-circle',
    { history: 'mathfigures.unit-circle.history', presets: 'mathfigures.unit-circle.presets' },
  )
  const s = gen.s
  const clean = $derived(gen.snapshot())
  const drawing = $derived(buildUnitCircle(clean))
  const angle = $derived(readAngle(clean))

  /** One choice as a row of buttons. */
  type Choice = { key: keyof Settings; name: string; options: Record<string, string> }

  // Clicking a chart label switches it between written and blank.
  function toggle(part: Part) {
    s.switched = clean.switched.includes(part.key) ? clean.switched.filter((k) => k !== part.key) : [...clean.switched, part.key]
  }
  const pickable = $derived({
    frame: drawing.frame,
    segments: [],
    angles: [],
    spots: [],
    labels: [],
    areas: drawing.picks.map((p) => ({ key: p.key, d: p.d, anchor: p.anchor, name: p.name })),
  })

  const LABEL_KINDS = [
    { key: 'degrees', name: 'Degrees' },
    { key: 'radians', name: 'Radians' },
    { key: 'coords', name: 'Coordinates' },
    { key: 'tan', name: 'tan θ' },
  ] as const

  const roman = (q: number) => ['I', 'II', 'III', 'IV'][q - 1]
  const pretty = (math: string) => math.replace(/sqrt\((\d+)\)/g, '√$1').replace(/pi/g, 'π').replace(/-/g, '−')

  // ——— Summaries ———
  const linesSummary = $derived([clean.spokes && 'spokes', clean.triangles && 'triangles', clean.axisLabels && 'x and y'].filter(Boolean).join(' · ') || 'Axes only')
  const angleSummary = $derived.by(() => {
    if (!angle.ok) return ''
    const typed = angle.radians ? radiansText(angle.degrees) : degreesText(angle.degrees)
    return [
      `θ = ${typed}${angle.radians ? ` (${degreesText(angle.degrees)})` : ''}`,
      angle.quadrant ? `terminal side in quadrant ${roman(angle.quadrant)}` : 'terminal side on an axis',
      angle.reference !== null && `reference angle ${angle.radians ? radiansText(angle.reference) : degreesText(angle.reference)}`,
      `point (${pretty(angle.xMath)}, ${pretty(angle.yMath)})${clean.from === 'point' ? `, r = ${pretty(angle.rMath)}` : ''}`,
    ].filter(Boolean).join(' · ')
  })
  const angleLabelSummary = $derived(
    [
      `θ: ${clean.angleLabel === 'text' ? clean.angleText || 'letter' : ANGLE_LABELS[clean.angleLabel].toLowerCase()}`,
      `point: ${POINT_LABELS[clean.pointLabel].toLowerCase()}`,
    ].join(' · '),
  )
  const referenceSummary = $derived(
    [
      clean.refLabel !== 'off' && `angle: ${clean.refLabel === 'text' ? clean.refText || 'letter' : REF_LABELS[clean.refLabel].toLowerCase()}`,
      clean.triangle !== 'none' && `${TRIANGLES[clean.triangle].toLowerCase()} triangle`,
      clean.triangle !== 'none' && clean.otherAngle && 'other angle',
    ].filter(Boolean).join(' · ') || 'None',
  )
  const axesSummary = $derived(
    [clean.circle ? 'circle' : 'no circle', clean.axisLabels && 'x and y', clean.ticks && 'ticks', clean.quadrantNames && 'I–IV', clean.sideNames && 'side names'].filter(Boolean).join(' · '),
  )

  // Printed at its own size, about an inch for every 100 units, no wider than the page.
  const printWidth = $derived(Math.max(3, Math.min(7.5, drawing.frame.w / 100)))

  let svg = $state<SVGSVGElement>()
  const filename = 'unit-circle'
</script>

{#snippet choice({ key, name, options }: Choice)}
  <div class="part">
    <span class="part-name" id="{key}-label">{name}</span>
    <div class="segmented" role="radiogroup" aria-labelledby="{key}-label">
      {#each Object.entries(options) as [v, title]}
        <button type="button" role="radio" aria-checked={clean[key] === v} class:on={clean[key] === v} onclick={() => ((s as any)[key] = v)}>{title}</button>
      {/each}
    </div>
  </div>
{/snippet}

{#snippet check(key: keyof Settings, name: string)}
  <label class="check"><input type="checkbox" bind:checked={(s as any)[key]} /> {name}</label>
{/snippet}

<GeneratorPage name="Unit Circle Generator" {filename} {gen} {svg} {printWidth} bind:labelSize={s.labelSize}>
  {#snippet inputs()}
    <section class="card-body">
      <div class="head-row">
        <h2 class="card-head">Figure</h2>
        <HelpTip id="unit-circle-tip" label="What the figure can be">
          The unit circle chart has a point at each special angle, labeled with its degrees, radians and coordinates; any of them
          can be blank for students. One angle draws a single angle in standard position: type it in degrees (150, −120, 405) or
          radians with π (5π/6), or give a point on its terminal side, like (−3, 4).
        </HelpTip>
      </div>
      <div class="segmented" role="radiogroup" aria-label="Figure">
        {#each Object.entries(VIEWS) as [v, title]}
          <button type="button" role="radio" aria-checked={clean.view === v} class:on={clean.view === v} onclick={() => (s.view = v as Settings['view'])}>{title}</button>
        {/each}
      </div>

      {#if clean.view === 'chart'}
        {@render choice({ key: 'family', name: 'A point every', options: FAMILIES })}
        <div class="part">
          <span class="part-name" id="quadrant-label">Quadrants</span>
          <div class="segmented" role="radiogroup" aria-labelledby="quadrant-label">
            {#each QUADRANT_ORDER as v}
              <button type="button" role="radio" aria-checked={clean.quadrant === v} class:on={clean.quadrant === v} onclick={() => (s.quadrant = v)}>{QUADRANTS[v]}</button>
            {/each}
          </div>
        </div>
        <div class="part">
          <span class="part-name">Labels</span>
          {#each LABEL_KINDS as k}
            <div class="row">
              <span class="row-name" id="{k.key}-label">{k.name}</span>
              <div class="segmented" role="radiogroup" aria-labelledby="{k.key}-label">
                {#each Object.entries(SHOWS) as [v, title]}
                  <button type="button" role="radio" aria-checked={clean[k.key] === v} class:on={clean[k.key] === v} onclick={() => (s[k.key] = v as Settings['degrees'])}>{title}</button>
                {/each}
              </div>
            </div>
          {/each}
          {#if clean.family === 'fifteen' && (clean.coords !== 'hide' || clean.tan !== 'hide')}
            <p class="hint">Coordinates and tan θ are written only at the multiples of 30° and 45°.</p>
          {/if}
        </div>
        <div class="blank-bar">
          <span>Click a label on the figure to switch it between written and blank{clean.switched.length ? `; ${clean.switched.length} so far` : ''}.</span>
          {#if clean.switched.length}
            <button type="button" class="btn-ghost small" onclick={() => (s.switched = [])}>Clear</button>
          {/if}
        </div>
      {:else}
        {@render choice({ key: 'from', name: 'Drawn from', options: FROMS })}
        {#if clean.from === 'angle'}
          <div class="pair">
            <div class="field">
              <label for="theta">Angle θ</label>
              <MathInput id="theta" placeholder="150" aria-invalid={!!angle.problems.theta} bind:value={s.theta} />
            </div>
            <div class="field">
              <label for="radius">Radius r</label>
              <MathInput id="radius" placeholder="1" aria-invalid={!!angle.problems.radius} bind:value={s.radius} />
            </div>
          </div>
          <p class="hint">Degrees like 150 or −120, or radians with π like 5π/6.</p>
        {:else}
          <div class="pair">
            <div class="field">
              <label for="px">x</label>
              <MathInput id="px" placeholder="−3" aria-invalid={!!angle.problems.x} bind:value={s.x} />
            </div>
            <div class="field">
              <label for="py">y</label>
              <MathInput id="py" placeholder="4" aria-invalid={!!angle.problems.y} bind:value={s.y} />
            </div>
          </div>
          <p class="hint">A point on the terminal side. The circle is drawn through it.</p>
        {/if}
        {#each Object.values(angle.problems) as problem}<p class="help problem">{problem}</p>{/each}
        {#if angleSummary}<p class="help">{angleSummary}</p>{/if}
      {/if}
    </section>
  {/snippet}

  {#snippet settings()}
    {#if clean.view === 'chart'}
      <Section title="Lines" icon={Move} summary={linesSummary}>
        {@render check('spokes', 'A radius out to each point')}
        {@render check('triangles', 'Reference triangles (a leg down to the x-axis)')}
        {@render check('axisLabels', 'Name the axes x and y')}
      </Section>
    {:else}
      <Section title="Labels" icon={Type} summary={angleLabelSummary}>
        {@render choice({ key: 'angleLabel', name: 'The angle θ', options: ANGLE_LABELS })}
        {#if clean.angleLabel === 'text'}
          <label class="field">Letter <input type="text" bind:value={s.angleText} placeholder="θ" /></label>
        {/if}
        <label class="field">
          The point
          <select bind:value={s.pointLabel}>
            {#each Object.entries(POINT_LABELS) as [v, title]}<option value={v}>{title}</option>{/each}
          </select>
        </label>
        {#if clean.pointLabel !== 'none' && clean.pointLabel !== 'coords'}
          <label class="field">Name <input type="text" bind:value={s.pointName} placeholder="P" /></label>
        {/if}
      </Section>
      <Section title="Reference angle and triangle" icon={Triangle} summary={referenceSummary}>
        {@render choice({ key: 'refLabel', name: 'Reference angle', options: REF_LABELS })}
        {#if clean.refLabel === 'text'}
          <label class="field">Letter <input type="text" bind:value={s.refText} placeholder="θ′" /></label>
        {/if}
        {#if angle.ok && angle.reference === null && clean.refLabel !== 'off'}<p class="hint">This angle’s terminal side is on an axis, so it has no reference angle.</p>{/if}
        {#if angle.ok && clean.refLabel !== 'off' && clean.angleLabel !== 'none' && angle.degrees > 0 && angle.degrees < 90}
          <p class="hint">Under 90° the reference angle is θ itself, so only θ is labeled.</p>
        {/if}
        {@render choice({ key: 'triangle', name: 'Reference triangle', options: TRIANGLES })}
        {#if clean.triangle !== 'none'}
          {@render choice({ key: 'sides', name: 'Its sides', options: SIDES })}
          {@render check('otherAngle', 'Label the angle at the point')}
        {/if}
      </Section>
      <Section title="Circle and axes" icon={CircleDot} summary={axesSummary}>
        {@render check('circle', 'Draw the circle')}
        {@render check('axisLabels', 'Name the axes x and y')}
        {@render check('ticks', 'A tick at every whole number')}
        {@render check('quadrantNames', 'Number the quadrants I to IV')}
        {@render check('sideNames', 'Name the initial and terminal sides')}
      </Section>
    {/if}
  {/snippet}

  {#snippet figure()}
    <div class="stage">
      <UnitCircle figure={drawing} bind:svg />
      {#if clean.view === 'chart'}<PickLayer figure={pickable} onpick={toggle} />{/if}
    </div>
  {/snippet}
</GeneratorPage>

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .card-body { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.7rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .help { margin: 0; font-size: 0.84rem; color: var(--muted); }
  .help.problem { color: var(--red); font-weight: 600; }
  .hint { font-weight: 400; color: var(--muted); font-size: 0.84rem; margin: 0; }

  .part { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.75rem; }
  .card-body .part { margin-bottom: 0; }
  .part-name { font-weight: 600; font-size: 0.88rem; }
  .segmented button { flex: 1; }
  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; margin-bottom: 0.75rem; min-width: 0; }
  .card-body .field { margin-bottom: 0; }
  .pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; }
  .check { display: flex; align-items: center; gap: 0.5rem; font-weight: 600; font-size: 0.88rem; margin: 0 0 0.6rem; cursor: pointer; }
  .check input { width: 1.05rem; height: 1.05rem; margin: 0; accent-color: var(--blue); flex: none; }

  .row { display: grid; grid-template-columns: 6.6rem minmax(0, 1fr); align-items: center; gap: 0.5rem; }
  .row-name { font-size: 0.86rem; font-weight: 600; }
  .row .segmented button { padding-block: 0.3rem; }

  .stage { position: relative; }
  .small { padding: 0.35rem 0.7rem; border-radius: 10px; font-size: 0.85rem; }
  .blank-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.55rem 0.75rem; border-radius: 10px; background: var(--blue-soft); font-size: 0.85rem; font-weight: 600; }
</style>
