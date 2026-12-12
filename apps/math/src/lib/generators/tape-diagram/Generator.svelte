<script lang="ts">
  // The Tape Diagram Generator: presets, building tapes from an equation, the
  // tapes, their parts and the braces, then the figure's settings on the
  // left, the figure card on the right. Settings are mirrored into the page
  // address so a bookmark or shared link brings back exactly this figure, and
  // the server renders that same figure on first load.
  import { Captions, Plus, Ruler, X } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import Section from '$shared/Section.svelte'
  import MathInput from '$lib/shared/MathInput.svelte'
  import { buildFromEquation } from './equation.js'
  import { buildTapes } from './layout.js'
  import TapeFigure from './TapeFigure.svelte'
  import {
    ALIGNS, BRACE_STYLES, LABEL_MODES, MAX_BRACES, MAX_GROUP, MAX_PARTS, MAX_TAPES, SCALES, SHADES, SIDES,
    addTape, cleanSettings, newBrace, removeTape, setPartCount, settingsFromParams, settingsToQuery, tapeName, unknownLabels,
    type Brace, type BraceStyle, type LabelMode, type Part, type RawSettings, type Settings, type Shade, type Side, type Tape,
  } from './settings.js'
  import { solveUnknowns } from './solve.js'

  const gen = generatorState(
    {
      tidy: (s) => cleanSettings(s as RawSettings),
      fromParams: settingsFromParams,
      toQuery: settingsToQuery,
      keyOf: settingsToQuery,
    },
    'tape-diagram',
    { history: 'mathfigures.tape-diagram.history', presets: 'mathfigures.tape-diagram.presets' },
  )
  const s = gen.s
  const clean = $derived(gen.snapshot())
  const drawing = $derived(buildTapes(clean))

  const change = (patch: Partial<Settings>) => Object.assign(s, cleanSettings({ ...clean, ...patch }))
  const setTape = (t: number, patch: Partial<Tape>) => change({ tapes: clean.tapes.map((x, k) => (k === t ? { ...x, ...patch } : x)) })
  const setPart = (t: number, j: number, patch: Partial<Part>) => setTape(t, { parts: clean.tapes[t].parts.map((p, k) => (k === j ? { ...p, ...patch } : p)) })
  const setBrace = (k: number, patch: Partial<Brace>) => change({ braces: clean.braces.map((b, j) => (j === k ? { ...b, ...patch } : b)) })
  const removeBrace = (k: number) => change({ braces: clean.braces.filter((_, j) => j !== k) })

  function addBrace() {
    // Over the whole first tape, then under it, then across every tape.
    const last = clean.tapes[0].parts.length - 1
    const tries = [newBrace('above', 0, 0, last), newBrace('below', 0, 0, last), newBrace('right', 0, 0, clean.tapes.length - 1)]
    const fresh = tries.find((t) => !clean.braces.some((b) => b.side === t.side && b.tape === t.tape && b.from === t.from && b.to === t.to)) ?? tries[0]
    change({ braces: [...clean.braces, fresh] })
  }
  function setSide(k: number, side: Side) {
    const b = clean.braces[k]
    if ((side === 'right') === (b.side === 'right')) return setBrace(k, { side })
    // Moving to or from the right side, the brace covers everything it can.
    const tape = Math.min(b.tape, clean.tapes.length - 1)
    setBrace(k, side === 'right' ? { side, tape: 0, from: 0, to: clean.tapes.length - 1 } : { side, tape, from: 0, to: clean.tapes[tape].parts.length - 1 })
  }

  // Clicking a part or a box on the figure shades it with this, or clears it.
  let brush = $state<Shade>('gray')
  const shadePart = (t: number, j: number) => {
    const p = clean.tapes[t]?.parts[j]
    if (p) setPart(t, j, { shade: p.shade === brush ? 'none' : brush })
  }
  const shadeBox = (k: number) => {
    const b = clean.braces[k]
    if (b) setBrace(k, { shade: b.shade === brush ? 'none' : brush })
  }

  // Building from an equation: not a setting, an action that replaces the tapes and braces.
  let equation = $state('')
  let problem = $state('')
  function build() {
    const r = buildFromEquation(equation)
    if ('problem' in r) {
      problem = r.problem
      return
    }
    problem = ''
    change({ ...r.settings, caption: equation.replace(/\s+/g, '') })
  }

  const unknown = $derived(clean.scale === 'scale' ? unknownLabels(clean.tapes) : [])
  const sizeOf = (label: string) => clean.sizes.find((z) => z.label === label)?.size ?? ''
  // What each one is worked out to be from the braces, shown in its empty box.
  const solved = $derived(clean.scale === 'scale' ? solveUnknowns(clean) : new Map<string, number>())
  const worked = (label: string) => {
    const v = solved.get(label)
    return v === undefined ? 'auto' : String(Math.round(v * 1000) / 1000)
  }
  const setSize = (label: string, size: string) => change({ sizes: [...clean.sizes.filter((z) => z.label !== label), { label, size }] })
  const partOption = (p: Part, j: number) => `${j + 1}${p.label.trim() ? `: ${p.label.trim()}` : ''}`

  const sizesSummary = $derived(`${SCALES[clean.scale]}, ${clean.align === 'unit' ? 'same unit' : 'same length'}`)
  const captionSummary = $derived(clean.captionMode === 'blank' ? 'Blank line' : clean.captionMode === 'text' && clean.caption.trim() ? clean.caption.trim() : 'None')

  let svg = $state<SVGSVGElement>()
  const filename = 'tape-diagram'
  const printWidth = $derived(Math.max(2.5, Math.min(7.5, drawing.frame.w / 96)))
