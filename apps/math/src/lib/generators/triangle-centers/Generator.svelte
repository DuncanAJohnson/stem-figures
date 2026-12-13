<script lang="ts">
  // The Triangle Centers Generator: the construction to draw and the
  // triangle's measures on the left, and the figure on the right, where every
  // corner, angle, side, segment, point and label can be clicked to name,
  // label or mark it, as on the Parallel Lines and Transversal Generator.
  // Settings are mirrored into the page address, like the Triangle
  // Generator's, and when the measures stop making a triangle the last one
  // that did stays on screen.
  import { PenLine, RotateCw, Tag } from '@lucide/svelte'
  import { tick } from 'svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import AngleOptions from '$lib/labeling/AngleOptions.svelte'
  import CountPicker from '$lib/labeling/CountPicker.svelte'
  import LabelPicker from '$lib/labeling/LabelPicker.svelte'
  import type { AngleLabel, AngleStyle } from '$lib/labeling/options.js'
  import PickLayer from '$lib/labeling/PickLayer.svelte'
  import type { Part as Pick } from '$lib/labeling/pick.js'
  import Popover from '$lib/labeling/Popover.svelte'
  import MathInput from '$lib/shared/MathInput.svelte'
  import FigureLabels from '$lib/shapes/FigureLabels.svelte'
  import LineStylePicker from '$lib/shapes/LineStylePicker.svelte'
  import { INK, LINE_STYLES, ROUND_NAMES, UNITS, pretty, roundTo, type LabelMode } from '$lib/shapes/parts.js'
  import ShapeFigure from '$lib/shapes/ShapeFigure.svelte'
  import type { TriangleRead } from '../triangle/settings.js'
  import { LOCKED_NOTE, OPPOSITE, fixedParts, type Part, type Side, type Solved, type Vertex } from '../triangle/solve.js'
  import { buildCenters } from './layout.js'
  import { partOfLabel, pickableOf, squaresToClick, stillThere } from './pick.js'
  import {
    ANGLES, CENTERS, CENTER_NAME, DEFAULT_SETTINGS, SIDES,
    centerName, cleanSettings, readMoved, readTriangle, segmentsOf, settingsFromParams, settingsToQuery, sidesInParts, toggleSquare, writeMoved,
    type Center, type Offset, type RawSettings, type Segment, type Settings,
  } from './settings.js'

  const gen = generatorState(
    { tidy: (s) => cleanSettings(s as RawSettings), fromParams: settingsFromParams, toQuery: settingsToQuery, keyOf: settingsToQuery },
    'triangle-centers',
  )
  const s = gen.s
  const clean = $derived(gen.snapshot())
  const read = $derived(readTriangle(clean))
  // A measure the others already fix can't be typed too, unless its box already holds one (an old address).
  const fixed = $derived(new Set(fixedParts(read.given)))
  const locked = (k: Part) => fixed.has(k) && !clean[k].trim()

  // The last measures that made a triangle, drawn with the current settings.
  const MEASURES: Part[] = [...ANGLES, ...SIDES]
  const measuresOf = (s: Settings) => Object.fromEntries(MEASURES.map((k) => [k, s[k]])) as Record<Part, string>
  type Good = TriangleRead & { triangle: Solved; measures: Record<Part, string> }
  const opening = cleanSettings(DEFAULT_SETTINGS)
  let lastGood = { ...readTriangle(opening), measures: measuresOf(opening) } as Good // the opening triangle always solves
  const good = $derived.by(() => {
    if (read.triangle) lastGood = { ...read, measures: measuresOf(clean) } as Good
    return lastGood
  })
  const drawing = $derived(buildCenters({ ...clean, ...good.measures }, good.triangle, good.given))

  const name = (v: Vertex) => clean[`name${v}` as const].trim() || v
  const sideName = (side: Side) => `${name(side[0] as Vertex)}${name(side[1] as Vertex)}`
  const center = $derived(centerName(clean))

  // What each construction is, and its lines.
  const ABOUT: Record<Center, string> = {
    circumcenter: 'The perpendicular bisectors of the sides meet at the circumcenter, the same distance from every corner.',
    incenter: 'The angle bisectors meet at the incenter, the same distance from every side.',
    centroid: 'The medians, from each corner to the middle of the side across, meet at the centroid, two thirds of the way along each.',
    orthocenter: 'The altitudes, from each corner straight to the side across, meet at the orthocenter. In an obtuse triangle it’s outside, reached by dashed lines.',
    midsegment: 'A midsegment joins the middles of two sides. It’s parallel to the third side and half as long.',
  }
  const REACH: Partial<Record<Center, [string, string]>> = {
    circumcenter: ['Across the triangle', 'To the center'],
    incenter: ['To the side across', 'To the center'],
    centroid: ['To the midpoints', 'To the center'],
  }
  /** What the point on a side is, in this construction. */
  function pointTitle(side: Side) {
    if (clean.center === 'incenter') return `Where the circle touches ${sideName(side)}`
    if (clean.center === 'orthocenter') return `Where the altitude from ${name(OPPOSITE[side] as Vertex)} lands`
    return `Midpoint of ${sideName(side)}`
  }

  /** A segment as the figure names it: AF, PA, GD, the midsegment ED. */
  function segmentName(id: Segment) {
    const point = (side: Side) => clean[`point${side}` as const].trim()
    const c = center || 'the center'
    if (/^(AB|BC|CA)[ab]$/.test(id)) {
      const side = id.slice(0, 2) as Side
      const p = point(side) || `the point on ${sideName(side)}`
      return id.endsWith('a') ? `${name(side[0] as Vertex)} to ${p}` : `${p} to ${name(side[1] as Vertex)}`
    }
    if (id.startsWith('c')) return `${name(id[1] as Vertex)} to ${c}`
    if (id.startsWith('o')) return `${c} to ${point(id.slice(1) as Side) || `the point on ${sideName(id.slice(1) as Side)}`}`
    if (id.startsWith('h')) return `The altitude from ${name(id[1] as Vertex)}`
    return `The midsegment parallel to ${sideName(id.slice(1) as Side)}`
  }
  /** Short, for a popup's title: Segment AF, Segment PA. */
  function segmentTitle(id: Segment) {
    const long = segmentName(id)
    const m = long.match(/^(\S{1,4}) to (\S{1,4})$/)
    return m ? `Segment ${m[1]}${m[2]}` : long.replace(/^The /, '').replace(/^./, (c) => c.toUpperCase())
  }
  /** What a part of the figure is called, in its popup and to a screen reader. */
  function partName(part: Pick) {
    const k = part.key
    if (part.kind === 'angle') return `Angle ${name(k as Vertex)}`
    if (part.kind === 'line') return (SIDES as readonly string[]).includes(k) ? `Side ${sideName(k as Side)}` : segmentTitle(k as Segment)
    if (k === 'o') return clean.center === 'midsegment' ? 'Center' : CENTERS[clean.center]
    if (k.startsWith('v')) return `Corner ${name(k[1] as Vertex)}`
    return pointTitle(k.slice(1) as Side)
  }

  // How each length reads.
  const unitText = $derived(clean.unit.trim() ? ` ${clean.unit.trim()}` : '')
  const rounded = (v: number) => roundTo(v, clean.round)
  const lengthText = (v: number | undefined) => (v === undefined || !good.triangle.sized ? '' : `${rounded(v)}${unitText}`)
  function sideText(side: Side) {
    const typed = clean[side].trim()
    if (!good.triangle.sized) return ''
    return `${typed ? pretty(typed) : rounded(good.triangle.sides[side])}${unitText}`
  }
  const angleText = (v: Vertex) => `${clean[v].trim() ? pretty(clean[v]) : rounded(good.triangle.angles[v])}°`
  function solvedText(k: Part) {
    const t = read.triangle
    if (!t) return ''
    return rounded(ANGLES.includes(k as Vertex) ? t.angles[k as Vertex] : t.sides[k as Side])
  }
  const fieldProblem = $derived(MEASURES.map((k) => read.problems[k]).find(Boolean) ?? null)
  /** What's wrong with a measure, or with the three together, for its popup. */
  const problemOf = (k: Part) => read.problems[k] ?? (fieldProblem ? null : read.problem)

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
  const page = { ...gen, apply: (preset: Settings) => ((pickedOther = false), gen.apply(preset)) }

  // The figure, held still while a label is dragged so it doesn't rescale under the pointer.
  let frozen = $state<typeof drawing.frame | null>(null)
  const shown = $derived({ ...drawing, frame: frozen ?? drawing.frame })
  const pick = $derived(pickableOf(shown, clean, partName))
  const parts = $derived(sidesInParts(clean))

  // The popup open, for one part of the figure, and where.
  let popup = $state<{ part: Pick; at: { x: number; y: number } } | null>(null)
  const close = () => (popup = null)
  const open = (part: Pick, at: { x: number; y: number }) => (popup = { part, at })
  const switchTo = (part: Pick) => popup && (popup = { ...popup, part })
  // A part that's gone (another construction, a point no longer drawn) closes its popup.
  $effect(() => {
    if (popup && !stillThere(popup.part, pick)) close()
  })

  /** How a side, angle or segment reads now: auto is its measure when typed, else nothing. */
  const shownMode = (mode: LabelMode, given: boolean): AngleLabel => (mode === 'auto' ? (given ? 'measure' : 'none') : mode)
  const isRight = (v: Vertex) => Math.abs(good.triangle.angles[v] - 90) < 1e-6
  /** An angle's label and arcs, in the shape AngleOptions edits. */
  const angleStyle = (v: Vertex): AngleStyle => ({
    label: shownMode(clean[`${v}Label`], !!clean[v].trim()),
    text: clean[`${v}Text`],
    mark: clean[`${v}Arcs`] ? (String(clean[`${v}Arcs`]) as AngleStyle['mark']) : 'none',
    shade: 0,
  })
  /** Choosing Text puts the cursor in its box, ready to type. */
  const typeText = (mode: AngleLabel) => mode === 'text' && tick().then(() => document.querySelector<HTMLElement>('#pop-text')?.focus())
  function setAngle(v: Vertex, patch: Partial<AngleStyle>) {
    if (patch.label) typeText((s[`${v}Label`] = patch.label))
    if (patch.text !== undefined) s[`${v}Text`] = patch.text
    if (patch.mark) s[`${v}Arcs`] = patch.mark === 'none' || patch.mark === 'right' ? 0 : Number(patch.mark)
  }
  // Right-angle squares: one where a line meets a side is clicked on the
  // figure to hide it or bring it back; a right angle's own is set in its popup.
  const squares = $derived(clean.marks ? squaresToClick(shown) : [])
  let litSquare = $state<Side | null>(null)
  const hasSquare = (id: Side | Vertex) => drawing.rightAngles.some((r) => r.id === id)
  const squareShown = (id: Side | Vertex) => drawing.rightAngles.some((r) => r.id === id && r.shown)
  const flipSquare = (id: Side | Vertex) => (s.noSquares = toggleSquare(clean.noSquares, id))

  /** The ticks a segment shows: the teacher's, else the construction's own. */
  const ticksShown = (id: Segment) => drawing.segmentTicks[id] ?? 0

  const labeled = $derived(
    [...segmentsOf(clean), ...MEASURES].filter((id) => !['none', 'auto'].includes(clean[`${id}Label` as `${Segment}Label`])).length,
  )
  const labelsSummary = $derived(
    [labeled ? `${labeled} labeled` : 'no labels', clean.unit.trim(), `to ${ROUND_NAMES[clean.round]}`, clean.moved ? 'labels moved' : '']
      .filter(Boolean)
      .join(' · '),
  )
  const hasSpokes = $derived(clean.spokes && (clean.center === 'circumcenter' || clean.center === 'incenter'))
  const styleSummary = $derived(
    [LINE_STYLES[clean.style], hasSpokes ? `segments ${LINE_STYLES[clean.spokeStyle].toLowerCase()}` : ''].filter(Boolean).join(' · '),
  )
  const positionSummary = $derived(
    [`${sideName(clean.base)} at the bottom`, clean.flip ? 'flipped' : '', clean.rotate ? `turned ${clean.rotate}°` : ''].filter(Boolean).join(' · '),
  )

  let svg = $state<SVGSVGElement>()
  const filename = $derived(clean.center === 'midsegment' ? 'triangle-midsegment' : `triangle-${clean.center}`)
