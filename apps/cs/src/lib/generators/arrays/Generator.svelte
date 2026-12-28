<script lang="ts">
  // Arrays, Stacks and Queues: type rows of values and get numbered boxes, in
  // a row, a column or a grid, with named pointers. A sort can write its own
  // rows. Clicking a box offers to shade or blank it.
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import Choice from '$lib/shared/Choice.svelte'
  import { typesTab } from '$lib/shared/typesTab'
  import ClickMenu from '$lib/shared/ClickMenu.svelte'
  import { toggled } from '$lib/shared/fields'
  import { marksKeeper } from '$lib/shared/typedList'
  import ArrayFigure from './ArrayFigure.svelte'
  import { buildFigure, placePointers, readFigure } from './figure'
  import { moveMarks } from './read'
  import { INDEXES, LAYOUTS, MAX_START, MAX_TEXT, settings as arrays, type Settings } from './settings'
  import { SORTS, fillSort, type Sort } from './sorts'

  const gen = generatorState(arrays, 'arrays')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const reading = $derived(readFigure(clean))
  const pointing = $derived(placePointers(clean, reading.rows))
  const fig = $derived(buildFigure(clean))

  let menu = $state<{ key: string; box: DOMRect }>()
  const picked = $derived(fig.boxes.find((b) => b.key === menu?.key))

  // Whether the pointers were typed, so they aren't the opening example's.
  let ownPointers = false
  const keepMarks = marksKeeper<Pick<Settings, 'shade' | 'blank' | 'pointers'>>((marks, before, after) => moveMarks(marks, before, after, ownPointers))

  /** New values, with the marks kept on the boxes they were on. */
  function setRows(next: string) {
    const { shade, blank, pointers } = clean
    Object.assign(s, keepMarks({ shade, blank, pointers }, clean.rows, next), { rows: next })
  }

  function setPointers(next: string) {
    ownPointers = true
    s.pointers = next
  }

  function pick(key: string, box: DOMRect) {
    // An empty box has nothing to blank, so the click shades it.
    if (fig.boxes.find((b) => b.key === key)?.value) menu = { key, box }
    else s.shade = toggled(s.shade, key)
  }

  // Why a sort couldn't be written, until the values change.
  let refused = $state<{ rows: string; problem: string }>()

  /** Writes a sort's rows over the text. The marks and pointers belonged to
   *  the old rows, so they go too; undo brings everything back. */
  function fill(sort: Sort) {
    const result = fillSort(s.rows, sort)
    if ('problem' in result) {
      refused = { rows: s.rows, problem: result.problem }
      return
    }
    // Undo steps are recorded after a pause. Going back and forward records
    // text typed just now, so undoing the sort returns to it.
    if (gen.history.canUndo) {
      gen.history.undo()
      gen.history.redo()
    }
    Object.assign(s, { rows: result.text, layout: 'row', pointers: '', shade: [], blank: [] })
    // The arrays in a merge sort don't line up, so each row would need its own numbers.
    if (sort === 'merge') s.index = 'none'
  }
</script>