</script>

<GeneratorPage name="Tape Diagram Generator" {filename} {gen} {svg} {printWidth} settingsWidth="minmax(26rem, 36%)" bind:labelSize={s.labelSize}>
  {#snippet inputs()}
    <section class="card-body">
      <h2 class="card-head">Build from an equation</h2>
      <form class="build" onsubmit={(e) => { e.preventDefault(); build() }}>
        <MathInput id="tape-equation" aria-label="Equation to build tapes from" placeholder="3x+5=26" bind:value={equation} />
        <button type="submit" class="btn-ghost small">Build</button>
      </form>
      {#if problem}<p class="help problem" aria-live="polite">{problem}</p>{/if}
      <p class="help">Sums only, like 45 + ? = 120, 4(x + 9) = 76 or 3x + 4 = x + 12. It replaces the tapes below.</p>

      <h2 class="card-head sub">Tapes</h2>
      {#each clean.tapes as tape, t (t)}
        <div class="tape">
          <div class="tape-head">
            <input type="text" class="name" aria-label="Name to the left of tape {t + 1}" placeholder="Tape {t + 1} name" maxlength="30" value={tape.name} oninput={(e) => setTape(t, { name: e.currentTarget.value })} />
            <label class="inline">
              Parts
              <input type="number" min="1" max={MAX_PARTS} value={tape.parts.length} onchange={(e) => change(setPartCount(clean, t, Number(e.currentTarget.value)))} />
            </label>
            {#if clean.tapes.length > 1}
              <button type="button" class="btn-ghost icon remove" aria-label="Remove {tapeName(clean, t)}" onclick={() => change(removeTape(clean, t))}><X size={14} aria-hidden="true" /></button>
            {/if}
          </div>
          <div class="parts">
            {#each tape.parts as p, j (j)}
              <div class="part">
                <span class="num">{j + 1}</span>
                <input type="text" class="label" id="part-{t}-{j}" aria-label="Label of part {j + 1} of {tapeName(clean, t)}" placeholder="x" value={p.label} oninput={(e) => setPart(t, j, { label: e.currentTarget.value })} />
                <select aria-label="How part {j + 1} of {tapeName(clean, t)} is labeled" value={p.mode} onchange={(e) => setPart(t, j, { mode: e.currentTarget.value as LabelMode })}>
                  {#each Object.entries(LABEL_MODES) as [v, name]}<option value={v}>{name}</option>{/each}
                </select>
                <select aria-label="Shading of part {j + 1} of {tapeName(clean, t)}" value={p.shade} onchange={(e) => setPart(t, j, { shade: e.currentTarget.value as Shade })}>
                  {#each Object.entries(SHADES) as [v, name]}<option value={v}>{v === 'none' ? 'No shade' : name}</option>{/each}
                </select>
              </div>
            {/each}
          </div>
          <label class="inline group">
            Thick line every
            <select aria-label="Thick line every so many parts on {tapeName(clean, t)}" value={tape.group} onchange={(e) => setTape(t, { group: Number(e.currentTarget.value) })}>
              <option value={0}>none</option>
              {#each Array.from({ length: MAX_GROUP - 1 }, (_, i) => i + 2) as n}<option value={n}>{n} parts</option>{/each}
            </select>
          </label>
        </div>
      {/each}
      <div class="row-buttons">
        <button type="button" class="btn-ghost small" disabled={clean.tapes.length >= MAX_TAPES} onclick={() => change(addTape(clean))}><Plus size={15} aria-hidden="true" /> Tape</button>
        <label class="inline">
          Click the figure to shade a part or box
          <select bind:value={brush} aria-label="Shade for clicking a part">
            {#each Object.entries(SHADES) as [v, name]}{#if v !== 'none'}<option value={v}>{name}</option>{/if}{/each}
          </select>
        </label>
      </div>

      <h2 class="card-head sub">Braces</h2>
      {#each clean.braces as b, k (k)}
        <div class="brace">
          <span class="row-name">Where</span>
          <div class="brace-row">
            <select aria-label="Where brace {k + 1} goes" value={b.side} onchange={(e) => setSide(k, e.currentTarget.value as Side)}>
              {#each Object.entries(SIDES) as [v, name]}<option value={v}>{name}</option>{/each}
            </select>
            {#if b.side !== 'right' && clean.tapes.length > 1}
              <select class="grow" aria-label="Tape of brace {k + 1}" value={b.tape} onchange={(e) => { const tape = Number(e.currentTarget.value); setBrace(k, { tape, from: 0, to: clean.tapes[tape].parts.length - 1 }) }}>
                {#each clean.tapes as _, j}<option value={j}>{tapeName(clean, j)}</option>{/each}
              </select>
            {/if}
            <button type="button" class="btn-ghost icon remove" aria-label="Remove brace {k + 1}" onclick={() => removeBrace(k)}><X size={14} aria-hidden="true" /></button>
          </div>

          <span class="row-name">From</span>
          <div class="brace-row">
            {#if b.side === 'right'}
              <select class="grow" aria-label="Brace {k + 1} starts at tape" value={b.from} onchange={(e) => setBrace(k, { from: Number(e.currentTarget.value) })}>
                {#each clean.tapes as _, j}<option value={j} disabled={j > b.to}>{tapeName(clean, j)}</option>{/each}
              </select>
              <span class="word">to</span>
              <select class="grow" aria-label="Brace {k + 1} ends at tape" value={b.to} onchange={(e) => setBrace(k, { to: Number(e.currentTarget.value) })}>
                {#each clean.tapes as _, j}<option value={j} disabled={j < b.from}>{tapeName(clean, j)}</option>{/each}
              </select>
            {:else}
              <span class="word">part</span>
              <select class="grow" aria-label="Brace {k + 1} starts at part" value={b.from} onchange={(e) => setBrace(k, { from: Number(e.currentTarget.value) })}>
                {#each clean.tapes[b.tape].parts as p, j}<option value={j} disabled={j > b.to}>{partOption(p, j)}</option>{/each}
              </select>
              <span class="word">to part</span>
              <select class="grow" aria-label="Brace {k + 1} ends at part" value={b.to} onchange={(e) => setBrace(k, { to: Number(e.currentTarget.value) })}>
                {#each clean.tapes[b.tape].parts as p, j}<option value={j} disabled={j < b.from}>{partOption(p, j)}</option>{/each}
              </select>
            {/if}
          </div>

          <span class="row-name">Label</span>
          <div class="brace-row">
            <input type="text" class="label grow" id="brace-{k}" aria-label="Label of brace {k + 1}" placeholder="120" value={b.label} oninput={(e) => setBrace(k, { label: e.currentTarget.value })} />
            <select aria-label="How brace {k + 1} is labeled" value={b.mode} onchange={(e) => setBrace(k, { mode: e.currentTarget.value as LabelMode })}>
              {#each Object.entries(LABEL_MODES) as [v, name]}<option value={v}>{name}</option>{/each}
            </select>
          </div>

          <span class="row-name">Style</span>
          <div class="brace-row">
            <select aria-label="How brace {k + 1} is drawn" value={b.style} onchange={(e) => setBrace(k, { style: e.currentTarget.value as BraceStyle })}>
              {#each Object.entries(BRACE_STYLES) as [v, name]}<option value={v}>{name}</option>{/each}
            </select>
            {#if b.style === 'box'}
              <select aria-label="Shading of box {k + 1}" value={b.shade} onchange={(e) => setBrace(k, { shade: e.currentTarget.value as Shade })}>
                {#each Object.entries(SHADES) as [v, name]}<option value={v}>{v === 'none' ? 'No shade' : name}</option>{/each}
              </select>
            {/if}
          </div>
        </div>
      {/each}
      <div>
        <button type="button" class="btn-ghost small" disabled={clean.braces.length >= MAX_BRACES} onclick={addBrace}><Plus size={15} aria-hidden="true" /> Brace</button>
      </div>
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Drawn lengths" icon={Ruler} summary={sizesSummary}>
      <div class="pair">
        <label class="field">
          Parts
          <select bind:value={s.scale}>
            {#each Object.entries(SCALES) as [v, name]}<option value={v}>{name}</option>{/each}
          </select>
        </label>
        <label class="field">
          Tapes
          <select bind:value={s.align}>
            {#each Object.entries(ALIGNS) as [v, name]}<option value={v}>{name}</option>{/each}
          </select>
        </label>
      </div>
      {#if unknown.length}
        <p class="hint">A letter, ? or empty part is drawn at its real length when the braces settle it (45 and ? under 120 draws ? as 75), or else as long as the average numbered part. Type a length to change it, say to keep the answer hidden.</p>
        <div class="sizes">
          {#each unknown as label (label)}
            <label class="field">
              <span class="size-name">{label || 'Empty parts'}</span>
              <input type="text" inputmode="decimal" placeholder={worked(label)} value={sizeOf(label)} oninput={(e) => setSize(label, e.currentTarget.value)} />
            </label>
          {/each}
        </div>
      {/if}
    </Section>

    <Section title="Under the tapes" icon={Captions} summary={captionSummary}>
      <div class="caption-row">
        <MathInput id="tape-caption" aria-label="Equation or question under the tapes" placeholder="45+?=120" bind:value={() => clean.caption, (v: string) => change({ caption: v })} />
        <select aria-label="How the line under the tapes is shown" bind:value={s.captionMode}>
          {#each Object.entries(LABEL_MODES) as [v, name]}<option value={v}>{name}</option>{/each}
        </select>
      </div>
    </Section>
  {/snippet}

  {#snippet figure()}
    <TapeFigure settings={clean} bind:svg onpart={shadePart} onbrace={shadeBox} />
  {/snippet}
</GeneratorPage>

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .card-head.sub { margin-top: 0.6rem; }
  .card-body { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.6rem; }
  .help { margin: 0; font-size: 0.84rem; color: var(--muted); }
  .help.problem { color: var(--red); font-weight: 600; }
  .hint { font-weight: 400; color: var(--muted); font-size: 0.84rem; margin: 0.25rem 0 0.75rem; }
  input, select { min-width: 0; }
  input.label { width: 100%; }
  .part select { width: 7.4rem; }

  .build { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.4rem; align-items: center; }
  .tape { border: 1px solid var(--border); border-radius: 12px; padding: 0.6rem; display: flex; flex-direction: column; gap: 0.45rem; }
  .tape-head { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 0.5rem; align-items: center; }
  .tape-head input[type='number'] { width: 4rem; }
  .parts { display: flex; flex-direction: column; gap: 0.3rem; max-height: 22rem; overflow-y: auto; }
  .part { display: grid; grid-template-columns: 1.3rem minmax(0, 1fr) auto auto; gap: 0.35rem; align-items: center; }
  .num { font-size: 0.8rem; color: var(--muted); text-align: right; }
  .inline { display: inline-flex; align-items: center; gap: 0.4rem; font-weight: 600; font-size: 0.85rem; }
  .group { font-weight: 500; color: var(--muted); white-space: nowrap; }
  .group select { width: auto; }
  .row-buttons select { width: auto; }
  .row-buttons { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .brace { display: grid; grid-template-columns: 3.4rem minmax(0, 1fr); gap: 0.35rem 0.5rem; align-items: center; padding-bottom: 0.55rem; border-bottom: 1px solid var(--border); }
  .row-name { font-size: 0.8rem; font-weight: 700; color: var(--muted); }
  .brace-row { display: flex; gap: 0.35rem; align-items: center; min-width: 0; }
  .brace-row > * { flex: none; width: auto; }
  .brace-row > .grow { flex: 1 1 0; min-width: 0; width: auto; }
  .brace-row .remove { margin-left: auto; flex: none; }
  .word { font-size: 0.85rem; color: var(--muted); white-space: nowrap; }
  .caption-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.4rem; align-items: center; }
  .remove { width: 1.7rem; height: 1.7rem; display: inline-flex; align-items: center; justify-content: center; padding: 0; }
  .small { padding: 0.35rem 0.7rem; border-radius: 10px; font-size: 0.85rem; display: inline-flex; align-items: center; gap: 0.3rem; }
  .small:disabled { opacity: 0.45; cursor: default; }

  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; margin-bottom: 0.75rem; }
  .field:last-child { margin-bottom: 0; }
  .pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; }
  .pair .field { margin-bottom: 0.6rem; }
  .sizes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem; }
  .sizes .field { margin-bottom: 0; }
  .size-name { font-family: 'Times New Roman', Times, serif; font-style: italic; font-size: 1.05rem; }
</style>
