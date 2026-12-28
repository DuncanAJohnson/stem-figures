<script lang="ts">
  // Truth Tables: type up to three logic expressions and get their truth
  // table, with a column for each step or a working space, or the Karnaugh map
  // of the first. Clicking a cell blanks it or fills it back in.
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import { followText } from '$shared/logic/followText'
  import Choice from '$lib/shared/Choice.svelte'
  import { typesTab } from '$lib/shared/typesTab'
  import { toggled } from '$lib/shared/fields'
  import TruthTableFigure from './TruthTableFigure.svelte'
  import { buildFigure, moveMarks, readSettings } from './figure'
  import { BLANKS, MAX_TEXT, MIDDLES, VALUES, VIEWS, settings as truthTable, type Settings } from './settings'

  const gen = generatorState(truthTable, 'truth-table')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const reading = $derived(readSettings(clean))
  const fig = $derived(buildFigure(clean))
  const isMap = $derived(fig.kind === 'map')
  const filename = $derived(isMap ? 'karnaugh-map' : 'truth-table')

  const type = followText(gen, (from, expr) => moveMarks(from, { ...from, expr }))

  /** A new Leave blank starts over, without the cells clicked before. */
  function chooseBlank(v: Settings['blank']) {
    s.blank = v
    s.flip = []
  }
</script>

<GeneratorPage name="Truth Tables" {filename} {gen} {svg} printWidth={Math.min(7.5, fig.width / 96)} bind:labelSize={s.labelSize}>
  {#snippet inputs()}
    <section class="typed">
      <div class="head-row">
        <label for="tt-expr">Expressions</label>
        <HelpTip id="tt-tip" label="How to type an expression">
          Words: A AND NOT B, also OR, XOR, NAND and NOR. Symbols: p ^ ~q -&gt; r gives p ∧ ¬q → r, with v for ∨ and
          &lt;-&gt; for ↔. Algebra: A·B + C' or ab + c', where ' draws a bar and letters
          side by side are multiplied. An input with a longer name, like Rain, needs a capital there. Start a line with a name, like S = A XOR B, to
          head its column.
        </HelpTip>
      </div>
      <textarea
        {@attach typesTab()}
        id="tt-expr" rows="3" maxlength={MAX_TEXT} spellcheck="false" autocomplete="off" autocapitalize="off" bind:value={() => s.expr, type}
        aria-invalid={reading.problems.length > 0} aria-describedby="tt-help tt-status"
      ></textarea>
      <p class="help" id="tt-help">One on each line, up to 3, with up to 4 inputs in all.</p>
      <div role="status" id="tt-status">
        {#each reading.problems as p, i (i)}<p class="help problem">{p}</p>{/each}
        {#each reading.notes as n, i (i)}<p class="help">{n}</p>{/each}
      </div>
    </section>
  {/snippet}

  {#snippet settings()}
    <section class="choices">
      <Choice name="Show as" options={VIEWS} bind:value={() => s.view, (view) => gen.apply(moveMarks(clean, { ...clean, view }))} />
      {#if !isMap}<Choice name="Middle columns" options={MIDDLES} bind:value={s.middle} wrap />{/if}
      <Choice name="Values" options={VALUES} bind:value={s.values} />
      <Choice name="Leave blank" options={BLANKS} bind:value={() => s.blank, chooseBlank} wrap />
      {#if isMap}
        <p class="help">
          Click a square to blank it or fill it back in. Drag across squares to loop a group, past an edge to wrap around. Click a
          loop’s line to remove it. By keyboard, hold Shift and use the arrow keys, then press Enter.
        </p>
      {:else}
        <p class="help">Click any cell in the table to blank it or fill it back in.</p>
      {/if}
    </section>
  {/snippet}

  {#snippet figure()}
    <TruthTableFigure
      settings={clean} bind:svg
      onpick={(key) => (s.flip = toggled(s.flip, key))}
      onloop={(key) => { if (!s.loops.includes(key)) s.loops = toggled(s.loops, key) }}
      onunloop={(key) => (s.loops = s.loops.filter((l) => l !== key))}
    />
  {/snippet}
</GeneratorPage>

<style>
  .typed, .choices { padding: 1rem 1.1rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.35rem; }
  .head-row label { font-weight: 600; font-size: 0.88rem; }
  textarea { width: 100%; box-sizing: border-box; resize: vertical; }
  .help { margin: 0.4rem 0 0; font-size: 0.84rem; color: var(--muted); }
  .help.problem { color: var(--red); font-weight: 600; }
</style>
