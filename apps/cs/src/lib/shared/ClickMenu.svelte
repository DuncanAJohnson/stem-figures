<script lang="ts">
  // The small panel that opens beside a clicked part of a figure when there's
  // more than one thing to do with it (blank it, shade it, rename it). A part
  // with only one thing to do needs no menu: do it on the click. It closes on
  // Escape, a press outside it, or the page scrolling, and gives focus back.
  // Fill it with `.menu-item` buttons (give them aria-pressed for on and off)
  // and `.field` inputs.
  import { onMount, type Snippet } from 'svelte'

  let { box, label, onclose, children }: { box: DOMRect; label: string; onclose: () => void; children: Snippet } = $props()

  let panel = $state<HTMLElement>()
  let left = $state(-9999)
  let top = $state(-9999)
  const GAP = 8

  $effect(() => {
    if (!panel) return
    const [w, h] = [panel.offsetWidth, panel.offsetHeight]
    const below = box.bottom + GAP + h <= innerHeight - GAP || box.top - GAP - h < GAP
    left = Math.max(GAP, Math.min(box.left + box.width / 2 - w / 2, innerWidth - GAP - w))
    top = Math.max(GAP, Math.min(below ? box.bottom + GAP : box.top - GAP - h, innerHeight - GAP - h))
  })
  onMount(() => {
    const before = document.activeElement as HTMLElement | SVGElement | null
    panel?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true })
    return () => before?.isConnected && before.focus({ preventScroll: true })
  })
</script>

<svelte:window
  onkeydown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onclose() } }}
  onpointerdowncapture={(e) => !panel?.contains(e.target as Node) && onclose()}
  onscrollcapture={(e) => !panel?.contains(e.target as Node) && onclose()}
  onresize={onclose}
/>

<div bind:this={panel} class="menu no-print" role="dialog" aria-label={label} tabindex="-1" style:left="{left}px" style:top="{top}px">
  <span class="head">{label}</span>
  {@render children()}
</div>

<style>
  .menu {
    position: fixed; z-index: 60; display: flex; flex-direction: column; gap: 0.25rem; min-width: 10.5rem; max-width: 17rem; padding: 0.55rem;
    border: 1px solid var(--border); border-radius: 12px; background: #fff; box-shadow: 0 12px 32px -8px rgb(17 24 39 / 25%); outline: none;
  }
  .head { padding: 0.1rem 0.4rem 0.25rem; color: var(--muted); font-size: 0.78rem; font-weight: 700; }
  .menu :global(.field) { margin: 0 0.4rem 0.35rem; }
  .menu :global(.menu-item) {
    display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.45rem 0.6rem; border: 0; border-radius: 8px;
    background: none; color: var(--ink); font-size: 0.9rem; font-weight: 600; text-align: left;
  }
  .menu :global(.menu-item:hover), .menu :global(.menu-item:focus-visible) { background: var(--blue-soft); color: var(--blue-dark); outline: none; }
  .menu :global(.menu-item[aria-pressed='true']) { background: var(--blue-soft); color: var(--blue-dark); }
  .menu :global(.menu-item[aria-pressed='true'])::after { content: '✓'; }
</style>