<GeneratorPage name="Arrays, Stacks and Queues" filename="array" {gen} {svg} printWidth={Math.min(7.5, fig.width / 96)} bind:labelSize={s.labelSize}>
  {#snippet inputs()}
    <section class="typed">
      <div class="head-row">
        <label for="ar-rows">Values</label>
        <HelpTip id="ar-tip" label="How to type values">
          Type nothing between two commas for an empty box. Type | for a gap between separate arrays. Start a line with a label and
          a colon, like Pass 1: 3, 7, 2. Put double quotes around a value that has a comma in it. You can also paste cells from a
          spreadsheet, or an array from code, like [4, 9, 15].
        </HelpTip>
      </div>
      <textarea
        {@attach typesTab()}
        id="ar-rows" rows="5" maxlength={MAX_TEXT} spellcheck="false" autocomplete="off" autocapitalize="off" bind:value={() => s.rows, setRows}
        aria-invalid={reading.problems.length > 0} aria-describedby="ar-help ar-status"
      ></textarea>
      <p class="help" id="ar-help">
        Commas or tabs between boxes. {s.layout === 'column' ? 'Each line is a column, from the bottom up.' : 'Each line is a row.'}
      </p>
      <div role="status" id="ar-status">
        {#each reading.problems as p, i (i)}<p class="help problem">{p}</p>{/each}
        {#each reading.notes as n, i (i)}<p class="help">{n}</p>{/each}
      </div>
      <div class="sorts" role="group" aria-labelledby="ar-sort">
        <span class="name" id="ar-sort">Fill in a sort</span>
        <div class="buttons">
          {#each Object.entries(SORTS) as [id, label] (id)}
            <button type="button" class="btn-ghost" onclick={() => fill(id as Sort)}>{label}</button>
          {/each}
        </div>
        <p class="help">Sorts the first line and writes every row above, replacing what’s there. You can edit the result.</p>
        <div role="status">{#if refused?.rows === s.rows}<p class="help problem">{refused.problem}</p>{/if}</div>
      </div>
    </section>
  {/snippet}

  {#snippet settings()}
    <section class="choices">
      <Choice name="Layout" options={LAYOUTS} bind:value={s.layout} />
      <Choice name="Index numbers" options={INDEXES} bind:value={s.index} wrap />
      {#if s.index === 'other'}
        <label class="field">First index <input type="number" min="0" max={MAX_START} step="1" bind:value={s.start} /></label>
      {/if}
      {#if s.layout !== 'grid'}
        <label class="field" for="ar-pointers">Pointers</label>
        <input
          {@attach typesTab()}
          type="text" id="ar-pointers" maxlength="120" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Top 2, Front 3"
          bind:value={() => s.pointers, setPointers} aria-invalid={pointing.problems.length > 0} aria-describedby="ar-pointers-help ar-pointers-status"
        />
        <p class="help" id="ar-pointers-help">
          A name and an index for each, like Top 2, Front 3. Up to 4.
          {#if s.index === 'none'}With no index numbers, count from 0.{/if}
          {#if reading.rows.length > 1}They point at the last {s.layout === 'column' ? 'column' : 'row'}.{/if}
        </p>
        <div role="status" id="ar-pointers-status">
          {#each pointing.problems as p, i (i)}<p class="help problem">{p}</p>{/each}
        </div>
      {/if}
      <p class="help last">Click a box in the figure to shade it or blank it.</p>
    </section>
  {/snippet}

  {#snippet figure()}
    <ArrayFigure settings={clean} bind:svg onpick={pick} />
  {/snippet}
</GeneratorPage>

{#if menu && picked}
  <ClickMenu box={menu.box} label={picked.name} onclose={() => (menu = undefined)}>
    <button type="button" class="menu-item" aria-pressed={picked.shaded} onclick={() => (s.shade = toggled(s.shade, picked.key))}>Shade</button>
    <button type="button" class="menu-item" aria-pressed={picked.blank} onclick={() => (s.blank = toggled(s.blank, picked.key))}>Blank</button>
  </ClickMenu>
{/if}

<style>
  .typed, .choices { padding: 1rem 1.1rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.35rem; }
  .head-row label, .name { font-weight: 600; font-size: 0.88rem; }
  textarea { width: 100%; box-sizing: border-box; resize: vertical; }
  .choices input { width: 100%; box-sizing: border-box; }
  label.field[for] { margin-bottom: 0.35rem; }
  .sorts { margin-top: 1rem; }
  .buttons { display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem; margin-top: 0.35rem; }
  .buttons button { padding: 0.4rem 0.6rem; font-size: 0.88rem; }
  .help { margin: 0.4rem 0 0; font-size: 0.84rem; color: var(--muted); }
  .help.last { margin-top: 0.9rem; }
  .help.problem { color: var(--red); font-weight: 600; }
</style>
