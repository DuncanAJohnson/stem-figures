<script lang="ts">
  // Topographic Map: contour lines traced from seeded land (one hill, two
  // peaks, a ridge, a stream valley, a hill with a depression, or a steep
  // side), with index contours bold and labeled, hilltop ×'s, hachures,
  // lettered points on contour lines, and either the map alone or the map
  // with line A–B and a profile grid under it.
  import { Dices, Layers, MapPin, Compass, Type } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import FigureTextSettings from '$lib/shared/FigureTextSettings.svelte'
  import ViewPicker from '$lib/shared/ViewPicker.svelte'
  import StartFrom from '$lib/shared/StartFrom.svelte'
  import Thumb from './Thumb.svelte'
  import TopoFigure from './TopoFigure.svelte'
  import { answerLines, terrainOf } from './figure'
  import {
    CONTOUR_LABELS, HILLTOPS, INDEX_EVERY, INTERVALS, PROFILES, SCALES, STEEP_SIDES, TERRAIN_CHOICES, TERRAIN_NAMES, UNITS, VIEWS,
    newSeed, startersFor, topoSettings, type TopoSettings,
  } from './settings'

  const gen = generatorState(topoSettings, 'topographic-map')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const kind = $derived(terrainOf(clean.terrain, clean.seed))
  const spotsOnly = $derived(clean.view === 'map' && clean.spots)
  const answers = $derived(answerLines(clean))
  const starters = $derived(startersFor(clean.view))

  const full = (over: Partial<TopoSettings>) => topoSettings.tidy({ ...topoSettings.defaults, ...over })
  const sameAs = (over: Partial<TopoSettings>) => gen.same(clean, full(over))

  const contourSummary = $derived(
    spotsOnly
      ? `Spot elevations, ${clean.interval} ${clean.unit} interval`
      : `${clean.interval} ${clean.unit} interval, ${clean.relief} contours, labels ${CONTOUR_LABELS[clean.labels].toLowerCase()}`,
  )
  const pointSummary = $derived(
    [
      clean.points ? `${clean.points} point${clean.points === 1 ? '' : 's'}` : 'No points',
      clean.view === 'profile' && PROFILES[clean.profile].toLowerCase(),
    ].filter(Boolean).join(', '),
  )
  const extrasSummary = $derived(
    [clean.scale !== 'none' && `scale in ${SCALES[clean.scale].toLowerCase()}`, clean.north && 'north arrow', clean.hilltop !== 'none' && 'hilltop ×']
      .filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase()) || 'None',
  )
  const textSummary = $derived(
    [clean.titleMode === 'text' && clean.title ? `“${clean.title}”` : 'No title', clean.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )
  const filename = $derived(
    (clean.titleMode === 'text' && clean.title.trim() ? clean.title.trim() : `topographic-map-${kind}`)
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'topographic-map',
  )
</script>

{#snippet segmented(name: string, names: Record<string, string>, value: string, set: (v: any) => void)}
  <div class="segmented" role="radiogroup" aria-label={name}>
    {#each Object.entries(names) as [option, label] (option)}
      <button type="button" role="radio" aria-checked={value === option} class:on={value === option} onclick={() => set(option)}>{label}</button>
    {/each}
  </div>
{/snippet}

{#snippet check(label: string, value: boolean, set: (v: boolean) => void)}
  <label class="check">
    <input type="checkbox" checked={value} onchange={(e) => set(e.currentTarget.checked)} />
    <span>{label}</span>
  </label>
{/snippet}

{#snippet thumb(view: 'map' | 'profile')}<Thumb {view} />{/snippet}

<GeneratorPage name="Topographic Map" {filename} {gen} {svg} settingsWidth={26}>
  {#snippet inputs()}
    <section class="inputs">
      <div class="head-row">
        <h2 class="card-head">View</h2>
        <HelpTip id="topo-tip" label="How the map is made">
          The land is a smooth surface built from a few hills and hollows, nudged by the map number so each one is new.
          Contour lines are traced from it, so they never cross. Index contours are every 5th (or 4th) line counted from 0,
          drawn bold and labeled. Lettered points sit on contour lines, so their elevations can be read exactly. The profile
          rows are one contour interval apart and cover the whole range along A–B.
        </HelpTip>
      </div>
      <ViewPicker views={VIEWS.list} bind:value={s.view} {thumb} />

      <StartFrom starts={starters} name={(p) => p.name} isOn={(p) => sameAs(p.settings)} pick={(p) => gen.apply(full(p.settings))} />

      <label class="field">
        <span>Terrain</span>
        <select bind:value={s.terrain}>
          {#each TERRAIN_CHOICES as t (t)}<option value={t}>{TERRAIN_NAMES[t]}</option>{/each}
        </select>
      </label>
      {#if clean.terrain === 'random'}<p class="note">This map: {TERRAIN_NAMES[kind].toLowerCase()}.</p>{/if}

      <div class="seed">
        <label class="field">
          <span>Map number</span>
          <input type="number" min="1" max="999999" bind:value={s.seed} />
        </label>
        <button type="button" class="btn-ghost" onclick={() => (s.seed = newSeed())}><Dices size={18} aria-hidden="true" />New map</button>
      </div>

      {#if kind === 'steep'}
        <div class="field">
          <span>Steep side</span>
          {@render segmented('Steep side', STEEP_SIDES, s.steepSide, (v) => (s.steepSide = v))}
        </div>
      {/if}
      {#if kind === 'valley'}
        {@render check('Draw the stream', s.stream, (v) => (s.stream = v))}
        {#if s.stream}{@render check('Flow arrow', s.flowArrow, (v) => (s.flowArrow = v))}{/if}
      {/if}

      <ul class="readout">
        {#each answers as line (line)}<li>{line}</li>{/each}
      </ul>
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Contours" icon={Layers} summary={contourSummary}>
      <div class="field-row">
        <label class="field">
          <span>Contour interval</span>
          <select bind:value={s.interval}>
            {#each INTERVALS as v (v)}<option value={v}>{v}</option>{/each}
          </select>
        </label>
        <div class="field">
          <span>Units</span>
          {@render segmented('Units', UNITS, s.unit, (v) => (s.unit = v))}
        </div>
      </div>
      <div class="field-row">
        <label class="field">
          <span>Base elevation ({clean.unit})</span>
          <input type="number" min="0" max="2000" step={Number(clean.interval)} bind:value={s.base} />
        </label>
        <label class="field">
          <span>Relief (contours)</span>
          <input type="number" min="3" max="15" bind:value={s.relief} />
        </label>
      </div>
      {#if VIEWS.shows(clean.view, 'spots')}
        {@render check('Spot elevations only, for students to contour', s.spots, (v) => (s.spots = v))}
      {/if}
      {#if !spotsOnly}
        <div class="field">
          <span>Index contour</span>
          {@render segmented('Index contour', INDEX_EVERY, s.indexEvery, (v) => (s.indexEvery = v))}
        </div>
        <div class="field">
          <span>Contour labels</span>
          {@render segmented('Contour labels', CONTOUR_LABELS, s.labels, (v) => (s.labels = v))}
        </div>
      {/if}
      {@render check('Show the contour interval', s.showInterval, (v) => (s.showInterval = v))}
    </Section>

    <Section title={clean.view === 'profile' ? 'Points and profile' : 'Lettered points'} icon={MapPin} summary={pointSummary}>
      {#if !spotsOnly}
        <label class="field">
          <span>Lettered points{clean.view === 'profile' ? ' (from C)' : ''}</span>
          <input type="number" min="0" max="6" bind:value={s.points} />
        </label>
      {:else}
        <p class="note">Spot elevation maps have no lettered points.</p>
      {/if}
      {#if VIEWS.shows(clean.view, 'profile')}
        <div class="field">
          <span>Profile</span>
          {@render segmented('Profile', PROFILES, s.profile, (v) => (s.profile = v))}
        </div>
      {/if}
    </Section>

    <Section title="Map extras" icon={Compass} summary={extrasSummary}>
      <div class="field">
        <span>Scale bar</span>
        {@render segmented('Scale bar', SCALES, s.scale, (v) => (s.scale = v))}
      </div>
      {#if !spotsOnly && kind !== 'valley' && kind !== 'depression'}
        <div class="field">
          <span>Hilltop</span>
          {@render segmented('Hilltop', HILLTOPS, s.hilltop, (v) => (s.hilltop = v))}
        </div>
      {/if}
      {@render check('North arrow', s.north, (v) => (s.north = v))}
    </Section>

    <Section title="Chart title and answer key" icon={Type} summary={textSummary}>
      <FigureTextSettings bind:titleMode={s.titleMode} bind:title={s.title} bind:answerKey={s.answerKey} answer={answers.join(' · ')} />
    </Section>
  {/snippet}

  {#snippet figure()}
    <TopoFigure settings={clean} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .inputs { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.8rem; }
  .inputs .field, .inputs .check { margin-bottom: 0; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .seed { display: grid; grid-template-columns: 1fr auto; gap: 0.6rem; align-items: end; }
  .seed .btn-ghost { padding: 0.55rem 0.9rem; font-size: 0.92rem; }
  .note { margin: 0; }
  .readout { margin: 0; padding: 0.55rem 0.75rem; list-style: none; border-radius: 10px; background: var(--blue-soft); font-size: 0.85rem; font-weight: 600; }
  .readout li + li { margin-top: 0.2rem; }
  .segmented button { font-size: 0.8rem; }
</style>
