<script lang="ts">
  // A side's or an angle's popup body, opened by clicking it on the figure:
  // its label (nothing, its measure, a question mark, or math the teacher
  // types like x or 2x + 3) and its marks: congruence ticks and parallel
  // arrows on a side, congruence arcs in an angle. Changes go straight into
  // `s`, under the part's own keys (`ABLabel`, `ABText`, `ABTicks`…).
  import CountPicker from '$lib/labeling/CountPicker.svelte'
  import MathInput from '$lib/shared/SelectableMathInput.svelte'
  import type { Settings } from './settings.js'

  let {
    s, id, angle, arrows = false, measure = true, squared = false,
  }: {
    s: Settings
    id: string
    angle: boolean
    /** Whether it takes parallel arrows. */
    arrows?: boolean
    /** Whether it has a measure to show (a side has none until a side is given a length). */
    measure?: boolean
    /** A right angle drawn with a square, which takes the place of arcs. */
    squared?: boolean
  } = $props()

  type Keys = Record<string, unknown>
  const get = (what: string) => (s as Keys)[`${id}${what}`]
  const set = (what: string, v: unknown) => ((s as Keys)[`${id}${what}`] = v)

  const mode = $derived(get('Label') as string)
  const text = $derived(String(get('Text') ?? ''))
  const asked = $derived(mode === 'text' && text.trim() === '?')
  type Choice = 'none' | 'measure' | 'ask' | 'text'
  const chosen = $derived<Choice>(asked ? 'ask' : (mode as Choice))
  const CHOICES: [Choice, string, string][] = [
    ['none', 'None', 'No label'],
    ['measure', 'Measure', 'Its measure'],
    ['ask', '?', 'A question mark, for students to find'],
    ['text', 'Text', 'Math you type, like x or 2x + 3'],
  ]
  function pick(c: Choice) {
    if (c === 'ask') return (set('Label', 'text'), set('Text', '?'))
    if (c === 'text' && (asked || !text.trim())) set('Text', 'x')
    set('Label', c)
  }
  const marksKey = $derived(angle ? 'Arcs' : 'Ticks')
</script>

{#snippet arcIcon(n: number)}
  <!-- An angle with that many arcs, as the figure draws them. -->
  <svg viewBox="0 0 26 18" width="26" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
    <path d="M3,16 L25,16 M3,16 L20,2" stroke-width="1.3" />
    {#each Array(n) as _, i}
      {@const r = 8 + i * 3.4}
      <path d="M{3 + r},16 A{r},{r} 0 0 0 {3 + r * 0.772},{16 - r * 0.636}" />
    {/each}
    {#if !n}<line x1="9" y1="5" x2="17" y2="13" stroke-width="1.3" opacity="0.5" />{/if}
  </svg>
{/snippet}

<div class="group">
  <span class="name" id="pop-label">Label</span>
  <div class="segmented" role="radiogroup" aria-labelledby="pop-label">
    {#each CHOICES.filter(([c]) => measure || c !== 'measure' || chosen === 'measure') as [c, title, tip]}
      <button type="button" role="radio" aria-checked={chosen === c} class:on={chosen === c} title={tip} aria-label={c === 'ask' ? 'Question mark' : undefined} onclick={() => pick(c)}>{title}</button>
    {/each}
  </div>
  {#if chosen === 'text'}
    <MathInput id="pop-text" aria-label="Label text" placeholder="x" bind:value={() => text, (v) => set('Text', v)} />
  {:else if chosen === 'measure' && !measure}
    <p class="hint">No side has a length yet, so there's no measure to show. Give a side a length, or pick Text.</p>
  {/if}
</div>

<div class="group">
  <span class="name" id="pop-marks">{angle ? 'Congruence arcs' : 'Congruence ticks'}</span>
  {#if angle}
    <div class="segmented" role="radiogroup" aria-labelledby="pop-marks">
      {#each [0, 1, 2, 3] as n}
        {@const on = get('Arcs') === n}
        <button type="button" role="radio" aria-checked={on} class:on aria-label={n ? `${n} arc${n > 1 ? 's' : ''}` : 'None'} title={n ? `${n} arc${n > 1 ? 's' : ''}` : 'None'} onclick={() => set('Arcs', n)}>
          {@render arcIcon(n)}
        </button>
      {/each}
    </div>
    {#if squared}<p class="hint">It's a right angle, so it's marked with a square. Untick Right-angle squares under Labels to use arcs.</p>{/if}
  {:else}
    <CountPicker id="pop-marks" value={get(marksKey) as number} glyph="|" onpick={(n) => set(marksKey, n)} />
  {/if}
</div>

{#if arrows}
  <div class="group">
    <span class="name" id="pop-arrows">Parallel arrows</span>
    <CountPicker id="pop-arrows" value={get('Arrows') as number} glyph="›" onpick={(n) => set('Arrows', n)} />
  </div>
{/if}
