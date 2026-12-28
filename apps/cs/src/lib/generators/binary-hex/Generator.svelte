<script lang="ts">
  // Binary and Hex: type numbers in any base and get them in boxes under
  // their place values, added up with the carries, or in a conversion table.
  // Clicking a bit, digit, heading or cell blanks it or fills it back in.
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import Choice from '$lib/shared/Choice.svelte'
  import { typesTab } from '$lib/shared/typesTab'
  import ClickMenu from '$lib/shared/ClickMenu.svelte'
  import { toggled } from '$lib/shared/fields'
  import { marksKeeper } from '$lib/shared/typedList'
  import NumberFigure from './NumberFigure.svelte'
  import { buildFigure, fillAll, moveFlip } from './figure'
  import { readNumbers } from './numbers'
  import { BASES, BITS, HEADS, LAYOUTS, MAX_TEXT, NEGATIVES, STARTERS, settings as binaryHex, type Settings } from './settings'

  const gen = generatorState(binaryHex, 'binary-hex')
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()
  /** the digit of a sum's answer that was clicked */
  let menu = $state<{ key: string; box: DOMRect } | null>(null)

  const reading = $derived(readNumbers(clean))
  const fig = $derived(buildFigure(clean))
  const filename = $derived({ boxes: 'binary-number', sum: 'binary-addition', table: 'conversion-table' }[clean.layout])

  const answer = $derived(Array.from({ length: Number(clean.bits) }, (_, p) => `a${p}`))
  const answerBlank = $derived(answer.every((k) => clean.flip.includes(k)))
  const cells = $derived(fillAll(reading.rows))
  const filled = $derived(cells.length > 0 && fig.spots.every((spot) => !spot.on))

  const keepFlip = marksKeeper((m: { flip: string[] }, before, after) => ({ flip: moveFlip({ ...clean, numbers: before, flip: m.flip }, after) }))
  /** New numbers, with what was clicked kept on the lines it was on. */
  function setNumbers(next: string) {
    Object.assign(s, keepFlip({ flip: clean.flip }, clean.numbers, next), { numbers: next })
  }

  /** Another layout brings its own starting numbers, unless some were typed. */
  function chooseLayout(v: Settings['layout']) {
    if (s.numbers === STARTERS[s.layout] && s.base === 'dec') s.numbers = STARTERS[v]
    s.layout = v
  }

  /** A new choice starts over, without the headings and carries clicked before. */
  function chooseHead(v: Settings['head']) {
    s.head = v
    s.flip = s.flip.filter((k) => !/^[hc]\d/.test(k))
  }

  /** A whole answer that's blank stays blank with more bits in it, or fewer. */
  function chooseBits(v: Settings['bits']) {
    if (answerBlank) s.flip = [...s.flip.filter((k) => !/^a\d/.test(k)), ...Array.from({ length: Number(v) }, (_, p) => `a${p}`)].sort()
    s.bits = v
  }

  function pick(key: string, box: DOMRect) {
    if (/^a\d/.test(key)) menu = { key, box }
    else s.flip = toggled(s.flip, key)
  }

  function blankDigit() {
    if (menu) s.flip = toggled(s.flip, menu.key)
    menu = null
  }

  function blankAnswer() {
    const others = s.flip.filter((k) => !/^a\d/.test(k))
    s.flip = answerBlank ? others : [...others, ...answer].sort()
    menu = null
  }

  function fillTable() {
    const others = s.flip.filter((k) => !/^t\d/.test(k))
    s.flip = filled ? others : [...others, ...cells].sort()
  }
</script>

<GeneratorPage name="Binary and Hex" {filename} {gen} {svg} printWidth={Math.min(7.5, fig.width / 96)} bind:labelSize={s.labelSize}>
  {#snippet inputs()}
    <section class="typed">
      <div class="head-row">
        <label for="bh-numbers">Numbers</label>
        <HelpTip id="bh-tip" label="How to type numbers">
          Start with 0b for binary (0b1011) or 0x for hex (0xB2), whatever is picked below. Before: 00101100 puts a label beside
          the row, and After: with no number makes empty boxes. Binary shorter than the bits picked gets zeros on the left. Bits can have a point, like 0.1011, and | splits a line into
          groups, like Mantissa: 0.1011000 | Exponent: 0011.
        </HelpTip>
      </div>
      <textarea
        {@attach typesTab()}
        id="bh-numbers" rows="4" maxlength={MAX_TEXT} spellcheck="false" autocomplete="off" autocapitalize="off" bind:value={() => s.numbers, setNumbers}
        aria-invalid={reading.problems.length > 0} aria-describedby="bh-help bh-status"
      ></textarea>
      <p class="help" id="bh-help">One on each line.</p>
      <div role="status" id="bh-status">
        {#each reading.problems as p, i (i)}<p class="help problem">{p}</p>{/each}
        {#if reading.overflow}<p class="help problem">{reading.overflow}</p>{/if}
        {#each reading.notes as n, i (i)}<p class="help">{n}</p>{/each}
      </div>
      <div class="base"><Choice name="Read numbers as" options={BASES} bind:value={s.base} /></div>
    </section>
  {/snippet}

  {#snippet settings()}
    <section class="choices">
      <Choice name="Layout" options={LAYOUTS} bind:value={() => s.layout, chooseLayout} />
      <Choice name="Bits" options={BITS} bind:value={() => s.bits, chooseBits} />
      <Choice name="Negative numbers" options={NEGATIVES} bind:value={s.neg} />
      {#if clean.layout !== 'table'}
        <Choice name={clean.layout === 'sum' ? 'Carries' : 'Headings'} options={HEADS} bind:value={() => s.head, chooseHead} />
      {/if}
      {#if clean.layout === 'boxes'}
        <p class="help">Click a bit, a heading or the value beside the boxes to blank it or fill it back in.</p>
      {:else if clean.layout === 'sum'}
        <p class="help">Click a digit or a carry to blank it or fill it back in. Click the answer to blank all of it.</p>
      {:else}
        <p class="help">Each row starts with one number given. Click a cell to fill it in or blank it, or click Decimal to change it to Denary.</p>
        {#if cells.length}<button type="button" class="btn-ghost fill" onclick={fillTable}>{filled ? 'Leave one in each row' : 'Fill in every cell'}</button>{/if}
      {/if}
    </section>
  {/snippet}

  {#snippet figure()}
    <NumberFigure settings={clean} bind:svg onpick={pick} />
  {/snippet}
</GeneratorPage>

{#if menu}
  <ClickMenu box={menu.box} label="Answer" onclose={() => (menu = null)}>
    <button type="button" class="menu-item" aria-pressed={clean.flip.includes(menu.key)} onclick={blankDigit}>Blank this digit</button>
    <button type="button" class="menu-item" aria-pressed={answerBlank} onclick={blankAnswer}>Blank the whole answer</button>
  </ClickMenu>
{/if}

<style>
  .typed, .choices { padding: 1rem 1.1rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.35rem; }
  .head-row label { font-weight: 600; font-size: 0.88rem; }
  textarea { width: 100%; box-sizing: border-box; resize: vertical; }
  .help { margin: 0.4rem 0 0; font-size: 0.84rem; color: var(--muted); overflow-wrap: anywhere; }
  .help.problem { color: var(--red); font-weight: 600; }
  .base { margin-top: 0.8rem; }
  .fill { margin-top: 0.7rem; }
</style>
