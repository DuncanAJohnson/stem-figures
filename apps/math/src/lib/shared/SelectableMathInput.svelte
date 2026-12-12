<script lang="ts">
  // A MathInput whose text can be highlighted with the mouse, so a teacher can
  // select a value and type over it: a double-click selects all of it, and a
  // drag selects from where the press started to where the pointer is. The
  // math field places its cursor on a press but has no mouse selection of its
  // own, so a drag is replayed as Shift+arrow keys along the same run of math
  // (the field's keyboard selection), and a double-click as Ctrl+A.
  import MathInput from './MathInput.svelte'

  let { value = $bindable(''), ...rest }: { value?: string; [attribute: string]: unknown } = $props()

  type Slot = { strand: string; index: number }
  let wrap = $state<HTMLElement>()
  let press: { strand: string; anchor: number; head: number; x: number; y: number; id: number } | null = null

  const field = () => wrap?.querySelector<HTMLElement>('.caret-field') ?? null
  const textarea = () => wrap?.querySelector<HTMLTextAreaElement>('textarea') ?? null

  /** The cursor slots nearest the pointer, scored as the field itself scores them; only those in `strand`, if given. */
  function nearest(x: number, y: number, strand?: string): Slot | null {
    let best: Slot | null = null
    let bestScore = Infinity
    for (const el of field()?.querySelectorAll<HTMLElement>('[data-caret-cursor]') ?? []) {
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

  function key(k: string, extra: KeyboardEventInit = {}) {
    textarea()?.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra }))
  }

  function onpointerdown(event: PointerEvent) {
    if (event.button !== 0 || event.shiftKey) return
    const at = nearest(event.clientX, event.clientY)
    press = at && { strand: at.strand, anchor: at.index, head: at.index, x: event.clientX, y: event.clientY, id: event.pointerId }
  }
  function onpointermove(event: PointerEvent) {
    if (!press || event.pointerId !== press.id || !(event.buttons & 1)) return
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < 3) return
    const to = nearest(event.clientX, event.clientY, press.strand)
    if (!to) return
    for (; press.head < to.index; press.head++) key('ArrowRight', { shiftKey: true })
    for (; press.head > to.index; press.head--) key('ArrowLeft', { shiftKey: true })
  }
  const onpointerup = (event: PointerEvent) => press?.id === event.pointerId && (press = null)

  function ondblclick() {
    press = null
    key('a', { ctrlKey: true })
  }
</script>

<svelte:window {onpointermove} {onpointerup} onpointercancel={onpointerup} />

<span class="selectable" bind:this={wrap} {onpointerdown} {ondblclick} role="presentation">
  <MathInput bind:value {...rest} />
</span>

<style>
  .selectable { display: contents; }
</style>
