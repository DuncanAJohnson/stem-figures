<script lang="ts">
  // The Congruent Triangles Generator: presets, the layout, shortcut and
  // matching parts on the left with collapsed settings under them, the figure
  // card on the right, where every side, angle and point can be clicked to
  // label or mark it, as in the Parallel Lines Generator, and a side or angle
  // to change its measure, as in the Triangle Centers Generator. Settings are
  // mirrored into the page address so a bookmark or shared link brings back
  // exactly this pair, and the server renders that same pair on first load.
  // When the measures stop making a pair, the last one that did stays on screen.
  import { RotateCw, Tag, Triangle } from '@lucide/svelte'
  import { tick } from 'svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import MathInput from '$lib/shared/MathInput.svelte'
  import Section from '$shared/Section.svelte'
  import CountPicker from '$lib/labeling/CountPicker.svelte'
  import LabelPicker from '$lib/labeling/LabelPicker.svelte'
  import PickLayer from '$lib/labeling/PickLayer.svelte'
  import Popover from '$lib/labeling/Popover.svelte'
  import type { Part as PickPart } from '$lib/labeling/pick.js'
  import { ROUND_NAMES, UNITS, pretty, roundTo, type LabelMode } from '$lib/shapes/parts.js'
  import { MEASURE_OF, buildPairFigure, measureToEdit, partId } from './layout.js'
  import { FREE_NAMES, LAYOUTS, LAYOUT_NAMES, TRIANGLES, measureOf, slotsOf, type LayoutId, type Pair, type PairGeometry } from './pair.js'
  import PairFigure from './PairFigure.svelte'
  import {
    ARROW_PAIRS, DEFAULT_SETTINGS, MEASURES,
    cleanSettings, fixedMeasures, marksOf, namesOf, readMoved, readPair, rightRole, setMarks, settingsFromParams, settingsToQuery, switchLayout, writeMoved,
    type Measure, type Offset, type PairRead, type RawSettings, type Settings,
  } from './settings.js'
  import { SHORTCUTS, SHORTCUT_NAMES } from './shortcuts.js'
  import { LOCKED_NOTE } from '../triangle/solve.js'

  const gen = generatorState(
    { tidy: (s) => cleanSettings(s as RawSettings), fromParams: settingsFromParams, toQuery: settingsToQuery, keyOf: settingsToQuery },
    'congruent-triangles',
  )
  const s = gen.s
  const clean = $derived(gen.snapshot())
  const read = $derived(readPair(clean))
  // A measure the others already fix can't be typed too, unless its box already holds one (an old address).
  const fixed = $derived(new Set(fixedMeasures(read.given)))
  const locked = (k: Measure) => fixed.has(k) && !clean[k].trim()

  // The last layout and measures that made a pair, drawn with the current settings.
  const KEPT = ['layout', ...MEASURES, 'copyFlip', 'copyTurn'] as const
  type Kept = Pick<Settings, (typeof KEPT)[number]>
  const keptOf = (s: Settings) => Object.fromEntries(KEPT.map((k) => [k, s[k]])) as Kept
  type Good = PairRead & { pair: PairGeometry; kept: Kept }
  const opening = cleanSettings(DEFAULT_SETTINGS)
  let lastGood = { ...readPair(opening), kept: keptOf(opening) } as Good // the opening pair always works out
  const good = $derived.by(() => {
    if (read.pair) lastGood = { ...read, kept: keptOf(clean) } as Good
    return lastGood
  })
  const drawn = $derived({ ...clean, ...good.kept })
  const drawing = $derived(buildPairFigure(drawn, good))
  const marks = $derived(marksOf(drawn, good.shape))

  // Names, as the panel writes them: a blank name reads as its usual letter.
  const names = $derived(namesOf(clean))
  const firstRoles = $derived(TRIANGLES[clean.layout][0])
  const statement = $derived(TRIANGLES[clean.layout].map((t) => `△${t.map((i) => names[i]).join('')}`).join(' ≅ '))
  const separate = $derived(clean.layout === 'separate' || clean.layout === 'right')
  function partName(part: Pair['parts'][number]) {
    if (part.kind === 'side') return part.ends.map((e) => names[e]).join('')
    const separatePair = good.kept.layout === 'separate' || good.kept.layout === 'right'
    if (separatePair) return `∠${names[part.at]}`
    // The rays in the triangle's own order, so ∠A of △ABC reads ∠BAC and ∠B reads ∠ABC.
    const tri = good.pair.tris[part.tri ?? 0]
    const [r, q] = [...part.rays].sort((u, w) => tri.indexOf(u) - tri.indexOf(w))
    return `∠${names[r]}${names[part.at]}${names[q]}`
  }
  /** A measure of the first triangle by name: ∠A or ∠BAC, AB. */
  function measureName(k: Measure) {
    const [a, b, c] = firstRoles.map((i) => names[i])
    const angle = { a1: [b, a, c], a2: [a, b, c], a3: [a, c, b] }[k as 'a1']
    if (angle) return separate ? `∠${angle[1]}` : `∠${angle.join('')}`
    return { s12: a + b, s23: b + c, s31: c + a }[k as 's12']
  }

  // How each part's measure reads: as typed when given, else worked out and rounded.
  const unitText = $derived(clean.unit.trim() ? ` ${clean.unit.trim()}` : '')
  const rounded = (v: number) => roundTo(v, clean.round)
  function measureText(p: Pair, part: Pair['parts'][number]) {
    const k = MEASURE_OF[p.id]
    const typed = k ? clean[k].trim() : ''
    const value = typed ? pretty(typed) : rounded(measureOf(good.pair.points, part))
    if (part.kind === 'angle') return `${value}°`
    return good.sized ? `${value}${unitText}` : null
  }
  function measureNote(p: Pair) {
    const k = MEASURE_OF[p.id]
    if (k && clean[k].trim()) return 'Its measure, as you typed it for the first triangle.'
    return `Its measure, worked out and rounded to ${ROUND_NAMES[clean.round]}.`
  }
  const NO_LENGTHS = 'No side has a length, so the triangles have a shape but no size. Give a side to show lengths.'

  const solvedText = (k: Measure) => {
    if (!read.shape) return ''
    const i = MEASURES.indexOf(k)
    return rounded(i < 3 ? read.shape.angles[i] : read.shape.sides[(['S12', 'S23', 'S31'] as const)[i - 3]])
  }
  const fieldProblem = $derived(MEASURES.map((k) => read.problems[k]).find(Boolean) ?? null)
  /** What's wrong with a measure, or with the three together, for its popup. */
  const problemOf = (k: Measure) => read.problems[k] ?? (fieldProblem ? null : read.problem)

  const right = $derived(good.shape ? rightRole(good.shape) : null)
  const freeName = $derived(FREE_NAMES[clean.layout])

  function chooseLayout(event: Event & { currentTarget: HTMLSelectElement }) {
    gen.apply(switchLayout(clean, event.currentTarget.value as LayoutId))
  }
  const setPairMarks = (p: Pair, n: number) => Object.assign(s, setMarks(drawn, good.shape, p.id, n))
  const goCustom = () => Object.assign(s, setMarks(drawn, good.shape))

  function moveLabel(part: string, offset: Offset) {
    const moved = readMoved(s.moved)
    moved[part] = offset
    s.moved = writeMoved(moved)
  }

  // The popup open for one part of the figure, and where: a side or an angle by its part id (see
  // layout.ts), or a point as "v" and its slot.
  let popup = $state<{ part: PickPart; at: { x: number; y: number } } | null>(null)
  const close = () => (popup = null)
  const open = (part: PickPart, at: { x: number; y: number }) => (popup = { part, at })
  /** The pair a side or an angle on the figure belongs to, and which of its parts it is. */
  function partOf(key: string) {
    for (const p of good.pair.pairs) {
      const k = p.parts.findIndex((_, i) => partId(p, i) === key)
      if (k >= 0) return { p, k, part: p.parts[k] }
    }
    return null
  }
  const popupPart = $derived(popup && popup.part.kind !== 'point' ? partOf(popup.part.key) : null)
  const popupSlot = $derived(popup?.part.kind === 'point' ? Number(popup.part.key.slice(1)) : null)
  // A part that's gone (another layout) closes its popup.
  $effect(() => {
    if (popup && !popupPart && (popupSlot === null || !slotsOf(good.kept.layout).includes(popupSlot))) close()
  })
  async function pickLabel(p: Pair, t: 1 | 2, mode: LabelMode) {
    s[`${p.id}Label${t}`] = mode
    await tick()
    if (mode === 'text') document.getElementById('pop-text')?.focus()
  }
  /** How a part is labeled, as the popup offers it: "auto" reads as its measure when it's typed. */
  const shownMode = (p: Pair, k: number) => {
    const mode = clean[`${p.id}Label${(k + 1) as 1 | 2}`]
    if (mode !== 'auto') return mode
    const m = MEASURE_OF[p.id]
    return m && clean[m].trim() ? 'measure' : 'none'
  }

  // The frame held still while a label is dragged, so the figure doesn't rescale under the pointer.
  let frozen = $state<{ x: number; y: number; w: number; h: number } | null>(null)
  const pickable = $derived({ ...drawing.pick, frame: frozen ?? drawing.frame })
  // Dragging a label by its handle over the figure; a press that doesn't move opens its part's popup.
  let drag: { id: number; x: number; y: number; part: string; start: Offset; moved: boolean; svg: SVGSVGElement } | null = null
  function labelDown(event: PointerEvent & { currentTarget: SVGElement }, part: string) {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const start = drawing.labels.find((l) => l.part === part)?.offset ?? [0, 0]
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, part, start, moved: false, svg: event.currentTarget.ownerSVGElement! }
    frozen = drawing.frame
  }
  function labelMove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 3) return
    drag.moved = true
    const l = drawing.labels.find((x) => x.part === drag!.part)
    if (!l) return
    const k = drag.svg.getScreenCTM()?.a || 1
    const d = [(event.clientX - drag.x) / k, (event.clientY - drag.y) / k]
    const { start } = drag
    moveLabel(drag.part, [start[0] + d[0] * l.along[0] + d[1] * l.along[1], start[1] + d[0] * l.across[0] + d[1] * l.across[1]])
  }
  function labelUp(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return
    const { part, moved } = drag
    drag = null
    frozen = null
    if (moved) return
    const slot = part.length === 2 && part.startsWith('v') ? 'abcdef'.indexOf(part[1]) : -1
    open(slot >= 0 ? { kind: 'point', key: `v${slot}` } : { kind: part.startsWith('s') ? 'line' : 'angle', key: part }, { x: event.clientX, y: event.clientY })
  }

  // The part a measure sets, lit on the figure while its field is pointed at or typed in.
  let measureLit = $state<Measure | null>(null)
  const measurePart = $derived.by(() => {
    if (!measureLit) return null
    const id = measureLit.startsWith('a') ? `A${measureLit[1]}` : `S${measureLit.slice(1)}`
    const p = good.pair.pairs.find((q) => q.id === id)
    return p ? partId(p, 0) : null
  })
  const ghost = $derived(measureLit?.startsWith('a') ? measurePart : null)
  const lit = $derived<PickPart | null>(popup?.part ?? (measurePart && !ghost ? { kind: 'line', key: measurePart } : null))
  /** The other part of the open popup's pair, lit faintly so the teacher sees what it matches. */
  const partner = $derived.by(() => {
    if (!popupPart || popupPart.p.parts.length < 2) return null
    const key = partId(popupPart.p, 1 - popupPart.k)
    return { side: drawing.pick.segments.find((g) => g.id === key), angle: drawing.pick.angles.find((a) => a.key === key) }
  })
  const lightUp = (k: Measure) => ({
    onfocusin: () => (measureLit = k),
    onfocusout: () => measureLit === k && (measureLit = null),
    onpointerenter: (e: PointerEvent) => e.pointerType === 'mouse' && (measureLit = k),
    onpointerleave: () => measureLit === k && !document.activeElement?.closest(`.row[data-measure="${k}"]`) && (measureLit = null),
  })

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

  const triangleSummary = $derived(
    [statement.split(' ≅ ')[0], ...MEASURES.filter((k) => clean[k].trim() || (k === 'a3' && clean.layout === 'right')).map((k) => {
      const v = k === 'a3' && clean.layout === 'right' ? '90' : pretty(clean[k].trim())
      return `${measureName(k)} = ${v}${k.startsWith('a') ? '°' : unitText}`
    })].join(' · '),
  )
  const copySummary = $derived([clean.copyFlip ? 'flipped' : '', clean.copyTurn ? `turned ${clean.copyTurn}°` : ''].filter(Boolean).join(' and ') || 'slid')
  const labelsSummary = $derived(
    [clean.unit.trim() || 'no unit', `rounded to ${ROUND_NAMES[clean.round]}`, clean.note ? 'not drawn accurately' : '', clean.moved ? 'labels moved' : '']
      .filter(Boolean).join(' · '),
  )
  const wholeSummary = $derived([clean.flip ? 'flipped' : '', clean.rotate ? `turned ${clean.rotate}°` : ''].filter(Boolean).join(' and '))
  const positionSummary = $derived(
    separate ? `second ${copySummary}${wholeSummary ? ` · whole figure ${wholeSummary}` : ''}` : wholeSummary ? `whole figure ${wholeSummary}` : 'as it stands',
  )

  let svg = $state<SVGSVGElement>()
  const filename = 'congruent-triangles'
