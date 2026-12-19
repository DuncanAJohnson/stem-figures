<script lang="ts">
  // Moon Orbit and Phases: the Moon's orbit seen from above the North Pole,
  // with Earth in the middle and the Moon at 8 (or 4) places, each half lit
  // toward the Sun. Sunlight comes from any side; positions can carry phase
  // names, letters, numbers or blank lines. The second view adds an outer
  // ring of the faces seen from Earth. Settings live in the page address.
  import { Globe, Moon, Orbit, Sun, Tag, Type } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import FigureTextSettings from '$lib/shared/FigureTextSettings.svelte'
  import ViewPicker from '$lib/shared/ViewPicker.svelte'
  import StartFrom from '$lib/shared/StartFrom.svelte'
  import { PHASES, type PhaseId } from '$lib/astro/lighting'
  import MoonOrbitDrawing from './MoonOrbitDrawing.svelte'
  import MoonOrbitFigure from './MoonOrbitFigure.svelte'
  import { answerLines, buildMoonOrbit } from './figure'
  import { STARTERS } from './presets'
  import {
    ECLIPSES, FACE_STYLES, MAIN_PHASES, MOON_STYLES, ORBIT_LINES, POSITION_COUNTS, POSITION_LABELS, SUN_SIDES, VIEWS,
    moonOrbitSettings, settingsFrom, type MoonOrbitSettings, type View,
  } from './settings'

  const gen = generatorState(moonOrbitSettings, 'moon-orbit')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const answers = $derived(answerLines(clean))
  const ring = $derived(clean.view === 'ring')
  const shows = (key: string) => VIEWS.shows(clean.view, key)

  const SUN_NAMES = { left: 'Left', right: 'Right', top: 'Top', bottom: 'Bottom' }
  const COUNT_NAMES = { '8': '8', '4': '4 (quarters)' }
  const LABEL_NAMES = { names: 'Names', letters: 'Letters', numbers: 'Numbers', blank: 'Blank', none: 'None' }
  const MOON_NAMES = { lit: 'Half lit', blank: 'Empty circles', hidden: 'Hidden' }
  const FACE_NAMES = { drawn: 'Drawn', blank: 'Empty circles' }
  const HEMI_NAMES = { northern: 'Northern', southern: 'Southern' }
  const LINE_NAMES = { dotted: 'Dotted', solid: 'Solid' }
  const ECLIPSE_NAMES = { none: 'None', lunar: 'Lunar', solar: 'Solar' }

  /** The phases at the positions, for "which is A" and the highlight. */
  const phasesHere = $derived(PHASES.filter((p) => clean.positions === '8' || MAIN_PHASES.includes(p.id)))
  const nameOf = (id: PhaseId) => PHASES.find((p) => p.id === id)!.name

  const sameAs = (preset: Partial<MoonOrbitSettings>) => gen.same(clean, settingsFrom(preset))
  const start = (preset: Partial<MoonOrbitSettings>) => gen.apply(settingsFrom(preset))

  const thumbs = Object.fromEntries(
    VIEWS.ids.map((v) => [v, buildMoonOrbit(settingsFrom({ view: v, labels: 'none', sunLabel: false, notToScale: false, rotation: false }))]),
  ) as Record<View, ReturnType<typeof buildMoonOrbit>>

  const sunSummary = $derived(`Sunlight from the ${clean.sun}, ${clean.positions} positions`)
  const labelSummary = $derived(
    [
      clean.labels === 'none' ? 'No position labels' : `Position ${LABEL_NAMES[clean.labels].toLowerCase()}`,
      (clean.labels === 'letters' || clean.labels === 'numbers') && clean.first !== 'new' && `${nameOf(clean.first).toLowerCase()} first`,
      clean.highlight !== 'none' && `${nameOf(clean.highlight).toLowerCase()} highlighted`,
    ]
      .filter(Boolean)
      .join(', '),
  )
  const moonSummary = $derived(
    [MOON_NAMES[clean.moons], ring && `faces ${FACE_NAMES[clean.faces].toLowerCase()}`, ring && `${HEMI_NAMES[clean.hemisphere]} Hemisphere`]
      .filter(Boolean)
      .join(', '),
  )
  const earthSummary = $derived(
    [clean.dayNight && 'Night side', clean.north && 'N', clean.rotation && 'spin arrow', clean.times && 'times of day'].filter(Boolean).join(', ') || 'Plain Earth',
  )
  const orbitSummary = $derived(
    [
      `${LINE_NAMES[clean.orbitLine]} orbit`,
      clean.orbitArrows ? 'arrows' : 'no arrows',
      clean.tides && 'tidal bulges',
      clean.eclipse !== 'none' && `${clean.eclipse} eclipse`,
    ]
      .filter(Boolean)
      .join(', '),
  )
  const textSummary = $derived(
    [clean.titleMode === 'text' && clean.title ? `“${clean.title}”` : 'No title', clean.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )
  const filename = $derived(
    (clean.titleMode === 'text' && clean.title.trim() ? clean.title.trim() : `moon-orbit-${clean.sun}`)
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'moon-orbit',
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

{#snippet field(name: string, options: readonly string[], names: Record<string, string>, value: string, set: (v: any) => void)}
  <div class="field">
    <span>{name}</span>
    {@render segmented(name, options, names, value, set)}
  </div>
{/snippet}

{#snippet check(label: string, value: boolean, set: (v: boolean) => void)}
  <label class="check">
    <input type="checkbox" checked={value} onchange={(e) => set(e.currentTarget.checked)} />
    <span>{label}</span>
  </label>
{/snippet}

{#snippet thumb(v: View)}
  <svg viewBox="0 0 {thumbs[v].width} {thumbs[v].height}" aria-hidden="true"><MoonOrbitDrawing fig={thumbs[v]} /></svg>
{/snippet}

<GeneratorPage name="Moon Orbit and Phases" {filename} {gen} {svg} settingsWidth={26}>
  {#snippet inputs()}
    <section class="view">
      <div class="head-row">
        <h2 class="card-head">View</h2>
        <HelpTip id="moon-orbit-tip" label="How the figure is drawn">
          The orbit is seen from above the North Pole, so the Moon goes counterclockwise. New moon sits between Earth and the
          Sun, and first quarter is a quarter turn counterclockwise from it. Every Moon on the orbit is half lit on the side
          facing the Sun. The outer ring shows how much of that lit half we see from Earth.
        </HelpTip>
      </div>
      <ViewPicker views={VIEWS.list} bind:value={s.view} {thumb} />
      <StartFrom
        starts={STARTERS[clean.view]}
        name={(p) => p.name}
        isOn={(p) => sameAs(p.settings)}
        pick={(p) => start({ ...p.settings, view: clean.view })}
      />
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Sunlight and positions" icon={Sun} summary={sunSummary} open>
      {@render field('Sunlight from', SUN_SIDES, SUN_NAMES, s.sun, (v) => (s.sun = v))}
      {@render field('Positions', POSITION_COUNTS, COUNT_NAMES, s.positions, (v) => (s.positions = v))}
      {@render check('“Sunlight” label', s.sunLabel, (v) => (s.sunLabel = v))}
    </Section>

    <Section title="Labels" icon={Tag} summary={labelSummary}>
      {@render field('Position labels', POSITION_LABELS, LABEL_NAMES, s.labels, (v) => (s.labels = v))}
      {#if clean.labels === 'letters' || clean.labels === 'numbers'}
        <label class="field">
          <span>Which position is {clean.labels === 'letters' ? 'A' : '1'}</span>
          <select bind:value={s.first}>
            {#each phasesHere as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
          </select>
        </label>
      {/if}
      <label class="field">
        <span>Highlight one position</span>
        <select bind:value={s.highlight}>
          <option value="none">None</option>
          {#each phasesHere as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
        </select>
      </label>
      {@render check('“Not drawn to scale” note', s.notToScale, (v) => (s.notToScale = v))}
    </Section>

    <Section title="Moons" icon={Moon} summary={moonSummary}>
      {@render field('Moons on the orbit', MOON_STYLES, MOON_NAMES, s.moons, (v) => (s.moons = v))}
      {#if shows('faces')}
        {@render field('Faces seen from Earth', FACE_STYLES, FACE_NAMES, s.faces, (v) => (s.faces = v))}
      {/if}
      {#if shows('hemisphere')}
        {@render field('Hemisphere for the outer ring', ['northern', 'southern'], HEMI_NAMES, s.hemisphere, (v) => (s.hemisphere = v))}
      {/if}
    </Section>

    <Section title="On Earth" icon={Globe} summary={earthSummary}>
      {@render check('Night side shaded', s.dayNight, (v) => (s.dayNight = v))}
      {@render check('“N” at the North Pole', s.north, (v) => (s.north = v))}
      {@render check('Rotation arrow', s.rotation, (v) => (s.rotation = v))}
      {@render check('Times of day (noon, sunset, midnight, sunrise)', s.times, (v) => (s.times = v))}
    </Section>

    <Section title="Orbit, tides and eclipses" icon={Orbit} summary={orbitSummary}>
      {@render field('Orbit line', ORBIT_LINES, LINE_NAMES, s.orbitLine, (v) => (s.orbitLine = v))}
      {@render check('Direction arrows (counterclockwise)', s.orbitArrows, (v) => (s.orbitArrows = v))}
      {@render check('Tidal bulges', s.tides, (v) => (s.tides = v))}
      {#if clean.tides}
        <p class="note">The bulges point at the highlighted Moon, or at new moon when none is highlighted.</p>
      {/if}
      {@render field('Eclipse shadow', ECLIPSES, ECLIPSE_NAMES, s.eclipse, (v) => (s.eclipse = v))}
    </Section>

    <Section title="Chart title and answer key" icon={Type} summary={textSummary}>
      <FigureTextSettings bind:titleMode={s.titleMode} bind:title={s.title} bind:answerKey={s.answerKey} answer={answers.join('; ')} />
    </Section>
  {/snippet}

  {#snippet figure()}
    <MoonOrbitFigure settings={clean} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .card-head { margin: 0; font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .view { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.75rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .field select { font-weight: 400; }
</style>
