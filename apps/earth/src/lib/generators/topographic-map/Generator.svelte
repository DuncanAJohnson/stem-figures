<script lang="ts">
  // Topographic Map: contour lines traced from seeded land (one hill, two
  // peaks, a ridge, a stream valley, a hill with a depression, or a steep
  // side), with index contours bold and labeled, hilltop ×'s, hachures,
  // lettered points the teacher places by clicking the map, and either the
  // map alone or the map with line A–B and a profile grid under it.
  import { radioKeys, radioTabIndex } from '$lib/shared/radio'
  import { Dices, Layers, MapPin, Compass, Type, X } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import FigureTextSettings from '$lib/shared/FigureTextSettings.svelte'
  import ViewPicker from '$lib/shared/ViewPicker.svelte'
  import Thumb from './Thumb.svelte'
  import TopoFigure from './TopoFigure.svelte'
  import type { Point } from '$lib/shared/geom'
  import { answerLines, buildTopo, elevationOf, MIN_LINE, terrainOf } from './figure'
  import {
    CONTOUR_LABELS, HILLTOPS, INDEX_EVERY, INTERVALS, MAX_POINTS, PROFILES, SCALES, STEEP_SIDES, TERRAIN_CHOICES, TERRAIN_NAMES, UNITS, VIEWS,
    newSeed, readSpots, topoSettings, writeSpots, type Spot,
  } from './settings'

  const gen = generatorState(topoSettings, 'topographic-map')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const kind = $derived(terrainOf(clean.terrain, clean.seed))
  const spotsOnly = $derived(clean.view === 'map' && clean.spots)
  const fig = $derived(buildTopo(clean))
  const answers = $derived(answerLines(clean, fig))
  const profileView = $derived(clean.view === 'profile')

  // Clicks on the map add the next lettered point, or, after "Draw line A–B", set the line's two ends.
  let drawingLine = $state(false)
  let lineStart = $state<Spot | null>(null)
  let tooShort = $state(false)
  const spots = $derived(readSpots(clean.points))

  function pick(at: Point) {
    const spot = { x: Math.round(at.x), y: Math.round(at.y) }
    if (drawingLine && profileView) {
      if (!lineStart) return void (lineStart = spot)
      if (Math.hypot(spot.x - lineStart.x, spot.y - lineStart.y) < MIN_LINE) return void (tooShort = true)
      s.line = writeSpots([lineStart, spot], 2)
      return stopLine()
    }
    if (spots.length < MAX_POINTS) s.points = writeSpots([...spots, spot])
  }
  function startLine() {
    drawingLine = true
    lineStart = null
    tooShort = false
  }
  function stopLine() {
    drawingLine = false
    lineStart = null
    tooShort = false
  }
  const removePoint = (i: number) => (s.points = writeSpots(spots.filter((_, k) => k !== i)))

  const contourSummary = $derived(
    spotsOnly
      ? `Spot elevations, ${clean.interval} ${clean.unit} interval`
      : `${clean.interval} ${clean.unit} interval, ${clean.relief} contours, labels ${CONTOUR_LABELS[clean.labels].toLowerCase()}`,
  )
  const pointSummary = $derived(
    [
      spotsOnly ? 'No points' : fig.points.length ? fig.points.map((p) => p.text).join(', ') : 'No lettered points',
      profileView && (clean.line ? 'your line A–B' : 'line A–B across the middle'),
      profileView && PROFILES[clean.profile].toLowerCase(),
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
  {@const options = Object.keys(names)}
  <div class="segmented" role="radiogroup" aria-label={name}>
    {#each Object.entries(names) as [option, label] (option)}
      <button type="button" role="radio" aria-checked={value === option} class:on={value === option} tabindex={radioTabIndex(options, value, option)} onclick={() => set(option)} onkeydown={(e) => radioKeys(e, options, value, set)}>{label}</button>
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
          The land is a smooth surface built from a few hills and hollows; New map shapes it differently each time.
          Contour lines are traced from it, so they never cross. Index contours are every 5th (or 4th) line counted from 0,
          drawn bold and labeled. Click the map to put a lettered point there: a click near a contour line lands on the
          line, so its elevation can be read exactly. The profile rows are one contour interval apart and cover the whole
          range along A–B.
        </HelpTip>
      </div>
      <ViewPicker views={VIEWS.list} bind:value={s.view} {thumb} />

      <label class="field">
        <span>Terrain</span>
        <select bind:value={s.terrain}>
          {#each TERRAIN_CHOICES as t (t)}<option value={t}>{TERRAIN_NAMES[t]}</option>{/each}
        </select>
      </label>
      {#if clean.terrain === 'random'}<p class="note">This map: {TERRAIN_NAMES[kind].toLowerCase()}.</p>{/if}

      <button type="button" class="btn-ghost new-map" onclick={() => (s.seed = newSeed())}><Dices size={18} aria-hidden="true" />New map</button>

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

    <Section title={profileView ? 'Points and profile' : 'Lettered points'} icon={MapPin} summary={pointSummary} open>
      {#if spotsOnly}
        <p class="note">Spot elevation maps have no lettered points.</p>
      {:else}
        {#if profileView}
          <div class="field">
            <span>Line A–B</span>
            {#if drawingLine}
              <p class="hint" role="status">
                {tooShort ? 'That’s too close to A. Click farther away for B.' : lineStart ? 'Now click the map where B goes.' : 'Click the map where A goes.'}
              </p>
              <button type="button" class="btn-ghost small" onclick={stopLine}>Cancel</button>
            {:else}
              <p class="note">The profile runs from A to B, {clean.line ? 'along the line you drew' : 'across the middle of the land'}.</p>
              <div class="row-btns">
                <button type="button" class="btn-ghost small" onclick={startLine}>Draw line A–B</button>
                {#if clean.line}<button type="button" class="btn-ghost small" onclick={() => (s.line = '')}>Across the middle</button>{/if}
              </div>
            {/if}
          </div>
        {/if}
        <div class="field">
          {#if profileView}<span>Lettered points (from C)</span>{/if}
          {#if !drawingLine}
            <p class="note">
              {spots.length >= MAX_POINTS
                ? `That’s the most (${MAX_POINTS}). Remove one to add another.`
                : 'Click the map to add a point. A click near a contour line lands on the line.'}
            </p>
          {/if}
          {#if fig.points.length}
            <ul class="placed">
              {#each fig.points as p, i (p.text)}
                <li>
                  <b>{p.text}</b>
                  <span>{p.level !== null ? `on the ${elevationOf(p, clean.unit)} line` : elevationOf(p, clean.unit)}</span>
                  <button type="button" class="remove" aria-label="Remove point {p.text}" onclick={() => removePoint(i)}><X size={16} aria-hidden="true" /></button>
                </li>
              {/each}
            </ul>
            <button type="button" class="btn-ghost small" onclick={() => (s.points = '')}>Clear points</button>
          {/if}
        </div>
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
    <TopoFigure settings={clean} built={fig} bind:svg onpick={spotsOnly ? undefined : pick} pending={drawingLine && profileView ? lineStart : null} />
  {/snippet}
</GeneratorPage>

<style>
  .inputs { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.8rem; }
  .inputs .field, .inputs .check { margin-bottom: 0; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .new-map { align-self: flex-start; padding: 0.55rem 0.9rem; font-size: 0.92rem; }
  .note, .hint { margin: 0; font-size: 0.85rem; }
  .hint { font-weight: 700; color: var(--blue-dark); }
  .row-btns { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .btn-ghost.small { align-self: flex-start; padding: 0.4rem 0.75rem; font-size: 0.85rem; }
  .placed { margin: 0.3rem 0 0.5rem; padding: 0; list-style: none; border: 1px solid var(--border); border-radius: 10px; }
  .placed li { display: grid; grid-template-columns: 1.6rem 1fr auto; align-items: center; gap: 0.4rem; padding: 0.3rem 0.4rem 0.3rem 0.7rem; font-size: 0.88rem; }
  .placed li + li { border-top: 1px solid var(--border); }
  .remove { display: grid; place-items: center; width: 1.8rem; height: 1.8rem; border: 0; border-radius: 8px; background: transparent; color: var(--muted); cursor: pointer; }
  .remove:hover { background: var(--blue-soft); color: inherit; }
  .readout { margin: 0; padding: 0.55rem 0.75rem; list-style: none; border-radius: 10px; background: var(--blue-soft); font-size: 0.85rem; font-weight: 600; }
  .readout li + li { margin-top: 0.2rem; }
  .segmented button { font-size: 0.8rem; }
</style>
