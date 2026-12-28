<script lang="ts">
  // Binary Trees: type values and get the tree they make, added in order or
  // placed level by level, with its pointer table or array. Clicking a node
  // offers to shade, blank or rename it; a table cell or array box blanks.
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import Choice from '$lib/shared/Choice.svelte'
  import { typesTab } from '$lib/shared/typesTab'
  import ClickMenu from '$lib/shared/ClickMenu.svelte'
  import { toggled } from '$lib/shared/fields'
  import { marksKeeper } from '$lib/shared/typedList'
  import TreeFigure from './TreeFigure.svelte'
  import { buildFigure } from './figure'
  import { moveMarks, readTree, traversals } from './read'
  import { BESIDES, BUILDS, MAX_TEXT, MAX_VALUE, NODES, settings as binaryTree, type Settings } from './settings'

  const gen = generatorState(binaryTree, 'binary-tree')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const tree = $derived(readTree(clean))
  const fig = $derived(buildFigure(clean))
  const visits = $derived(traversals(tree.root))
  const orders = $derived(
    ([['In-order', visits.in], ['Pre-order', visits.pre], ['Post-order', visits.post], ['Level-order', visits.level]] as const).map(([name, nodes]) => ({
      name, text: nodes.map((n) => n.text).join(', '),
    })),
  )

  let menu = $state<{ key: string; box: DOMRect }>()
  const picked = $derived(fig.nodes.find((n) => n.key === menu?.key))
  const typed = $derived(tree.nodes.find((n) => n.key === menu?.key)?.value)

  const marks = () => ({ build: clean.build, shade: clean.shade, flip: clean.flip, names: clean.names })
  const keepMarks = marksKeeper((m: ReturnType<typeof marks>, before, after) => moveMarks(m, before, after))
  /** New values, with the marks kept on the ones they were on. */
  function setValues(next: string) {
    Object.assign(s, keepMarks(marks(), clean.values, next), { values: next })
  }
  /** A value has another place in the array when it's built the other way. */
  function chooseBuild(v: Settings['build']) {
    Object.assign(s, moveMarks(marks(), clean.values, clean.values, v))
  }

  function pick(key: string, box: DOMRect) {
    if (key.startsWith('n')) menu = { key, box }
    else s.flip = toggled(s.flip, key)
  }

  /** Filled and Blank start every node over, keeping the table and array cells clicked. */
  function chooseNodes(v: Settings['nodes']) {
    s.nodes = v
    s.flip = s.flip.filter((key) => !key.startsWith('n'))
  }

  function rename(key: string, name: string) {
    const { [key]: _, ...rest } = s.names
    s.names = name ? { ...rest, [key]: name } : rest
  }

  // What the last press of a Copy button did, until the orders change.
  let copied = $state<{ name: string; text: string; ok: boolean }>()
  async function copy(order: { name: string; text: string }) {
    try {
      await navigator.clipboard.writeText(order.text)
      copied = { ...order, ok: true }
    } catch {
      copied = { ...order, ok: false }
    }
  }
  const isCopied = (o: { name: string; text: string }) => copied?.name === o.name && copied.text === o.text
</script>

<GeneratorPage
  name="Binary Trees" filename="binary-tree" {gen} {svg} bind:labelSize={s.labelSize}
  printWidth={Math.min(7.5, fig.width / 96)} printHeight={Math.min(9.5, fig.height / 96)}
