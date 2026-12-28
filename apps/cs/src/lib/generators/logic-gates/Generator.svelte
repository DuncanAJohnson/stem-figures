<script lang="ts">
  // Logic Gate Circuits: type up to three expressions and get the circuit,
  // laid out on its own. Clicking a gate hides it behind a "?", and clicking
  // a wire's value leaves it blank.
  import Choice from '$lib/shared/Choice.svelte'
  import { typesTab } from '$lib/shared/typesTab'
  import { toggled } from '$lib/shared/fields'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import { followText } from '$shared/logic/followText'
  import CircuitFigure from './CircuitFigure.svelte'
  import { moveMarks } from './circuit'
  import { buildFigure } from './figure'
  import { LABEL_NAMES, SHOW_NAMES, SYMBOL_NAMES, settings } from './settings'

  const gen = generatorState(settings, 'logic-gates')
  const s = gen.s
  let svg = $state<SVGSVGElement>()
  const clean = $derived(gen.snapshot())
  const fig = $derived(buildFigure(clean))

  // Half-typed input keeps the last circuit on the page, so it doesn't blink
  // away at every AND. It stays in the box as a draft, out of the settings, so
  // the address, links and presets always hold the circuit that's shown.
  let draft = $state<{ text: string; over: string } | null>(null)
  const box = $derived(draft?.over === s.text ? draft.text : s.text)
  const kept = $derived(box !== s.text)
  const typed = $derived(kept ? buildFigure({ ...clean, text: box }) : fig)
  // Undo or a preset puts other text in the box, and the draft is over.
  $effect(() => { if (draft && draft.over !== s.text) draft = null })

  const setText = followText(gen, moveMarks)
  function type(text: string) {
    const unreadable = !!text.trim() && buildFigure({ ...clean, text }).none
    if (unreadable && !fig.none) draft = { text, over: s.text }
    else {
      draft = null
      setText(text)
    }
  }

  // The Undo button takes a draft back first, before any step it recorded.
  const history: typeof gen.history = Object.create(gen.history, {
    canUndo: { get: () => kept || gen.history.canUndo },
    undo: { value: () => { if (kept) draft = null; else gen.history.undo() } },
  })

  const empty = $derived(clean.show === 'empty')
  const valueOf = (i: number) => (clean.values[i] === '1' ? '1' : '0')
  function setValue(i: number, v: string) {
    s.values = [0, 1, 2, 3].map((j) => (j === i ? v : valueOf(j))).join('')
  }
</script>

<GeneratorPage name="Logic Gate Circuits" filename="logic-circuit" gen={{ ...gen, history }} {svg} printWidth={Math.min(7.5, (fig.width + 32) / 96)} bind:labelSize={s.labelSize}>
  {#snippet inputs()}
    <section class="typed">
      <div class="head-row">
        <label for="logic-text">Expressions</label>
        <HelpTip id="logic-tip" label="How to type an expression">
          One expression a line, up to 3, with up to 4 inputs. Each line is an output, and a line can use the name of one above it.
          Type AND, OR, NOT, XOR, NAND, NOR and XNOR, or symbols: p ^ ~q for p ∧ ¬q, A·B + C'
          or ab + c' for algebra. In algebra, letters side by side are multiplied, so start a longer input name with a capital, like Rain.
        </HelpTip>
      </div>
      <textarea
        {@attach typesTab()}
        id="logic-text" rows="3" maxlength="400" spellcheck="false" autocapitalize="off" autocomplete="off" bind:value={() => box, type}
        aria-describedby="logic-status" placeholder="X = (A AND B) OR NOT C"
      ></textarea>
      <div id="logic-status" role="status">
        {#each typed.problems as problem (problem)}<p class="help problem">{problem}</p>{/each}
        {#each typed.notes as note (note)}<p class="help">{note}</p>{/each}
        {#if !box.trim()}<p class="help problem">Type an expression, like X = A AND B.</p>{/if}
        {#if kept}<p class="help">The figure and its link still use the last text that could be read.</p>{/if}
        {#if fig.arrows.implies}<p class="help">There is no gate for →, so A → B is drawn as (NOT A) OR B.</p>{/if}
        {#if fig.arrows.iff}<p class="help">There is no gate called ↔, so it is drawn as XNOR, which means the same.</p>{/if}
      </div>
    </section>
  {/snippet}

  {#snippet settings()}
    <section class="choices">
      <Choice name="Show" options={SHOW_NAMES} bind:value={s.show} />
      {#if empty}
        <p class="help">Only the inputs and outputs are marked, so students draw the circuit.</p>
      {:else}
        <Choice name="Symbols" options={SYMBOL_NAMES} bind:value={s.symbols} />
        <Choice name="Gate labels" options={LABEL_NAMES} bind:value={s.labels} />
        <Choice name="Wire values" options={{ off: 'Off', on: 'Show 0s and 1s' }} bind:value={() => (clean.values ? 'on' : 'off'), (v) => (s.values = v === 'on' ? clean.values || '1010' : '')} />
        {#if clean.values}
          <div class="values">
            {#each fig.inputs as name, i (name)}
              <Choice {name} options={{ 0: '0', 1: '1' }} bind:value={() => valueOf(i), (v) => setValue(i, v)} />
            {/each}
          </div>
        {/if}
        <p class="help">Click a gate to hide it behind a “?”.{clean.values ? ' Click a value to leave it blank.' : ''}</p>
      {/if}
    </section>
  {/snippet}

  {#snippet figure()}
    <CircuitFigure settings={clean} bind:svg onpick={(key) => (s.blank = toggled(s.blank, key))} />
  {/snippet}
</GeneratorPage>

<style>
  .typed { display: flex; flex-direction: column; gap: 0.35rem; padding: 1rem 1.1rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .head-row label { font-weight: 600; font-size: 0.88rem; }
  .choices { padding: 1rem 1.1rem; }
  textarea { width: 100%; resize: vertical; }
  .help { margin: 0; color: var(--muted); font-size: 0.82rem; overflow-wrap: anywhere; }
  .help + .help { margin-top: 0.35rem; }
  .help.problem { color: var(--red); font-weight: 600; }
  .values { display: grid; margin-bottom: 0.6rem; grid-template-columns: 1fr 1fr; gap: 0 0.75rem; }
  .values :global(.name) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
