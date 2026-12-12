<script lang="ts">
  // The Similar Figures Generator: presets, the layout, scale factor and the
  // first figure's measures, then every part's label beside the part it
  // matches on the copy, and collapsed settings on the left, the figure card
  // on the right. Settings are mirrored into the page address so a bookmark or
  // shared link brings back exactly this figure, and the server renders that
  // same figure on first load. When the measures stop making a figure, the
  // last one that did stays on screen.
  import { Scaling, Tag } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import MathInput from '$lib/shared/MathInput.svelte'
  import LineStylePicker from '$lib/shapes/LineStylePicker.svelte'
  import PartLabel from '$lib/shapes/PartLabel.svelte'
  import { ROUND_NAMES, UNITS, pretty, roundTo, type RawSettings } from '$lib/shapes/parts.js'
  import { KINDS, kindOf, type KindId } from '$lib/shapes/quadrilateral/kinds.js'
  import { measuresOf } from './geometry.js'
  import { buildSimilar, typedFor } from './layout.js'
  import { LAYOUT_ABOUT, LAYOUT_NAMES, LAYOUTS, partsOf, triangleFirst, type AnglePart, type LayoutId, type LengthPart, type ShapeId } from './parts.js'
  import SimilarFigure from './SimilarFigure.svelte'
  import {
    DEFAULT_SETTINGS, MEASURES,
    cleanSettings, measuresOf as measureKeys, readMoved, readSimilar, settingsFromParams, settingsToQuery, switchTo, writeMoved,
    type Base, type MeasureKey, type Offset, type Settings,
  } from './settings.js'

  const gen = generatorState({ tidy: (s) => cleanSettings(s as RawSettings), fromParams: settingsFromParams, toQuery: settingsToQuery, keyOf: settingsToQuery }, 'similar-figures')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  const read = $derived(readSimilar(clean))

  // The last settings that made a figure: its layout, scale factor and
  // measures, drawn with the current labels.
  const DRAWN = ['layout', 'shape', 'shared', 'k', ...MEASURES] as const
  type Good = { base: Base; k: number; kept: Partial<Settings> }
  const keptOf = (s: Settings) => Object.fromEntries(DRAWN.map((k) => [k, s[k]])) as unknown as Partial<Settings>
  const opening = cleanSettings(DEFAULT_SETTINGS)
  const openingRead = readSimilar(opening)
  let lastGood: Good = { base: openingRead.base!, k: openingRead.k!, kept: keptOf(opening) } // the opening figure always works out
  const good = $derived.by(() => {
    if (read.base && read.k) lastGood = { base: read.base, k: read.k, kept: keptOf(clean) }
    return lastGood
  })
  const drawn = $derived({ ...clean, ...good.kept } as Settings)
  const drawing = $derived(buildSimilar(drawn, good.base, good.k))
  const m = $derived(measuresOf(drawn.layout, drawn.shape, good.base, good.k, drawn.shared))

  const parts = $derived(partsOf(clean.layout, clean.shape, clean.shared))
  const paired = $derived(parts.lengths.some((p) => p.copy))
  const ground = $derived(clean.layout === 'shadow' || clean.layout === 'mirror')
  const own = $derived(measureKeys(clean.layout, clean.shape))

  // Each part of the first figure, beside the copy's part that matches it.
  type Part = LengthPart | AnglePart
  const isAngle = (p: Part) => 'at' in p
  const rows = $derived.by(() => {
    const all: Part[] = [...parts.lengths, ...parts.angles]
    const first = all.filter((p) => !p.copy)
    return [
      ...first.map((a) => ({ a, b: all.find((p) => p.copy && p.match === a.id) ?? null })),
      ...all.filter((p) => p.copy && !first.some((a) => a.id === p.match)).map((b) => ({ a: null, b })),
    ]
  })

  // Names as the teacher has them; a part with unnamed ends is named by what it is.
  const named = (p: string) => clean[`name${p}`]?.trim() ?? ''
  function partName(p: Part): string {
    if (isAngle(p)) {
      const { at, from, to } = p as AnglePart
      if (clean.layout === 'side') return `∠${named(at) || at}`
      if ([from, at, to].every(named)) return `∠${named(from)}${named(at)}${named(to)}`
      return p.about ?? `∠${named(at) || at}`
    }
    const { from, to } = p as LengthPart
    if (named(from) && named(to)) return `${named(from)}${named(to)}`
    return p.about ?? `${from}${to}`
  }
  const measureName = (key: MeasureKey) => {
    if (key === 'h') return 'Height'
    if (key.length === 1) return `∠${named(key) || key}`
    const part = parts.lengths.find((l) => l.id === key)
    return part ? partName(part) : key
  }
  const measureAbout: Partial<Record<LayoutId, Partial<Record<MeasureKey, string>>>> = {
    altitude: { AD: 'one part of the hypotenuse', BD: 'the other part' },
    shadow: { PQ: 'the first object’s height', PR: 'its shadow' },
    mirror: { PQ: 'the first object’s height', PM: 'its distance to the mirror' },
  }

  // How each measure reads: as typed when given, else worked out and rounded.
  const unitText = $derived(clean.unit.trim() ? ` ${clean.unit.trim()}` : '')
  function measureText(p: Part) {
    const angle = isAngle(p)
    const typed = typedFor(clean, p.id)
    const value = angle ? m.angles[p.id] : m.lengths[p.id]
    if (!angle && !m.sized) return null
    return `${typed ? pretty(typed) : value === undefined ? '?' : roundTo(value, clean.round)}${angle ? '°' : unitText}`
  }
  const measureNote = (p: Part) =>
    typedFor(clean, p.id)
      ? 'Its measure, as you typed it.'
      : `Its measure, ${p.copy && !isAngle(p) ? 'the first figure’s times the scale factor' : 'worked out'}, rounded to ${ROUND_NAMES[clean.round]}.`
  const NO_LENGTHS = 'No side has a length, so the triangle has a shape but no size. Give a side to show lengths.'
  function solvedText(key: MeasureKey) {
    if (!read.base || read.base.kind !== 'triangle') return ''
    const t = read.base.triangle
    return key.length === 1 ? roundTo(t.angles[key as 'A'], clean.round) : t.sized ? roundTo(t.sides[key as 'AB'], clean.round) : ''
  }

  const fieldProblem = $derived(read.problems.k ?? own.map((k) => read.problems[k]).find(Boolean) ?? null)
  const tiny = $derived(clean.toScale && !ground && clean.layout !== 'altitude' && (good.k >= 5 || good.k <= 0.2))

  function chooseLayout(event: Event & { currentTarget: HTMLSelectElement }) {
    gen.apply(switchTo(clean, event.currentTarget.value as LayoutId))
  }
  function chooseShape(event: Event & { currentTarget: HTMLSelectElement }) {
    gen.apply(switchTo(clean, 'side', event.currentTarget.value as ShapeId))
  }
  function moveLabel(part: string, offset: Offset) {
    const moved = readMoved(s.moved)
    moved[part] = offset
    s.moved = writeMoved(moved)
  }

  // "Other…" stays picked while its box is still empty.
  let pickedOther = $state(false)
  const otherUnit = $derived(pickedOther || !UNITS.includes(clean.unit))
  function chooseUnit(event: Event & { currentTarget: HTMLSelectElement }) {
    const v = event.currentTarget.value
    pickedOther = v === 'other'
    s.unit = pickedOther ? '' : v
  }
  // A preset brings its own unit, so "Other…" is unpicked first.
  const page = { ...gen, apply: (preset: Settings) => ((pickedOther = false), gen.apply(preset)) }

  const drawingSummary = $derived(
    [
      clean.toScale ? 'drawn to scale' : 'not drawn to scale',
      clean.layout === 'side' && clean.copyFlip ? 'copy reflected' : '',
      clean.layout === 'side' && clean.copyTurn ? `copy turned ${clean.copyTurn}°` : '',
      clean.layout === 'side' && clean.swap ? 'copy on the left' : '',
      clean.layout !== 'side' && clean.flip ? 'flipped' : '',
      clean.layout !== 'side' && !ground && clean.rotate ? `turned ${clean.rotate}°` : '',
    ].filter(Boolean).join(' · '),
  )
  const labelsSummary = $derived(
    [
      clean.unit.trim() || 'no unit',
      `rounded to ${ROUND_NAMES[clean.round]}`,
      clean.square ? 'right-angle squares' : 'no right-angle squares',
      clean.moved ? 'labels moved' : '',
    ].filter(Boolean).join(' · '),
  )

  let svg = $state<SVGSVGElement>()
  const filename = $derived(clean.layout === 'side' ? `similar-${clean.shape === 'triangle' ? 'triangles' : clean.shape}` : `similar-triangles-${clean.layout}`)
