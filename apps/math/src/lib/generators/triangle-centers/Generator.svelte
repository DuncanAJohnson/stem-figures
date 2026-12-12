<script lang="ts">
  // The Triangle Centers Generator: the construction to draw and its letters,
  // then the triangle's measures, on the left; segment labels and position in
  // collapsed settings; the figure card on the right. Settings are mirrored
  // into the page address, like the Triangle Generator's, and when the
  // measures stop making a triangle the last one that did stays on screen.
  import { RotateCw, Tag } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import MathInput from '$lib/shared/MathInput.svelte'
  import LineStylePicker from '$lib/shapes/LineStylePicker.svelte'
  import PartLabel from '$lib/shapes/PartLabel.svelte'
  import { ROUND_NAMES, UNITS, pretty, roundTo } from '$lib/shapes/parts.js'
  import ShapeFigure from '$lib/shapes/ShapeFigure.svelte'
  import type { TriangleRead } from '../triangle/settings.js'
  import type { Part, Side, Solved, Vertex } from '../triangle/solve.js'
  import { buildCenters } from './layout.js'
  import {
    ANGLES, CENTERS, CENTER_NAME, DEFAULT_SETTINGS, SIDES,
    centerName, cleanSettings, readMoved, readTriangle, segmentsOf, settingsFromParams, settingsToQuery, sidesWithPoints, writeMoved,
    type Center, type Offset, type RawSettings, type Segment, type Settings,
  } from './settings.js'

  const gen = generatorState(
    { tidy: (s) => cleanSettings(s as RawSettings), fromParams: settingsFromParams, toQuery: settingsToQuery, keyOf: settingsToQuery },
    'triangle-centers',
  )
  const s = gen.s
  const clean = $derived(gen.snapshot())
  const read = $derived(readTriangle(clean))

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

  // What each construction is, its lines, and the points on its sides.
  const ABOUT: Record<Center, string> = {
    circumcenter: 'The perpendicular bisectors of the sides meet at the circumcenter, the same distance from every corner.',
    incenter: 'The angle bisectors meet at the incenter, the same distance from every side.',
    centroid: 'The medians, from each corner to the middle of the side across, meet at the centroid, two thirds of the way along each.',
    orthocenter:
      'The altitudes, from each corner straight to the side across, meet at the orthocenter. In an obtuse triangle that’s outside, so sides and altitudes run on in dashes; in a right triangle it’s the right angle’s corner.',
    midsegment: 'A midsegment joins the middles of two sides. It’s parallel to the third side and half as long.',
  }
  const REACH: Partial<Record<Center, [string, string]>> = {
    circumcenter: ['Across the triangle', 'To the center'],
    incenter: ['To the side across', 'To the center'],
    centroid: ['To the midpoints', 'To the center'],
  }
  const POINTS: Record<Center, string> = {
    circumcenter: 'Midpoints',
    incenter: 'Where the circle touches',
    centroid: 'Midpoints',
    orthocenter: 'Where the altitudes land',
    midsegment: 'Midpoints',
  }
  const pointsShown = $derived(sidesWithPoints(clean))

  /** A segment as the settings name it: AF, PA, GD, the midsegment ED. */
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
  /** Short, for the row: AF, PA. */
  function segmentShort(id: Segment) {
    const long = segmentName(id)
    const m = long.match(/^(\S{1,4}) to (\S{1,4})$/)
    return m ? `${m[1]}${m[2]}` : long.replace(/^The /, '').replace(/ parallel to /, ' ∥ ')
  }

  // How each length reads.
  const unitText = $derived(clean.unit.trim() ? ` ${clean.unit.trim()}` : '')
  const rounded = (v: number) => roundTo(v, clean.round)
  const lengthText = (v: number | undefined) => (v === undefined || !good.triangle.sized ? null : `${rounded(v)}${unitText}`)
  function sideText(side: Side) {
    const typed = clean[side].trim()
    if (!good.triangle.sized) return null
    return `${typed ? pretty(typed) : rounded(good.triangle.sides[side])}${unitText}`
  }
  const solvedNote = $derived(`Its length, worked out and rounded to ${ROUND_NAMES[clean.round]}.`)
  const NO_LENGTHS = 'No side has a length, so the triangle has a shape but no size. Give a side to show lengths.'
  function solvedText(k: Part) {
    const t = read.triangle
    if (!t) return ''
    return rounded(ANGLES.includes(k as Vertex) ? t.angles[k as Vertex] : t.sides[k as Side])
  }
  const fieldProblem = $derived(MEASURES.map((k) => read.problems[k]).find(Boolean) ?? null)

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

  const segments = $derived(segmentsOf(clean))
  const labeled = $derived(segments.filter((id) => clean[`${id}Label` as const] !== 'none' && clean[`${id}Label` as const] !== 'auto'))
  const labelsSummary = $derived(
    [
      labeled.length ? `${labeled.length} labeled` : 'no segment labels',
      clean.marks ? 'marks' : 'no marks',
      clean.unit.trim(),
      clean.moved ? 'labels moved' : '',
    ].filter(Boolean).join(' · '),
  )
  const positionSummary = $derived(
    [`${sideName(clean.base)} at the bottom`, clean.flip ? 'flipped' : '', clean.rotate ? `turned ${clean.rotate}°` : ''].filter(Boolean).join(' · '),
  )

  let svg = $state<SVGSVGElement>()
  const filename = $derived(clean.center === 'midsegment' ? 'triangle-midsegment' : `triangle-${clean.center}`)
