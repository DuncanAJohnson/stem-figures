<script lang="ts">
  // Weather Map: a correct mid-latitude weather map in one click. A low with
  // a cold front and a warm front, a high and a low, or a low alone, with
  // isobars or isotherms traced through it. The teacher sets the numbers: the
  // L's and H's central pressures, the coldest and warmest temperatures, and
  // how far apart the lines are. Either the
  // lines are drawn (with H and L, fronts, air masses and line numbers to turn
  // off) or only plotted values are, for students to connect. Lettered
  // points ask where the wind is fastest.
  import { radioKeys, radioTabIndex } from '$lib/shared/radio'
  import { Dices, Eye, Type } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import { WEATHER_SETUPS } from '$lib/contour/field'
  import FigureTextSettings from '$lib/shared/FigureTextSettings.svelte'
  import ViewPicker from '$lib/shared/ViewPicker.svelte'
  import MapDrawing from './MapDrawing.svelte'
  import WeatherMapFigure from './WeatherMapFigure.svelte'
  import { MAP_H, MAP_W, buildWeatherMap } from './figure'
  import {
    HIGH_P, ISOBAR_STEPS, ISOTHERM_STEPS, LINES, LINE_NAMES, LOW_P, MAX_POINTS, SETUPS, TEMP, VIEWS,
    hasFronts, hasHigh, newSeed, weatherSettings, type View,
  } from './settings'

  const gen = generatorState(weatherSettings, 'weather-map')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const map = $derived(buildWeatherMap(clean))
  const fronted = $derived(hasFronts(clean))

  /** Each view's button picture: today's map drawn small, without numbers. */
  const thumbs = $derived(
    Object.fromEntries(
      VIEWS.ids.map((v) => [v, buildWeatherMap({ ...clean, view: v, lineLabels: false, points: 0, airMasses: false })]),
    ) as Record<View, ReturnType<typeof buildWeatherMap>>,
  )

  const showSummary = $derived(
    [
      clean.centers && 'H and L',
      fronted && clean.fronts && 'fronts',
      fronted && clean.airMasses && 'air masses',
      clean.lineLabels && 'line labels',
    ]
      .filter(Boolean)
      .join(', ')
      .replace(/^./, (c) => c.toUpperCase()) || 'Lines only',
  )
  const textSummary = $derived(
    [clean.titleMode === 'text' && clean.title ? `“${clean.title}”` : 'No title', clean.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )
  const filename = $derived(
    (clean.titleMode === 'text' && clean.title.trim() ? clean.title.trim() : `weather-map-${clean.lines}`)
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'weather-map',
  )
</script>

{#snippet thumb(v: View)}
  <svg viewBox="-4 -4 {MAP_W + 8} {MAP_H + 8}" font-family="Arial, Helvetica, sans-serif"><MapDrawing map={thumbs[v]} note={false} /></svg>
{/snippet}

{#snippet check(label: string, value: boolean, set: (v: boolean) => void)}
  <label class="check">
    <input type="checkbox" checked={value} onchange={(e) => set(e.currentTarget.checked)} />
    <span>{label}</span>
  </label>
{/snippet}

<GeneratorPage name="Weather Map" {filename} {gen} {svg}>
  {#snippet inputs()}
    <section class="map">
      <div class="head-row">
        <h2 class="card-head">View</h2>
        <HelpTip id="weather-map-tip" label="How the map is made">
          Each map is built from one pressure field and one temperature field, stretched to your numbers, so the L and H read
          the pressures you set and the lines, central pressures and any plotted numbers always agree. Lines fall on
          multiples of the interval, and lines of different values never cross.
          Fronts start at the low in a trough of lower pressure, with the cold front trailing south-west and the warm front
          running east. Their symbols point the way each front moves.
        </HelpTip>
      </div>
      <ViewPicker views={VIEWS.list} bind:value={s.view} {thumb} />
      <div class="row">
        <label class="field grow">
          <span>Weather</span>
          <select bind:value={s.setup}>
            {#each SETUPS as setup (setup)}<option value={setup}>{WEATHER_SETUPS[setup]}</option>{/each}
          </select>
        </label>
        <button type="button" class="btn-ghost new" onclick={() => (s.seed = newSeed())}>
          <Dices size={18} aria-hidden="true" />New map
        </button>
      </div>
      <div class="field">
        <span>Lines</span>
        <div class="segmented" role="radiogroup" aria-label="Lines">
          {#each LINES as l (l)}
            <button type="button" role="radio" aria-checked={clean.lines === l} class:on={clean.lines === l} tabindex={radioTabIndex(LINES, clean.lines, l)} onclick={() => (s.lines = l)} onkeydown={(e) => radioKeys(e, LINES, clean.lines, (v) => (s.lines = v))}>{LINE_NAMES[l]}</button>
          {/each}
        </div>
      </div>
      {#if clean.lines === 'isobars'}
        <div class="numbers">
          <label class="field">
            <span>Low (L), mb</span>
            <input type="number" min={LOW_P.min} max={LOW_P.max} bind:value={s.lowP} />
          </label>
          {#if hasHigh(clean)}
            <label class="field">
              <span>High (H), mb</span>
              <input type="number" min={HIGH_P.min} max={HIGH_P.max} bind:value={s.highP} />
            </label>
          {/if}
          <label class="field">
            <span>Every</span>
            <select bind:value={s.isobarStep}>
              {#each ISOBAR_STEPS as n (n)}<option value={n}>{n} mb</option>{/each}
            </select>
          </label>
        </div>
      {:else}
        <div class="numbers">
          <label class="field">
            <span>Coldest, °F</span>
            <input type="number" min={TEMP.min} max={TEMP.max - 20} bind:value={s.coldT} />
          </label>
          <label class="field">
            <span>Warmest, °F</span>
            <input type="number" min={TEMP.min + 20} max={TEMP.max} bind:value={s.warmT} />
          </label>
          <label class="field">
            <span>Every</span>
            <select bind:value={s.isothermStep}>
              {#each ISOTHERM_STEPS as n (n)}<option value={n}>{n} °F</option>{/each}
            </select>
          </label>
        </div>
      {/if}
      <label class="field">
        <span>Lettered points</span>
        <select bind:value={s.points}>
          {#each Array.from({ length: MAX_POINTS + 1 }, (_, i) => i) as n (n)}
            <option value={n}>{n === 0 ? 'None' : n === 1 ? 'A' : `A to ${String.fromCharCode(64 + n)}`}</option>
          {/each}
        </select>
      </label>
      {#if clean.points > 0 && map.points.length < clean.points}
        <p class="problem">Only {map.points.length} point{map.points.length === 1 ? '' : 's'} fit clear of the lines. Try New map.</p>
      {/if}
    </section>
  {/snippet}

  {#snippet settings()}
    {#if VIEWS.shows(clean.view, 'centers')}
      <Section title="Show" icon={Eye} summary={showSummary}>
        {@render check('H and L', s.centers, (v) => (s.centers = v))}
        {#if fronted}
          {@render check('Fronts', s.fronts, (v) => (s.fronts = v))}
          {@render check('Air masses (cP, mT)', s.airMasses, (v) => (s.airMasses = v))}
        {/if}
        {@render check(clean.lines === 'isobars' ? 'Line labels and central pressures' : 'Line labels', s.lineLabels, (v) => (s.lineLabels = v))}
      </Section>
    {/if}
    <Section title="Chart title and answer key" icon={Type} summary={textSummary}>
      <FigureTextSettings bind:titleMode={s.titleMode} bind:title={s.title} bind:answerKey={s.answerKey} answer={map.answer.join(' · ')} />
    </Section>
  {/snippet}

  {#snippet figure()}
    <WeatherMapFigure settings={clean} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .map { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.75rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; min-width: 0; }
  .field select { font-weight: 400; }
  .numbers { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem; }
  .numbers input { width: 100%; font-weight: 400; }
  .row { display: flex; align-items: flex-end; gap: 0.5rem; }
  .grow { flex: 1; }
  .new { padding: 0.5rem 0.8rem; font-size: 0.9rem; white-space: nowrap; }
  .problem { margin: 0; font-size: 0.84rem; color: #b45309; }
  .check { display: flex; align-items: flex-start; gap: 0.6rem; margin-bottom: 0.75rem; cursor: pointer; font-size: 0.9rem; }
  .check:last-child { margin-bottom: 0; }
  .check input { width: 1.1rem; height: 1.1rem; margin: 0.15rem 0 0; flex: none; accent-color: var(--blue); }
</style>