</script>

{#snippet labelGroup(mode: AngleLabel, measure: boolean, onpick: (v: AngleLabel) => void, text: string, ontext: (v: string) => void)}
  <div class="group">
    <span class="name" id="pop-label">Label</span>
    <LabelPicker id="pop-label" value={mode} {measure} onpick={(m) => (onpick(m), typeText(m))} />
    {#if mode === 'text'}<MathInput id="pop-text" aria-label="Label text" placeholder="2x + 3" bind:value={() => text, ontext} />{/if}
  </div>
{/snippet}

{#snippet measureGroup(k: Part)}
  {@const angle = ANGLES.includes(k as Vertex)}
  <div class="group">
    <span class="name">{angle ? 'Measure' : 'Length'} <span class="soft">{clean[k].trim() ? '' : locked(k) ? 'worked out from the others; clear one of them to type this' : 'worked out from the others; type to give it'}</span></span>
    <div class="row">
      <MathInput
        id="pop-measure" aria-label={angle ? `Angle ${name(k as Vertex)} in degrees` : `Length of ${sideName(k as Side)}`}
        placeholder={clean[k].trim() ? '' : solvedText(k)} aria-invalid={!!problemOf(k)} disabled={locked(k)} title={LOCKED_NOTE} bind:value={s[k]}
      />
      <span class="suffix" aria-hidden="true">{angle ? '°' : clean.unit.trim()}</span>
    </div>
    {#if problemOf(k)}<p class="problem">{problemOf(k)}</p>{/if}
  </div>
{/snippet}

{#snippet nameGroup(label: string, placeholder: string, value: string, onvalue: (v: string) => void, hint = '')}
  <label class="group">
    <span class="name">{label}</span>
    <input class="letter" type="text" maxlength="4" {placeholder} {value} oninput={(e) => onvalue(e.currentTarget.value)} />
    {#if hint}<span class="hint">{hint}</span>{/if}
  </label>
{/snippet}

<GeneratorPage name="Triangle Centers Generator" {filename} gen={page} {svg} bind:labelSize={s.labelSize} printWidth={6}>
  {#snippet inputs()}
    <section class="card">
      <h2 class="card-head">Construction</h2>
      <div class="segmented kinds" role="radiogroup" aria-label="Construction">
        {#each Object.entries(CENTERS) as [value, title]}
          <button type="button" role="radio" aria-checked={clean.center === value} class:on={clean.center === value} onclick={() => (s.center = value as Center)}>
            {title}
          </button>
        {/each}
      </div>
      <p class="hint about">{ABOUT[clean.center]}</p>

      {#if REACH[clean.center]}
        {@const [toSide, toCenter] = REACH[clean.center] ?? ['', '']}
        <div class="field">
          <span id="reach">Lines run</span>
          <div class="segmented" role="radiogroup" aria-labelledby="reach">
            <button type="button" role="radio" aria-checked={clean.reach === 'side'} class:on={clean.reach === 'side'} onclick={() => (s.reach = 'side')}>{toSide}</button>
            <button type="button" role="radio" aria-checked={clean.reach === 'center'} class:on={clean.reach === 'center'} onclick={() => (s.reach = 'center')}>{toCenter}</button>
          </div>
        </div>
      {/if}

      {#if clean.center === 'midsegment'}
        <div class="field">
          <span id="which">Midsegment</span>
          <div class="segmented" role="radiogroup" aria-labelledby="which">
            {#each SIDES as side}
              <button type="button" role="radio" aria-checked={clean.midsegment === side} class:on={clean.midsegment === side} onclick={() => (s.midsegment = side)}>∥ {sideName(side)}</button>
            {/each}
            <button type="button" role="radio" aria-checked={clean.midsegment === 'all'} class:on={clean.midsegment === 'all'} onclick={() => (s.midsegment = 'all')}>All three</button>
          </div>
        </div>
      {/if}

      {#if clean.center === 'circumcenter' || clean.center === 'incenter'}
        {@const inner = clean.center === 'incenter'}
        <label class="check">
          <input type="checkbox" bind:checked={s.circle} />
          <span>{inner ? 'Inscribed circle' : 'Circumscribed circle'} <span class="hint">{inner ? 'touching every side' : 'through every corner'}</span></span>
        </label>
        <label class="check">
          <input type="checkbox" bind:checked={s.spokes} />
          <span>
            {inner ? 'Segments to the sides' : 'Segments to the corners'}
            <span class="hint">{inner ? 'from the incenter, at right angles, all the same length' : 'from the circumcenter, all the same length'}</span>
          </span>
        </label>
      {/if}

      <label class="check">
        <input type="checkbox" bind:checked={s.marks} />
        <span>Marks <span class="hint">squares, ticks, arcs and arrows; click one square on the figure to hide just it</span></span>
      </label>
    </section>

    <section class="card">
      <div class="head-row">
        <h2 class="card-head">Triangle</h2>
        <HelpTip id="measure-tip" label="How to give the measures">
          Fill in any three: two angles and a side, two sides and an angle, or three sides, as in the Triangle Generator. Try an
          obtuse angle, or 90°, to see where the center goes. Type sqrt for √ and / for a fraction. Click a corner on the figure
          to rename it.
        </HelpTip>
      </div>
      {#each ANGLES as v}
        <div class="row">
          <span class="mname"><span class="sym" aria-hidden="true">∠</span>{name(v)}</span>
          <MathInput
            id="m-{v}" aria-label="Angle {name(v)} in degrees" placeholder={clean[v].trim() ? '' : solvedText(v)}
            aria-invalid={!!read.problems[v] || read.field === v} disabled={locked(v)} title={LOCKED_NOTE} bind:value={s[v]}
          />
          <span class="suffix" aria-hidden="true">°</span>
        </div>
      {/each}
      {#each SIDES as side}
        <div class="row">
          <span class="mname">{sideName(side)}</span>
          <MathInput
            id="m-{side}" aria-label="Length of {sideName(side)}" placeholder={clean[side].trim() ? '' : read.triangle?.sized ? solvedText(side) : ''}
            aria-invalid={!!read.problems[side] || read.field === side} disabled={locked(side)} title={LOCKED_NOTE} bind:value={s[side]}
          />
          <span class="suffix unit" aria-hidden="true">{clean.unit.trim()}</span>
        </div>
      {/each}
      {#if fieldProblem}<p class="help problem">{fieldProblem}</p>
      {:else if read.problem}<p class="help problem">{read.problem}</p>{/if}
      {#if read.triangle?.ambiguous}
        <label class="check other">
          <input type="checkbox" bind:checked={s.other} />
          <span>Show the other triangle <span class="hint">These measures make two triangles.</span></span>
        </label>
      {/if}
      <p class="hint on-figure">Click any part of the figure to name, label or mark it. Drag a label to move it.</p>
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Units and labels" icon={Tag} summary={labelsSummary}>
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
      <div class="reset-row">
        <p class="hint">Drag any label on the figure to move it.</p>
        <button class="btn-ghost small" disabled={!clean.moved} onclick={() => (s.moved = '')}>Reset label positions</button>
      </div>
    </Section>

    <Section title="Line style" icon={PenLine} summary={styleSummary}>
      <LineStylePicker id="style" label={clean.center === 'midsegment' ? 'Midsegment' : 'Construction lines'} bind:value={s.style} />
      {#if hasSpokes}
        <LineStylePicker id="spoke-style" label={clean.center === 'incenter' ? 'Segments to the sides' : 'Segments to the corners'} bind:value={s.spokeStyle} />
      {/if}
    </Section>

    <Section title="Position" icon={RotateCw} summary={positionSummary}>
      <label class="field">
        Side at the bottom
        <select bind:value={s.base}>
          {#each SIDES as side}<option value={side}>{sideName(side)}</option>{/each}
        </select>
      </label>
      <label class="check">
        <input type="checkbox" bind:checked={s.flip} />
        <span>Flip <span class="hint">mirror left to right</span></span>
      </label>
      <div class="field">
        <label for="rotate">Turn <span class="hint">{clean.rotate}°</span></label>
        <div class="turn">
          <input id="rotate" type="range" min="-180" max="180" step="1" bind:value={s.rotate} />
          <button class="btn-ghost small" disabled={!clean.rotate} onclick={() => (s.rotate = 0)}>Straighten</button>
        </div>
      </div>
    </Section>
  {/snippet}

  {#snippet figure()}
    <div class="stage">
      <ShapeFigure figure={shown} label="Triangle with its {CENTERS[clean.center].toLowerCase()}" bind:svg />
      <PickLayer figure={pick} selected={popup?.part ?? null} onpick={open}>
        <!-- Right-angle squares: a click hides one, or brings it back where it was. -->
        {#each squares as q (q.id)}
          {@const label = `${q.shown ? 'Hide' : 'Show'} the right-angle square at ${clean[`point${q.id}`].trim() || `side ${sideName(q.id)}`}`}
          {#if litSquare === q.id}
            <path d={q.outline} fill="none" stroke="#2563eb" stroke-opacity={q.shown ? 0.6 : 0.4} stroke-width="3" pointer-events="none" />
          {/if}
          <path
            d={q.hit} fill="transparent" class="square-hit" role="button" tabindex="0" aria-label={label}
            onclick={() => flipSquare(q.id)}
            onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), flipSquare(q.id))}
            onpointerenter={() => (litSquare = q.id)} onpointerleave={() => litSquare === q.id && (litSquare = null)}
          ><title>{label}</title></path>
        {/each}
        <!-- The labels again, unseen, over everything, so they can be dragged, or clicked to change them. -->
        <g opacity="0">
          <FigureLabels
            labels={shown.labels} ink={INK} onmove={moveLabel} ondrag={(on) => (frozen = on ? drawing.frame : null)}
            onclick={(label, at) => {
              const part = partOfLabel(label)
              if (part) open(part, at)
            }}
          />
        </g>
      </PickLayer>
    </div>
  {/snippet}
</GeneratorPage>

{#if popup}
  {@const { kind, key } = popup.part}
  <Popover at={popup.at} onclose={close} label="Settings for {partName(popup.part)}">
    {#if kind === 'angle'}
      {@const v = key as Vertex}
      {@const right = isRight(v) && clean.marks}
      {@const bisected = clean.center === 'incenter' && clean.marks}
      <div class="pop-head"><span>{partName(popup.part)}</span><span class="measure">{angleText(v)}</span></div>
      {#if right && hasSquare(v)}
        <AngleOptions
          value={{ ...angleStyle(v), mark: squareShown(v) ? 'right' : 'none' }} right={true} shading={false}
          onchange={(patch) => {
            if (patch.mark && (patch.mark === 'right') !== squareShown(v)) flipSquare(v)
            setAngle(v, { ...patch, mark: undefined })
          }}
        />
      {:else if right || bisected}
        {@render labelGroup(shownMode(clean[`${v}Label`], !!clean[v].trim()), true, (m) => (s[`${v}Label`] = m), clean[`${v}Text`], (t) => (s[`${v}Text`] = t))}
        <p class="hint">{right ? 'Its right-angle square shows while Marks is on.' : 'The angle bisector’s arcs mark its two halves while Marks is on.'}</p>
      {:else}
        <AngleOptions value={angleStyle(v)} right={false} shading={false} onchange={(patch) => setAngle(v, patch)} />
      {/if}
      {@render measureGroup(v)}
    {:else if kind === 'line' && (SIDES as readonly string[]).includes(key)}
      {@const side = key as Side}
      <div class="pop-head"><span>{partName(popup.part)}</span><span class="measure">{sideText(side)}</span></div>
      {@render labelGroup(shownMode(clean[`${side}Label`], !!clean[side].trim()), good.triangle.sized, (m) => (s[`${side}Label`] = m), clean[`${side}Text`], (t) => (s[`${side}Text`] = t))}
      {#if parts.includes(side)}
        <div class="group">
          <span class="name">Its two parts</span>
          <div class="switch">
            {#each ['a', 'b'] as half}
              {@const id = `${side}${half}` as Segment}
              <button type="button" class="btn-ghost small" onclick={() => switchTo({ kind: 'line', key: id })}>{segmentTitle(id).replace('Segment ', '')}</button>
            {/each}
          </div>
        </div>
      {:else}
        <div class="group">
          <span class="name" id="pop-ticks">Congruence ticks</span>
          <CountPicker id="pop-ticks" value={clean[`${side}Ticks`]} glyph="|" onpick={(n) => (s[`${side}Ticks`] = n)} />
        </div>
      {/if}
      {@render measureGroup(side)}
    {:else if kind === 'line'}
      {@const id = key as Segment}
      <div class="pop-head"><span>{partName(popup.part)}</span><span class="measure">{lengthText(drawing.lengths[id])}</span></div>
      {@render labelGroup(shownMode(clean[`${id}Label`], false), good.triangle.sized, (m) => (s[`${id}Label`] = m), clean[`${id}Text`], (t) => (s[`${id}Text`] = t))}
      <div class="group">
        <span class="name" id="pop-ticks">Congruence ticks</span>
        <CountPicker id="pop-ticks" value={ticksShown(id)} glyph="|" onpick={(n) => (s[`${id}Ticks`] = n)} />
      </div>
      {#if /^(AB|BC|CA)[ab]$/.test(id)}
        {@const side = id.slice(0, 2) as Side}
        <button type="button" class="btn-ghost small whole" onclick={() => switchTo({ kind: 'line', key: side })}>The whole side {sideName(side)}</button>
      {/if}
    {:else if key.startsWith('v')}
      {@const v = key[1] as Vertex}
      <div class="pop-head"><span>{partName(popup.part)}</span></div>
      {@render nameGroup('Name', v, clean[`name${v}`], (t) => (s[`name${v}`] = t))}
      {#if clean.center !== 'midsegment' && drawing.center && Math.hypot(drawing.center[0] - drawing.corners[ANGLES.indexOf(v)][0], drawing.center[1] - drawing.corners[ANGLES.indexOf(v)][1]) < 0.5}
        {@const k = CENTER_NAME[clean.center]}
        {@render nameGroup(`${CENTERS[clean.center]}, here too`, DEFAULT_SETTINGS[k], clean[k], (t) => (s[k] = t), 'This corner is named for both.')}
      {/if}
    {:else if key === 'o' && clean.center !== 'midsegment'}
      {@const k = CENTER_NAME[clean.center]}
      <div class="pop-head"><span>{partName(popup.part)}</span></div>
      {@render nameGroup('Name', DEFAULT_SETTINGS[k], clean[k], (t) => (s[k] = t), 'Clear it to leave the center unnamed.')}
    {:else if key.startsWith('p')}
      {@const side = key.slice(1) as Side}
      <div class="pop-head"><span>{partName(popup.part)}</span></div>
      {@render nameGroup('Name', DEFAULT_SETTINGS[`point${side}`], clean[`point${side}`], (t) => (s[`point${side}`] = t), 'Clear it to leave the point unnamed.')}
      {#if clean.marks && hasSquare(side)}
        <label class="check">
          <input type="checkbox" checked={squareShown(side)} onchange={() => flipSquare(side)} />
          <span>Right-angle square</span>
        </label>
      {/if}
    {/if}
  </Popover>
{/if}

<style>
  .card { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.45rem; }
  .card + .card { border-top: 1px solid var(--border); }
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .head-row { display: flex; align-items: center; justify-content: space-between; }

  .kinds { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .segmented button { flex: 1; display: inline-grid; place-items: center; padding: 0.3rem 0.4rem; }
  .about { margin: 0.1rem 0 0.4rem; }

  .row { display: flex; align-items: center; gap: 0.3rem; }
  .row > :global(.caret-field) { flex: 1; min-width: 0; }
  .mname { width: 3.5rem; flex: none; font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.1rem; padding-left: 0.3rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sym { font-style: normal; font-size: 1.3rem; margin-right: 0.1rem; }
  .suffix { width: 1.6rem; flex: none; font-family: 'Times New Roman', Times, serif; font-size: 1.1rem; color: var(--muted); }
  .suffix.unit { font-size: 0.85rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .help { margin: 0.2rem 0 0; font-size: 0.84rem; color: var(--muted); }
  .help.problem { color: var(--red); font-weight: 600; }
  .hint { font-weight: 400; color: var(--muted); font-size: 0.84rem; margin: 0; }
  .on-figure { margin-top: 0.35rem; }

  .check { display: flex; align-items: flex-start; gap: 0.5rem; font-weight: 600; font-size: 0.88rem; margin: 0.15rem 0 0.3rem; cursor: pointer; }
  .check input { width: 1.05rem; height: 1.05rem; margin: 0.08rem 0 0; accent-color: var(--blue); flex: none; }
  .check .hint { display: block; }

  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; margin-bottom: 0.75rem; }
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; }
  .reset-row { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
  .small { padding: 0.45rem 0.8rem; font-size: 0.85rem; border-radius: 10px; white-space: nowrap; }
  .turn { display: flex; align-items: center; gap: 0.6rem; }
  .turn input { flex: 1; accent-color: var(--blue); }

  .stage { position: relative; }
  .square-hit { cursor: pointer; outline: none; }
  .square-hit:focus-visible { stroke: #2563eb; stroke-opacity: 0.5; }

  /* Inside a popup. */
  .soft { font-weight: 400; }
  .letter { width: 4.5rem; text-align: center; font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.1rem; }
  .problem { margin: 0; font-size: 0.8rem; color: var(--red); font-weight: 600; }
  .switch { display: flex; gap: 0.4rem; }
  .switch .small { font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1rem; padding: 0.3rem 0.8rem; }
  .whole { align-self: flex-start; }
</style>
