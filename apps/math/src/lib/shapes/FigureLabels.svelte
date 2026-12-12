<script lang="ts">
  // A figure's labels, drawn inside its SVG. With `onmove`, they can be
  // dragged: onmove(part, [along, across]) gets the label's new offset from
  // its usual spot. `ondrag` hears when a drag starts and ends, so the figure
  // can hold its frame still and not rescale under the pointer. With
  // `onclick`, a press that doesn't move (3px or less) is a click instead of a
  // drag: onclick(part, at) gets the spot on screen just below the label.
  import { SERIF } from '$lib/shared/mathSvg.js'
  import type { PlacedLabel, Vec } from './layout.js'
  import type { Offset } from './parts.js'

  let {
    labels, ink, onmove = null, ondrag, onclick,
  }: {
    labels: PlacedLabel[]; ink: string; onmove?: ((part: string, offset: Offset) => void) | null; ondrag?: (dragging: boolean) => void
    onclick?: (part: string, at: { x: number; y: number }) => void
  } = $props()

  let drag: { id: number; x: number; y: number; l: PlacedLabel; svg: SVGSVGElement; moved: boolean } | null = null
  const pts = (list: Vec[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

  function down(event: PointerEvent & { currentTarget: SVGGElement }, l: PlacedLabel) {
    if (!onmove || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, l, svg: event.currentTarget.ownerSVGElement!, moved: !onclick }
    ondrag?.(true)
  }
  function move(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) <= 3) return
    drag.moved = true
    const k = drag.svg.getScreenCTM()?.a || 1
    const d = [(event.clientX - drag.x) / k, (event.clientY - drag.y) / k]
    const { part, offset, along, across } = drag.l
    onmove!(part, [offset[0] + d[0] * along[0] + d[1] * along[1], offset[1] + d[0] * across[0] + d[1] * across[1]])
  }
  function up(event: PointerEvent & { currentTarget: SVGGElement }) {
    if (!drag || event.pointerId !== drag.id) return
    if (!drag.moved && event.type === 'pointerup' && onclick) {
      const r = event.currentTarget.getBoundingClientRect()
      onclick(drag.l.part, { x: r.left + r.width / 2, y: r.bottom })
    }
    drag = null
    ondrag?.(false)
  }
</script>

{#each labels as l (l.part)}
  <g
    transform="translate({l.x.toFixed(1)} {l.y.toFixed(1)})"
    style={onmove ? 'cursor: move; touch-action: none' : undefined}
    onpointerdown={(e) => down(e, l)}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    role={onmove ? 'button' : undefined}
    aria-label={onmove ? 'Drag to move this label' : undefined}
  >
    {#if onmove}<rect x="-3" y={-l.box.asc - 3} width={l.box.w + 6} height={l.box.asc + l.box.desc + 6} fill="transparent" />{/if}
    <!-- The white halo behind all of a label's text first, then its ink, so one
         piece's halo never cuts into another's ink: a square root's bar over
         its digits, a fraction's bar between its numbers. -->
    {#each l.box.items as it}
      {#if it.kind === 'text'}
        <text
          x={it.x.toFixed(1)} y={it.y.toFixed(1)} font-family={SERIF} font-size={it.size} font-style={it.italic ? 'italic' : undefined}
          fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round" xml:space="preserve" aria-hidden="true"
        >{it.text}</text>
      {/if}
    {/each}
    {#each l.box.items as it}
      {#if it.kind === 'text'}
        <text
          x={it.x.toFixed(1)} y={it.y.toFixed(1)} font-family={SERIF} font-size={it.size} font-style={it.italic ? 'italic' : undefined}
          fill={ink} xml:space="preserve"
        >{it.text}</text>
      {:else if it.kind === 'line'}
        <line x1={it.x1} y1={it.y1} x2={it.x2} y2={it.y2} stroke={ink} stroke-width={it.width} />
      {:else}
        <polyline points={pts(it.points)} fill="none" stroke={ink} stroke-width={it.width} stroke-linejoin="round" stroke-linecap="round" />
      {/if}
    {/each}
  </g>
{/each}