</script>

<!-- A part's measure, the same setting as the Triangle section's: the first triangle's, for a part of either triangle. -->
{#snippet measureGroup(p: Pair, own: string, other: string | null)}
  {@const k = measureToEdit(clean.layout, p.id)}
  {@const angle = p.kind === 'angle'}
  {#if k}
    {@const typed = !!clean[k].trim()}
    <div class="group">
      <span class="name">{angle ? 'Measure' : 'Length'} <span class="soft">{typed ? '' : locked(k) ? 'worked out from the others; clear one of them to type this' : 'worked out from the others; type to give it'}</span></span>
      <div class="row pop-row">
        <MathInput
          id="pop-measure" aria-label={angle ? `${own} in degrees` : `Length of ${own}`}
          placeholder={typed ? '' : angle || read.sized ? solvedText(k) : ''} aria-invalid={!!problemOf(k)} disabled={locked(k)} title={LOCKED_NOTE} bind:value={s[k]}
        />
        <span class="suffix" class:unit={!angle} aria-hidden="true">{angle ? '°' : clean.unit.trim()}</span>
      </div>
      {#if problemOf(k)}<p class="problem">{problemOf(k)}</p>
      {:else if other}<p class="hint">{other} changes with it: the triangles stay congruent.</p>{/if}
    </div>
  {:else if p.id === 'P'}
    <p class="hint">Its length is {measureName('s12')} − {measureName('s31')}, worked out from the Triangle’s sides.</p>
  {:else}
    <p class="hint">It stays 90° for right triangles.</p>
  {/if}
{/snippet}

<GeneratorPage name="Congruent Triangles Generator" {filename} gen={page} {svg} bind:labelSize={s.labelSize} printWidth={6.5}>
  {#snippet inputs()}
    <section class="main">
      <label class="field">
        <span class="card-head">Layout</span>
        <select value={clean.layout} onchange={chooseLayout}>
          {#each LAYOUTS as l}<option value={l}>{LAYOUT_NAMES[l]}</option>{/each}
        </select>
        <span class="statement">{statement}</span>
      </label>

      <div class="field">
        <div class="head-row">
          <span class="card-head" id="shortcut-head">Shortcut</span>
          <HelpTip id="shortcut-tip" label="How the shortcut marks the triangles">
            A shortcut puts its marks on both triangles: ticks on the matching sides it uses and arcs on the matching angles,
            one, two or three of each so every pair reads as its own. Change any mark on the figure and the shortcut becomes Custom.
          </HelpTip>
        </div>
        <div class="segmented shortcuts" role="radiogroup" aria-labelledby="shortcut-head">
          {#each SHORTCUTS as sc}
            {@const off = sc === 'HL' && right === null}
            <button
              type="button" role="radio" aria-checked={clean.shortcut === sc} class:on={clean.shortcut === sc} disabled={off}
              title={off ? 'HL needs a right angle' : SHORTCUT_NAMES[sc]} onclick={() => (s.shortcut = sc)}
            >{sc}</button>
          {/each}
          <button type="button" role="radio" aria-checked={clean.shortcut === 'custom'} class:on={clean.shortcut === 'custom'} onclick={goCustom}>Custom</button>
        </div>
        {#if clean.shortcut === 'HL' && right === null}<p class="help problem">HL needs a right angle. Make one of the first triangle’s angles 90°.</p>{/if}
      </div>

      {#if freeName && clean.shortcut !== 'custom'}
        <label class="check">
          <input type="checkbox" bind:checked={s.free} />
          <span>Also mark {freeName} <span class="hint">Leave it off for students to spot themselves.</span></span>
        </label>
      {/if}
      <label class="check">
        <input type="checkbox" bind:checked={s.marks} />
        <span>Show marks <span class="hint">Untick for a blank copy students mark themselves.</span></span>
      </label>

      <p class="help on-figure">Click a side or angle on the figure to change its measure, label or marks, or a point to rename it.</p>
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Triangle" icon={Triangle} summary={triangleSummary}>
      <p class="hint note">Give any three of {statement.split(' ≅ ')[0]}’s sides and angles. The other triangle is an exact copy.</p>
      <h3 class="sub">Angles</h3>
      {#each MEASURES.slice(0, 3) as k}
        <div class="row" data-measure={k} {...lightUp(k)}>
          <span class="mname">{measureName(k)}</span>
          {#if clean.layout === 'right' && k === 'a3'}
            <span class="fixed">90</span>
          {:else}
            <MathInput
              id="m-{k}" aria-label="{measureName(k)} in degrees" placeholder={clean[k].trim() ? '' : solvedText(k)}
              aria-invalid={!!read.problems[k] || read.field === k} disabled={locked(k)} title={LOCKED_NOTE} bind:value={s[k]}
            />
          {/if}
          <span class="suffix" aria-hidden="true">°</span>
        </div>
      {/each}
      <h3 class="sub">Sides</h3>
      {#each MEASURES.slice(3) as k}
        <div class="row" data-measure={k} {...lightUp(k)}>
          <span class="mname">{measureName(k)}</span>
          <MathInput
            id="m-{k}" aria-label="Length of {measureName(k)}" placeholder={clean[k].trim() ? '' : read.sized ? solvedText(k) : ''}
            aria-invalid={!!read.problems[k] || read.field === k} disabled={locked(k)} title={LOCKED_NOTE} bind:value={s[k]}
          />
          <span class="suffix unit" aria-hidden="true">{clean.unit.trim()}</span>
        </div>
      {/each}
      {#if fieldProblem}<p class="help problem">{fieldProblem}</p>
      {:else if read.problem}<p class="help problem">{read.problem}</p>{/if}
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
      {#if right !== null && clean.marks}
        <label class="check">
          <input type="checkbox" bind:checked={s.square} />
          <span>Right-angle squares <span class="hint">at 90° angles</span></span>
        </label>
      {/if}
      <label class="check">
        <input type="checkbox" bind:checked={s.note} />
        <span>“Not drawn accurately” <span class="hint">written under the figure</span></span>
      </label>
      <div class="reset-row">
        <p class="hint">Drag a label on the figure to move it.</p>
        {#if clean.moved}<button class="btn-ghost small" onclick={() => (s.moved = '')}>Reset label positions</button>{/if}
      </div>
    </Section>

    <Section title="Flip and turn" icon={RotateCw} summary={positionSummary}>
      {#if separate}
        <h3 class="sub">Second triangle</h3>
        <label class="check">
          <input type="checkbox" bind:checked={s.copyFlip} />
          <span>Flip it <span class="hint">a mirror image, so matching parts swap sides</span></span>
        </label>
        <div class="field">
          <label for="copy-turn">Turn it <span class="hint">{clean.copyTurn}°</span></label>
          <div class="turn">
            <input id="copy-turn" type="range" min="-180" max="180" step="1" bind:value={s.copyTurn} />
            <button class="btn-ghost small" disabled={!clean.copyTurn} onclick={() => (s.copyTurn = 0)}>Straighten</button>
          </div>
        </div>
        <h3 class="sub">Whole figure</h3>
      {/if}
      <label class="check">
        <input type="checkbox" bind:checked={s.flip} />
        <span>Flip <span class="hint">mirror the whole figure left to right</span></span>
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
      <PairFigure figure={drawing} frame={frozen} label="Congruent triangles {statement}" bind:svg />
      <PickLayer figure={pickable} {ghost} selected={lit} onpick={open}>
        {#if partner?.side}
          {@const g = partner.side}
          <line x1={g.from[0]} y1={g.from[1]} x2={g.to[0]} y2={g.to[1]} stroke="#2563eb" stroke-opacity="0.15" stroke-width="9" stroke-linecap="round" pointer-events="none" />
        {:else if partner?.angle}
          <path d={partner.angle.wedge} fill="#2563eb" fill-opacity="0.09" pointer-events="none" />
        {/if}
        {#each drawing.labels as l (l.part)}
          <rect
            x={l.x - 3} y={l.y - l.box.asc - 3} width={l.box.w + 6} height={l.box.asc + l.box.desc + 6} fill="transparent" class="label-handle"
            role="button" tabindex="-1" aria-label="Drag to move this label, or click to change it"
            onpointerdown={(e) => labelDown(e, l.part)} onpointermove={labelMove} onpointerup={labelUp} onpointercancel={labelUp}
          />
        {/each}
      </PickLayer>
    </div>
  {/snippet}
</GeneratorPage>

{#if popup}
  <Popover at={popup.at} onclose={close} label="Settings for this part of the figure">
    {#if popupPart}
      {@const { p, k, part } = popupPart}
      {@const t = (k + 1) as 1 | 2}
      {@const measure = measureText(p, part)}
      {@const mode = shownMode(p, k)}
      {@const other = p.parts.length > 1 ? partName(p.parts[1 - k]) : null}
      <div class="pop-head">
        <span>{p.kind === 'side' ? 'Side' : 'Angle'} {partName(part)}</span>
        {#if measure}<span class="measure">{measure}</span>{/if}
      </div>
      <p class="hint">{other ? `It matches ${other}.` : 'Both triangles share it.'}</p>
      <div class="group">
        <span class="name" id="pop-label">Label</span>
        <LabelPicker id="pop-label" value={mode} onpick={(v) => pickLabel(p, t, v)} />
        {#if mode === 'text'}
          <MathInput id="pop-text" aria-label="Label text for {partName(part)}" placeholder="2x + 4" bind:value={s[`${p.id}Text${t}`]} />
        {:else if mode === 'measure'}
          <p class="hint">{measure ? measureNote(p) : NO_LENGTHS}</p>
        {/if}
      </div>
      {@render measureGroup(p, partName(part), other)}
      {#if clean.marks}
        <div class="group">
          <span class="name" id="pop-marks">{p.kind === 'side' ? 'Congruence ticks' : 'Congruence arcs'}{other ? `, on ${other} too` : ''}</span>
          {#if p.kind === 'side'}
            <CountPicker id="pop-marks" value={marks[p.id]} glyph="|" onpick={(n) => setPairMarks(p, n)} />
          {:else}
            <div class="segmented" role="radiogroup" aria-labelledby="pop-marks">
              {#each [0, 1, 2, 3] as n}
                <button type="button" role="radio" aria-checked={marks[p.id] === n} class:on={marks[p.id] === n} aria-label={n ? `${n} arc${n > 1 ? 's' : ''}` : 'None'} onclick={() => setPairMarks(p, n)}>
                  {#if n}
                    <svg viewBox="0 0 26 18" width="26" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                      <path d="M3,16 L25,16 M3,16 L20,2" stroke-width="1.3" />
                      {#each Array(n) as _, i}{@const r = 8 + i * 3.4}<path d="M{3 + r},16 A{r},{r} 0 0 0 {3 + r * 0.772},{16 - r * 0.636}" />{/each}
                    </svg>
                  {:else}None{/if}
                </button>
              {/each}
            </div>
          {/if}
          {#if clean.shortcut !== 'custom'}<p class="hint">Changing them makes the shortcut Custom.</p>{/if}
        </div>
        {#if p.kind === 'side' && p.parallel && ARROW_PAIRS.includes(p.id as never)}
          {@const key = `${p.id as 'S12'}Arrows` as const}
          <div class="group">
            <span class="name" id="pop-arrows">Parallel arrows{other ? `, on ${other} too` : ''}</span>
            <CountPicker id="pop-arrows" value={clean[key]} glyph="›" onpick={(n) => (s[key] = n)} />
          </div>
        {/if}
      {:else}
        <p class="hint">Marks are hidden. Tick Show marks to draw them.</p>
      {/if}
    {:else if popupSlot !== null}
      <div class="pop-head"><span>Point {names[popupSlot]}</span></div>
      <label class="group">
        <span class="name">Letter</span>
        <input type="text" maxlength="4" placeholder={'ABCDEF'[popupSlot]} bind:value={s[`name${popupSlot + 1}` as 'name1']} />
      </label>
      <p class="hint">Leave it blank for no letter there.</p>
    {/if}
  </Popover>
{/if}

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }

  .main { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.45rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .sub { font-size: 0.8rem; font-weight: 700; color: var(--muted); margin-top: 0.3rem; }
  .statement { font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1rem; color: var(--ink); white-space: nowrap; }
  .shortcuts button { font-weight: 700; font-size: 0.82rem; }
  .shortcuts button:disabled { opacity: 0.4; cursor: not-allowed; }

  .on-figure { margin-top: 0.2rem; }
  .stage { position: relative; }
  .label-handle { cursor: move; touch-action: none; }

  .row { display: flex; align-items: center; gap: 0.3rem; margin-bottom: 0.4rem; }
  .row :global(.caret-field) { flex: 1; min-width: 0; }
  .mname { width: 4rem; flex: none; font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.05rem; }
  .fixed { flex: 1; font-family: 'Times New Roman', Times, serif; font-size: 1.1rem; padding-left: 0.6rem; color: var(--muted); }
  .suffix { width: 1.6rem; flex: none; font-family: 'Times New Roman', Times, serif; font-size: 1.1rem; color: var(--muted); }
  .suffix.unit { font-size: 0.85rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .help { margin: 0.2rem 0 0; font-size: 0.84rem; color: var(--muted); }
  .help.problem { color: var(--red); font-weight: 600; }
  .hint { font-weight: 400; color: var(--muted); font-size: 0.84rem; margin: 0; }
  .note { margin: 0 0 0.4rem; }

  /* Inside a popup. */
  .soft { font-weight: 400; }
  .pop-row { margin-bottom: 0; }
  .problem { margin: 0; font-size: 0.8rem; color: var(--red); font-weight: 600; }

  .check { display: flex; align-items: flex-start; gap: 0.5rem; font-weight: 600; font-size: 0.88rem; margin: 0.2rem 0 0.35rem; cursor: pointer; }
  .check input { width: 1.05rem; height: 1.05rem; margin: 0.08rem 0 0; accent-color: var(--blue); flex: none; }
  .check .hint { display: block; }

  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; margin-bottom: 0.6rem; }
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; }
  .reset-row { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
  .small { padding: 0.45rem 0.8rem; font-size: 0.85rem; border-radius: 10px; white-space: nowrap; }
  .turn { display: flex; align-items: center; gap: 0.6rem; }
  .turn input { flex: 1; accent-color: var(--blue); }
</style>
