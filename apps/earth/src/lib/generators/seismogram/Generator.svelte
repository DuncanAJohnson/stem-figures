<script lang="ts">
  // Seismogram: one station's seismograph trace, or 2 to 4 stacked on one
  // time axis, with the P, S and surface-wave arrivals worked out from each
  // station's distance and the origin time through the travel-time table.
  // Arrivals and the S − P gap can be labeled, left blank or left off.
  import { Activity, Clock, Dices, Tag, Type } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import FigureTextSettings from '$lib/shared/FigureTextSettings.svelte'
  import ViewPicker from '$lib/shared/ViewPicker.svelte'
  import StartFrom from '$lib/shared/StartFrom.svelte'
  import { MAX_KM, minSec } from '$lib/quake/travelTime'
  import SeismogramFigure from './SeismogramFigure.svelte'
  import Thumb from './Thumb.svelte'
  import { CLOSE_KM, answerLines, arrivalsOf, originOf, timeText } from './figure'
  import {
    ARRIVAL_LABELS, AXES, GAP_MODES, MAX_NAME, MAX_STATIONS, MINOR_TICKS, NOISES, SPANS, STARTS, STATION_SLOTS, VIEWS,
    newSeed, seismogramSettings, startSettings, type StationIndex,
  } from './settings'

  const gen = generatorState(seismogramSettings, 'seismogram')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const answers = $derived(answerLines(clean))
  const list = $derived(arrivalsOf(clean))
  const shown = $derived(clean.view === 'one' ? STATION_SLOTS.slice(0, 1) : STATION_SLOTS.slice(0, clean.count))
  const badOrigin = $derived(clean.axis === 'clock' && originOf(clean) === null)
  const close = $derived(list.some((a) => a.km < CLOSE_KM))

  const AXIS_NAMES = { clock: 'Clock time', elapsed: 'Minutes after' }
  const ARRIVAL_NAMES = { none: 'None', ps: 'P and S', pss: 'P, S, surface', blank: 'Blank' }
  const GAP_NAMES = { none: 'None', text: 'Time', blank: 'Blank' }
  const NOISE_NAMES = { low: 'Low', medium: 'Medium' }
  const MINOR_NAMES = { '10': '10 s', '20': '20 s', '30': '30 s' }
  const SPAN_NAMES: Record<string, string> = Object.fromEntries(SPANS.map((v) => [v, v === 'auto' ? 'Fit the waves' : `${v} minutes`]))

  const key = <K extends string>(name: K, i: StationIndex) => `${name}${i + 1}` as `${K}${1 | 2 | 3 | 4}`

  const stationSummary = $derived(list.map((a) => `${a.name || 'Station'} ${a.km.toLocaleString('en-US')} km`).join(', '))
  const timeSummary = $derived(
    [clean.axis === 'clock' ? `Quake at ${clean.origin}` : 'Minutes after the quake', `ticks ${clean.minor} s`, clean.snap ? 'arrivals on ticks' : ''].filter(Boolean).join(', '),
  )
  const labelSummary = $derived(`Arrivals: ${ARRIVAL_NAMES[clean.arrivals]}; S − P: ${GAP_NAMES[clean.gap]}`)
  const waveSummary = $derived([clean.surface ? 'Surface waves' : 'No surface waves', `${NOISE_NAMES[clean.noise].toLowerCase()} noise`].join(', '))
  const textSummary = $derived(
    [clean.titleMode === 'text' && clean.title ? `“${clean.title}”` : 'No title', clean.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )
  const filename = $derived(
    (clean.titleMode === 'text' && clean.title.trim() ? clean.title.trim() : 'seismogram').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'seismogram',
  )
  const isStart = (partial: object) => gen.same(startSettings(partial), clean)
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

{#snippet thumb(view: (typeof VIEWS.ids)[number])}
  <Thumb {view} />
{/snippet}

<GeneratorPage name="Seismogram" {filename} {gen} {svg} settingsWidth={26}>
  {#snippet inputs()}
    <section class="stations">
      <div class="head-row">
        <h2 class="card-head">View</h2>
        <HelpTip id="seismogram-tip" label="Where the arrival times come from">
          Each station’s P and S arrival times come from its distance through the same travel-time table as the Earth
          Science Reference Tables graph. The S − P gap grows with distance. Surface waves start about when a wave moving
          3.7 km each second would get there. With “Arrivals on ticks” on, P and S are drawn on the nearest small tick.
        </HelpTip>
      </div>
      <ViewPicker views={VIEWS.list} bind:value={s.view} {thumb} />
      <StartFrom
        starts={STARTS[clean.view]}
        name={(x) => x.title}
        isOn={(x) => isStart(x.settings)}
        pick={(x) => gen.apply(startSettings(x.settings))}
      />

      {#if VIEWS.shows(clean.view, 'count')}
        <label class="field">
          <span>Stations</span>
          <select bind:value={s.count}>
            {#each [2, 3, 4].filter((n) => n <= MAX_STATIONS) as n (n)}<option value={n}>{n}</option>{/each}
          </select>
        </label>
      {/if}
      <div class="table">
        <span class="th">Station name</span><span class="th">Distance (km)</span>
        {#each shown as i (i)}
          <input type="text" aria-label="Station {i + 1} name" maxlength={MAX_NAME} placeholder="No name" bind:value={s[key('name', i)]} />
          <input type="number" aria-label="Station {i + 1} distance in km" min="0" max={MAX_KM} step="100" bind:value={s[key('km', i)]} />
        {/each}
      </div>
      {#if close}
        <p class="problem">Under {CLOSE_KM} km, P and S arrive less than half a minute apart and are hard to tell apart.</p>
      {/if}
      <ul class="readout">
        {#each list as a, i (i)}
          <li>{a.name || 'Station'}: P {timeText(clean, a.p)}, S {timeText(clean, a.s)}, S − P {minSec(a.s - a.p)}</li>
        {/each}
      </ul>
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Time axis" icon={Clock} summary={timeSummary}>
      <div class="field setting">
        <span>Axis shows</span>
        {@render segmented('Axis shows', AXES, AXIS_NAMES, s.axis, (v) => (s.axis = v))}
      </div>
      {#if clean.axis === 'clock'}
        <div class="fields">
          <label class="field">
            <span>Origin time</span>
            <input type="text" maxlength="8" placeholder="10:00:00" bind:value={s.origin} />
          </label>
          <label class="field">
            <span>Time zone</span>
            <input type="text" maxlength="12" placeholder="e.g. EST" bind:value={s.zone} />
          </label>
        </div>
        {#if badOrigin}<p class="problem">Type the origin time as hours, minutes and seconds, like 10:00:00 or 14:05:30.</p>{/if}
      {/if}
      <div class="field setting">
        <span>Small ticks every</span>
        {@render segmented('Small ticks every', MINOR_TICKS, MINOR_NAMES, s.minor, (v) => (s.minor = v))}
      </div>
      <label class="field setting">
        <span>Length of the axis</span>
        <select bind:value={s.span}>
          {#each SPANS as v (v)}<option value={v}>{SPAN_NAMES[v]}</option>{/each}
        </select>
      </label>
      {@render check('Arrivals on ticks (easier to read)', s.snap, (v) => (s.snap = v))}
      {@render check('Minute lines across the traces', s.grid, (v) => (s.grid = v))}
    </Section>

    <Section title="Labels" icon={Tag} summary={labelSummary}>
      <div class="field setting">
        <span>Arrival arrows</span>
        {@render segmented('Arrival arrows', ARRIVAL_LABELS, ARRIVAL_NAMES, s.arrivals, (v) => (s.arrivals = v))}
      </div>
      <div class="field setting">
        <span>S − P gap</span>
        {@render segmented('S − P gap', GAP_MODES, GAP_NAMES, s.gap, (v) => (s.gap = v))}
      </div>
    </Section>

    <Section title="Waves" icon={Activity} summary={waveSummary}>
      {@render check('Surface waves', s.surface, (v) => (s.surface = v))}
      <div class="field setting">
        <span>Background noise</span>
        {@render segmented('Background noise', NOISES, NOISE_NAMES, s.noise, (v) => (s.noise = v))}
      </div>
      <button type="button" class="btn-ghost shuffle" onclick={() => (s.seed = newSeed())}>
        <Dices size={18} aria-hidden="true" />New wiggles
      </button>
    </Section>

    <Section title="Chart title and answer key" icon={Type} summary={textSummary}>
      <FigureTextSettings bind:titleMode={s.titleMode} bind:title={s.title} bind:answerKey={s.answerKey} answer={answers.join(' · ')} />
    </Section>
  {/snippet}

  {#snippet figure()}
    <SeismogramFigure settings={clean} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .stations { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.75rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; min-width: 0; }
  .field input, .field select { font-weight: 400; }
  .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; align-items: start; margin-bottom: 0.75rem; }
  .table { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 0.4rem 0.5rem; align-items: center; }
  .th { font-weight: 600; font-size: 0.82rem; color: var(--muted); }
  .problem { margin: 0 0 0.75rem; font-size: 0.84rem; color: #b45309; }
  .stations .problem { margin: 0; }
  .readout { margin: 0; padding: 0.55rem 0.75rem; list-style: none; border-radius: 10px; background: var(--blue-soft); font-size: 0.85rem; font-weight: 600; }
  .readout li + li { margin-top: 0.2rem; }
  .setting { margin-bottom: 0.75rem; }
  .shuffle { width: 100%; padding: 0.55rem 1rem; font-size: 0.92rem; }
  .check { display: flex; align-items: flex-start; gap: 0.6rem; margin-bottom: 0.75rem; cursor: pointer; font-size: 0.9rem; }
  .check input { width: 1.1rem; height: 1.1rem; margin: 0.15rem 0 0; flex: none; accent-color: var(--blue); }
</style>
