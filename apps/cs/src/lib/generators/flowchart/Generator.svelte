<script lang="ts">
  // Flowcharts: type the steps, one per line, and get the flowchart laid out.
  // Clicking a box or an arrow's label blanks its text or puts it back.
  import { tick } from 'svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import Choice from '$lib/shared/Choice.svelte'
  import { typesTab } from '$lib/shared/typesTab'
  import { toggled } from '$lib/shared/fields'
  import FlowchartFigure from './FlowchartFigure.svelte'
  import { buildFigure } from './figure'
  import { insertStep, newLine, tabbed, STEP_KINDS, type Edit, type StepKind } from './insert'
  import { moveBlanks } from './program'
  import { MAX_TEXT, SHOWS, WORDS, settings as flowchart } from './settings'

  const gen = generatorState(flowchart, 'flowchart')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  const fig = $derived(buildFigure(clean))
  let svg = $state<SVGSVGElement>()
  let box = $state<HTMLTextAreaElement>()

  /** New steps, with blanked texts kept on their own lines. */
  function setSteps(next: string) {
    s.blank = moveBlanks(s.blank, s.steps, next)
    s.steps = next
  }
  /** Makes the edit by typing over just the part that changes, so the browser's own undo has it. */
  async function edit({ text, from, to }: Edit) {
    if (text.length > MAX_TEXT || !box) return
    const old = box.value
    let [a, b] = [0, 0]
    while (a < Math.min(old.length, text.length) && old[a] === text[a]) a++
    while (b < Math.min(old.length, text.length) - a && old.at(-1 - b) === text.at(-1 - b)) b++
    if (old !== text) {
      const put = text.slice(a, text.length - b)
      box.focus()
      box.setSelectionRange(a, old.length - b)
      if (!document.execCommand(put ? 'insertText' : 'delete', false, put)) setSteps(text)
      await tick()
    }
    box.focus()
    box.setSelectionRange(from, to)
  }
  function add(kind: StepKind) {
    edit(insertStep(s.steps, box?.selectionEnd ?? s.steps.length, kind))
  }
  function onkeydown(e: KeyboardEvent) {
    if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || !box) return
    e.preventDefault()
    edit(newLine(s.steps, box.selectionStart, box.selectionEnd))
  }
  const kinds = Object.keys(STEP_KINDS) as StepKind[]
</script>

<GeneratorPage
  name="Flowcharts" filename="flowchart" settingsWidth={30} {gen} {svg} bind:labelSize={s.labelSize}
  printWidth={Math.min(7.5, (fig.width + 32) / 96)} printHeight={Math.min(9.5, (fig.height + 32) / 96)}
>
  {#snippet inputs()}
    <section class="typed">
      <div class="head-row">
        <label for="flow-steps">Steps</label>
        <HelpTip id="flow-tip" label="How to type the steps">
          One step a line. The first word picks the shape: input, output, if, else if, else, loop, exit if, while or call. Anything
          else is a process box. Press Tab to indent a line, which puts it inside the if or loop above, and Shift+Tab to take it back out. A loop goes
          around until one of its exit if lines is true.
        </HelpTip>
      </div>
      <textarea
        {@attach typesTab((back) => edit(tabbed(s.steps, box!.selectionStart, box!.selectionEnd, back)))}
        id="flow-steps" rows="10" maxlength={MAX_TEXT} spellcheck="false" autocomplete="off" autocapitalize="off" bind:this={box}
        bind:value={() => s.steps, setSteps} {onkeydown} aria-invalid={fig.problems.length > 0} aria-describedby="flow-help flow-status"
      ></textarea>
      <div class="add" role="group" aria-label="Add a step">
        <span>Add</span>
        {#each kinds as kind (kind)}<button type="button" onclick={() => add(kind)}>{STEP_KINDS[kind].name}</button>{/each}
      </div>
      <p class="help" id="flow-help">One on each line. Press Tab to indent the steps inside an if or a loop, and Shift+Tab to undo it.</p>
      <div role="status" id="flow-status">
        {#each fig.problems as p, i (i)}<p class="help problem">{p}</p>{/each}
        {#each fig.notes as n, i (i)}<p class="help">{n}</p>{/each}
        {#if clean.show === 'chart' && !clean.steps.trim()}<p class="help problem">Type a step, like input n.</p>{/if}
      </div>
    </section>
  {/snippet}

  {#snippet settings()}
    <section class="choices">
      <Choice name="Show" options={SHOWS} bind:value={s.show} />
      {#if clean.show === 'chart'}
        <Choice name="Branch words" options={WORDS} bind:value={s.words} />
        <p class="help">Click a box or an arrow’s label to leave it blank, or to put its text back.</p>
      {:else}
        <p class="help">Students draw the flowchart in the space. Your steps are kept, so you can switch back for the answer.</p>
      {/if}
    </section>
  {/snippet}

  {#snippet figure()}
    <FlowchartFigure settings={clean} bind:svg onpick={(key) => (s.blank = toggled(s.blank, key))} />
  {/snippet}
</GeneratorPage>

<style>
  .typed, .choices { padding: 1rem 1.1rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.35rem; }
  .head-row label { font-weight: 600; font-size: 0.88rem; }
  textarea { width: 100%; box-sizing: border-box; resize: vertical; font-family: ui-monospace, Menlo, Consolas, monospace; white-space: pre; overflow-x: auto; tab-size: 4; }
  .add { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; margin-top: 0.5rem; }
  .add span { font-size: 0.84rem; color: var(--muted); }
  .add button {
    border: 1px solid var(--border); border-radius: 0.4rem; background: #fff; color: inherit; padding: 0.25rem 0.55rem; font: inherit; font-size: 0.82rem; cursor: pointer;
  }
  .add button:hover { border-color: var(--blue); }
  .help { margin: 0.4rem 0 0; font-size: 0.84rem; color: var(--muted); overflow-wrap: anywhere; }
  .help.problem { color: var(--red); font-weight: 600; }
</style>
