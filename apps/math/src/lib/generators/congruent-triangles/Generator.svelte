<script lang="ts">
  // The Congruent Triangles Generator: presets, the layout, shortcut and
  // matching parts on the left with collapsed settings under them, the figure
  // card on the right. Settings are mirrored into the page address so a
  // bookmark or shared link brings back exactly this pair, and the server
  // renders that same pair on first load. When the measures stop making a
  // pair, the last one that did stays on screen.
  import { Copy, RotateCw, Tag, Triangle } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import MathInput from '$lib/shared/MathInput.svelte'
  import Section from '$shared/Section.svelte'
  import PartLabel from '$lib/shapes/PartLabel.svelte'
  import { ROUND_NAMES, UNITS, pretty, roundTo } from '$lib/shapes/parts.js'
  import { MEASURE_OF, buildPairFigure } from './layout.js'
  import { FREE_NAMES, LAYOUTS, LAYOUT_NAMES, LAYOUT_NOTES, TRIANGLES, measureOf, slotsOf, type LayoutId, type Pair, type PairGeometry } from './pair.js'
  import PairFigure from './PairFigure.svelte'
  import {
    DEFAULT_SETTINGS, MEASURES,
    cleanSettings, marksOf, namesOf, readMoved, readPair, rightRole, setMarks, settingsFromParams, settingsToQuery, switchLayout, writeMoved,
    type Measure, type Offset, type PairRead, type RawSettings, type Settings,
  } from './settings.js'
  import { SHORTCUTS, SHORTCUT_NAMES } from './shortcuts.js'

  const gen = generatorState(
    { tidy: (s) => cleanSettings(s as RawSettings), fromParams: settingsFromParams, toQuery: settingsToQuery, keyOf: settingsToQuery },
    'congruent-triangles',
  )
  const s = gen.s
  const clean = $derived(gen.snapshot())
  const read = $derived(readPair(clean))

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
  const copySummary = $derived([clean.copyFlip ? 'flipped' : '', clean.copyTurn ? `turned ${clean.copyTurn}°` : ''].filter(Boolean).join(' · ') || 'slid')
  const labelsSummary = $derived(
    [clean.unit.trim() || 'no unit', `rounded to ${ROUND_NAMES[clean.round]}`, clean.note ? 'not drawn accurately' : '', clean.moved ? 'labels moved' : '']
      .filter(Boolean).join(' · '),
  )
  const positionSummary = $derived([clean.flip ? 'flipped' : '', clean.rotate ? `turned ${clean.rotate}°` : ''].filter(Boolean).join(' · ') || 'as it stands')

  let svg = $state<SVGSVGElement>()
  const filename = 'congruent-triangles'
</script>

