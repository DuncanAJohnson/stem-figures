<script lang="ts">
  // Linked Lists: type the items in order and get boxes and arrows, the table
  // the list is stored in, or both, with an insert or a delete marked.
  // Clicking a part blanks it; a pointer's name or a null sign opens a menu.
  import { tick } from 'svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import Choice from '$lib/shared/Choice.svelte'
  import { typesTab } from '$lib/shared/typesTab'
  import ClickMenu from '$lib/shared/ClickMenu.svelte'
  import { toggled } from '$lib/shared/fields'
  import { marksKeeper } from '$lib/shared/typedList'
  import ListFigure from './ListFigure.svelte'
  import { buildFigure } from './figure'
  import { CHANGES, FREES, LINKS, MAX_TEXT, MAX_WORD, NULLS, VIEWS, settings as linkedList, type Null } from './settings'
  import { moveMarks, moveRow, readChange, readItems, storeList } from './store'

  const gen = generatorState(linkedList, 'linked-list')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const reading = $derived(readItems(clean.items))
  const items = $derived(reading.items)
  const fig = $derived(buildFigure(clean))
  const at = $derived(readChange(clean, items.length)?.at ?? 0)
  const rows = $derived(storeList(clean, items).rows)

  let menu = $state<{ key: string; box: DOMRect }>()
  const naming = $derived(menu?.key.startsWith('name-s') ? 'start' : menu?.key.startsWith('name-f') ? 'freeName' : undefined)
  const sign = $derived(menu ? fig.nulls[menu.key] : undefined)

  const keepMarks = marksKeeper(moveMarks)
  /** New items, with the blanks, stored order and change kept on the ones they were on. */
  function setItems(next: string) {
    const { blank, order, free, change, at } = clean
    Object.assign(s, keepMarks({ blank, order, free, change, at }, clean.items, next), { items: next })
  }

  /** A pasted column goes in with commas: a one-line box would run its lines together. */
  function onpaste(e: ClipboardEvent) {
    const lines = (e.clipboardData?.getData('text') ?? '').split(/[\r\n]+/).filter((l) => l.trim())
    if (lines.length < 2) return
    e.preventDefault()
    document.execCommand('insertText', false, lines.join(', ').slice(0, MAX_TEXT))
  }

  function pick(key: string, box: DOMRect) {
    if (key.startsWith('name-') || fig.nulls[key]) menu = { key, box }
    else s.blank = toggled(s.blank, key)
  }

  let moved = $state('')
  let list = $state<HTMLElement>()

  async function move(from: number, by: 1 | -1) {
    const row = rows[from]
    s.order = moveRow(clean, items.length, from, by)
    moved = `${row.data || 'Free node'} is now at index ${from + by}.`
    // Keep the keyboard on the row that moved, on its other button at an end.
    await tick()
    const buttons = [...(list?.children[from + by]?.querySelectorAll('button') ?? [])]
    const same = buttons[by < 0 ? 0 : 1]
    ;(same?.disabled ? buttons[by < 0 ? 1 : 0] : same)?.focus()
  }
</script>

