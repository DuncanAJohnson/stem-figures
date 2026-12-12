<script lang="ts" module>
  // A double or triple click in a math field selects all of it, as in a text
  // box, so typing then replaces it (the field itself only places the cursor
  // on a click). Ctrl+A or ⌘A already selects all. One listener for every field.
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (event) => {
      if (event.detail < 2) return
      const box = (event.target as Element | null)?.closest?.('.caret-field')
      box?.querySelector('textarea')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true, cancelable: true }))
    })
  }
</script>

<script lang="ts">
  // A math field, set up the way every generator uses it: typing rules like
  // <= → ≤ and pi → π, "/" for fractions, and the value kept as readable text
  // for the page address. `kind` is "number" (a range value like 3π/2) or
  // "inequality" (like −2 < x ≤ 5, with "or" and "and" set as words).
  // `theta` (a polar graph's rows) also turns "theta" into θ.
  import { MathField } from '@caret-js/svelte'
  import { classifyFor, commands, fromText, schema, thetaTypingRules, toText, typingRules, type MathKind } from './math.js'

  // The rest (id, aria-label, placeholder…) go to the field's text box.
  let {
    value = $bindable(''), kind = 'number', theta = false, ...rest
  }: { value?: string; kind?: MathKind; theta?: boolean; [attribute: string]: unknown } = $props()
</script>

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

<style>
  :global(.caret-field) {
    --caret-border: var(--border);
    --caret-focus: var(--blue);
    --caret-invalid: var(--red);
    --caret-color: var(--ink);
    --caret-font-size: 1.1rem;
    --caret-placeholder-font: system-ui, sans-serif;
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
