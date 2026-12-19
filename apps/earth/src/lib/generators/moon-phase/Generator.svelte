<script lang="ts">
  // Moon Phase (face): the Moon as it looks from Earth. One face, set by its
  // phase name, its percent lit (with waxing or waning) or days since new
  // moon; or a row of 2 to 8 faces for answer choices, all eight phases or a
  // week of icons. Seen from the Northern Hemisphere (waxing lit on the
  // right) or the Southern (mirrored), with a gray, black, hatched or empty
  // dark part.
  import { Moon, Tag, Type } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import FigureTextSettings from '$lib/shared/FigureTextSettings.svelte'
  import ViewPicker from '$lib/shared/ViewPicker.svelte'
  import StartFrom from '$lib/shared/StartFrom.svelte'
  import { DARK_FILLS, PHASES, type PhaseId } from '../../astro/lighting'
  import MoonFace from './MoonFace.svelte'
  import MoonPhaseFigure from './MoonPhaseFigure.svelte'
  import { answerLines, oneAngle, percentText, phaseName, rowAngles } from './figure'
  import { STARTERS } from './presets'
  import {
    CAPTIONS, CAPTION_NAMES, DARKS, FACE_SLOTS, HEMISPHERES, HEMISPHERE_NAMES, ITEM_LABEL_NAMES, ITEM_LABEL_STYLES, MAX_FACES,
    SET_BY, SET_BY_NAMES, SIZES, SIZE_NAMES, VIEWS, WAXING, faceKeys, moonPhaseSettings, type FaceKind, type MoonPhaseSettings,
  } from './settings'

  const gen = generatorState(moonPhaseSettings, 'moon-phase')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const one = $derived(clean.view === 'one')
  const shows = (key: string) => VIEWS.shows(clean.view, key)
  const answers = $derived(answerLines(clean))

  const full = (preset: Partial<MoonPhaseSettings>) => moonPhaseSettings.tidy({ ...moonPhaseSettings.defaults, ...preset })
  const sameAs = (preset: Partial<MoonPhaseSettings>) => gen.same(clean, full(preset))
  const start = (preset: Partial<MoonPhaseSettings>) => gen.apply(full(preset))
  const starters = $derived(STARTERS.filter((p) => p.view === clean.view))

  const WAXING_NAMES = { waxing: 'Waxing', waning: 'Waning' }
  const FACE_KIND_NAMES: Record<FaceKind, string> = {
    ...(Object.fromEntries(PHASES.map((p) => [p.id, p.name])) as Record<PhaseId, string>),
    percent: 'Percent lit…',
  }
  const hemispheres = $derived(one ? HEMISPHERES : HEMISPHERES.filter((h) => h !== 'both'))

  const angle = $derived(oneAngle(clean))
  const phaseSummary = $derived(
    one
      ? `${phaseName(angle)}, ${percentText(angle)} lit`
      : `${clean.count} faces: ${rowAngles(clean).map((a) => phaseName(a)).join(', ')}`,
  )
  const lookSummary = $derived(
    [`${HEMISPHERE_NAMES[clean.hemisphere]} ${clean.hemisphere === 'both' ? 'hemispheres' : 'Hemisphere'}`, DARK_FILLS[clean.dark].toLowerCase(), SIZE_NAMES[clean.size].toLowerCase(), clean.tilt ? `tilted ${clean.tilt}°` : ''].filter(Boolean).join(', '),
  )
  const labelSummary = $derived(
    one
      ? CAPTION_NAMES[clean.caption]
      : [ITEM_LABEL_NAMES[clean.itemLabels], clean.showPercent ? 'percent lit' : '', clean.rows === '2' ? 'two rows' : ''].filter(Boolean).join(', '),
  )
  const textSummary = $derived(
    [clean.titleMode === 'text' && clean.title ? `“${clean.title}”` : 'No title', clean.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )
  const filename = $derived(
    (clean.titleMode === 'text' && clean.title.trim() ? clean.title.trim() : one ? `moon-${phaseName(angle)}` : 'moon-phases')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'moon-phase',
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

{#snippet thumb(view: string)}
  {#if view === 'one'}
    <svg viewBox="0 0 120 72"><MoonFace x={60} y={36} r={30} angle={120} hemisphere="northern" dark="gray" /></svg>
  {:else}
    <svg viewBox="0 0 160 72">
      {#each [45, 315, 135, 225] as a, i (i)}
        <MoonFace x={23 + i * 38} y={30} r={15} angle={a} hemisphere="northern" dark="gray" stroke={1.2} />
        <text x={23 + i * 38} y={62} text-anchor="middle" font-size="11" font-weight="700" font-family="Arial, Helvetica, sans-serif">({i + 1})</text>
      {/each}
    </svg>
  {/if}
{/snippet}

<GeneratorPage name="Moon Phase" {filename} {gen} {svg} settingsWidth={25}>
  {#snippet inputs()}
    <section class="inputs">
      <div class="head-row">
        <h2 class="card-head">View</h2>
        <HelpTip id="moon-phase-tip" label="How the faces are drawn">
          Each face is worked out from where the Moon is in its orbit. The part lit is (1 − cos E) ÷ 2 for the angle E
          from new moon, so the quarters are exactly half lit. The edge of the lit part is half of an ellipse. From the
          Northern Hemisphere a waxing Moon is lit on the right; from the Southern Hemisphere the picture is flipped.
        </HelpTip>
      </div>
      <ViewPicker views={VIEWS.list} bind:value={s.view} {thumb} />

      <StartFrom starts={starters} name={(p) => p.name} isOn={(p) => sameAs(p.settings)} pick={(p) => start(p.settings)} />

      {#if shows('setBy')}
        <div class="field">
          <span>Set the phase by</span>
          {@render segmented('Set the phase by', SET_BY, SET_BY_NAMES, s.setBy, (v) => (s.setBy = v))}
        </div>
        {#if clean.setBy === 'name'}
          <label class="field">
            <span>Phase</span>
            <select bind:value={s.phase}>
              {#each PHASES as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
            </select>
          </label>
        {:else if clean.setBy === 'percent'}
          <div class="field-row">
            <label class="field">
              <span>Percent lit</span>
              <input type="number" min="0" max="100" step="any" bind:value={s.percent} />
            </label>
            <div class="field">
              <span>Waxing or waning</span>
              {@render segmented('Waxing or waning', WAXING, WAXING_NAMES, s.waxing, (v) => (s.waxing = v))}
            </div>
          </div>
        {:else}
          <label class="field">
            <span>Days since new moon (0 to 29.5)</span>
            <input type="number" min="0" max="29.5" step="0.5" bind:value={s.days} />
          </label>
        {/if}
        <p class="readout">{phaseName(angle)}, {percentText(angle)} lit</p>
      {:else}
        <label class="field">
          <span>Faces in the row</span>
          <select bind:value={s.count}>
            {#each Array.from({ length: MAX_FACES - 1 }, (_, i) => i + 2) as n (n)}<option value={n}>{n}</option>{/each}
          </select>
        </label>
        <ol class="faces">
          {#each FACE_SLOTS.slice(0, clean.count) as i (i)}
            {@const k = faceKeys(i)}
            {@const a = rowAngles(clean)[i]}
            <li>
              <span class="num" aria-hidden="true">{i + 1}</span>
              <div class="face-fields">
                <select aria-label="Face {i + 1}" bind:value={s[k.kind]}>
                  {#each Object.entries(FACE_KIND_NAMES) as [id, name] (id)}<option value={id}>{name}</option>{/each}
                </select>
                {#if clean[k.kind] === 'percent'}
                  <div class="pct">
                    <label class="pct-input">
                      <input type="number" min="0" max="100" step="any" aria-label="Face {i + 1} percent lit" bind:value={s[k.percent]} />
                      <span>%</span>
                    </label>
                    {@render segmented(`Face ${i + 1} waxing or waning`, WAXING, WAXING_NAMES, s[k.waxing], (v) => (s[k.waxing] = v))}
                  </div>
                  <small>{phaseName(a)}</small>
                {/if}
              </div>
            </li>
          {/each}
        </ol>
      {/if}
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="The Moon" icon={Moon} summary={lookSummary}>
      <div class="field">
        <span>Seen from the</span>
        {@render segmented('Hemisphere', hemispheres, { northern: 'Northern', southern: 'Southern', both: 'Both' }, s.hemisphere, (v) => (s.hemisphere = v))}
      </div>
      <div class="field">
        <span>Dark part</span>
        {@render segmented('Dark part', DARKS, DARK_FILLS, s.dark, (v) => (s.dark = v))}
      </div>
      <div class="field">
        <span>Size</span>
        {@render segmented('Size', SIZES, SIZE_NAMES, s.size, (v) => (s.size = v))}
      </div>
      <label class="field">
        <span>Tilt of the lit part</span>
        <span class="slider">
          <input type="range" min="-90" max="90" step="5" bind:value={s.tilt} />
          <output>{clean.tilt}°</output>
        </span>
      </label>
      <p class="note">Near the Equator a crescent Moon can look tipped on its back. Leave it at 0° for the usual picture.</p>
    </Section>

    <Section title="Labels" icon={Tag} summary={labelSummary}>
      {#if shows('caption')}
        <label class="field">
          <span>Under the face</span>
          <select bind:value={s.caption}>
            {#each CAPTIONS as c (c)}<option value={c}>{CAPTION_NAMES[c]}</option>{/each}
          </select>
        </label>
      {/if}
      {#if shows('itemLabels')}
        <label class="field">
          <span>Item labels</span>
          <select bind:value={s.itemLabels}>
            {#each ITEM_LABEL_STYLES as l (l)}<option value={l}>{ITEM_LABEL_NAMES[l]}</option>{/each}
          </select>
        </label>
        <label class="check">
          <input type="checkbox" bind:checked={s.showPercent} />
          <span>Percent lit under each face</span>
        </label>
        {#if clean.count >= 4}
          <div class="field">
            <span>Rows</span>
            {@render segmented('Rows', ['1', '2'], { '1': 'One row', '2': 'Two rows' }, s.rows, (v) => (s.rows = v))}
          </div>
        {/if}
      {/if}
    </Section>

    <Section title="Chart title and answer key" icon={Type} summary={textSummary}>
      <FigureTextSettings bind:titleMode={s.titleMode} bind:title={s.title} bind:answerKey={s.answerKey} answer={answers.join('; ')} />
    </Section>
  {/snippet}

  {#snippet figure()}
    <MoonPhaseFigure settings={clean} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .card-head { margin: 0; font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .inputs { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.85rem; }
  .inputs .field { margin-bottom: 0; }
  .inputs .field-row { margin-bottom: 0; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .field input, .field select { font-weight: 400; }
  .readout { margin: 0; padding: 0.5rem 0.75rem; border-radius: 10px; background: var(--blue-soft); font-size: 0.88rem; font-weight: 600; }
  .faces { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 0.5rem; }
  .faces li { display: flex; gap: 0.5rem; align-items: flex-start; }
  .num { flex: none; width: 1.4rem; padding-top: 0.45rem; font-weight: 700; font-size: 0.85rem; color: var(--muted); text-align: right; }
  .face-fields { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.35rem; }
  .face-fields select { width: 100%; }
  .face-fields small { color: var(--muted); font-size: 0.8rem; }
  .pct { display: flex; gap: 0.4rem; align-items: center; }
  .pct :global(.segmented) { flex: 1; }
  .pct-input { display: flex; align-items: center; gap: 0.25rem; }
  .pct-input input { width: 4.5rem; }
</style>