<GeneratorPage name="Linked Lists" filename="linked-list" {gen} {svg} printWidth={Math.min(7.5, fig.width / 96)} bind:labelSize={s.labelSize}>
  {#snippet inputs()}
    <section class="typed">
      <label for="ll-items">Items</label>
      <input
        {@attach typesTab()}
        type="text" id="ll-items" maxlength={MAX_TEXT} spellcheck="false" autocomplete="off" autocapitalize="off" bind:value={() => s.items, setItems} {onpaste}
        aria-invalid={reading.problems.length > 0} aria-describedby="ll-help ll-status"
      />
      <p class="help" id="ll-help">In list order, with commas between them. Up to 8.</p>
      <div role="status" id="ll-status">
        {#each reading.problems as p, i (i)}<p class="help problem">{p}</p>{/each}
        {#if !items.length}<p class="help">With no items, this is an empty list.</p>{/if}
      </div>
    </section>
  {/snippet}

  {#snippet settings()}
    <section class="choices">
      <Choice name="Show as" options={VIEWS} bind:value={s.view} />
      <Choice name="Links" options={LINKS} bind:value={s.links} />
      <Choice name="Free nodes" options={FREES} bind:value={s.free} />
      <Choice name="Change" options={CHANGES} bind:value={s.change} />
      {#if s.change === 'insert'}
        <div class="pair">
          <label class="field">New item <input {@attach typesTab()} type="text" maxlength={MAX_WORD} spellcheck="false" autocomplete="off" autocapitalize="off" bind:value={s.value} /></label>
          <label class="field">
            After
            <select bind:value={() => at, (v) => (s.at = v)}>
              <option value={0}>Nothing (at the front)</option>
              {#each items as item, i (i)}<option value={i + 1}>{item}</option>{/each}
            </select>
          </label>
        </div>
      {:else if s.change === 'delete' && items.length}
        <label class="field">
          Item to delete
          <select bind:value={() => at, (v) => (s.at = v)}>
            {#each items as item, i (i)}<option value={i + 1}>{item}</option>{/each}
          </select>
        </label>
      {/if}
      <div role="status">
        {#if s.change === 'delete' && !items.length}
          <p class="help problem">There’s nothing to delete from an empty list.</p>
        {:else if s.change !== 'none' && s.view !== 'boxes'}
          <p class="help note">The change is drawn on the boxes and arrows only. The table shows the list before it.</p>
        {/if}
      </div>
      {#if s.view !== 'boxes' && rows.length > 1}
        <div class="order" role="group" aria-labelledby="ll-order">
          <span class="name" id="ll-order">Order of the table’s rows</span>
          <ol bind:this={list}>
            {#each rows as r, i (r.id)}
              {@const what = r.data || `free node ${'abcd'.indexOf(r.id) + 1}`}
              <li>
                <span class="index">{i}</span>
                <span class="data" class:free={!r.data}>{r.data || 'Free node'}</span>
                <button type="button" class="btn-ghost" aria-label="Move {what} up" disabled={i === 0} onclick={() => move(i, -1)}>
                  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 10.5 8 6l4.5 4.5" /></svg>
                </button>
                <button type="button" class="btn-ghost" aria-label="Move {what} down" disabled={i === rows.length - 1} onclick={() => move(i, 1)}>
                  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 5.5 8 10l4.5-4.5" /></svg>
                </button>
              </li>
            {/each}
          </ol>
          <p class="help">The pointers follow the rows, so the list keeps its order.</p>
          <div role="status" class="visually-hidden">{moved}</div>
        </div>
      {/if}
      <p class="help last">Click an item, a pointer or a table cell to blank it. Click a pointer’s name or a null sign to change it.</p>
    </section>
  {/snippet}

  {#snippet figure()}
    <ListFigure settings={clean} bind:svg onpick={pick} />
  {/snippet}
</GeneratorPage>

{#if menu && naming}
  <ClickMenu box={menu.box} label="Pointer name" onclose={() => (menu = undefined)}>
    <input
      {@attach typesTab()}
      class="field" type="text" aria-label="Pointer name" maxlength={MAX_WORD} spellcheck="false" autocomplete="off" autocapitalize="off"
      bind:value={s[naming]} onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); menu = undefined } }}
    />
  </ClickMenu>
{:else if menu && sign}
  {@const key = menu.key}
  <ClickMenu box={menu.box} label="Null sign" onclose={() => (menu = undefined)}>
    {#each Object.entries(NULLS) as [id, text] (id)}
      <button type="button" class="menu-item" aria-pressed={sign === id} onclick={() => (s.nul = id as Null)}>{text}</button>
    {/each}
    <button type="button" class="menu-item" aria-pressed={s.blank.includes(key)} onclick={() => (s.blank = toggled(s.blank, key))}>Blank this one</button>
  </ClickMenu>
{/if}

<style>
  .typed, .choices { padding: 1rem 1.1rem; }
  .typed label, .name { display: block; margin-bottom: 0.35rem; font-weight: 600; font-size: 0.88rem; }
  .typed input, .choices input, .choices select { width: 100%; box-sizing: border-box; min-width: 0; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
  .order { margin-top: 0.9rem; }
  ol { margin: 0; padding: 0; list-style: none; border: 1px solid var(--border); border-radius: 10px; }
  li { display: flex; align-items: center; gap: 0.35rem; padding: 0.2rem 0.3rem 0.2rem 0.7rem; }
  li + li { border-top: 1px solid var(--border); }
  .index { width: 1.4rem; color: var(--muted); font-size: 0.84rem; font-variant-numeric: tabular-nums; }
  .data { flex: 1; min-width: 0; overflow: hidden; font-size: 0.9rem; text-overflow: ellipsis; white-space: nowrap; }
  .data.free { color: var(--muted); }
  li button { display: grid; place-items: center; width: 2.4rem; height: 2.1rem; padding: 0; }
  li svg { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .help { margin: 0.4rem 0 0; font-size: 0.84rem; color: var(--muted); }
  .help.last { margin-top: 0.9rem; }
  .help.problem { color: var(--red); font-weight: 600; }
</style>
