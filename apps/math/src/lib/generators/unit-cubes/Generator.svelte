<script lang="ts">
  // The Unit Cubes Generator: a box (a rectangular prism) built of unit cubes,
  // full, partly filled or with a row along each edge, with its edges labeled
  // by cube count or length. Settings are mirrored into the page address so a
  // bookmark or shared link brings back exactly this figure, and the server
  // renders that same figure on first load.
  import { Boxes, Tag } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import Section from '$shared/Section.svelte'
  import { buildCubes, countCubes, describe } from './layout.js'
  import {
    EDGES, EDGE_LABELS, FILLS, SIZES, UNITS, cleanSettings, layersOf, settingsFromParams, settingsToQuery,
    type Edge, type EdgeLabel, type Fill, type RawSettings,
  } from './settings.js'
  import UnitCubes from './UnitCubes.svelte'

  const gen = generatorState({ tidy: (s) => cleanSettings(s as RawSettings), fromParams: settingsFromParams, toQuery: settingsToQuery, keyOf: settingsToQuery }, 'unit-cubes')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  const drawing = $derived(buildCubes(clean))
  const counts = $derived(countCubes(clean))

  const NAMES: Record<Edge, string> = { length: 'Length', width: 'Width', height: 'Height' }
  const layers = $derived(layersOf(clean))
  const full = $derived(clean.fill === 'layers' && layers >= clean.height)
  const usesUnit = $derived(EDGES.some((k) => clean[`${k}Label`] === 'length'))

  const countNote = $derived(
    clean.fill === 'all' || full
      ? `${counts.total} cubes fill the box.`
      : `${counts.shown} of the ${counts.total} cubes that fill the box are shown.`,
  )
  const labelsSummary = $derived(
    [EDGES.every((k) => clean[`${k}Label`] === clean.lengthLabel) ? `${EDGE_LABELS[clean.lengthLabel]} on every edge` : 'mixed labels', usesUnit ? clean.unit : '']
      .filter(Boolean).join(' · '),
  )
  const cubesSummary = $derived(clean.highlight ? 'counted rows tinted' : 'all cubes alike')

  let svg = $state<SVGSVGElement>()
</script>

<GeneratorPage name="Unit Cubes Generator" filename="unit-cubes" {gen} {svg} bind:labelSize={s.labelSize} printWidth={6}>
  {#snippet inputs()}
    <section class="box">
      <h2 class="card-head">Box</h2>
      <div class="row head" aria-hidden="true">
        <span class="pname"></span><span class="hint">Cubes</span><span class="hint">Label</span>
      </div>
      {#each EDGES as k (k)}
        <div class="row">
          <label class="pname" for="n-{k}">{NAMES[k]}</label>
          <select id="n-{k}" bind:value={s[k]}>
            {#each SIZES as n}<option value={n}>{n}</option>{/each}
          </select>
          <select aria-label="{NAMES[k]} label" value={clean[`${k}Label`]} onchange={(e) => (s[`${k}Label`] = e.currentTarget.value as EdgeLabel)}>
            {#each Object.entries(EDGE_LABELS) as [value, name]}<option {value}>{name}</option>{/each}
          </select>
        </div>
      {/each}

      <div class="field fill">
        <span id="fill">Cubes drawn</span>
        <div class="segmented" role="radiogroup" aria-labelledby="fill">
          {#each Object.entries(FILLS) as [v, name]}
            <button type="button" role="radio" aria-checked={clean.fill === v} class:on={clean.fill === v} onclick={() => (s.fill = v as Fill)}>{name}</button>
          {/each}
        </div>
      </div>

      {#if clean.fill === 'layers'}
        <label class="field">
          Layers filled from the bottom
          <select value={layers} onchange={(e) => (s.layers = Number(e.currentTarget.value))}>
            {#each SIZES.slice(0, clean.height) as n}<option value={n}>{n}</option>{/each}
          </select>
        </label>
        {#if !full}
          <label class="check">
            <input type="checkbox" bind:checked={s.column} />
            <span>A column showing the height <span class="hint">up the front left corner</span></span>
          </label>
        {/if}
      {/if}
      <p class="help">{countNote}</p>
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Labels" icon={Tag} summary={labelsSummary}>
      <p class="hint para">Each edge is labeled with its cubes (like 4 cubes), its length, a blank line for students, or nothing; pick one beside its number above.</p>
      <label class="field">
        Unit <span class="hint">for edges labeled with their length</span>
        <select bind:value={s.unit}>
          {#each UNITS as u}<option value={u}>{u}</option>{/each}
        </select>
      </label>
    </Section>

    <Section title="Cubes" icon={Boxes} summary={cubesSummary}>
      <label class="check">
        <input type="checkbox" bind:checked={s.highlight} />
        <span>Highlight the counted rows <span class="hint">the cubes along the length, width and height, tinted blue</span></span>
      </label>
    </Section>
  {/snippet}

  {#snippet figure()}
    <UnitCubes figure={drawing} bind:svg label={describe(clean)} />
  {/snippet}
</GeneratorPage>

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }

  .box { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.45rem; }
  .row { display: grid; grid-template-columns: 5rem minmax(0, 1fr) minmax(0, 1.3fr); align-items: center; gap: 0.4rem; }
  .row.head { margin-bottom: -0.2rem; }
  .pname { font-weight: 600; font-size: 0.86rem; }

  .help { margin: 0.2rem 0 0; font-size: 0.84rem; color: var(--muted); }
  .hint { font-weight: 400; color: var(--muted); font-size: 0.84rem; margin: 0; }
  .para { margin-bottom: 0.75rem; }

  .check { display: flex; align-items: flex-start; gap: 0.5rem; font-weight: 600; font-size: 0.88rem; margin-bottom: 0.75rem; cursor: pointer; }
  .check input { width: 1.05rem; height: 1.05rem; margin: 0.08rem 0 0; accent-color: var(--blue); flex: none; }
  .check .hint { display: block; }

  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; margin-bottom: 0.4rem; }
  .field.fill { margin-top: 0.5rem; }
  .segmented button { flex: 1; display: inline-grid; place-items: center; padding: 0.3rem 0.4rem; }
</style>