>
  {#snippet inputs()}
    <section class="typed">
      <div class="head-row">
        <label for="bt-values">Values</label>
        <HelpTip id="bt-tip" label="How to type values">
          Values with spaces in them need commas between them, like New York, Boston, or double quotes. A dash is a minus sign, so an
          expression tree for 2 × 3 − 4 is -, *, 4, 2, 3 level by level.
        </HelpTip>
      </div>
      <textarea
        {@attach typesTab()}
        id="bt-values" rows="3" maxlength={MAX_TEXT} spellcheck="false" autocomplete="off" autocapitalize="off" bind:value={() => s.values, setValues}
        aria-invalid={tree.problems.length > 0} aria-describedby="bt-help bt-status"
      ></textarea>
      <p class="help" id="bt-help">
        {#if s.build === 'level'}
          Type _ for a gap. The two places under a gap still count, so if more values follow, type a _ for each of those too.
        {:else}
          Up to 31 numbers or words, with commas or spaces between them.
        {/if}
      </p>
      <div role="status" id="bt-status">
        {#each tree.problems as p, i (i)}<p class="help problem">{p}</p>{/each}
        {#each tree.notes as n, i (i)}<p class="help">{n}</p>{/each}
      </div>
    </section>
  {/snippet}

  {#snippet settings()}
    <section class="choices">
      <Choice name="Build" options={BUILDS} bind:value={() => s.build, chooseBuild} />
      <p class="help under">
        {s.build === 'level'
          ? 'Fills the tree from the top, left to right, for heaps, expression trees and any other shape.'
          : 'Makes a binary search tree. Smaller values go left and larger ones go right.'}
      </p>
      <Choice name="Nodes" options={NODES} bind:value={() => s.nodes, chooseNodes} />
      <Choice name="Beside it" options={BESIDES} bind:value={s.beside} />
      <div role="status">{#if fig.problem}<p class="help problem under">{fig.problem}</p>{/if}</div>
      <p class="help">
        Click a node to shade, blank or rename it. Lines between shaded nodes are thicker, to show a path.
        {#if s.beside === 'table'}Click a table cell to blank it.{:else if s.beside === 'array' && fig.array}Click a box in the array to blank it.{/if}
      </p>
    </section>
    {#if tree.root}
      <section class="choices orders" aria-labelledby="bt-orders">
        <h2 id="bt-orders">Traversals</h2>
        <p class="help">For your answer key. These are never on the figure.</p>
        <dl>
          {#each orders as o (o.name)}
            <div class="order">
              <dt>{o.name}</dt>
              <dd>{o.text}</dd>
              <button type="button" class="btn-ghost" aria-label="Copy {o.name}" onclick={() => copy(o)}>{isCopied(o) && copied?.ok ? 'Copied' : 'Copy'}</button>
            </div>
          {/each}
        </dl>
        <div role="status">
          {#if copied && orders.some(isCopied)}
            {#if copied.ok}<span class="visually-hidden">{copied.name} copied</span>
            {:else}<p class="help problem">Your browser blocked copying. Select the text and copy it instead.</p>{/if}
          {/if}
        </div>
      </section>
    {/if}
  {/snippet}

  {#snippet figure()}
    <TreeFigure settings={clean} bind:svg onpick={pick} />
  {/snippet}
</GeneratorPage>

{#if menu && picked}
  <ClickMenu box={menu.box} label={picked.name} onclose={() => (menu = undefined)}>
    <button type="button" class="menu-item" aria-pressed={picked.shaded} onclick={() => (s.shade = toggled(s.shade, picked.key))}>Shade</button>
    <button type="button" class="menu-item" aria-pressed={picked.blank} onclick={() => (s.flip = toggled(s.flip, picked.key))}>Blank</button>
    <label class="field rename">
      Rename
      <input
        {@attach typesTab()}
        type="text" maxlength={MAX_VALUE} spellcheck="false" autocomplete="off" autocapitalize="off" placeholder={typed} value={s.names[picked.key] ?? ''}
        oninput={(e) => rename(picked.key, e.currentTarget.value)} onkeydown={(e) => e.key === 'Enter' && (menu = undefined)}
      />
      <span class="note">Its place in the tree stays the same.</span>
    </label>
  </ClickMenu>
{/if}

<style>
  .typed, .choices { padding: 1rem 1.1rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.35rem; }
  .head-row label, h2 { font-weight: 600; font-size: 0.88rem; }
  textarea { width: 100%; box-sizing: border-box; resize: vertical; }
  .help { margin: 0.4rem 0 0; font-size: 0.84rem; color: var(--muted); }
  .help.under { margin: -0.5rem 0 0.9rem; }
  .help.problem { color: var(--red); font-weight: 600; }
  .orders { border-top: 1px solid var(--border); }
  .orders .help { margin-top: 0.15rem; }
  dl { margin: 0.7rem 0 0; display: flex; flex-direction: column; gap: 0.6rem; }
  .order { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 0.75rem; align-items: center; }
  dt { font-size: 0.82rem; font-weight: 600; color: var(--muted); }
  dd { grid-row: 2; margin: 0; font-size: 0.9rem; overflow-wrap: anywhere; }
  .order button { grid-column: 2; grid-row: 1 / 3; padding: 0.4rem 0.7rem; font-size: 0.84rem; }
  .rename { margin-top: 0.35rem; }
  .rename .note { margin: 0; font-size: 0.78rem; font-weight: 400; }
</style>
