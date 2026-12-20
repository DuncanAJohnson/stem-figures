<script lang="ts">
  // Station Model: one weather station's readings round a circle, to decode
  // or to fill in. One large model, a labeled diagram with leader lines, or
  // the same station at 2–6 times a few hours apart. Pressure is typed in mb
  // and coded; the wind is drawn in knots.
  import { radioKeys, radioTabIndex } from '$lib/shared/radio'
  import { BookOpen, Clock, Eye, Tag, Thermometer, Type } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import FigureTextSettings from '$lib/shared/FigureTextSettings.svelte'
  import ViewPicker from '$lib/shared/ViewPicker.svelte'
  import { COMPASS, KEYS, PRESENT_WEATHER, VISIBILITY, codePressure, isCalm, visibilityText, type PresentWeather } from '$lib/wx/station'
  import StationFigure from './StationFigure.svelte'
  import { answerLines, spreadWarning, timesOf } from './figure'
  import { knotsOf, trendText } from './model'
  import {
    COVER_STEPS, HOUR_STEPS, KEY_IDS, LABEL_STYLES, MAX_MB, MIN_MB, MODEL_SLOTS, NO_CLOCK, OBSCURED, TEXT_VALUES, VALUE_NAMES, VIEWS,
    stationSettings, timeLabel, type View,
  } from './settings'

  const gen = generatorState(stationSettings, 'station-model')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const answers = $derived(answerLines(clean))
  const overTime = $derived(clean.view === 'time')
  const hasPrecip = $derived(KEYS[clean.key].precipitation)
  const slots = $derived(MODEL_SLOTS.slice(0, clean.stations))
  const times = $derived(timesOf(clean))

  // The one model's fields are reading 1's.
  const f = <K extends string>(name: K) => `${name}1` as `${K}1`
  /** A reading's field for the over-time table. */
  const at = <K extends string>(name: K, n: (typeof MODEL_SLOTS)[number]) => `${name}${n}` as `${K}${(typeof MODEL_SLOTS)[number]}`

  const MODE_NAMES = { shown: 'Shown', blank: 'Blank', off: 'Off' }
  const DRAWN_NAMES = { shown: 'Drawn', off: 'Off' }
  const LABEL_NAMES = { names: 'Names', letters: 'Letters', blank: 'Blank lines' }
  const UNIT_NAMES = { knots: 'Knots', mph: 'mph' }
  const STATION_NAMES = { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' }
  const HOUR_NAMES = { 1: '1 h', 3: '3 h', 6: '6 h', 12: '12 h' }
  /** Present weather names short enough for the table's narrow cells. */
  const WX_SHORT: Record<PresentWeather, string> = {
    none: 'None', rain: 'Rain', drizzle: 'Drizzle', snow: 'Snow', sleet: 'Sleet', freezingRain: 'Frz. rain', rainShowers: 'Showers',
    snowShowers: 'Snow sh.', thunderstorms: 'T-storm', fog: 'Fog', smog: 'Smog', haze: 'Haze', hail: 'Hail',
  }
  const START_HOURS = [NO_CLOCK, ...Array.from({ length: 24 }, (_, h) => h)]

  const coverName = (c: number) =>
    c === OBSCURED ? 'Obscured' : c === 0 ? 'Clear' : c === 100 ? 'Overcast' : KEYS[clean.key].coverIn === 'tenths' ? `${c / 10}/10` : `${c}%`
  /** Shorter sky cover names for the table's narrow cells. */
  const coverShort = (c: number) => (c === OBSCURED ? 'Obsc.' : KEYS[clean.key].coverIn === 'tenths' ? `${c / 10}/10` : `${c}%`)

  const raw = $derived({ temp: s[f('temp')], dew: s[f('dew')] })
  const knots = $derived(knotsOf(clean[f('speed')], clean.units))
  const warning = $derived(spreadWarning(clean, 1))
  /** Over time: the times whose dew point was above the temperature, and those whose weather wants moist air. */
  const dewFixed = $derived(slots.filter((n) => s[at('dew', n)] > s[at('temp', n)]).map((n) => times[n - 1]))
  const dryWet = $derived(slots.filter((n) => spreadWarning(clean, n)).map((n) => times[n - 1]))

  const shownSummary = $derived(
    [
      ...TEXT_VALUES.filter((v) => (v !== 'precipitation' || hasPrecip) && clean[v] === 'blank').map((v) => `${VALUE_NAMES[v].toLowerCase()} blank`),
      ...TEXT_VALUES.filter((v) => (v !== 'precipitation' || hasPrecip) && clean[v] === 'off').map((v) => `${VALUE_NAMES[v].toLowerCase()} off`),
      clean.wind === 'off' && 'no wind barb',
      clean.cover === 'off' && 'no sky cover',
    ]
      .filter(Boolean)
      .join(', ')
      .replace(/^./, (c) => c.toUpperCase()) || 'Every value shown',
  )
  const readingSummary = $derived(
    overTime ? `${clean.stations} times, ${times[0]} to ${times[times.length - 1]}` : `${clean[f('temp')]} °F, ${clean[f('mb')].toFixed(1)} mb, ${isCalm(knots) ? 'calm' : `${clean[f('dir')]} ${clean[f('speed')]} ${clean.units === 'mph' ? 'mph' : 'kt'}`}`,
  )
  const timesSummary = $derived(`${clean.stations} models, ${clean.hours} h apart`)
  const keySummary = $derived(`${clean.key === 'esrt2011' ? '2011 tables' : '2024 tables'}, ${UNIT_NAMES[clean.units].toLowerCase()}`)
  const textSummary = $derived(
    [clean.titleMode === 'text' && clean.title ? `“${clean.title}”` : 'No title', clean.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )
  const filename = $derived(
    (clean.titleMode === 'text' && clean.title.trim() ? clean.title.trim() : `station-model-${clean.view}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'station-model',
  )
</script>

{#snippet segmented(name: string, options: readonly string[], names: Record<string, string>, value: string, set: (v: any) => void)}
  <div class="segmented" role="radiogroup" aria-label={name}>
    {#each options as option (option)}
      <button type="button" role="radio" aria-checked={value === option} class:on={value === option} tabindex={radioTabIndex(options, value, option)} onclick={() => set(option)} onkeydown={(e) => radioKeys(e, options, value, set)}>
        {names[option]}
      </button>
    {/each}
  </div>
{/snippet}

{#snippet thumb(v: View)}
  <svg viewBox="0 0 120 64" aria-hidden="true">
    {#if v === 'one'}
      <circle cx="62" cy="32" r="8" fill="#fff" stroke="#111" stroke-width="1.6" />
      <path d="M62 32L62 24A8 8 0 1 1 54 32Z" fill="#111" />
      <path d="M56.3 37.7L36 58M36 58L45 64M40 54L48 59" stroke="#111" stroke-width="1.8" fill="none" />
      <text x="50" y="22" font-size="11" text-anchor="end" fill="#111">57</text>
      <text x="73" y="22" font-size="11" fill="#111">107</text>
      <text x="48" y="48" font-size="11" text-anchor="end" fill="#111">56</text>
    {:else if v === 'labeled'}
      <circle cx="60" cy="32" r="8" fill="#fff" stroke="#111" stroke-width="1.6" />
      <path d="M60 32L60 24A8 8 0 0 1 68 32Z" fill="#111" />
      {#each [14, 32, 50] as y (y)}
        <path d="M50 {y}H36" stroke="#111" stroke-width="1" /><path d="M10 {y}H32" stroke="#999" stroke-width="3" />
        <path d="M70 {y}H84" stroke="#111" stroke-width="1" /><path d="M88 {y}H110" stroke="#999" stroke-width="3" />
      {/each}
    {:else}
      {#each [22, 60, 98] as x, i (x)}
        <circle cx={x} cy="26" r="6" fill="#fff" stroke="#111" stroke-width="1.4" />
        {#if i === 0}<path d="M{x} 26L{x} 20A6 6 0 0 1 {x + 6} 26Z" fill="#111" />{/if}
        {#if i === 1}<path d="M{x} 26L{x} 20A6 6 0 1 1 {x - 6} 26Z" fill="#111" />{/if}
        <path d="M{x} 20V6M{x} 6L{x + 7} 4M{x} 10L{x + 6} 8" stroke="#111" stroke-width="1.4" fill="none" transform="rotate({[200, 225, 300][i]} {x} 26)" />
        <text x={x} y="56" font-size="10" text-anchor="middle" font-weight="700" fill="#111">{['12 PM', '3 PM', '6 PM'][i]}</text>
      {/each}
    {/if}
  </svg>
{/snippet}

<GeneratorPage name="Station Model" {filename} {gen} {svg} settingsWidth={overTime ? 30 : 26}>
  {#snippet inputs()}
    <section class="top">
      <div class="head-row">
        <h2 class="card-head">View</h2>
        <HelpTip id="station-tip" label="How a station model is read">
          Temperature sits upper left and dew point lower left, both in °F. The air pressure upper right is the last three
          digits of the pressure in tenths of a millibar: 107 is 1010.7 mb, 982 is 998.2 mb. Below it is the change in the
          last 3 hours. The barb points to where the wind comes from; a half feather is 5 knots, a full one 10 and a flag 50.
          A circle round the station means calm.
        </HelpTip>
      </div>
      <ViewPicker views={VIEWS.list} bind:value={s.view} {thumb} />
    </section>
  {/snippet}

  {#snippet settings()}
    {#if overTime}
      <Section title="Times" icon={Clock} summary={timesSummary} open>
        <div class="field setting">
          <span>Number of models</span>
          {@render segmented('Number of models', ['2', '3', '4', '5', '6'], STATION_NAMES, String(s.stations), (x) => (s.stations = Number(x)))}
        </div>
        <div class="field setting">
          <span>Time between models</span>
          {@render segmented('Time between models', HOUR_STEPS.map(String), HOUR_NAMES, String(s.hours), (x) => (s.hours = Number(x)))}
        </div>
        <label class="field setting">
          <span>First time</span>
          <select bind:value={s.start}>
            {#each START_HOURS as h (h)}<option value={h}>{h === NO_CLOCK ? 'No clock time (Hour 0, Hour 3…)' : timeLabel(h, 0, 0)}</option>{/each}
          </select>
        </label>
      </Section>
    {/if}

    <Section title="Readings" icon={Thermometer} summary={readingSummary} open>
      {#if overTime}
        <p class="hint">One column for each time. The pressure change is over the 3 hours before each reading.</p>
        <div class="table-wrap">
          <table class="readings">
            <thead>
              <tr><th></th>{#each slots as n (n)}<th scope="col">{times[n - 1]}</th>{/each}</tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Temp. (°F)</th>
                {#each slots as n (n)}<td><input type="number" min="-40" max="110" step="1" aria-label="Temperature at {times[n - 1]}" bind:value={s[at('temp', n)]} /></td>{/each}
              </tr>
              <tr>
                <th scope="row">Dew point (°F)</th>
                {#each slots as n (n)}<td><input type="number" min="-40" max="110" step="1" aria-label="Dew point at {times[n - 1]}" bind:value={s[at('dew', n)]} /></td>{/each}
              </tr>
              <tr>
                <th scope="row">Pressure (mb)</th>
                {#each slots as n (n)}<td><input type="number" min={MIN_MB} max={MAX_MB} step="0.1" aria-label="Air pressure at {times[n - 1]}" bind:value={s[at('mb', n)]} /></td>{/each}
              </tr>
              <tr>
                <th scope="row">3 h change (mb)</th>
                {#each slots as n (n)}<td><input type="number" min="-9.9" max="9.9" step="0.1" aria-label="Pressure change at {times[n - 1]}" bind:value={s[at('change', n)]} /></td>{/each}
              </tr>
              <tr>
                <th scope="row">Wind from</th>
                {#each slots as n (n)}
                  <td>
                    <select aria-label="Wind direction at {times[n - 1]}" bind:value={s[at('dir', n)]}>
                      {#each COMPASS as p (p)}<option value={p}>{p}</option>{/each}
                    </select>
                  </td>
                {/each}
              </tr>
              <tr>
                <th scope="row">Wind ({clean.units === 'mph' ? 'mph' : 'knots'})</th>
                {#each slots as n (n)}<td><input type="number" min="0" max={clean.units === 'mph' ? 175 : 150} step={clean.units === 'mph' ? 1 : 5} aria-label="Wind speed at {times[n - 1]}" bind:value={s[at('speed', n)]} /></td>{/each}
              </tr>
              <tr>
                <th scope="row">Sky cover</th>
                {#each slots as n (n)}
                  <td>
                    <select aria-label="Sky cover at {times[n - 1]}" bind:value={s[at('cover', n)]}>
                      {#each COVER_STEPS[clean.key] as c (c)}<option value={c}>{coverShort(c)}</option>{/each}
                    </select>
                  </td>
                {/each}
              </tr>
              <tr>
                <th scope="row">Weather</th>
                {#each slots as n (n)}
                  <td>
                    <select class="wx" aria-label="Present weather at {times[n - 1]}" title={PRESENT_WEATHER[clean[at('wx', n)]]} bind:value={s[at('wx', n)]}>
                      {#each Object.keys(PRESENT_WEATHER) as PresentWeather[] as w (w)}<option value={w}>{WX_SHORT[w]}</option>{/each}
                    </select>
                  </td>
                {/each}
              </tr>
              <tr>
                <th scope="row">Visibility (mi)</th>
                {#each slots as n (n)}
                  <td>
                    <select aria-label="Visibility at {times[n - 1]}" bind:value={s[at('vis', n)]}>
                      {#each VISIBILITY as v (v)}<option value={v}>{visibilityText(v)}</option>{/each}
                    </select>
                  </td>
                {/each}
              </tr>
              {#if hasPrecip}
                <tr>
                  <th scope="row">Precip. (in)</th>
                  {#each slots as n (n)}<td><input type="number" min="0" max="5" step="0.01" aria-label="Precipitation at {times[n - 1]}" bind:value={s[at('precip', n)]} /></td>{/each}
                </tr>
              {/if}
            </tbody>
          </table>
        </div>
        {#if dewFixed.length}
          <p class="note">The dew point can’t be above the temperature, so at {dewFixed.join(', ')} it’s drawn equal to the temperature.</p>
        {/if}
        {#if dryWet.length}
          <p class="note">At {dryWet.join(', ')}: rain, snow or fog usually comes with the dew point within a few degrees of the temperature.</p>
        {/if}
      {:else}
      <div class="fields">
        <label class="field">
          <span>Temperature (°F)</span>
          <input type="number" min="-40" max="110" step="1" bind:value={s[f('temp')]} />
        </label>
        <label class="field">
          <span>Dew point (°F)</span>
          <input type="number" min="-40" max="110" step="1" bind:value={s[f('dew')]} />
        </label>
      </div>
      {#if raw.dew > raw.temp}
        <p class="note">The dew point can’t be above the temperature, so it’s drawn as {clean[f('dew')]}.</p>
      {/if}
      <div class="fields">
        <label class="field">
          <span>Air pressure (mb)</span>
          <input type="number" min={MIN_MB} max={MAX_MB} step="0.1" bind:value={s[f('mb')]} />
          <small>Written as {codePressure(clean[f('mb')])}</small>
        </label>
        <label class="field">
          <span>Change in 3 h (mb)</span>
          <input type="number" min="-9.9" max="9.9" step="0.1" bind:value={s[f('change')]} />
          <small>Written as {trendText(clean[f('change')])}</small>
        </label>
      </div>
      <div class="fields">
        <label class="field">
          <span>Wind from</span>
          <select bind:value={s[f('dir')]}>
            {#each COMPASS as p (p)}<option value={p}>{p}</option>{/each}
          </select>
        </label>
        <label class="field">
          <span>Wind speed ({clean.units === 'mph' ? 'mph' : 'knots'})</span>
          <input type="number" min="0" max={clean.units === 'mph' ? 175 : 150} step={clean.units === 'mph' ? 1 : 5} bind:value={s[f('speed')]} />
          <small>{isCalm(knots) ? 'Calm: a circle round the station' : `Drawn as ${Math.round(knots / 5) * 5} knots`}</small>
        </label>
      </div>
      <div class="fields">
        <label class="field">
          <span>Sky cover</span>
          <select bind:value={s[f('cover')]}>
            {#each COVER_STEPS[clean.key] as c (c)}<option value={c}>{coverName(c)}</option>{/each}
          </select>
        </label>
        <label class="field">
          <span>Present weather</span>
          <select bind:value={s[f('wx')]}>
            {#each Object.keys(PRESENT_WEATHER) as PresentWeather[] as w (w)}<option value={w}>{PRESENT_WEATHER[w]}</option>{/each}
          </select>
        </label>
      </div>
      <div class="fields">
        <label class="field">
          <span>Visibility (miles)</span>
          <select bind:value={s[f('vis')]}>
            {#each VISIBILITY as v (v)}<option value={v}>{visibilityText(v)}</option>{/each}
          </select>
        </label>
        {#if hasPrecip}
          <label class="field">
            <span>Precipitation, 6 h (in)</span>
            <input type="number" min="0" max="5" step="0.01" bind:value={s[f('precip')]} />
          </label>
        {/if}
      </div>
      {#if warning}<p class="note">{warning}</p>{/if}
      {/if}
    </Section>

    <Section title="What’s shown" icon={Eye} summary={shownSummary}>
      <p class="hint">Blank leaves a line for students to write the value on.</p>
      {#each TEXT_VALUES as v (v)}
        {#if v !== 'precipitation' || hasPrecip}
          <div class="row">
            <span>{VALUE_NAMES[v]}</span>
            {@render segmented(VALUE_NAMES[v], ['shown', 'blank', 'off'], MODE_NAMES, s[v], (x) => (s[v] = x))}
          </div>
        {/if}
      {/each}
      <div class="row">
        <span>Wind barb</span>
        {@render segmented('Wind barb', ['shown', 'off'], DRAWN_NAMES, s.wind, (x) => (s.wind = x))}
      </div>
      <div class="row">
        <span>Sky cover</span>
        {@render segmented('Sky cover', ['shown', 'off'], DRAWN_NAMES, s.cover, (x) => (s.cover = x))}
      </div>
    </Section>

    <Section title="Reference tables and units" icon={BookOpen} summary={keySummary}>
      <label class="field setting">
        <span>Draw it as in the</span>
        <select bind:value={s.key}>
          {#each KEY_IDS as k (k)}<option value={k}>{KEYS[k].name}</option>{/each}
        </select>
        <small>
          {KEYS[clean.key].coverIn === 'tenths' ? 'Sky cover in tenths' : 'Sky cover in percent'}{KEYS[clean.key].precipitation ? ', with precipitation' : ', no precipitation value'}.
        </small>
      </label>
      <div class="field">
        <span>Wind speed typed in</span>
        {@render segmented('Wind speed units', ['knots', 'mph'], UNIT_NAMES, s.units, (x) => (s.units = x))}
        <small>The barb is always drawn in knots.</small>
      </div>
    </Section>

    {#if VIEWS.shows(clean.view, 'labels')}
      <Section title="Labels" icon={Tag} summary={`${LABEL_NAMES[clean.labels]}${clean.labels === 'names' && clean.decode === 'yes' ? ' with readings' : ''}`} open>
        <div class="field setting">
          <span>Each leader line ends in</span>
          {@render segmented('Labels', LABEL_STYLES, LABEL_NAMES, s.labels, (x) => (s.labels = x))}
        </div>
        {#if clean.labels === 'names'}
          <label class="check">
            <input type="checkbox" checked={s.decode === 'yes'} onchange={(e) => (s.decode = e.currentTarget.checked ? 'yes' : 'no')} />
            <span>Add each reading to its name (Air pressure: 1010.7 mb)</span>
          </label>
        {/if}
      </Section>
    {/if}

    <Section title="Chart title and answer key" icon={Type} summary={textSummary}>
      <FigureTextSettings bind:titleMode={s.titleMode} bind:title={s.title} bind:answerKey={s.answerKey} answer={answers.join(' · ')} />
    </Section>
  {/snippet}

  {#snippet figure()}
    <StationFigure settings={clean} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); margin: 0; }
  .top { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.75rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; min-width: 0; }
  .field input, .field select { font-weight: 400; }
  .field small, .hint { font-weight: 400; color: var(--muted); font-size: 0.8rem; }
  .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; align-items: start; margin-bottom: 0.75rem; }
  .setting { margin-bottom: 0.75rem; }
  .row { display: grid; grid-template-columns: 8.5rem minmax(0, 1fr); align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; font-size: 0.88rem; font-weight: 600; }
  .hint { margin: 0 0 0.6rem; }
  .note { margin: 0 0 0.75rem; font-size: 0.82rem; color: #b45309; }
  .table-wrap { overflow-x: auto; margin-bottom: 0.75rem; }
  .readings { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 0.8rem; }
  .readings th { text-align: left; font-weight: 600; padding: 0.15rem 0.3rem 0.15rem 0; }
  .readings thead th { font-weight: 800; text-align: center; padding: 0 0.1rem 0.3rem; font-size: 0.74rem; }
  .readings thead th:first-child { width: 5.6rem; }
  .readings tbody th { font-size: 0.76rem; line-height: 1.15; }
  .readings td { padding: 0.1rem; }
  .readings input, .readings select {
    width: 100%; min-width: 0; box-sizing: border-box; padding: 0.3rem 0.1rem; font-size: 0.78rem; text-align: center; text-align-last: center;
    appearance: none; -moz-appearance: textfield; background-image: none;
  }
  .readings select.wx { font-size: 0.7rem; }
  .readings input::-webkit-inner-spin-button, .readings input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
  .check { display: flex; align-items: flex-start; gap: 0.6rem; cursor: pointer; font-size: 0.9rem; }
  .check input { width: 1.1rem; height: 1.1rem; margin: 0.15rem 0 0; flex: none; accent-color: var(--blue); }
</style>