</script>

{#snippet cell(p: Part | null)}
  {#if p}
    {@const angle = isAngle(p)}
    {@const id = p.id}
    <span class="pname" title={p.about}>{partName(p)}</span>
    {#if angle}
      <PartLabel
        name={partName(p)} id="l-{id}" given measure={measureText(p)} note={measureNote(p)} markKind="arcs"
        bind:mode={s[`${id}Label` as `${string}Label`]} bind:text={s[`${id}Text` as `${string}Text`]} bind:marks={s[`${id}Arcs` as `${string}Arcs`]}
      />
    {:else if (p as LengthPart).arrows}
      <PartLabel
        name={partName(p)} id="l-{id}" given measure={measureText(p)} note={measureNote(p)} unavailable={NO_LENGTHS} markKind="ticks"
        bind:mode={s[`${id}Label` as `${string}Label`]} bind:text={s[`${id}Text` as `${string}Text`]}
        bind:marks={s[`${id}Ticks` as `${string}Ticks`]} bind:arrows={s[`${id}Arrows` as `${string}Arrows`]}
      />
    {:else}
      <PartLabel
        name={partName(p)} id="l-{id}" given measure={measureText(p)} note={measureNote(p)} unavailable={NO_LENGTHS} markKind="ticks"
        bind:mode={s[`${id}Label` as `${string}Label`]} bind:text={s[`${id}Text` as `${string}Text`]} bind:marks={s[`${id}Ticks` as `${string}Ticks`]}
      />
    {/if}
  {:else}
    <span></span><span></span>
  {/if}
{/snippet}

{#snippet nameInput(id: string, about: string)}
  <input
    class="vname" type="text" maxlength="4" placeholder={id} title={about || undefined}
    aria-label="Name of point {id}{about ? `, ${about}` : ''}" bind:value={s[`name${id}` as `name${string}`]}
  />
{/snippet}

<GeneratorPage name="Similar Figures Generator" {filename} gen={page} {svg} bind:labelSize={s.labelSize} printWidth={6.5}>
  {#snippet inputs()}
    <section class="card-body">
      <div class="head-row">
        <h2 class="card-head">Figures</h2>
        <HelpTip id="similar-tip" label="How the figures are made">
          Give the first figure's measures and a scale factor; the copy is that many times its size, so 2 doubles it, 1/2
          halves it and 1 makes the two congruent. Type sqrt for √, / for a fraction and pi for π.
        </HelpTip>
      </div>

      <label class="field">
        Layout
        <select value={clean.layout} onchange={chooseLayout}>
          {#each LAYOUTS as l}<option value={l}>{LAYOUT_NAMES[l]}</option>{/each}
        </select>
        <span class="hint">{LAYOUT_ABOUT[clean.layout]}</span>
      </label>

      {#if clean.layout === 'side'}
        <label class="field">
          Shape
          <select value={clean.shape} onchange={chooseShape}>
            <option value="triangle">Triangle</option>
            {#each KINDS as k}<option value={k.id}>{k.name}</option>{/each}
          </select>
          {#if clean.shape !== 'triangle'}<span class="hint">{kindOf(clean.shape as KindId).about}</span>{/if}
        </label>
      {/if}

      {#if clean.layout !== 'altitude'}
        <div class="row">
          <label class="sname wide" for="m-k">Scale factor</label>
          <MathInput id="m-k" aria-label="Scale factor" aria-invalid={!!read.problems.k} bind:value={s.k} />
        </div>
      {/if}

      <h3 class="sub">{triangleFirst(clean.layout, clean.shape) ? 'The first triangle: any three measures' : 'The first figure'}</h3>
      {#each own as key}
        <div class="row">
          <span class="sname wide" title={measureAbout[clean.layout]?.[key]}>
            {measureName(key)}{#if measureAbout[clean.layout]?.[key] && measureName(key) !== measureAbout[clean.layout]?.[key]}<span class="hint inline"> {measureAbout[clean.layout]?.[key]}</span>{/if}
          </span>
          <MathInput
            id="m-{key}" aria-label={measureAbout[clean.layout]?.[key] ?? measureName(key)} placeholder={clean[key].trim() ? '' : solvedText(key)}
            aria-invalid={!!read.problems[key] || read.field === key} bind:value={s[key]}
          />
          <span class="suffix" aria-hidden="true">{key.length === 1 ? '°' : clean.unit.trim()}</span>
        </div>
      {/each}
      {#if clean.layout === 'shadow'}
        <label class="check top">
          <input type="checkbox" checked={clean.shared} onchange={(e) => (s.shared = e.currentTarget.checked)} />
          <span>Shadows end at the same point <span class="hint">the shorter object stands in the taller one's shadow</span></span>
        </label>
      {/if}

      {#if fieldProblem}<p class="help problem">{fieldProblem}</p>
      {:else if read.problem}<p class="help problem">{read.problem}</p>
      {:else if tiny}<p class="help">At this scale factor one figure is very small. Untick Drawn to scale under Drawing to draw it bigger, with a note.</p>{/if}
    </section>

    <section class="card-body labels">
      <div class="head-row">
        <h2 class="card-head">Labels</h2>
        <HelpTip id="labels-tip" label="Labeling the figures">
          Each part can show its measure, math you type like x or 2x + 3, or nothing, with congruence ticks, arcs or
          parallel arrows. {paired ? 'Matching parts sit side by side: the first figure on the left, the copy on the right.' : ''}
          Rename a point in its box, or clear it to leave the point unnamed.
        </HelpTip>
      </div>

      {#if paired}
        <div class="names two-col">
          <div>{#each parts.points.filter((p) => !p.copy) as p}{@render nameInput(p.id, p.about)}{/each}</div>
          <div>{#each parts.points.filter((p) => p.copy) as p}{@render nameInput(p.id, p.about)}{/each}</div>
        </div>
        <div class="grid">
          <span class="col-head">First</span><span></span><span class="col-head">Copy</span><span></span>
          {#each rows as row (`${row.a?.id}-${row.b?.id}`)}
            {@render cell(row.a)}
            {@render cell(row.b)}
          {/each}
        </div>
      {:else}
        <div class="names">{#each parts.points as p}{@render nameInput(p.id, p.about)}{/each}</div>
        <div class="grid one">
          {#each rows as row (row.a?.id ?? row.b?.id)}{@render cell(row.a ?? row.b)}{/each}
        </div>
      {/if}
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Drawing" icon={Scaling} summary={drawingSummary}>
      <label class="check">
        <input type="checkbox" bind:checked={s.toScale} />
        <span>Drawn to scale <span class="hint">Untick to draw the copy only a little bigger or smaller, with a note, when the labels don't fit the drawing.</span></span>
      </label>
      {#if !clean.toScale}
        <label class="field">
          Note under the figure <span class="hint">leave empty for none</span>
          <input type="text" maxlength="60" bind:value={s.note} />
        </label>
      {/if}

      {#if clean.layout === 'side'}
        <label class="check">
          <input type="checkbox" bind:checked={s.copyFlip} />
          <span>Reflect the copy <span class="hint">mirror it left to right</span></span>
        </label>
        <div class="field">
          <label for="copy-turn">Turn the copy <span class="hint">{clean.copyTurn}°</span></label>
          <div class="turn">
            <input id="copy-turn" type="range" min="-180" max="180" step="1" bind:value={s.copyTurn} />
            <button class="btn-ghost small" disabled={!clean.copyTurn} onclick={() => (s.copyTurn = 0)}>Straighten</button>
          </div>
        </div>
        <label class="check">
          <input type="checkbox" bind:checked={s.swap} />
          <span>Copy on the left</span>
        </label>
      {:else}
        <label class="check">
          <input type="checkbox" bind:checked={s.flip} />
          <span>Flip <span class="hint">mirror left to right</span></span>
        </label>
        {#if !ground}
          <div class="field">
            <label for="rotate">Turn <span class="hint">{clean.rotate}°</span></label>
            <div class="turn">
              <input id="rotate" type="range" min="-180" max="180" step="1" bind:value={s.rotate} />
              <button class="btn-ghost small" disabled={!clean.rotate} onclick={() => (s.rotate = 0)}>Straighten</button>
            </div>
          </div>
        {:else}
          <LineStylePicker id="rays" label={clean.layout === 'shadow' ? 'Sun’s rays' : 'Path of the light'} bind:value={s.rayStyle} />
        {/if}
      {/if}
    </Section>

    <Section title="Labels" icon={Tag} summary={labelsSummary}>
      <div class="two">
        <label class="field">
          Unit
          <select value={otherUnit ? 'other' : clean.unit} onchange={chooseUnit}>
            <option value="">None</option>
            {#each UNITS.slice(1) as u}<option value={u}>{u}</option>{/each}
            <option value="other">Other…</option>
          </select>
        </label>
        <label class="field">
          Round to
          <select bind:value={s.round}>
            <option value={0}>Whole numbers</option>
            <option value={1}>Tenths</option>
            <option value={2}>Hundredths</option>
          </select>
        </label>
      </div>
      {#if otherUnit}
        <label class="field">
          Unit name
          <input type="text" maxlength="12" placeholder="km" bind:value={s.unit} />
        </label>
      {/if}
      <label class="check">
        <input type="checkbox" bind:checked={s.square} />
        <span>Right-angle squares <span class="hint">at 90° angles{ground ? ', where each object meets the ground' : clean.layout === 'altitude' ? ' and where the altitude meets the hypotenuse' : ''}</span></span>
      </label>
      <div class="reset-row">
        <p class="hint">Drag any label on the figure to move it.</p>
        <button class="btn-ghost small" disabled={!clean.moved} onclick={() => (s.moved = '')}>Reset label positions</button>
      </div>
    </Section>
  {/snippet}

  {#snippet figure()}
    <SimilarFigure figure={drawing} label="Similar figures" bind:svg onmove={moveLabel} />
  {/snippet}
</GeneratorPage>

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .card-body { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.45rem; }
  .card-body.labels { border-top: 1px solid var(--border); }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .sub { font-size: 0.8rem; font-weight: 700; color: var(--muted); margin-top: 0.3rem; }
  .row { display: flex; align-items: center; gap: 0.3rem; }
  .row > :global(.caret-field) { flex: 1; min-width: 0; }
  .sname { width: 3.5rem; flex: none; font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.1rem; padding-left: 0.3rem; }
  .sname.wide { width: 7.5rem; font-size: 1rem; line-height: 1.15; }
  label.sname { font-family: inherit; font-style: normal; font-weight: 600; font-size: 0.88rem; padding-left: 0; }
  .suffix { width: 1.6rem; flex: none; font-family: 'Times New Roman', Times, serif; font-size: 0.95rem; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hint { font-weight: 400; color: var(--muted); font-size: 0.84rem; margin: 0; }
  .hint.inline { display: block; font-family: system-ui, sans-serif; font-style: normal; font-size: 0.75rem; }

  .names { display: flex; flex-wrap: wrap; gap: 0.3rem; margin-bottom: 0.3rem; }
  .names.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
  .names.two-col > div { display: flex; flex-wrap: wrap; gap: 0.3rem; }
  .vname { width: 2.6rem; flex: none; text-align: center; font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.05rem; padding-left: 0.2rem; padding-right: 0.2rem; }
  .grid { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto; align-items: center; gap: 0.35rem 0.4rem; }
  .grid.one { grid-template-columns: minmax(0, 1fr) auto; }
  .col-head { font-size: 0.75rem; font-weight: 700; color: var(--muted); }
  .pname { font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.02rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .help { margin: 0.2rem 0 0; font-size: 0.84rem; color: var(--muted); }
  .help.problem { color: var(--red); font-weight: 600; }

  .check { display: flex; align-items: flex-start; gap: 0.5rem; font-weight: 600; font-size: 0.88rem; margin-bottom: 0.75rem; cursor: pointer; }
  .check.top { margin: 0.3rem 0 0; }
  .check input { width: 1.05rem; height: 1.05rem; margin: 0.08rem 0 0; accent-color: var(--blue); flex: none; }
  .check .hint { display: block; }
  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; margin-bottom: 0.75rem; }
  .card-body .field { margin-bottom: 0.2rem; }
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; }
  .reset-row { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
  .small { padding: 0.45rem 0.8rem; font-size: 0.85rem; border-radius: 10px; white-space: nowrap; }
  .turn { display: flex; align-items: center; gap: 0.6rem; }
  .turn input { flex: 1; accent-color: var(--blue); }
</style>
