<script lang="ts">
  // Seasons: Earth at 4 or 8 places around the Sun seen from the side or
  // from above the North Pole, or one Earth up close in parallel rays on a
  // solstice or equinox, with any axial tilt from 0° to 90°. Axes stay
  // parallel, the Tropics and polar circles follow the tilt, and the answer
  // key gives both hemispheres' seasons.
  import { Globe, Sun, Tag, Type } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import FigureTextSettings from '$lib/shared/FigureTextSettings.svelte'
  import ViewPicker from '$lib/shared/ViewPicker.svelte'
  import StartFrom from '$lib/shared/StartFrom.svelte'
  import SeasonsFigure from './SeasonsFigure.svelte'
  import { answerLines } from './figure'
  import {
    DATES, DATE_NAMES, HEMISPHERES, HEMISPHERE_NAMES, LABELS, LABEL_NAMES, MAX_TILT, POSITIONS, RAYS, RAY_NAMES, SEASON_VIEWS, STARTERS,
    roundHalf, seasonsSettings, starterSettings, type SeasonView, type Starter,
  } from './settings'

  const gen = generatorState(seasonsSettings, 'seasons')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const shows = (key: string) => SEASON_VIEWS.shows(clean.view, key)
  const orbit = $derived(clean.view !== 'one')
  const answers = $derived(answerLines(clean))

  const isStarter = (st: Starter) => gen.same(clean, starterSettings(st))
  const viewStarters = $derived(STARTERS.filter((st) => st.view === clean.view))
  /** The thumbnail for each view: its first starting point, without words. */
  const thumbs = Object.fromEntries(
    SEASON_VIEWS.ids.map((v) => {
      const st = STARTERS.find((x) => x.view === v)!
      return [v, seasonsSettings.tidy({ ...starterSettings(st), labels: 'none', calloutPole: false, calloutEquator: false, lats: '', answerKey: false, compare: false })]
    }),
  ) as Record<SeasonView, typeof clean>

  const earthSummary = $derived(
    [`Tilt ${clean.tilt}°`, orbit ? `${clean.positions} positions` : DATE_NAMES[clean.date], !orbit && clean.compare && `and ${clean.tilt2}°`]
      .filter(Boolean)
      .join(', '),
  )
  const labelSummary = $derived(
    orbit
      ? clean.labels === 'names'
        ? `Season names (${HEMISPHERE_NAMES[clean.names]})`
        : LABEL_NAMES[clean.labels]
      : [clean.calloutPole && 'North Pole', clean.calloutEquator && 'Equator', clean.calloutCircle && 'circle of illumination', clean.lats.trim() && 'lettered latitudes']
          .filter(Boolean)
          .join(', ')
          .replace(/^./, (c) => c.toUpperCase()) || 'No labels',
  )
  const lineSummary = $derived(
    [
      clean.night && 'Night side',
      clean.equator && shows('equator') && 'Equator',
      clean.tropics && shows('tropics') && 'Tropics',
      clean.polar && 'polar circles',
      clean.axis && 'axis',
      !orbit && clean.rays !== 'off' && 'rays',
      orbit && clean.arrows && 'orbit arrows',
    ]
      .filter(Boolean)
      .join(', ')
      .replace(/^./, (c) => c.toUpperCase()) || 'Nothing extra',
  )
  const textSummary = $derived(
    [clean.titleMode === 'text' && clean.title ? `“${clean.title}”` : 'No title', clean.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )
  const filename = $derived(
    (clean.titleMode === 'text' && clean.title.trim() ? clean.title.trim() : `seasons-${clean.view}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'seasons',
  )
</script>

{#snippet segmented(name: string, options: readonly string[], names: Record<string, string>, value: string, set: (v: any) => void)}
  <div class="segmented" role="radiogroup" aria-label={name}>
    {#each options as option (option)}
      <button type="button" role="radio" aria-checked={value === option} class:on={value === option} onclick={() => set(option)}>
        {names[option]}
      </button>
    {/each}
  </div>
{/snippet}

{#snippet check(label: string, value: boolean, set: (v: boolean) => void)}
  <label class="check">
    <input type="checkbox" checked={value} onchange={(e) => set(e.currentTarget.checked)} />
    <span>{label}</span>
  </label>
{/snippet}

{#snippet tiltField(name: string, value: number, set: (v: number) => void)}
  <div class="field">
    <span>{name}</span>
    <span class="slider">
      <input type="range" min="0" max={MAX_TILT} step="0.5" {value} aria-label={name} oninput={(e) => set(Number(e.currentTarget.value))} />
      <input
        class="num"
        type="number"
        min="0"
        max={MAX_TILT}
        step="0.5"
        {value}
        aria-label="{name} in degrees"
        onchange={(e) => set(roundHalf(Math.min(MAX_TILT, Math.max(0, Number(e.currentTarget.value) || 0))))}
      />°
    </span>
  </div>
{/snippet}

{#snippet thumb(v: SeasonView)}
  <SeasonsFigure settings={thumbs[v]} />
{/snippet}

<GeneratorPage name="Seasons" {filename} {gen} {svg} settingsWidth={25}>
  {#snippet inputs()}
    <section class="views">
      <div class="head-row">
        <h2 class="card-head">View</h2>
        <HelpTip id="seasons-tip" label="How the figure is drawn">
          Every axis points the same way in space, toward Polaris, so it leans toward the Sun in June, away in December and
          sideways at the equinoxes. The orbit is a near-circle with the Sun in the middle; Earth goes counterclockwise as seen from
          above the North Pole. The Tropics sit at the tilt and the polar circles at 90° minus the tilt, and the night side is the
          half facing away from the Sun.
        </HelpTip>
      </div>
      <ViewPicker views={SEASON_VIEWS.list} bind:value={s.view} {thumb} />
      <StartFrom starts={viewStarters} name={(st) => st.name} isOn={isStarter} pick={(st) => gen.apply(starterSettings(st))} />
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Earth" icon={Globe} summary={earthSummary} open>
      {@render tiltField(clean.compare && !orbit ? 'Axial tilt (left Earth)' : 'Axial tilt', s.tilt, (v) => (s.tilt = v))}
      {#if shows('date')}
        <div class="field">
          <span>Date</span>
          {@render segmented('Date', DATES, DATE_NAMES, s.date, (v) => (s.date = v))}
        </div>
      {/if}
      {#if shows('compare')}
        {@render check('A second Earth at another tilt', s.compare, (v) => (s.compare = v))}
        {#if s.compare}{@render tiltField('Axial tilt (right Earth)', s.tilt2, (v) => (s.tilt2 = v))}{/if}
      {/if}
      {#if shows('positions')}
        <div class="field">
          <span>Positions</span>
          {@render segmented('Positions', POSITIONS, { '4': '4', '8': '8' }, s.positions, (v) => (s.positions = v))}
        </div>
      {/if}
    </Section>

    <Section title="Labels" icon={Tag} summary={labelSummary}>
      {#if shows('labels')}
        <div class="field">
          <span>Each position</span>
          {@render segmented('Position labels', LABELS, LABEL_NAMES, s.labels, (v) => (s.labels = v))}
        </div>
        {#if clean.labels === 'letters'}
          <div class="field">
            <span>Which position is A</span>
            {@render segmented('Which position is A', DATES, DATE_NAMES, s.first, (v) => (s.first = v))}
          </div>
        {/if}
        {#if clean.labels === 'names'}
          <div class="field">
            <span>Season names for</span>
            {@render segmented('Season names for', HEMISPHERES, HEMISPHERE_NAMES, s.names, (v) => (s.names = v))}
          </div>
        {/if}
      {/if}
      {#if shows('calloutPole')}
        <p class="field-label">Callouts</p>
        {@render check(orbit ? 'N at each North Pole' : 'North Pole', s.calloutPole, (v) => (s.calloutPole = v))}
      {/if}
      {#if shows('calloutEquator')}
        {@render check('Equator', s.calloutEquator, (v) => (s.calloutEquator = v))}
        {@render check('Circle of illumination', s.calloutCircle, (v) => (s.calloutCircle = v))}
      {/if}
      {#if shows('lats')}
        <label class="field">
          <span>Lettered latitudes</span>
          <input type="text" maxlength="80" placeholder="e.g. A 66.5N, B 23.5N, C 0, D 40S" bind:value={s.lats} />
        </label>
        <p class="note">Points on the side facing you. The answer key gives each one’s day length and noon Sun height.</p>
      {/if}
    </Section>

    <Section title="Lines and light" icon={Sun} summary={lineSummary}>
      {@render check('Night side shaded', s.night, (v) => (s.night = v))}
      {#if shows('equator')}
        {@render check('Equator', s.equator, (v) => (s.equator = v))}
        {@render check(`Tropics (${clean.tilt}° N and S)`, s.tropics, (v) => (s.tropics = v))}
      {/if}
      {@render check(`Arctic and Antarctic Circles (${roundHalf(90 - clean.tilt)}° N and S)`, s.polar, (v) => (s.polar = v))}
      {@render check(clean.view === 'above' ? 'North Pole dot' : 'Axis', s.axis, (v) => (s.axis = v))}
      {#if shows('polaris') && clean.axis}
        {@render check('Arrow toward Polaris', s.polaris, (v) => (s.polaris = v))}
      {/if}
      {#if shows('rays')}
        <div class="field">
          <span>Sun’s rays</span>
          {@render segmented('Sun’s rays', RAYS, RAY_NAMES, s.rays, (v) => (s.rays = v))}
        </div>
      {/if}
      {#if shows('arrows')}
        {@render check('Orbit arrows (counterclockwise)', s.arrows, (v) => (s.arrows = v))}
        {@render check('Perihelion and aphelion marks', s.perihelion, (v) => (s.perihelion = v))}
      {/if}
    </Section>

    <Section title="Chart title and answer key" icon={Type} summary={textSummary}>
      <FigureTextSettings bind:titleMode={s.titleMode} bind:title={s.title} bind:answerKey={s.answerKey} answer={answers[0] + (answers.length > 1 ? ' …' : '')} />
    </Section>
  {/snippet}

  {#snippet figure()}
    <SeasonsFigure settings={clean} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .views { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.7rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); margin: 0; }
  .field-label { margin: 0.2rem 0 0.4rem; font-weight: 700; font-size: 0.88rem; }
  .views .field-label { margin: 0.2rem 0 0; }
  .segmented { flex-wrap: wrap; }
  .num { width: 5rem; }
</style>
