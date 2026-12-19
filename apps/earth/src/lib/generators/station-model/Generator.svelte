<script lang="ts">
  // Station Model: one weather station's readings round a circle, to decode
  // or to fill in. One large model, a labeled diagram with leader lines, or
  // 2–4 models side by side as answer choices or the same station over time.
  // Pressure is typed in mb and coded; the wind is drawn in knots.
  import { BookOpen, Eye, Rows3, Tag, Thermometer, Type } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import FigureTextSettings from '$lib/shared/FigureTextSettings.svelte'
  import ViewPicker from '$lib/shared/ViewPicker.svelte'
  import StartFrom from '$lib/shared/StartFrom.svelte'
  import { ITEM_LABELS, type ItemLabels } from '$lib/shared/row'
  import { COMPASS, KEYS, PRESENT_WEATHER, VISIBILITY, codePressure, isCalm, visibilityText, type PresentWeather } from '$lib/wx/station'
  import StationFigure from './StationFigure.svelte'
  import { answerLines, questionFor, spreadWarning } from './figure'
  import { knotsOf, trendText } from './model'
  import {
    COVER_STEPS, DIFFERS, KEY_IDS, LABEL_STYLES, MAX_MB, MIN_MB, MODEL_SLOTS, OBSCURED, ROWS, TEXT_VALUES, VALUE_NAMES, VIEWS,
    stationSettings, type Slot, type View,
  } from './settings'
  import { STARTS, type Start } from './starts'

  const gen = generatorState(stationSettings, 'station-model')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const answers = $derived(answerLines(clean))
  const series = $derived(clean.view === 'side' && clean.row === 'series')
  const hasPrecip = $derived(KEYS[clean.key].precipitation)

  // Which model's readings are being edited (only a series has more than one).
  let picked = $state<Slot>(1)
  const slot = $derived<Slot>(series ? (Math.min(picked, clean.models) as Slot) : 1)
  const f = <K extends string>(name: K) => `${name}${slot}` as `${K}${Slot}`

  const MODE_NAMES = { shown: 'Shown', blank: 'Blank', off: 'Off' }
  const DRAWN_NAMES = { shown: 'Drawn', off: 'Off' }
  const LABEL_NAMES = { names: 'Names', letters: 'Letters', blank: 'Blank lines' }
  const ROW_NAMES = { choices: 'Answer choices', series: 'Over time' }
  const DIFFER_NAMES = { direction: 'Wind direction', speed: 'Wind speed', pressure: 'Air pressure', cover: 'Sky cover' }
  const UNIT_NAMES = { knots: 'Knots', mph: 'mph' }

  const coverName = (c: number) =>
    c === OBSCURED ? 'Obscured' : c === 0 ? 'Clear' : c === 100 ? 'Overcast' : KEYS[clean.key].coverIn === 'tenths' ? `${c / 10}/10` : `${c}%`

  /** A starting point keeps the chart title and answer key the teacher set. */
  const startSettings = (x: Start) =>
    stationSettings.tidy({
      ...stationSettings.defaults,
      ...x.settings,
      view: x.view,
      titleMode: clean.titleMode,
      title: clean.title,
      answerKey: clean.answerKey,
    })
  function start(x: Start) {
    gen.apply(startSettings(x))
    picked = 1
  }
  const startsHere = $derived(STARTS.filter((x) => x.view === clean.view))

  const raw = $derived({ temp: s[f('temp')], dew: s[f('dew')] })
  const knots = $derived(knotsOf(clean[f('speed')], clean.units))
  const warning = $derived(spreadWarning(clean, slot))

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
    `${clean[f('temp')]} °F, ${clean[f('mb')].toFixed(1)} mb, ${isCalm(knots) ? 'calm' : `${clean[f('dir')]} ${clean[f('speed')]} ${clean.units === 'mph' ? 'mph' : 'kt'}`}`,
  )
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
      <button type="button" role="radio" aria-checked={value === option} class:on={value === option} onclick={() => set(option)}>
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
        <circle cx={x} cy="28" r="6" fill="#fff" stroke="#111" stroke-width="1.4" />
        <path d="M{x} 22V8M{x} 8L{x + 7} 6" stroke="#111" stroke-width="1.4" fill="none" transform="rotate({[-45, 0, 60][i]} {x} 28)" />
        <text x={x} y="56" font-size="10" text-anchor="middle" font-weight="700" fill="#111">({i + 1})</text>
      {/each}
    {/if}
  </svg>
{/snippet}

<GeneratorPage name="Station Model" {filename} {gen} {svg} settingsWidth={26}>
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
      <StartFrom starts={startsHere} name={(x) => x.name} isOn={(x) => gen.same(clean, startSettings(x))} pick={start} />
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Readings" icon={Thermometer} summary={readingSummary} open>
      {#if series}
        <div class="segmented setting" role="radiogroup" aria-label="Which model">
          {#each MODEL_SLOTS.slice(0, clean.models) as n (n)}
            <button type="button" role="radio" aria-checked={slot === n} class:on={slot === n} onclick={() => (picked = n)}>
              {clean[`time${n}`] || `Model ${n}`}
            </button>
          {/each}
        </div>
        <label class="field">
          <span>Time under this model</span>
          <input type="text" maxlength="20" bind:value={s[f('time')]} placeholder="e.g. 4 p.m." />
        </label>
      {/if}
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

    {#if VIEWS.shows(clean.view, 'models')}
      <Section title="Models in the row" icon={Rows3} summary={`${clean.models} models, ${ROW_NAMES[clean.row].toLowerCase()}`} open>
        <div class="field setting">
          <span>The row shows</span>
          {@render segmented('The row shows', ROWS, ROW_NAMES, s.row, (x) => (s.row = x))}
        </div>
        <div class="field setting">
          <span>Models</span>
          {@render segmented('Models', ['2', '3', '4'], { 2: '2', 3: '3', 4: '4' }, String(s.models), (x) => (s.models = Number(x)))}
        </div>
        {#if clean.row === 'choices'}
          <div class="fields setting">
            <label class="field">
              <span>Wrong choices change</span>
              <select bind:value={s.differ}>
                {#each DIFFERS as d (d)}<option value={d}>{DIFFER_NAMES[d]}</option>{/each}
              </select>
            </label>
            <label class="field">
              <span>Right answer</span>
              <select bind:value={s.correct}>
                {#each MODEL_SLOTS.slice(0, clean.models) as n (n)}<option value={n}>Choice {n}</option>{/each}
              </select>
            </label>
          </div>
          <label class="field setting">
            <span>Under each model</span>
            <select bind:value={s.itemLabels}>
              {#each Object.keys(ITEM_LABELS).filter((x) => x !== 'names') as ItemLabels[] as l (l)}<option value={l}>{ITEM_LABELS[l]}</option>{/each}
            </select>
          </label>
          <p class="readout">{questionFor(clean)}</p>
          <p class="hint">The right answer is the model in Readings; the others change only the {DIFFER_NAMES[clean.differ].toLowerCase()}.</p>
        {:else}
          <p class="hint">Set each model’s readings and time in Readings.</p>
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
  .readout { margin: 0 0 0.5rem; padding: 0.55rem 0.75rem; border-radius: 10px; background: var(--blue-soft); font-size: 0.85rem; font-weight: 600; }
  .check { display: flex; align-items: flex-start; gap: 0.6rem; cursor: pointer; font-size: 0.9rem; }
  .check input { width: 1.1rem; height: 1.1rem; margin: 0.15rem 0 0; flex: none; accent-color: var(--blue); }
</style>