</script>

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
        {#if clean.spokes}
          <div class="indent"><LineStylePicker id="spoke-style" label="Their line" bind:value={s.spokeStyle} /></div>
        {/if}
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

      <LineStylePicker id="style" label={clean.center === 'midsegment' ? 'Line' : 'Lines'} bind:value={s.style} />

      <h3 class="sub">Letters</h3>
      <div class="letters">
        {#if clean.center !== 'midsegment'}
          {@const key = CENTER_NAME[clean.center]}
          <label class="letter">
            <span>{CENTERS[clean.center]}</span>
            <input type="text" maxlength="4" placeholder={DEFAULT_SETTINGS[key]} bind:value={s[key]} />
          </label>
        {/if}
        {#each SIDES as side}
          {#if pointsShown.includes(side)}
            <label class="letter">
              <span>On {sideName(side)}</span>
              <input type="text" maxlength="4" placeholder={DEFAULT_SETTINGS[`point${side}`]} bind:value={s[`point${side}` as const]} />
            </label>
          {/if}
        {/each}
      </div>
      {#if pointsShown.length}<p class="hint">{POINTS[clean.center]} on the sides. Clear a box to leave a point unnamed.</p>{/if}
    </section>

    <section class="card">
      <div class="head-row">
        <h2 class="card-head">Triangle</h2>
        <HelpTip id="measure-tip" label="How to give the measures">
          Fill in any three: two angles and a side, two sides and an angle, or three sides, as in the Triangle Generator. Try an
          obtuse angle, or 90°, to see where the center goes. Type sqrt for √ and / for a fraction. Rename a corner in the box
          before its angle.
        </HelpTip>
      </div>
      {#each ANGLES as v}
        <div class="row">
          <input class="vname" type="text" maxlength="4" aria-label="Name of corner {v}" placeholder={v} bind:value={s[`name${v}` as const]} />
          <span class="sym" aria-hidden="true">∠</span>
          <MathInput
            id="m-{v}" aria-label="Angle {name(v)} in degrees" placeholder={clean[v].trim() ? '' : solvedText(v)}
            aria-invalid={!!read.problems[v] || read.field === v} bind:value={s[v]}
          />
          <span class="suffix" aria-hidden="true">°</span>
        </div>
      {/each}
      {#each SIDES as side}
        <div class="row">
          <span class="sname">{sideName(side)}</span>
          <MathInput
            id="m-{side}" aria-label="Length of {sideName(side)}" placeholder={clean[side].trim() ? '' : read.triangle?.sized ? solvedText(side) : ''}
            aria-invalid={!!read.problems[side] || read.field === side} bind:value={s[side]}
          />
          <span class="suffix unit" aria-hidden="true">{clean.unit.trim()}</span>
          <PartLabel
            name={sideName(side)} id="l-{side}" given={!!clean[side].trim()} measure={sideText(side)}
            note={clean[side].trim() ? 'Its length, as you typed it.' : solvedNote} unavailable={NO_LENGTHS}
            bind:mode={s[`${side}Label` as const]} bind:text={s[`${side}Text` as const]}
          />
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
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Labels and marks" icon={Tag} summary={labelsSummary}>
      <p class="hint lead">Label a segment with its length or with math like 2x + 3, for a problem to solve.</p>
      {#each segments as id (id)}
        <div class="row segment">
          <span class="seg-name" title={segmentName(id)}>{segmentShort(id)}</span>
          <PartLabel
            name={segmentName(id)} id="l-{id}" given={false} measure={lengthText(drawing.lengths[id])} note={solvedNote} unavailable={NO_LENGTHS}
            bind:mode={s[`${id}Label` as `${Segment}Label`]} bind:text={s[`${id}Text` as `${Segment}Text`]}
          />
        </div>
      {/each}
      <label class="check marks">
        <input type="checkbox" bind:checked={s.marks} />
        <span>Marks <span class="hint">ticks on equal parts, arcs on equal angles, parallel arrows and right-angle squares</span></span>
      </label>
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
    <ShapeFigure figure={drawing} label="Triangle with its {CENTERS[clean.center].toLowerCase()}" bind:svg onmove={moveLabel} />
  {/snippet}
</GeneratorPage>

<style>
  .card { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.45rem; }
  .card + .card { border-top: 1px solid var(--border); }
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .sub { font-size: 0.8rem; font-weight: 700; color: var(--muted); margin-top: 0.3rem; }

  .kinds { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .segmented button { flex: 1; display: inline-grid; place-items: center; padding: 0.3rem 0.4rem; }
  .about { margin: 0.1rem 0 0.4rem; }

  .row { display: flex; align-items: center; gap: 0.3rem; }
  .row > :global(.caret-field) { flex: 1; min-width: 0; }
  .vname { width: 2.6rem; flex: none; text-align: center; font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.05rem; padding-left: 0.2rem; padding-right: 0.2rem; }
  .sym { font-family: 'Times New Roman', Times, serif; font-size: 1.45rem; width: 1.1rem; line-height: 1; text-align: center; }
  .sname { width: 3.5rem; flex: none; font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.1rem; padding-left: 0.3rem; }
  .suffix { width: 1.6rem; flex: none; font-family: 'Times New Roman', Times, serif; font-size: 1.1rem; color: var(--muted); }
  .suffix.unit { font-size: 0.85rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .letters { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.5rem 0.6rem; }
  .letter { display: flex; align-items: center; justify-content: space-between; gap: 0.4rem; font-weight: 600; font-size: 0.85rem; }
  .letter input { width: 3rem; text-align: center; font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.05rem; padding-left: 0.2rem; padding-right: 0.2rem; }

  .segment { justify-content: space-between; margin-bottom: 0.45rem; min-height: 2.4rem; }
  .seg-name { font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.08rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .help { margin: 0.2rem 0 0; font-size: 0.84rem; color: var(--muted); }
  .help.problem { color: var(--red); font-weight: 600; }
  .hint { font-weight: 400; color: var(--muted); font-size: 0.84rem; margin: 0; }
  .hint.lead { margin-bottom: 0.75rem; }

  .check { display: flex; align-items: flex-start; gap: 0.5rem; font-weight: 600; font-size: 0.88rem; margin: 0.15rem 0 0.3rem; cursor: pointer; }
  .check input { width: 1.05rem; height: 1.05rem; margin: 0.08rem 0 0; accent-color: var(--blue); flex: none; }
  .check .hint { display: block; }
  .check.marks { margin: 0.6rem 0 0.75rem; }
  .indent { padding-left: 1.55rem; }

  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; margin-bottom: 0.75rem; }
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; }
  .reset-row { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
  .small { padding: 0.45rem 0.8rem; font-size: 0.85rem; border-radius: 10px; white-space: nowrap; }
  .turn { display: flex; align-items: center; gap: 0.6rem; }
  .turn input { flex: 1; accent-color: var(--blue); }
</style>
