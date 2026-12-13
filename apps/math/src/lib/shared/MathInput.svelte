<script lang="ts" module>
  // The field places its cursor on a click but has no mouse selection of its
  // own, so a teacher couldn't highlight a value and type over it. Here a
  // double or triple click selects all of it (Ctrl+A), and a drag selects from
  // where the press started to where the pointer is, replayed as Shift+arrow
  // keys along the same run of math (the field's keyboard selection). One set
  // of listeners on the page serves every field.
  type Slot = { strand: string; index: number }
  let press: { field: HTMLElement; strand: string; head: number; x: number; y: number; id: number } | null = null

  const key = (field: HTMLElement, k: string, extra: KeyboardEventInit = {}) =>
    field.querySelector('textarea')?.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra }))

  /** The cursor slot nearest the pointer, scored as the field itself scores them; only those in `strand`, if given. */
  function nearest(field: HTMLElement, x: number, y: number, strand?: string): Slot | null {
    let best: Slot | null = null
    let bestScore = Infinity
    for (const el of field.querySelectorAll<HTMLElement>('[data-caret-cursor]')) {
      const loc = JSON.parse(el.dataset.caretCursor!) as { strandId: unknown; tokenIndex: number }
      const id = JSON.stringify(loc.strandId)
      if (strand !== undefined && id !== strand) continue
      const r = el.getBoundingClientRect()
      const [dx, dy] = [x - (r.left + r.width / 2), y - (r.top + r.height / 2)]
      const score = dx * dx + dy * dy * 4
      if (score < bestScore) [bestScore, best] = [score, { strand: id, index: loc.tokenIndex }]
    }
    return best
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', (event) => {
      press = null
      if (event.button !== 0 || event.shiftKey) return
      const field = (event.target as Element | null)?.closest?.<HTMLElement>('.caret-field')
      const at = field && nearest(field, event.clientX, event.clientY)
      if (field && at) press = { field, strand: at.strand, head: at.index, x: event.clientX, y: event.clientY, id: event.pointerId }
    })
    document.addEventListener('pointermove', (event) => {
      if (!press || event.pointerId !== press.id || !(event.buttons & 1)) return
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < 3) return
      const to = nearest(press.field, event.clientX, event.clientY, press.strand)
      if (!to) return
      for (; press.head < to.index; press.head++) key(press.field, 'ArrowRight', { shiftKey: true })
      for (; press.head > to.index; press.head--) key(press.field, 'ArrowLeft', { shiftKey: true })
    })
    const up = (event: PointerEvent) => { if (press?.id === event.pointerId) press = null }
    document.addEventListener('pointerup', up)
    document.addEventListener('pointercancel', up)
    document.addEventListener('click', (event) => {
      if (event.detail < 2) return
      const field = (event.target as Element | null)?.closest?.<HTMLElement>('.caret-field')
      // An empty field (only its placeholder) has nothing to select.
      if (field && !field.querySelector('.caret-placeholder')) key(field, 'a', { ctrlKey: true })
    })
  }
</script>

<script lang="ts">
  // A math field, set up the way every generator uses it: typing rules like
  // <= → ≤ and pi → π, "/" for fractions, and the value kept as readable text
  // for the page address. `kind` is "number" (a range value like 3π/2) or
  // "inequality" (like −2 < x ≤ 5, with "or" and "and" set as words).
  // `theta` (a polar graph's rows) also turns "theta" into θ. `disabled` greys
  // the field and stops typing in it, still showing its value or placeholder,
  // with `title` as its tooltip; it then also grows to fill a flex row.
  import { MathField } from '@caret-js/svelte'
  import { classifyFor, commands, fromText, schema, thetaTypingRules, toText, typingRules, type MathKind } from './math.js'

  // The rest (id, aria-label, placeholder…) go to the field's text box.
  let {
    value = $bindable(''), kind = 'number', theta = false, disabled = false, title, ...rest
  }: { value?: string; kind?: MathKind; theta?: boolean; disabled?: boolean; title?: string; [attribute: string]: unknown } = $props()
</script>

{#snippet field()}
  <MathField
    {schema}
    bind:value
    fromText={(text: string) => fromText(text, theta)}
    toText={(doc) => toText(doc, kind, theta)}
    typingRules={theta ? thetaTypingRules : typingRules}
    {commands}
    classify={classifyFor(kind)}
    {...rest}
  />
{/snippet}

<!-- A disabled fieldset disables the field's hidden text box, so it can't be focused or typed in. -->
{#if disabled}<fieldset class="math-locked" disabled {title} aria-label={title}>{@render field()}</fieldset>{:else}{@render field()}{/if}

<style>
  :global(.caret-field) {
    --caret-border: var(--border);
    --caret-focus: var(--blue);
    --caret-invalid: var(--red);
    --caret-color: var(--ink);
    --caret-font-size: 1.1rem;
    --caret-placeholder-font: system-ui, sans-serif;
  }
  /* A disabled field: greyed, its value or placeholder still easy to read. */
  fieldset.math-locked { display: contents; }
  fieldset.math-locked > :global(.caret-field) {
    flex: 1; min-width: 0; cursor: not-allowed;
    --caret-background: #eef0f3;
    --caret-border: #d9dbe1;
    --caret-placeholder: #4b5563;
    --caret-color: #4b5563;
  }
  /* Room after a comma, as in (1, 2), and a minus that starts a number (−3) set tight. */
  :global(.caret-math .caret-comma) { margin-right: 0.3em; }
  :global(.caret-math .caret-unary) { margin: 0 0.04em 0 0; }
  /* Function names like sin and log: upright, with a little room before what they act on. */
  :global(.caret-math .caret-fn) { font-style: normal; }
  :global(.caret-math .caret-fn-end) { margin-right: 0.15em; }
  /* A subscript on its own, like log₂'s 2 (Caret places a subsup box as if it were an exponent), and a grey slot while it's empty. */
  :global(.caret-math .subsup.subsup:not(:has(.superscript))) { vertical-align: -0.75em; }
  /* A function's power or base hugs its name (log₂, sin²), and the room goes after it instead. */
  :global(.caret-math .caret-fn-end:has(+ .cursor + .subsup)) { margin-right: 0; }
  :global(.caret-math .caret-fn-end + .cursor + .subsup) { margin-right: 0.25em; }
  :global(.caret-math .subscript.subscript:not(:has(:not(.cursor.placeholder)))::after) {
    display: inline-block; content: ''; width: 0.6em; height: 0.7em; background: var(--caret-slot, #e5e7eb); vertical-align: -0.1em;
  }
</style>
