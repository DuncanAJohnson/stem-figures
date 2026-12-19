<script lang="ts">
  // Orbit and Eccentricity: one orbit as an ellipse with the Sun at a focus,
  // printed so its major axis is a set number of centimeters long and a
  // student's ruler gives back e = d ÷ L. Adds d and L arrows, lettered
  // planet positions, Kepler's equal-area wedges and part labels.
  import StartFrom from '$lib/shared/StartFrom.svelte'
  import { ChartPie, CircleDot, RotateCw, Ruler, Sun, Tag, Type } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import LabelField from '$shared/LabelField.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import FigureTextSettings from '$lib/shared/FigureTextSettings.svelte'
  import { ORBIT_PRESETS } from '$lib/astro/ellipse'
  import OrbitFigure from './OrbitFigure.svelte'
  import { answerLines, buildOrbit, cmText, measurements, printInches } from './figure'
  import {
    FOCUS_MARKS, FOCUS_MARK_NAMES, MAX_CM, MAX_E, MEASURES, MEASURE_NAMES, MIN_CM, ORIENTATIONS, ORIENTATION_NAMES, PARTS, PART_NAMES,
    PART_WORDS, PLANETS, SUN_AT, SUN_AT_NAMES, WEDGE_COUNTS, orbitSettings, type Part, type Planet,
  } from './settings'
  import { STARTS, settingsFor, startOf } from './starts'

  const gen = generatorState(orbitSettings, 'orbit-eccentricity')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const fig = $derived(buildOrbit(clean))
  const answers = $derived(answerLines(clean))
  const m = $derived(measurements(clean))
  const inches = $derived(printInches(clean, fig))
  const startId = $derived(startOf(clean, orbitSettings.defaults))

  function chooseStart(id: string) {
    const start = STARTS.find((x) => x.id === id)
    if (start) Object.assign(s, settingsFor(start, orbitSettings.defaults, gen.snapshot()))
  }
  function choosePlanet(p: Planet) {
    s.planet = p
    if (p !== 'custom') s.e = ORBIT_PRESETS[p].e
  }
  const planetOption = (p: Planet) => (p === 'custom' ? 'Typed in' : `${ORBIT_PRESETS[p].name} (${ORBIT_PRESETS[p].e.toFixed(3)})`)

  const modeKey = (p: Part) => `${p}Mode` as const
  const textKey = (p: Part) => `${p}Text` as const
  /** The parts whose labels apply to this figure. */
  const parts = $derived(PARTS.filter((p) => (p !== 'sun' || clean.sunAt !== 'none') && (p !== 'axis' || clean.axis)))

  const sunSummary = $derived(`${clean.sunAt === 'none' ? 'No Sun' : `Sun at the ${clean.sunAt} focus`}, foci as ${FOCUS_MARK_NAMES[clean.focus].toLowerCase()}`)
  const measureSummary = $derived(
    [clean.axis ? 'Major axis' : 'No major axis', clean.measure === 'none' ? 'no arrows' : MEASURE_NAMES[clean.measure].replace(/^W/, 'w'), clean.checkBar ? '1 cm bar' : 'no 1 cm bar'].join(', '),
  )
  const positionSummary = $derived(
    [clean.positions ? `${clean.positions} positions` : 'No positions', clean.wedges ? `${clean.wedgeCount} equal-area wedges` : 'no wedges'].join(', '),
  )
  const labelSummary = $derived(
    parts.filter((p) => clean[modeKey(p)] !== 'none').map((p) => PART_NAMES[p]).join(', ') || 'No labels',
  )
  const textSummary = $derived(
    [clean.titleMode === 'text' && clean.title ? `“${clean.title}”` : 'No title', clean.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )
  const filename = $derived(
    (clean.titleMode === 'text' && clean.title.trim() ? clean.title.trim() : `orbit-e-${clean.e.toFixed(3)}`)
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'orbit',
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

<GeneratorPage name="Orbit and Eccentricity" {filename} {gen} {svg} settingsWidth={25} printWidth={Math.min(7.5, inches)}>
  {#snippet inputs()}
    <section class="orbit">
      <div class="head-row">
        <h2 class="card-head">Orbit</h2>
        <HelpTip id="orbit-tip" label="How the orbit is drawn">
          Eccentricity is the distance between the foci (d) divided by the length of the major axis (L), rounded to the
          thousandth. The Sun sits at one focus, never the middle. The figure prints so the major axis is the length you set,
          so students can measure d and L with a ruler; the 1 cm bar shows whether the printer kept the size.
        </HelpTip>
      </div>
      <StartFrom starts={STARTS} name={(x) => x.name} isOn={(x) => startId === x.id} pick={(x) => chooseStart(x.id)} />
      <label class="field">
        <span>Eccentricity from</span>
        <select value={clean.planet} onchange={(e) => choosePlanet(e.currentTarget.value as Planet)}>
          {#each PLANETS as p (p)}<option value={p}>{planetOption(p)}</option>{/each}
        </select>
      </label>
      <div class="fields">
        <label class="field">
          <span>Eccentricity (e)</span>
          <input
            type="number" min="0" max={MAX_E} step="0.001" value={clean.e}
            oninput={(e) => {
              const v = e.currentTarget.valueAsNumber
              if (Number.isFinite(v)) { s.planet = 'custom'; s.e = v }
            }}
          />
        </label>
        <label class="field">
          <span>Major axis (cm)</span>
          <input type="number" min={MIN_CM} max={MAX_CM} step="0.5" bind:value={s.cm} />
        </label>
      </div>
      <ul class="readout">
        <li>e = d ÷ L = {cmText(m.d)} ÷ {cmText(m.L)} = {m.e.toFixed(3)}</li>
        {#if m.eRuler !== m.e}
          <li class="note">Measured to the nearest millimeter, d is {cmText(m.dRuler)}, so students get e = {m.eRuler.toFixed(3)}. A longer major axis gets closer.</li>
        {/if}
        {#if inches > 7.5}
          <li class="note warn">Too wide to print at true size: it prints smaller. Try vertical, or a shorter major axis.</li>
        {/if}
      </ul>
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Sun and foci" icon={Sun} summary={sunSummary}>
      <div class="field setting">
        <span>Sun at</span>
        {@render segmented('Sun at', SUN_AT, SUN_AT_NAMES, s.sunAt, (v) => (s.sunAt = v))}
      </div>
      <div class="field setting">
        <span>Focus marks</span>
        {@render segmented('Focus marks', FOCUS_MARKS, FOCUS_MARK_NAMES, s.focus, (v) => (s.focus = v))}
      </div>
    </Section>

    <Section title="Measuring" icon={Ruler} summary={measureSummary}>
      <div class="field setting">
        <span>d and L arrows</span>
        {@render segmented('d and L arrows', MEASURES, MEASURE_NAMES, s.measure, (v) => (s.measure = v))}
      </div>
      {@render check('Major axis drawn (gives part of the answer away)', s.axis, (v) => (s.axis = v))}
      {@render check('1 cm check bar', s.checkBar, (v) => (s.checkBar = v))}
    </Section>

    <Section title="Positions and equal areas" icon={ChartPie} summary={positionSummary}>
      <div class="fields setting">
        <label class="field">
          <span>Planet positions</span>
          <select bind:value={s.positions}>
            {#each [0, 1, 2, 3, 4, 5, 6, 7, 8] as n (n)}<option value={n}>{n === 0 ? 'None' : n}</option>{/each}
          </select>
        </label>
        {#if clean.positions}
          <div class="field">
            <span>Labeled</span>
            {@render segmented('Positions labeled', ['letters', 'names'], { letters: 'A, B, C', names: 'Named' }, s.positionLabels, (v) => (s.positionLabels = v))}
          </div>
        {/if}
      </div>
      {#if clean.positions && clean.positionLabels === 'names'}
        <p class="hint">Perihelion and aphelion are named; the rest are lettered.</p>
      {/if}
      {@render check('Equal-area wedges (Kepler’s second law)', s.wedges, (v) => (s.wedges = v))}
      {#if clean.wedges}
        <div class="fields setting">
          <div class="field">
            <span>Wedges</span>
            {@render segmented('Wedges', WEDGE_COUNTS, { 2: '2', 3: '3' }, s.wedgeCount, (v) => (s.wedgeCount = v))}
          </div>
        </div>
        {@render check('Label them Area 1, Area 2…', s.wedgeLabels, (v) => (s.wedgeLabels = v))}
      {/if}
    </Section>

    <Section title="Orientation" icon={RotateCw} summary={ORIENTATION_NAMES[clean.orientation]}>
      {@render segmented('Orientation', ORIENTATIONS, ORIENTATION_NAMES, s.orientation, (v) => (s.orientation = v))}
      <p class="hint">Turned, students have to find the major axis themselves.</p>
    </Section>

    <Section title="Labels" icon={Tag} summary={labelSummary}>
      {#each parts as p (p)}
        <div class="field setting">
          <span>{PART_NAMES[p]}</span>
          <LabelField name="{PART_NAMES[p]} label" placeholder={PART_WORDS[p]} bind:mode={s[modeKey(p)]} bind:text={s[textKey(p)]} />
        </div>
      {/each}
      {#if !clean.axis}<p class="hint">Turn on the major axis (under Measuring) to label it.</p>{/if}
    </Section>

    <Section title="Chart title and answer key" icon={Type} summary={textSummary}>
      <FigureTextSettings bind:titleMode={s.titleMode} bind:title={s.title} bind:answerKey={s.answerKey} answer={answers.join(' · ')} />
    </Section>
  {/snippet}

  {#snippet figure()}
    <OrbitFigure settings={clean} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .orbit { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.75rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; min-width: 0; }
  .field input, .field select { font-weight: 400; }
  .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; align-items: start; }
  .readout { margin: 0; padding: 0.55rem 0.75rem; list-style: none; border-radius: 10px; background: var(--blue-soft); font-size: 0.85rem; font-weight: 600; }
  .readout li + li { margin-top: 0.3rem; }
  .readout .note { font-weight: 400; }
  .readout .warn { color: #b45309; }
  .setting { margin-bottom: 0.75rem; }
  .hint { margin: 0 0 0.75rem; color: var(--muted); font-size: 0.82rem; }
  .hint:last-child { margin-bottom: 0; }
  .check { display: flex; align-items: flex-start; gap: 0.6rem; margin-bottom: 0.75rem; cursor: pointer; font-size: 0.9rem; }
  .check:last-child { margin-bottom: 0; }
  .check input { width: 1.1rem; height: 1.1rem; margin: 0.15rem 0 0; flex: none; accent-color: var(--blue); }
</style>