{#snippet partLabel(p: Pair, k: number)}
  {@const part = p.parts[k]}
  {@const t = (k + 1) as 1 | 2}
  {@const name = partName(part)}
  {@const k1 = MEASURE_OF[p.id]}
  {#if p.kind === 'side' && p.parallel}
    <PartLabel
      {name} id="l-{p.id}-{t}" given={!!(k1 && clean[k1].trim())} measure={measureText(p, part)} note={measureNote(p)} unavailable={NO_LENGTHS} markKind="ticks"
      bind:mode={s[`${p.id}Label${t}` as const]} bind:text={s[`${p.id}Text${t}` as const]}
      bind:marks={() => marks[p.id], (n) => setPairMarks(p, n ?? 0)}
      bind:arrows={() => clean[`${p.id as 'S12'}Arrows`], (n) => (s[`${p.id as 'S12'}Arrows`] = n ?? 0)}
    />
  {:else}
    <PartLabel
      {name} id="l-{p.id}-{t}" given={!!(k1 && clean[k1].trim())} measure={measureText(p, part)} note={measureNote(p)} unavailable={NO_LENGTHS}
      markKind={p.kind === 'side' ? 'ticks' : 'arcs'}
      bind:mode={s[`${p.id}Label${t}` as const]} bind:text={s[`${p.id}Text${t}` as const]}
      bind:marks={() => marks[p.id], (n) => setPairMarks(p, n ?? 0)}
    />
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
        <span class="hint">{LAYOUT_NOTES[clean.layout]} <span class="statement">{statement}</span></span>
      </label>

      <div class="field">
        <div class="head-row">
          <span class="card-head" id="shortcut-head">Shortcut</span>
          <HelpTip id="shortcut-tip" label="How the shortcut marks the triangles">
            A shortcut puts its marks on both triangles: ticks on the matching sides it uses and arcs on the matching angles,
            one, two or three of each so every pair reads as its own. Change any mark below and the shortcut becomes Custom.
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

      <div class="head-row">
        <h3 class="sub">Matching parts</h3>
        <HelpTip id="parts-tip" label="Labels and marks on matching parts">
          Each row is a pair of matching parts. Marks set on one are drawn on both. Each part has its own label: its
          measure, math like 2x + 4, or nothing. Parallel arrows are offered where the two sides are parallel.
        </HelpTip>
      </div>
      {#each good.pair.pairs as p (p.id)}
        <div class="pair-row">
          <span class="pname">{partName(p.parts[0])}</span>
          {@render partLabel(p, 0)}
          {#if p.parts.length > 1}
            <span class="pname">{partName(p.parts[1])}</span>
            {@render partLabel(p, 1)}
          {:else}
            <span class="shared">shared</span>
          {/if}
        </div>
      {/each}
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Triangle" icon={Triangle} summary={triangleSummary}>
      <p class="hint note">
        Give any three of {statement.split(' ≅ ')[0]}’s sides and angles; the second triangle is an exact copy. Type sqrt for √, / for a fraction.
      </p>
      <h3 class="sub">Angles</h3>
      {#each MEASURES.slice(0, 3) as k}
        <div class="row">
          <span class="mname">{measureName(k)}</span>
          {#if clean.layout === 'right' && k === 'a3'}
            <span class="fixed">90</span>
          {:else}
            <MathInput
              id="m-{k}" aria-label="{measureName(k)} in degrees" placeholder={clean[k].trim() ? '' : solvedText(k)}
              aria-invalid={!!read.problems[k] || read.field === k} bind:value={s[k]}
            />
          {/if}
          <span class="suffix" aria-hidden="true">°</span>
        </div>
      {/each}
      <h3 class="sub">Sides</h3>
      {#each MEASURES.slice(3) as k}
        <div class="row">
          <span class="mname">{measureName(k)}</span>
          <MathInput
            id="m-{k}" aria-label="Length of {measureName(k)}" placeholder={clean[k].trim() ? '' : read.sized ? solvedText(k) : ''}
            aria-invalid={!!read.problems[k] || read.field === k} bind:value={s[k]}
          />
          <span class="suffix unit" aria-hidden="true">{clean.unit.trim()}</span>
        </div>
      {/each}
      {#if fieldProblem}<p class="help problem">{fieldProblem}</p>
      {:else if read.problem}<p class="help problem">{read.problem}</p>{/if}

      <h3 class="sub">Letters</h3>
      <div class="letters">
        {#each slotsOf(clean.layout) as i}
          <input type="text" maxlength="4" aria-label="Letter at point {'ABCDEF'[i]}" placeholder={'ABCDEF'[i]} bind:value={s[`name${i + 1}` as 'name1']} />
        {/each}
      </div>
      <p class="hint">Leave one blank for no letter there.</p>
    </Section>

    {#if separate}
      <Section title="Second triangle" icon={Copy} summary={copySummary}>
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
      </Section>
    {/if}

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
        <span>Right-angle squares <span class="hint">at 90° angles</span></span>
      </label>
      <label class="check">
        <input type="checkbox" bind:checked={s.note} />
        <span>“Not drawn accurately” <span class="hint">written under the figure</span></span>
      </label>
      <div class="reset-row">
        <p class="hint">Drag any label on the figure to move it.</p>
        <button class="btn-ghost small" disabled={!clean.moved} onclick={() => (s.moved = '')}>Reset label positions</button>
      </div>
    </Section>

    <Section title="Position" icon={RotateCw} summary={positionSummary}>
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
    <PairFigure figure={drawing} label="Congruent triangles {statement}" bind:svg onmove={moveLabel} />
  {/snippet}
</GeneratorPage>

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }

  .main { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.45rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .sub { font-size: 0.8rem; font-weight: 700; color: var(--muted); margin-top: 0.3rem; }
  .statement { font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1rem; color: var(--ink); white-space: nowrap; }
  .shortcuts button { font-weight: 700; font-size: 0.82rem; }
  .shortcuts button:disabled { opacity: 0.4; cursor: not-allowed; }

  .pair-row { display: grid; grid-template-columns: 3.6rem auto 3.6rem auto; align-items: center; gap: 0.3rem; }
  .pname { font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.02rem; text-align: right; padding-right: 0.15rem; white-space: nowrap; }
  .shared { grid-column: span 2; font-size: 0.8rem; color: var(--muted); padding-left: 0.3rem; }
  .pair-row :global(.part-label) { height: 2.2rem; }

  .row { display: flex; align-items: center; gap: 0.3rem; margin-bottom: 0.4rem; }
  .row > :global(.caret-field) { flex: 1; min-width: 0; }
  .mname { width: 4rem; flex: none; font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.05rem; }
  .fixed { flex: 1; font-family: 'Times New Roman', Times, serif; font-size: 1.1rem; padding-left: 0.6rem; color: var(--muted); }
  .suffix { width: 1.6rem; flex: none; font-family: 'Times New Roman', Times, serif; font-size: 1.1rem; color: var(--muted); }
  .suffix.unit { font-size: 0.85rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .letters { display: flex; gap: 0.35rem; margin-bottom: 0.3rem; }
  .letters input { width: 2.6rem; text-align: center; font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.05rem; padding-left: 0.2rem; padding-right: 0.2rem; }

  .help { margin: 0.2rem 0 0; font-size: 0.84rem; color: var(--muted); }
  .help.problem { color: var(--red); font-weight: 600; }
  .hint { font-weight: 400; color: var(--muted); font-size: 0.84rem; margin: 0; }
  .note { margin: 0 0 0.4rem; }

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
