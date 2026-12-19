<script lang="ts">
  // Latitude and Longitude: a globe with latitude and longitude lines at any
  // spacing, turned and tilted to any side, or the same grid seen from above
  // a pole or unrolled flat, with points plotted by their coordinates and
  // optional simplified continents; or the Polaris diagram, where the
  // altitude of Polaris equals the observer's latitude.
  import { Grid3x3, Map as MapIcon, MapPin, MessageSquare, Plus, RotateCw, Star, Tag, Trash2, Type } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import FigureTextSettings from '$lib/shared/FigureTextSettings.svelte'
  import ViewPicker from '$lib/shared/ViewPicker.svelte'
  import StartFrom from '$lib/shared/StartFrom.svelte'
  import LatLonFigure from './LatLonFigure.svelte'
  import { answerLines, buildLatLon } from './figure'
  import { STARTING_POINTS } from './presets'
  import {
    CALLOUTS, CALLOUT_MODES, CALLOUT_MODE_NAMES, CALLOUT_NAMES, CONTINENTS, CONTINENT_NAMES, LABEL_EVERY, LABEL_EVERY_NAMES,
    LAT_STEPS, LON_STEPS, MAX_POINTS, POINT_LABELS, POINT_LABEL_NAMES, POLARIS_ANGLES, POLARIS_ANGLE_NAMES, POLARIS_LABELS,
    VIEWS, calloutsOf, formatPoints, latLonSettings, parsePoints, type Callout, type PlotPoint, type View,
  } from './settings'

  const gen = generatorState(latLonSettings, 'latitude-longitude')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const fig = $derived(buildLatLon(clean))
  const answers = $derived(answerLines(clean))
  const shows = (key: string) => VIEWS.shows(clean.view, key)
  const starts = $derived(STARTING_POINTS.filter((p) => p.view === clean.view))

  // Points, edited one row at a time and written back to the address as "A 40N 30W; …".
  const points = $derived(parsePoints(clean.points))
  const setPoints = (list: PlotPoint[]) => (s.points = formatPoints(list))
  function editPoint(i: number, change: Partial<PlotPoint>) {
    setPoints(points.map((p, j) => (j === i ? { ...p, ...change } : p)))
  }
  /** Places worth finding, for each new point. */
  const SPOTS: [number, number][] = [[40, -30], [-30, 60], [60, 0], [0, 90], [-20, -60], [20, 120], [50, -100], [-40, 150]]
  function addPoint() {
    const used = new Set(points.map((p) => p.name))
    let k = 0
    while (used.has(String.fromCharCode(65 + k))) k++
    const [lat, lon] = SPOTS[points.length % SPOTS.length]
    setPoints([...points, { name: String.fromCharCode(65 + k), lat, lon }])
  }
  const degrees = (v: string, max: number) => {
    const n = Number(v)
    return v.trim() !== '' && Number.isFinite(n) ? Math.min(max, Math.abs(n)) : null
  }

  const callouts = $derived(calloutsOf(clean.callouts))
  function toggleCallout(c: Callout, on: boolean) {
    const set = new Set(callouts)
    if (on) set.add(c)
    else set.delete(c)
    s.callouts = [...set].join(',')
  }

  const STEP_NAME = (v: string) => (v === 'none' ? 'None' : `${v}°`)
  const gridSummary = $derived(
    clean.view === 'polaris'
      ? ''
      : [
          clean.latStep === 'none' ? 'No latitude lines' : `Latitude every ${clean.latStep}°`,
          clean.lonStep === 'none' ? 'no longitude lines' : `longitude every ${clean.lonStep}°`,
        ].join(', '),
  )
  const turnSummary = $derived(`Center ${Math.abs(clean.lon0)}°${clean.lon0 < 0 ? ' W' : clean.lon0 > 0 ? ' E' : ''}, tilt ${clean.tilt}°`)
  const labelSummary = $derived(
    `Latitude ${LABEL_EVERY_NAMES[clean.latLabels].toLowerCase()}, longitude ${LABEL_EVERY_NAMES[clean.lonLabels].toLowerCase()}, points by ${POINT_LABEL_NAMES[clean.pointLabels].toLowerCase()}`,
  )
  const calloutSummary = $derived(
    callouts.length ? `${callouts.length} as ${CALLOUT_MODE_NAMES[clean.calloutMode].toLowerCase()}` : 'None',
  )
  const polarisSummary = $derived(POLARIS_ANGLE_NAMES[clean.polarisAngles])
  const textSummary = $derived(
    [clean.titleMode === 'text' && clean.title ? `“${clean.title}”` : 'No title', clean.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )
  const filename = $derived(
    (clean.titleMode === 'text' && clean.title.trim() ? clean.title.trim() : `latitude-longitude-${clean.view}`)
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'latitude-longitude',
  )
  const hiddenNote = $derived(
    fig.hidden.length === 0
      ? ''
      : clean.view === 'pole'
        ? `${fig.hidden.join(', ')} ${fig.hidden.length === 1 ? 'is' : 'are'} in the other hemisphere, so ${fig.hidden.length === 1 ? 'it isn’t' : 'they aren’t'} on this map.`
        : `${fig.hidden.join(', ')} ${fig.hidden.length === 1 ? 'is' : 'are'} on the far side. Turn the globe to see ${fig.hidden.length === 1 ? 'it' : 'them'}.`,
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

{#snippet thumb(v: View)}
  <svg viewBox="0 0 120 72" fill="none" stroke="#1f2937" stroke-width="1.2">
    {#if v === 'globe'}
      <circle cx="60" cy="36" r="30" stroke-width="1.6" />
      <ellipse cx="60" cy="40" rx="30" ry="7" stroke-width="2" />
      <ellipse cx="60" cy="25" rx="24" ry="5" />
      <ellipse cx="60" cy="36" rx="12" ry="30" stroke-width="2" />
      <ellipse cx="60" cy="36" rx="24" ry="30" />
    {:else if v === 'pole'}
      <circle cx="60" cy="36" r="30" stroke-width="1.6" />
      <circle cx="60" cy="36" r="20" />
      <circle cx="60" cy="36" r="10" />
      <path d="M60 6V66M30 36H90M39 15 81 57M81 15 39 57" />
      <path d="M60 36V66" stroke-width="2.4" />
    {:else if v === 'flat'}
      <rect x="14" y="10" width="92" height="52" stroke-width="1.6" />
      <path d="M14 23H106M14 49H106M37 10V62M83 10V62" />
      <path d="M14 36H106M60 10V62" stroke-width="2.2" />
      <circle cx="44" cy="28" r="2.6" fill="#1f2937" stroke="none" />
    {:else}
      <circle cx="44" cy="44" r="22" stroke-width="1.6" />
      <path d="M18 44H70M44 18V70" stroke-dasharray="3 2" />
      <path d="M44 44 60 29M44 13 76 45" />
      <path d="M60 29V6" stroke-width="1.6" />
      <path d="M60 2l1.6 3.4 3.6.4-2.7 2.4.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.4 3.6-.4z" fill="#1f2937" stroke="none" />
    {/if}
  </svg>
{/snippet}

<GeneratorPage name="Latitude and Longitude" {filename} {gen} {svg} settingsWidth={25}>
  {#snippet inputs()}
    <section class="inputs">
      <div class="head-row">
        <h2 class="card-head">View</h2>
        <HelpTip id="latlon-tip" label="How the views are drawn">
          The globe is drawn as a photo of a real globe would show it, so lines, land and points on the far side are hidden.
          Above a pole, parallels are circles and meridians are spokes, with 0° at the bottom; looking down on the North
          Pole, east runs counterclockwise. The flat map spreads latitude and longitude evenly, like most Regents maps.
          Degree labels always say N, S, E or W.
        </HelpTip>
      </div>
      <ViewPicker views={VIEWS.list} bind:value={s.view} {thumb} />
      <StartFrom starts={starts} name={(p) => p.name} isOn={(p) => gen.same(p.settings, clean)} pick={(p) => gen.apply(p.settings)} />

      {#if shows('pole')}
        <div class="field">
          <span>Looking down on</span>
          {@render segmented('Pole', ['north', 'south'], { north: 'North Pole', south: 'South Pole' }, s.pole, (v) => (s.pole = v))}
        </div>
      {/if}

      {#if shows('observer')}
        <label class="field">
          <span>Observer’s latitude</span>
          <span class="slider">
            <input type="range" min="0" max="90" step="1" bind:value={s.observer} aria-label="Observer’s latitude" />
            <output>{clean.observer}° N</output>
          </span>
        </label>
        <p class="note">Northern Hemisphere only: Polaris can’t be seen from south of the Equator.</p>
      {/if}

      {#if shows('points')}
        <div class="points">
          <p class="subhead">Points</p>
          {#each points as p, i (i)}
            <div class="point-row">
              <input
                class="name"
                type="text"
                maxlength="2"
                aria-label="Point {i + 1} letter"
                value={p.name}
                onchange={(e) => editPoint(i, { name: e.currentTarget.value.replace(/[^A-Za-z]/g, '').toUpperCase() })}
              />
              <input
                type="number"
                min="0"
                max="90"
                step="any"
                aria-label="Point {p.name} latitude"
                value={Math.abs(p.lat)}
                oninput={(e) => {
                  const d = degrees(e.currentTarget.value, 90)
                  if (d !== null) editPoint(i, { lat: p.lat < 0 ? -d : d })
                }}
              />
              <select
                aria-label="Point {p.name} north or south"
                value={p.lat < 0 ? 'S' : 'N'}
                onchange={(e) => editPoint(i, { lat: e.currentTarget.value === 'S' ? -Math.abs(p.lat) : Math.abs(p.lat) })}
              >
                <option>N</option><option>S</option>
              </select>
              <input
                type="number"
                min="0"
                max="180"
                step="any"
                aria-label="Point {p.name} longitude"
                value={Math.abs(p.lon)}
                oninput={(e) => {
                  const d = degrees(e.currentTarget.value, 180)
                  if (d !== null) editPoint(i, { lon: p.lon < 0 ? -d : d })
                }}
              />
              <select
                aria-label="Point {p.name} east or west"
                value={p.lon < 0 ? 'W' : 'E'}
                onchange={(e) => editPoint(i, { lon: e.currentTarget.value === 'W' ? -Math.abs(p.lon) : Math.abs(p.lon) })}
              >
                <option>E</option><option>W</option>
              </select>
              <button
                type="button"
                class="icon-btn"
                aria-label="Remove point {p.name}"
                data-tip="Remove"
                onclick={() => setPoints(points.filter((_, j) => j !== i))}
              >
                <Trash2 size={16} />
              </button>
            </div>
          {/each}
          {#if points.length < MAX_POINTS}
            <button type="button" class="btn-ghost add" onclick={addPoint}><Plus size={17} aria-hidden="true" />Add a point</button>
          {/if}
          {#if hiddenNote}<p class="problem">{hiddenNote}</p>{/if}
        </div>
      {/if}
      {#each fig.notes as n (n)}<p class="problem">{n}</p>{/each}
    </section>
  {/snippet}

  {#snippet settings()}
    {#if shows('latStep')}
      <Section title="Grid" icon={Grid3x3} summary={gridSummary}>
        <label class="field">
          <span>Latitude lines every</span>
          <select bind:value={s.latStep}>
            {#each LAT_STEPS as v (v)}<option value={v}>{STEP_NAME(v)}</option>{/each}
          </select>
        </label>
        <label class="field">
          <span>Longitude lines every</span>
          <select bind:value={s.lonStep}>
            {#each LON_STEPS as v (v)}<option value={v}>{STEP_NAME(v)}</option>{/each}
          </select>
        </label>
        <label class="check"><input type="checkbox" bind:checked={s.bold} />Equator and Prime Meridian bold</label>
        <label class="check"><input type="checkbox" bind:checked={s.special} />Tropics and Arctic and Antarctic Circles</label>
        {#if shows('back')}
          <label class="check"><input type="checkbox" bind:checked={s.back} />Faint dashed lines on the far side</label>
        {/if}
      </Section>
    {/if}

    {#if shows('lon0')}
      <Section title="Turn the globe" icon={RotateCw} summary={turnSummary}>
        <label class="field">
          <span>Longitude facing you</span>
          <span class="slider">
            <input type="range" min="-180" max="180" step="5" bind:value={s.lon0} aria-label="Longitude facing you" />
            <output>{Math.abs(clean.lon0)}°{clean.lon0 < 0 ? ' W' : clean.lon0 > 0 ? ' E' : ''}</output>
          </span>
        </label>
        <label class="field">
          <span>Tilt toward you</span>
          <span class="slider">
            <input type="range" min="-40" max="40" step="1" bind:value={s.tilt} aria-label="Tilt toward you" />
            <output>{clean.tilt}°</output>
          </span>
        </label>
        <p class="note">Tilt above 0° shows the North Pole; below 0° shows the South Pole.</p>
      </Section>
    {/if}

    {#if shows('latLabels')}
      <Section title="Labels" icon={Tag} summary={labelSummary}>
        <div class="field">
          <span>Latitude labels</span>
          {@render segmented('Latitude labels', LABEL_EVERY, LABEL_EVERY_NAMES, s.latLabels, (v) => (s.latLabels = v))}
        </div>
        <div class="field">
          <span>Longitude labels</span>
          {@render segmented('Longitude labels', LABEL_EVERY, LABEL_EVERY_NAMES, s.lonLabels, (v) => (s.lonLabels = v))}
        </div>
        <div class="field">
          <span>Label points with</span>
          {@render segmented('Point labels', POINT_LABELS, POINT_LABEL_NAMES, s.pointLabels, (v) => (s.pointLabels = v))}
        </div>
      </Section>
    {/if}

    {#if shows('continents')}
      <Section title="Continents" icon={MapIcon} summary={CONTINENT_NAMES[clean.continents]}>
        {@render segmented('Continents', CONTINENTS, CONTINENT_NAMES, s.continents, (v) => (s.continents = v))}
        <p class="note small">Simplified outlines, to recognize the land, not to read a coastline to the degree.</p>
      </Section>
    {/if}

    {#if shows('callouts')}
      <Section title="Callouts" icon={MessageSquare} summary={calloutSummary}>
        {#each CALLOUTS as c (c)}
          <label class="check">
            <input type="checkbox" checked={callouts.includes(c)} onchange={(e) => toggleCallout(c, e.currentTarget.checked)} />
            {CALLOUT_NAMES[c]}
          </label>
        {/each}
        <div class="field mode">
          <span>Show them as</span>
          {@render segmented('Callouts as', CALLOUT_MODES, CALLOUT_MODE_NAMES, s.calloutMode, (v) => (s.calloutMode = v))}
        </div>
      </Section>
    {/if}

    {#if shows('polarisAngles')}
      <Section title="Polaris" icon={Star} summary={polarisSummary} open>
        <label class="field">
          <span>Angles</span>
          <select bind:value={s.polarisAngles}>
            {#each POLARIS_ANGLES as v (v)}<option value={v}>{POLARIS_ANGLE_NAMES[v]}</option>{/each}
          </select>
        </label>
        <div class="field">
          <span>Names (Polaris, Observer, Horizon, Equator, axis)</span>
          {@render segmented('Names', POLARIS_LABELS, { text: 'Text', blank: 'Blank lines', none: 'None' }, s.polarisLabels, (v) => (s.polarisLabels = v))}
        </div>
      </Section>
    {/if}

    <Section title="Chart title and answer key" icon={Type} summary={textSummary}>
      <FigureTextSettings
        bind:titleMode={s.titleMode}
        bind:title={s.title}
        bind:answerKey={s.answerKey}
        answer={answers.join(' · ') || 'No points to answer'}
      />
    </Section>
  {/snippet}

  {#snippet figure()}
    <LatLonFigure settings={clean} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .inputs { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.75rem; }
  .inputs .field { margin-bottom: 0; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .points { display: flex; flex-direction: column; gap: 0.45rem; }
  .points .subhead { margin: 0.25rem 0 0; }
  .point-row { display: grid; grid-template-columns: 2.6rem minmax(0, 1fr) 3.4rem minmax(0, 1fr) 3.4rem 2.4rem; gap: 0.3rem; align-items: center; }
  .point-row input, .point-row select { padding: 0.4rem 0.35rem; }
  .point-row .name { text-align: center; font-weight: 700; }
  .add { padding: 0.5rem 1rem; font-size: 0.9rem; }
  .problem { margin: 0; font-size: 0.84rem; color: #b45309; }
  .note { margin: 0; }
  .note.small { margin-top: 0.6rem; }
  .mode { margin-top: 0.6rem; }
</style>
