<script lang="ts">
  // The Similar Figures Generator: presets, the layout, scale factor and the
  // first figure's measures, and collapsed settings on the left, the figure
  // card on the right, where every side, angle and point of either figure can
  // be clicked to label, mark or rename it, as in the Parallel Lines
  // Generator, and, where it's one of the first figure's measures or matches
  // one, given a new measure (see measures.ts). Settings are mirrored into the page address so a bookmark or
  // shared link brings back exactly this figure, and the server renders that
  // same figure on first load. When the measures stop making a figure, the
  // last one that did stays on screen.
  import { Scaling, Tag } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import MathInput from '$lib/shared/MathInput.svelte'
  import PickLayer from '$lib/labeling/PickLayer.svelte'
  import Popover from '$lib/labeling/Popover.svelte'
  import type { Part as Picked } from '$lib/labeling/pick.js'
  import FigureLabels from '$lib/shapes/FigureLabels.svelte'
  import LineStylePicker from '$lib/shapes/LineStylePicker.svelte'
  import { INK, ROUND_NAMES, UNITS, pretty, roundTo, type RawSettings } from '$lib/shapes/parts.js'
  import { KINDS, kindOf, type KindId } from '$lib/shapes/quadrilateral/kinds.js'
  import { measuresOf } from './geometry.js'
  import { copyLength, editableOf, firstLength, type Editable } from './measures.js'
  import { buildSimilar, typedFor } from './layout.js'
  import { LAYOUT_ABOUT, LAYOUT_NAMES, LAYOUTS, partsOf, triangleFirst, type AnglePart, type LayoutId, type LengthPart, type ShapeId } from './parts.js'
  import PartOptions from './PartOptions.svelte'
  import { namerOf } from './names.js'
  import { partOfLabel, pickableOf } from './pick.js'
  import SimilarFigure from './SimilarFigure.svelte'
  import { LOCKED_NOTE } from '$lib/generators/triangle/solve.js'
  import {
    DEFAULT_SETTINGS, MEASURES,
    cleanSettings, fixedMeasures, measuresOf as measureKeys, readMoved, readSimilar, settingsFromParams, settingsToQuery, switchTo, writeMoved,
    type Base, type MeasureKey, type Offset, type Settings,
  } from './settings.js'

  const gen = generatorState({ tidy: (s) => cleanSettings(s as RawSettings), fromParams: settingsFromParams, toQuery: settingsToQuery, keyOf: settingsToQuery }, 'similar-figures')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  const read = $derived(readSimilar(clean))
  // A measure the others already fix can't be typed too, unless its box already holds one (an old address).
  const fixed = $derived(new Set(fixedMeasures(clean, read)))
  const locked = (key: MeasureKey) => fixed.has(key) && !clean[key].trim()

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
  const ground = $derived(clean.layout === 'shadow' || clean.layout === 'mirror')
  const own = $derived(measureKeys(clean.layout, clean.shape))

  type Part = LengthPart | AnglePart
  const isAngle = (p: Part) => 'at' in p

  // What each part is called: by its points' names, or by what or where it is when they have none.
  const names = $derived(namerOf(clean.layout, clean.shape, parts, (p) => clean[`name${p}`] ?? ''))
  const measureName = (key: MeasureKey) => {
    if (key === 'h') return 'Height'
    const part = partOfMeasure(key)
    const p = part && (part.kind === 'line' ? lengthOf(part.key) : angleOf(part.key))
    return p ? names.short(p) : key
  }
  const measureNamed = (key: MeasureKey) => {
    const part = partOfMeasure(key)
    const p = part && (part.kind === 'line' ? lengthOf(part.key) : angleOf(part.key))
    return key === 'h' || !p || names.named(p)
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
  function solvedText(key: MeasureKey) {
    if (!read.base || read.base.kind !== 'triangle') return ''
    const t = read.base.triangle
    return key.length === 1 ? roundTo(t.angles[key as 'A'], clean.round) : t.sized ? roundTo(t.sides[key as 'AB'], clean.round) : ''
  }

  // A measure in a part's popup: the first figure's, typed as in the sidebar,
  // or for a copy's side, that times the scale factor (see measures.ts). While
  // a copy's side is typed in, the field keeps the text as typed.
  const kNow = $derived(read.problems.k ? null : read.k)
  let draft = $state<{ id: string; text: string; wrote: string; k: string } | null>(null)
  function copyValue(id: string, key: MeasureKey) {
    if (draft && draft.id === id && draft.wrote === clean[key] && draft.k === clean.k) return draft.text
    return copyLength(clean[key], kNow)
  }
  function setCopy(id: string, key: MeasureKey, text: string) {
    const wrote = firstLength(text, kNow!)
    draft = { id, text, wrote, k: clean.k }
    s[key] = wrote
  }
  /** The part's measure, worked out, for its empty field. */
  function workedOut(p: Part) {
    if (!read.base || kNow === null) return ''
    const value = isAngle(p) ? m.angles[p.id] : m.sized ? m.lengths[p.id] : undefined
    return value === undefined ? '' : roundTo(value, clean.round)
  }
  /** What's wrong with a part's measure, or with the measures together, for its popup. */
  const problemOf = (e: Editable) => read.problems[e.key] ?? (fieldProblem ? null : read.problem)
  const lower = (t: string) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t)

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

  // Clicking a part on the figure: the popup open, for which part, and where.
  let popup = $state<{ part: Picked; at: { x: number; y: number } } | null>(null)
  const close = () => (popup = null)
  const lengthOf = (key: string) => parts.lengths.find((l) => l.id === key)
  const angleOf = (key: string) => parts.angles.find((a) => a.id === key)
  const pointOf = (key: string) => parts.points.find((p) => p.id === key)
  // A part the layout no longer has (another layout or shape was picked) closes its popup.
  $effect(() => {
    if (!popup) return
    const { kind, key } = popup.part
    if (!(kind === 'line' ? lengthOf(key) : kind === 'angle' ? angleOf(key) : pointOf(key))) close()
  })

  /** What a part is called, in its popup and to a screen reader. */
  const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
  function pickedName(part: Picked) {
    if (part.kind === 'point') {
      const p = pointOf(part.key)
      return p ? names.point(p) : ''
    }
    const p = part.kind === 'line' ? lengthOf(part.key) : angleOf(part.key)
    return p ? names.full(p) : ''
  }
  /** The matching part on the other figure, by name, for the popup to say. */
  function matchOf(p: Part): Part | null {
    const all: Part[] = [...parts.lengths, ...parts.angles]
    return (p.copy ? all.find((q) => q.id === p.match) : all.find((q) => q.copy && q.match === p.id)) ?? null
  }

  // A measure's row in the settings, hovered or being typed in, lights its part on the figure.
  let hinted = $state<MeasureKey | null>(null)
  function partOfMeasure(key: MeasureKey): Picked | null {
    if (key === 'h') return null
    if (key.length === 1) {
      const id = clean.layout === 'side' ? key : `a${key}`
      return angleOf(id) ? { kind: 'angle', key: id } : null
    }
    return lengthOf(key) ? { kind: 'line', key } : null
  }
  const hint = $derived(hinted && !popup ? partOfMeasure(hinted) : null)

  // While a label is dragged the frame holds still, so the figure doesn't rescale under the pointer.
  let frozen = $state<{ x: number; y: number; w: number; h: number } | null>(null)
  let dragged = false
  const frame = $derived(frozen ?? drawing.frame)
  const pickable = $derived(pickableOf(drawing, parts, m.angles, clean.round, pickedName, frame))
  /** The part the open popup's part matches on the other figure, lit faintly. */
  const partner = $derived.by(() => {
    if (!popup || popup.part.kind === 'point') return null
    const p = popup.part.kind === 'line' ? lengthOf(popup.part.key) : angleOf(popup.part.key)
    const other = p ? matchOf(p) : null
    if (!other) return null
    return { side: pickable.segments.find((g) => g.id === other.id), angle: pickable.angles.find((a) => a.key === other.id) }
  })
  function clickLabel(event: MouseEvent, label: string) {
    if (dragged) return
    const part = partOfLabel(label, parts)
    if (part) popup = { part, at: { x: event.clientX, y: event.clientY } }
  }

  let svg = $state<SVGSVGElement>()
  const filename = $derived(clean.layout === 'side' ? `similar-${clean.shape === 'triangle' ? 'triangles' : clean.shape}` : `similar-triangles-${clean.layout}`)
