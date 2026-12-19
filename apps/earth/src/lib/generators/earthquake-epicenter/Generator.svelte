<script lang="ts">
  // Earthquake Epicenter: three seismic stations on a map with a distance
  // scale, each with an optional circle at its distance from the epicenter,
  // all meeting at the epicenter; or the same stations as a table of P and S
  // arrival times, S − P and distance, any column left blank. A seed places a
  // new epicenter and stations; every time and distance comes from it.
  import { Dices, Map as MapIcon, Table, Type } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import FigureTextSettings from '$lib/shared/FigureTextSettings.svelte'
  import ViewPicker from '$lib/shared/ViewPicker.svelte'
  import StartFrom from '$lib/shared/StartFrom.svelte'
  import EpicenterFigure from './EpicenterFigure.svelte'
  import { answerLines } from './figure'
  import { STARTERS } from './presets'
  import {
    BASES, BASE_NAMES, CIRCLES, COLUMN_MODES, MARKS, MARK_NAMES, MAX_STATIONS, NAMINGS, ROUNDS, ROUND_NAMES, SQUARE_KMS, VIEWS,
    epicenterSettings, newSeed, stationNames, type EpicenterSettings, type View,
  } from './settings'
  import { parseClock } from '$lib/quake/travelTime'

  const gen = generatorState(epicenterSettings, 'earthquake-epicenter')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const answers = $derived(answerLines(clean))
  const shows = (key: string) => VIEWS.shows(clean.view, key)

  const full = (preset: Partial<EpicenterSettings>) => epicenterSettings.tidy({ ...epicenterSettings.defaults, seed: clean.seed, ...preset })
  /** A starting point keeps the current earthquake, so the map and table stay a pair. */
  const sameAs = (preset: Partial<EpicenterSettings>) => gen.same(clean, full(preset))
  const start = (preset: Partial<EpicenterSettings>) => gen.apply(full(preset))

  const NAMING_NAMES = { letters: 'A, B, C', numbers: '1, 2, 3', custom: 'Your own' }
  const CIRCLE_NAMES = { none: 'None', one: 'First', two: 'First two', all: 'All' }
  const COLUMN_NAMES = { text: 'Show', blank: 'Blank', none: 'None' }
  const SQUARE_NAMES = { '250': '250 km', '500': '500 km', '1000': '1,000 km' }
  const COLUMNS = [
    ['pCol', 'P-wave arrival'],
    ['sCol', 'S-wave arrival'],
    ['spCol', 'S − P time'],
    ['kmCol', 'Distance'],
  ] as const

  const thumbSettings = (view: View) =>
    epicenterSettings.tidy({ ...epicenterSettings.defaults, seed: clean.seed, view, circles: 'all', mark: 'star', kmCol: 'blank' })

  const mapSummary = $derived(
    [
      BASE_NAMES[clean.base],
      `${SQUARE_NAMES[clean.squareKm]} squares`,
      clean.circles === 'none' ? 'no circles' : `circles: ${CIRCLE_NAMES[clean.circles].toLowerCase()}`,
      clean.mark === 'none' ? 'epicenter not marked' : MARK_NAMES[clean.mark].toLowerCase(),
    ].join(', '),
  )
  const tableSummary = $derived(
    COLUMNS.filter(([k]) => clean[k] !== 'none')
      .map(([k, name]) => `${name}${clean[k] === 'blank' ? ' (blank)' : ''}`)
      .join(', ') || 'Station names only',
  )
  const textSummary = $derived(
    [clean.titleMode === 'text' && clean.title ? `“${clean.title}”` : 'No title', clean.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )
  const filename = $derived(
    (clean.titleMode === 'text' && clean.title.trim() ? clean.title.trim() : `earthquake-epicenter-${clean.view}`)
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'earthquake-epicenter',
  )
  const originOk = $derived(parseClock(s.origin) !== null)
</script>

{#snippet segmented(name: string, options: readonly string[], names: Record<string, string>, value: string, set: (v: any) => void, off?: (v: string) => boolean)}
  <div class="segmented" role="radiogroup" aria-label={name}>
    {#each options as option (option)}
      <button type="button" role="radio" aria-checked={value === option} class:on={value === option} disabled={off?.(option)} onclick={() => set(option)}>
        {names[option]}
      </button>
    {/each}
  </div>
{/snippet}

{#snippet thumb(view: View)}
  <EpicenterFigure settings={thumbSettings(view)} bare />
{/snippet}

<GeneratorPage name="Earthquake Epicenter" {filename} {gen} {svg} settingsWidth={26}>
  {#snippet inputs()}
    <section class="quake">
      <div class="head-row">
        <h2 class="card-head">View</h2>
        <HelpTip id="epicenter-tip" label="How the figure is worked out">
          The epicenter is placed first. Each station’s distance is a round 100 km whose S − P time lands on the rounding
          step, using the USGS travel times that match the reference-table graph. Each circle has that distance as its
          radius, so all of them meet at the epicenter. Stations are spread round it so the circles cross clearly.
        </HelpTip>
      </div>
      <ViewPicker views={VIEWS.list} bind:value={s.view} {thumb} />
      <StartFrom
        starts={STARTERS.filter((p) => p.view === clean.view)}
        name={(p) => p.name}
        isOn={(p) => sameAs(p.settings)}
        pick={(p) => start(p.settings)}
      />
      <button type="button" class="btn-ghost new" onclick={() => (s.seed = newSeed())}>
        <Dices size={18} aria-hidden="true" />New earthquake
      </button>
      <div class="field">
        <span>Stations</span>
        {@render segmented('Number of stations', ['1', '2', '3', '4'], { 1: '1', 2: '2', 3: '3', 4: '4' }, String(clean.count), (v) => (s.count = Math.min(MAX_STATIONS, Number(v))))}
      </div>
      <div class="field">
        <span>Station names</span>
        {@render segmented('Station names', NAMINGS, NAMING_NAMES, clean.naming, (v) => (s.naming = v), (v) => v === 'letters' && clean.mark === 'candidates')}
      </div>
      {#if clean.naming === 'custom'}
        <label class="field">
          <span>Names, separated by commas</span>
          <input type="text" maxlength="120" placeholder={stationNames({ ...clean, naming: 'letters' }).join(', ')} bind:value={s.names} />
        </label>
      {/if}
      {#if shows('round')}
        <div class="field">
          <span>Round times to</span>
          {@render segmented('Round times to', ROUNDS, ROUND_NAMES, s.round, (v) => (s.round = v))}
        </div>
      {/if}
    </section>
  {/snippet}

  {#snippet settings()}
    {#if clean.view === 'map'}
      <Section title="Map" summary={mapSummary} icon={MapIcon}>
        <div class="field">
          <span>Base map</span>
          {@render segmented('Base map', BASES, BASE_NAMES, s.base, (v) => (s.base = v))}
        </div>
        <div class="field">
          <span>Grid squares</span>
          {@render segmented('Grid squares', SQUARE_KMS, SQUARE_NAMES, s.squareKm, (v) => (s.squareKm = v))}
        </div>
        <div class="field">
          <span>Circles</span>
          {@render segmented('Circles', CIRCLES, CIRCLE_NAMES, clean.circles, (v) => (s.circles = v), (v) => (v === 'two' && clean.count < 3) || (v === 'one' && clean.count < 2))}
        </div>
        <div class="field">
          <span>Epicenter</span>
          {@render segmented('Epicenter mark', MARKS, MARK_NAMES, s.mark, (v) => (s.mark = v), (v) => v === 'candidates' && clean.count < 3)}
        </div>
        <label class="check">
          <input type="checkbox" bind:checked={s.radiusLabels} />
          <span>Distance labels</span>
        </label>
        <p class="note">On each circle, or after the station’s name when its circle isn’t drawn.</p>
      </Section>
    {:else}
      <Section title="Data table" summary={tableSummary} icon={Table}>
        {#each COLUMNS as [k, name] (k)}
          <div class="field">
            <span>{name}</span>
            {@render segmented(name, COLUMN_MODES, COLUMN_NAMES, s[k], (v) => (s[k] = v))}
          </div>
        {/each}
        <div class="field">
          <span>Origin time line</span>
          {@render segmented('Origin time line', COLUMN_MODES, COLUMN_NAMES, s.originMode, (v) => (s.originMode = v))}
        </div>
        <label class="field">
          <span>Earthquake origin time (h:mm:ss)</span>
          <input type="text" maxlength="8" bind:value={s.origin} aria-invalid={!originOk} />
        </label>
        {#if !originOk}<p class="problem">Type a time like 10:00:00. Until then the table uses 10:00:00.</p>{/if}
      </Section>
    {/if}

    <Section title="Chart title and answer key" icon={Type} summary={textSummary}>
      <FigureTextSettings bind:titleMode={s.titleMode} bind:title={s.title} bind:answerKey={s.answerKey} answer={answers.join(' · ')} />
    </Section>
  {/snippet}

  {#snippet figure()}
    <EpicenterFigure settings={clean} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); margin: 0; }
  .quake { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.75rem; }
  .quake .field { margin-bottom: 0; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .new { width: 100%; padding: 0.55rem 1rem; font-size: 0.92rem; display: flex; align-items: center; justify-content: center; gap: 0.4rem; }
  .field input { font-weight: 400; }
  .problem { margin: -0.4rem 0 0.6rem; font-size: 0.84rem; color: #b45309; }
</style>