</script>

{#snippet measureGroup(p: Part, edit: Editable)}
  {@const angle = isAngle(p)}
  {@const typed = clean[edit.key].trim()}
  {@const problem = problemOf(edit)}
  {@const match = p.copy ? matchOf(p) : null}
  {@const named = pickedName({ kind: angle ? 'angle' : 'line', key: p.id })}
  <div class="group">
    <span class="name">{angle ? 'Measure' : 'Length'} <span class="soft">{typed || !triangleFirst(clean.layout, clean.shape) ? '' : locked(edit.key) ? 'worked out from the others; clear one of them to type this' : 'worked out from the others; type to give it'}</span></span>
    {#if edit.scaled && kNow === null}
      <p class="hint">Its length is the first figure's times the scale factor. Fix the scale factor to give it one.</p>
    {:else}
      <div class="row">
        {#if edit.scaled}
          <MathInput
            id="pop-measure" aria-label="Length of {lower(named)}" placeholder={typed ? '' : workedOut(p)} aria-invalid={!!problem}
            disabled={locked(edit.key)} title={LOCKED_NOTE} bind:value={() => copyValue(p.id, edit.key), (v) => setCopy(p.id, edit.key, v)}
          />
        {:else}
          <MathInput
            id="pop-measure" aria-label={angle ? `${named} in degrees` : `Length of ${lower(named)}`} placeholder={typed ? '' : workedOut(p)}
            aria-invalid={!!problem} disabled={locked(edit.key)} title={LOCKED_NOTE} bind:value={s[edit.key]}
          />
        {/if}
        <span class="suffix" aria-hidden="true">{angle ? '°' : clean.unit.trim()}</span>
      </div>
      {#if match}<p class="hint">Changes {names.matching(match)} to match{edit.scaled ? ', through the scale factor' : ''}.</p>{/if}
    {/if}
    {#if problem}<p class="pop-problem">{problem}</p>{/if}
  </div>
{/snippet}

<GeneratorPage name="Similar Figures Generator" {filename} gen={page} {svg} bind:labelSize={s.labelSize} printWidth={6.5}>
  {#snippet inputs()}
    <section class="card-body">
      <div class="head-row">
        <h2 class="card-head">Figures</h2>
        <HelpTip id="similar-tip" label="How the figures are made">
          Give the first figure's measures and a scale factor; the copy is that many times its size, so 2 doubles it, 1/2
          halves it and 1 makes the two congruent. Type sqrt for √, / for a fraction and pi for π. Click any side, angle or
          point on either figure to label it, mark it or rename it, or give it a new measure.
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
        {@const name = measureName(key)}
        {@const about = measureAbout[clean.layout]?.[key]}
        {@const unnamed = !measureNamed(key)}
        <div
          class="row" role="group" data-measure={key} onpointerenter={() => (hinted = key)}
          onpointerleave={() => hinted === key && !document.activeElement?.closest(`.row[data-measure="${key}"]`) && (hinted = null)}
          onfocusin={() => (hinted = key)} onfocusout={() => hinted === key && (hinted = null)}
        >
          <span class="sname wide" class:words={unnamed} title={about}>
            {#if unnamed}{cap(about ?? name)}{:else}{name}{#if about}<span class="hint inline"> {about}</span>{/if}{/if}
          </span>
          <MathInput
            id="m-{key}" aria-label={measureAbout[clean.layout]?.[key] ?? measureName(key)} placeholder={clean[key].trim() ? '' : solvedText(key)}
            aria-invalid={!!read.problems[key] || read.field === key} disabled={locked(key)} title={LOCKED_NOTE} bind:value={s[key]}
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
      <p class="hint on-figure">On the figure, click a side, angle or point of either figure to label it, mark it, rename it or change its measure.</p>
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Drawing" icon={Scaling} summary={drawingSummary}>
      <label class="check">
        <input type="checkbox" bind:checked={s.toScale} />
        <span>Drawn to scale <span class="hint">Untick when the labels don't fit: the copy is drawn only a little bigger or smaller, with a note.</span></span>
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
          Round measures to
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
        <p class="hint">Drag a label on the figure to move it.</p>
        <button class="btn-ghost small" disabled={!clean.moved} onclick={() => (s.moved = '')}>Reset label positions</button>
      </div>
    </Section>
  {/snippet}

  {#snippet figure()}
    <div class="stage">
      <SimilarFigure figure={drawing} {frame} label="Similar figures" bind:svg />
      <PickLayer
        figure={pickable} ghost={hint?.kind === 'angle' ? hint.key : null} selected={popup?.part ?? (hint?.kind === 'line' ? hint : null)}
        onpick={(part, at) => (popup = { part, at })}
      >
        {#if partner?.side}
          {@const g = partner.side}
          <line x1={g.from[0]} y1={g.from[1]} x2={g.to[0]} y2={g.to[1]} stroke="#2563eb" stroke-opacity="0.15" stroke-width="9" stroke-linecap="round" pointer-events="none" />
        {:else if partner?.angle}
          <path d={partner.angle.wedge} fill="#2563eb" fill-opacity="0.09" pointer-events="none" />
        {/if}
        <!-- The labels again, unseen, over everything, so they can be dragged, or clicked to open their part's popup. -->
        <g opacity="0">
          {#each drawing.pieces as { dx, dy, piece }}
            <g transform="translate({dx.toFixed(1)} {dy.toFixed(1)})">
              {#each piece.labels as l (l.part)}
                <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
                <g onclick={(e) => clickLabel(e, l.part)}>
                  <FigureLabels
                    labels={[l]} ink={INK} onmove={(part, offset) => ((dragged = true), moveLabel(part, offset))}
                    ondrag={(on) => {
                      if (on) dragged = false
                      frozen = on ? drawing.frame : null
                    }}
                  />
                </g>
              {/each}
            </g>
          {/each}
        </g>
      </PickLayer>
    </div>
  {/snippet}
</GeneratorPage>

{#if popup}
  {@const part = popup.part}
  {@const length = part.kind === 'line' ? lengthOf(part.key) : undefined}
  {@const angle = part.kind === 'angle' ? angleOf(part.key) : undefined}
  {@const point = part.kind === 'point' ? pointOf(part.key) : undefined}
  <Popover at={popup.at} onclose={close} label="Settings for {pickedName(part)}">
    {#if length || angle}
      {@const p = (length ?? angle)!}
      {@const match = matchOf(p)}
      {@const value = measureText(p)}
      <div class="pop-head">
        <span>{pickedName(part)}</span>
        {#if value}<span class="measure">{value}</span>{/if}
      </div>
      {#if match}
        <p class="hint">Matches {names.matching(match)}.</p>
      {/if}
      <PartOptions
        {s} id={p.id} angle={!!angle} arrows={!!length?.arrows} measure={!!angle || m.sized}
        squared={!!angle && clean.square && Math.abs((m.angles[p.id] ?? 0) - 90) < 1e-6}
      />
      {@const edit = editableOf(clean.layout, clean.shape, p)}
      {#if edit}{@render measureGroup(p, edit)}{/if}
    {:else if point}
      <div class="pop-head"><span>{pickedName(part)}</span></div>
      <label class="group">
        <span class="name">Name</span>
        <input type="text" maxlength="4" placeholder={point.id} bind:value={s[`name${point.id}` as `name${string}`]} />
      </label>
      {@const match = point.copy ? pointOf(point.match ?? '') : parts.points.find((q) => q.match === point.id)}
      {#if match}<p class="hint">Matches {names.matching(match)}.</p>{/if}
      <p class="hint">Leave it empty for an unnamed point.</p>
    {/if}
  </Popover>
{/if}

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .card-body { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.45rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .sub { font-size: 0.8rem; font-weight: 700; color: var(--muted); margin-top: 0.3rem; }
  .row { display: flex; align-items: center; gap: 0.3rem; }
  .row :global(.caret-field) { flex: 1; min-width: 0; }
  .sname { width: 3.5rem; flex: none; font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.1rem; padding-left: 0.3rem; }
  .sname.wide { width: 7.5rem; font-size: 1rem; line-height: 1.15; }
  .sname.words { font-family: inherit; font-style: normal; font-size: 0.88rem; }
  label.sname { font-family: inherit; font-style: normal; font-weight: 600; font-size: 0.88rem; padding-left: 0; }
  .suffix { width: 1.6rem; flex: none; font-family: 'Times New Roman', Times, serif; font-size: 0.95rem; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hint { font-weight: 400; color: var(--muted); font-size: 0.84rem; margin: 0; }
  .hint.inline { display: block; font-family: system-ui, sans-serif; font-style: normal; font-size: 0.75rem; }

  .stage { position: relative; }
  /* Inside a popup. */
  .soft { font-weight: 400; }
  .pop-problem { margin: 0; font-size: 0.8rem; color: var(--red); font-weight: 600; }
  .on-figure { margin-top: 0.35rem; }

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
