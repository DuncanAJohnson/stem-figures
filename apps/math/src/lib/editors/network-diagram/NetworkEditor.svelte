<script lang="ts">
  // The Network Diagram Editor: one board, no modes. Click the board to add a
  // vertex (named A, B, C… in turn), drag a vertex to move it, and click one
  // vertex then another to join them with an edge, whose card opens for its
  // weight, direction and look. Clicking a vertex or an edge opens its card;
  // clicking the empty board closes it. Examples to start from are offered
  // while the board is empty, and under Examples at any time.
  // The network is kept in this browser (nothing goes in the address), with
  // undo and redo, and exports cropped to just the network and its labels.
  import { Copy, FileDown, ImageDown, LayoutTemplate, Redo2, Undo2 } from '@lucide/svelte'
  import { onMount } from 'svelte'
  import { copyPng, downloadPng, downloadSvg } from '$shared/exporting'
  import { cleanLabelSize, LABEL_SIZES, type LabelSize } from '$shared/labelSize'
  import Popover from '$lib/labeling/Popover.svelte'
  import MathInput from '$lib/shared/MathInput.svelte'
  import { SITE_NAME } from '$lib/site/config'
  import NetworkDrawing from './NetworkDrawing.svelte'
  import { drawNetwork } from './figure'
  import {
    addVertex, BOARD, connect, deleteEdge, deleteVertex, describe, emptyNetwork, EXAMPLES, exampleNetwork, moveVertex, nameOf,
    renameVertex, setEdge, tidyNetwork, type Direction, type Edge, type Network,
  } from './network'

  let { name }: { name: string } = $props()

  const STORAGE_KEY = 'math-network-diagram'
  const HISTORY_LIMIT = 100
  const LABEL_ORDER: LabelSize[] = ['large', 'medium', 'small']
  const GLYPH: Record<LabelSize, number> = { large: 19, medium: 15, small: 11 }
  /** Screen room kept round the board: the bars float over the top. */
  const ROOM = { top: 76, side: 16, bottom: 16 }
  /** How far a press moves, in screen pixels, before it's a drag rather than a click. */
  const DRAG = 4

  let net = $state.raw<Network>(emptyNetwork())
  let labelSize = $state<LabelSize>('medium')
  let past = $state.raw<Network[]>([])
  let future = $state.raw<Network[]>([])
  let lastMerge: string | null = null
  let message = $state('')
  let svg = $state<SVGSVGElement>()
  let exportSvg = $state<SVGSVGElement>()
  let stageW = $state(0)
  let stageH = $state(0)
  let loaded = false

  /** The picked vertex or edge, and whether its card is open. */
  let picked = $state.raw<{ kind: 'vertex' | 'edge'; id: string } | null>(null)
  let cardOpen = $state(false)
  let hover = $state<string | null>(null)
  let examplesOpen = $state(false)
  let examplesButton = $state<HTMLButtonElement>()
  /** A press on the board under way: what it's on, where it began, and the network before it. */
  let press = $state.raw<{
    pointerId: number; kind: 'board' | 'vertex' | 'edge'; id: string; start: [number, number]; grab: [number, number]; before: Network; moved: boolean
  } | null>(null)

  const drawn = $derived(drawNetwork(net, labelSize))
  const empty = $derived(!net.vertices.length)
  const pickedVertex = $derived(picked?.kind === 'vertex' ? net.vertices.find((v) => v.id === picked!.id) : undefined)
  const pickedEdge = $derived(picked?.kind === 'edge' ? net.edges.find((e) => e.id === picked!.id) : undefined)

  /** The board fitted into the window below the bars: the view box, and screen pixels per figure unit. */
  const view = $derived.by(() => {
    const W = stageW || BOARD.w
    const H = stageH || BOARD.h + ROOM.top
    const room = { w: Math.max(100, W - 2 * ROOM.side), h: Math.max(100, H - ROOM.top - ROOM.bottom) }
    const scale = Math.min(room.w / BOARD.w, room.h / BOARD.h)
    const left = ROOM.side + (room.w - BOARD.w * scale) / 2
    const top = ROOM.top + (room.h - BOARD.h * scale) / 2
    return { x: -left / scale, y: -top / scale, w: W / scale, h: H / scale, scale }
  })
  /** Figure units per screen pixel, so the editor's own marks keep their size on screen. */
  const sc = $derived(1 / view.scale)

  onMount(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
      net = tidyNetwork(saved?.network)
      labelSize = cleanLabelSize(saved?.labelSize)
    } catch {
      /* nothing saved, or storage blocked */
    }
    loaded = true
  })

  $effect(() => {
    const data = JSON.stringify({ network: net, labelSize })
    if (!loaded) return
    try {
      localStorage.setItem(STORAGE_KEY, data)
    } catch {
      /* storage blocked or full: the network lasts until the page closes */
    }
  })

  // ----- History

  /** Make a change. Changes sharing a `merge` key in a row (typing a weight, say) undo as one. */
  function commit(next: Network, merge: string | null = null) {
    if (next === net) return
    if (!merge || merge !== lastMerge) {
      past = [...past, net].slice(-HISTORY_LIMIT)
      future = []
    }
    lastMerge = merge
    net = next
  }
  function undo() {
    if (!past.length) return
    future = [net, ...future]
    net = past.at(-1)!
    past = past.slice(0, -1)
    lastMerge = null
    tidyUp()
  }
  function redo() {
    if (!future.length) return
    past = [...past, net]
    net = future[0]
    future = future.slice(1)
    lastMerge = null
    tidyUp()
  }
  /** Let go of anything that no longer exists. */
  function tidyUp() {
    if (picked && !(picked.kind === 'vertex' ? net.vertices : net.edges).some((x) => x.id === picked!.id)) pick(null)
  }

  function pick(next: { kind: 'vertex' | 'edge'; id: string } | null) {
    picked = next
    cardOpen = !!next
  }

  function startFrom(id: string) {
    const had = !empty
    commit(exampleNetwork(id))
    pick(null)
    examplesOpen = false
    message = had ? 'Undo brings back your network.' : ''
  }

  function clearAll() {
    commit(emptyNetwork())
    pick(null)
    message = 'Undo brings your network back.'
  }

  // ----- Pointers

  /** A point on the screen as a point on the board. */
  function boardPoint(event: { clientX: number; clientY: number }): [number, number] {
    const r = svg!.getBoundingClientRect()
    return [view.x + (event.clientX - r.left) / view.scale, view.y + (event.clientY - r.top) / view.scale]
  }
  /** A point on the board as a point on the screen. */
  function screenPoint([x, y]: [number, number]) {
    const r = svg?.getBoundingClientRect() ?? { left: 0, top: 0 }
    return { x: r.left + (x - view.x) * view.scale, y: r.top + (y - view.y) * view.scale }
  }

  function down(event: PointerEvent) {
    if (event.button !== 0 || press) return
    const target = event.target as Element
    const vertex = target.closest('[data-vertex]')?.getAttribute('data-vertex')
    const edge = target.closest('[data-edge]')?.getAttribute('data-edge')
    const at = boardPoint(event)
    const v = vertex ? net.vertices.find((x) => x.id === vertex) : undefined
    svg!.setPointerCapture(event.pointerId)
    message = ''
    press = {
      pointerId: event.pointerId,
      kind: v ? 'vertex' : edge ? 'edge' : 'board',
      id: v?.id ?? edge ?? '',
      start: [event.clientX, event.clientY],
      grab: v ? [v.x - at[0], v.y - at[1]] : [0, 0],
      before: net,
      moved: false,
    }
  }

  function move(event: PointerEvent) {
    if (!press || event.pointerId !== press.pointerId) return
    if (!press.moved && Math.hypot(event.clientX - press.start[0], event.clientY - press.start[1]) < DRAG) return
    if (!press.moved) press = { ...press, moved: true }
    if (press.kind === 'vertex') {
      const [x, y] = boardPoint(event)
      net = moveVertex(net, press.id, x + press.grab[0], y + press.grab[1])
    }
  }

  function up(event: PointerEvent) {
    if (!press || event.pointerId !== press.pointerId) return
    const p = press
    press = null
    if (p.kind === 'vertex' && p.moved) {
      // The drag undoes as one change.
      if (net !== p.before) {
        past = [...past, p.before].slice(-HISTORY_LIMIT)
        future = []
        lastMerge = null
      }
      return
    }
    if (p.moved) return
    if (p.kind === 'vertex') clickVertex(p.id)
    else if (p.kind === 'edge') pick({ kind: 'edge', id: p.id })
    else if (picked) pick(null)
    else {
      const [x, y] = boardPoint(event)
      commit(addVertex(net, x, y).network)
    }
  }

  function cancel() {
    if (press?.kind === 'vertex' && press.moved) net = press.before
    press = null
  }

  /** A vertex clicked: joined to the picked vertex if there is one, else picked. */
  function clickVertex(id: string) {
    if (picked?.kind === 'vertex' && picked.id !== id && net.vertices.some((v) => v.id === picked!.id)) {
      const joined = connect(net, picked.id, id)
      if (joined) {
        commit(joined.network)
        pick({ kind: 'edge', id: joined.id })
        return
      }
    }
    pick({ kind: 'vertex', id })
  }

  function keydown(event: KeyboardEvent) {
    const target = event.target as Element | null
    if (target?.closest?.('input, textarea, select, .caret-field, [contenteditable]')) return
    const key = event.key.toLowerCase()
    if ((event.metaKey || event.ctrlKey) && !event.altKey && (key === 'z' || key === 'y')) {
      event.preventDefault()
      if (key === 'y' || event.shiftKey) redo()
      else undo()
    } else if (event.key === 'Escape') pick(null)
    else if ((event.key === 'Delete' || event.key === 'Backspace') && picked) {
      event.preventDefault()
      removePicked()
    }
  }

  function removePicked() {
    if (!picked) return
    commit(picked.kind === 'vertex' ? deleteVertex(net, picked.id) : deleteEdge(net, picked.id))
    pick(null)
  }

  /** Enter or Space on a vertex or edge picks it, as a click would. */
  function activate(event: KeyboardEvent, kind: 'vertex' | 'edge', id: string) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    if (kind === 'vertex') clickVertex(id)
    else pick({ kind, id })
  }

  // ----- The cards

  const vertexAt = (id: string): [number, number] => {
    const v = net.vertices.find((x) => x.id === id)!
    return [v.x, v.y]
  }
  /** The box on screen a card must not cover: round the vertex, or round the edge's middle. */
  const cardAround = $derived.by(() => {
    void stageW, stageH
    const spot: [number, number] | null = pickedVertex
      ? [pickedVertex.x, pickedVertex.y]
      : pickedEdge
        ? (() => {
            const [a, b] = [vertexAt(pickedEdge.a), vertexAt(pickedEdge.b)]
            return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as [number, number]
          })()
        : null
    if (!spot) return null
    const s = screenPoint(spot)
    return { x: s.x - 18, y: s.y - 18, w: 36, h: 36 }
  })

  const setPicked = (patch: Partial<Pick<Edge, 'weight' | 'direction' | 'highlight' | 'dashed'>>, merge: string | null = null) =>
    pickedEdge && commit(setEdge(net, pickedEdge.id, patch), merge)

  /** What the board says to do next, when there's nothing else to say. */
  const hint = $derived(
    press ? ''
    : pickedVertex ? `Click another vertex to join it to ${nameOf(net, pickedVertex.id)}, or drag to move it.`
    : net.vertices.length === 1 ? 'Click the board to add more vertices.'
    : net.vertices.length > 1 && !net.edges.length ? 'Click a vertex, then another, to join them with an edge.'
    : '',
  )

  // ----- Getting the network out, cropped to just the network and its labels

  function picture() {
    const crop = drawn.crop
    if (!exportSvg || !crop) return null
    const copy = exportSvg.cloneNode(true) as SVGSVGElement
    copy.setAttribute('viewBox', `${crop.x} ${crop.y} ${crop.w} ${crop.h}`)
    copy.setAttribute('width', String(crop.w))
    copy.setAttribute('height', String(crop.h))
    copy.removeAttribute('class')
    copy.setAttribute('role', 'img')
    copy.setAttribute('aria-label', describe(net))
    return copy
  }
  async function copyImage() {
    const p = picture()
    if (!p) return
    try {
      await copyPng(p)
      message = 'Image copied. Paste it into your document.'
    } catch {
      message = 'Your browser blocked copying. Try downloading a PNG instead.'
    }
  }
  function download(kind: 'png' | 'svg') {
    const p = picture()
    if (!p) return
    if (kind === 'png') downloadPng(p, 'network-diagram.png')
    else downloadSvg(p, 'network-diagram.svg')
    message = `Downloaded as ${kind.toUpperCase()}.`
  }

  const DIRECTION_CHOICES = (e: Edge): [Direction, string][] => {
    const [a, b] = [nameOf(net, e.a), nameOf(net, e.b)]
    return [['both', 'Both ways'], ['forward', `${a} → ${b}`], ['back', `${b} → ${a}`]]
  }
</script>

<svelte:window onkeydown={keydown} />

{#snippet exampleButtons()}
  <div class="tray">
    {#each EXAMPLES as ex (ex.id)}
      {@const d = drawNetwork(ex.network, 'medium')}
      <button type="button" class="start" onclick={() => startFrom(ex.id)}>
        <svg viewBox="{d.crop!.x} {d.crop!.y} {d.crop!.w} {d.crop!.h}" aria-hidden="true"><NetworkDrawing drawn={d} /></svg>
        <span class="start-name">{ex.name}</span>
        <span class="start-note">{ex.note}</span>
      </button>
    {/each}
  </div>
{/snippet}

<div class="editor">
  <h1 class="visually-hidden">{name}</h1>
  <div class="stage" bind:clientWidth={stageW} bind:clientHeight={stageH}>
    <!-- The way home and history at the top left, and label size and getting it out at the top right, floating over the board. -->
    <div class="top-left no-print">
      <a class="dock home" href="/" data-tip="All {SITE_NAME}"><img src="/favicon.svg" alt="" width="22" height="22" /><span>{SITE_NAME}</span></a>
      <div class="dock actions" role="toolbar" aria-label="Network actions">
        <button class="icon-btn" aria-label="Undo" data-tip="Undo" disabled={!past.length} onclick={undo}><Undo2 size={19} /></button>
        <button class="icon-btn" aria-label="Redo" data-tip="Redo" disabled={!future.length} onclick={redo}><Redo2 size={19} /></button>
        <span class="divider"></span>
        <button
          bind:this={examplesButton} type="button" class="text-btn" class:on={examplesOpen} aria-expanded={examplesOpen}
          data-tip="Start from an example" onclick={() => (examplesOpen = !examplesOpen)}
        ><LayoutTemplate size={17} /><span>Examples</span></button>
        <button type="button" class="clear" data-tip="Clear the board (Undo brings it back)" disabled={empty} onclick={clearAll}>Clear</button>
      </div>
    </div>
    <div class="dock exports no-print" role="toolbar" aria-label="Label size and export">
      <div class="label-size" role="radiogroup" aria-label="Label size">
        {#each LABEL_ORDER as v (v)}
          <button
            type="button" role="radio" class="size" class:on={labelSize === v} aria-checked={labelSize === v} aria-label="{LABEL_SIZES[v]} labels"
            data-tip="{LABEL_SIZES[v]} labels" onclick={() => (labelSize = v)}
          ><span style="font-size: {GLYPH[v]}px" aria-hidden="true">A</span></button>
        {/each}
      </div>
      <span class="divider"></span>
      <button class="icon-btn" aria-label="Copy image" data-tip="Copy image" disabled={empty} onclick={copyImage}><Copy size={19} /></button>
      <button class="icon-btn" aria-label="Download PNG" data-tip="Download PNG" disabled={empty} onclick={() => download('png')}><ImageDown size={19} /></button>
      <button class="icon-btn" aria-label="Download SVG" data-tip="Download SVG" disabled={empty} onclick={() => download('svg')}><FileDown size={19} /></button>
    </div>
    {#if message || hint}<p class="message no-print" aria-live="polite">{message || hint}</p>{/if}

    <!-- The figure as it prints, unseen, for copying and downloading. -->
    <svg bind:this={exportSvg} class="export-source" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <NetworkDrawing {drawn} />
    </svg>

    <svg
      bind:this={svg}
      class="page"
      class:dragging={press?.kind === 'vertex' && press.moved}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="{view.x} {view.y} {view.w} {view.h}"
      role="application"
      aria-label="Drawing board. Click to add a vertex. {describe(net)}."
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={cancel}
    >
      <rect class="sheet" x="0" y="0" width={BOARD.w} height={BOARD.h} rx={10 * sc} stroke-width={1 * sc} />

      <!-- The picked edge, lit under the drawing. -->
      {#if pickedEdge}
        {@const e = drawn.edges.find((x) => x.id === pickedEdge.id)}
        {#if e}<line class="lit" x1={e.from[0]} y1={e.from[1]} x2={e.to[0]} y2={e.to[1]} stroke-width={e.width + 9 * sc} />{/if}
      {/if}
      <!-- Where an edge would go, from the picked vertex to the one under the pointer. -->
      {#if pickedVertex && hover && hover !== pickedVertex.id && !press}
        {@const [x, y] = vertexAt(hover)}
        <line class="ghost" x1={pickedVertex.x} y1={pickedVertex.y} x2={x} y2={y} stroke-width={2 * sc} stroke-dasharray="{6 * sc} {5 * sc}" />
      {/if}

      <NetworkDrawing {drawn} />

      {#if pickedVertex}<circle class="ring" cx={pickedVertex.x} cy={pickedVertex.y} r={12 * sc} stroke-width={2.5 * sc} />{/if}

      <!-- What can be clicked: edges and their weights, then vertices and their names. -->
      {#each drawn.edges as e (e.id)}
        <line
          class="hit" data-edge={e.id} x1={e.from[0]} y1={e.from[1]} x2={e.to[0]} y2={e.to[1]} stroke-width={18 * sc}
          role="button" tabindex="0" aria-label="Edge {nameOf(net, net.edges.find((x) => x.id === e.id)?.a ?? '')}–{nameOf(net, net.edges.find((x) => x.id === e.id)?.b ?? '')}"
          onkeydown={(ev) => activate(ev, 'edge', e.id)}
        />
      {/each}
      {#each drawn.labels as l (l.key)}
        <rect
          class="hit" data-edge={l.of.kind === 'edge' ? l.of.id : undefined} data-vertex={l.of.kind === 'vertex' ? l.of.id : undefined}
          x={l.rect.x0} y={l.rect.y0} width={l.rect.x1 - l.rect.x0} height={l.rect.y1 - l.rect.y0} role="presentation"
          onpointerenter={() => l.of.kind === 'vertex' && (hover = l.of.id)} onpointerleave={() => hover === l.of.id && (hover = null)}
        />
      {/each}
      {#each net.vertices as v (v.id)}
        <circle
          class="hit vertex" data-vertex={v.id} cx={v.x} cy={v.y} r={Math.max(14 * sc, 9)}
          role="button" tabindex="0" aria-label="Vertex {v.name || 'with no name'}"
          onpointerenter={() => (hover = v.id)} onpointerleave={() => hover === v.id && (hover = null)}
          onkeydown={(ev) => activate(ev, 'vertex', v.id)}
        />
      {/each}
    </svg>

    {#if empty}
      <section class="start-menu no-print" aria-labelledby="start-with">
        <h2 id="start-with">Start a network</h2>
        <p class="note">Click anywhere on the board to add a vertex, or open an example and change it.</p>
        {@render exampleButtons()}
      </section>
    {/if}
  </div>
</div>

{#if examplesOpen && examplesButton}
  {@const r = examplesButton.getBoundingClientRect()}
  <Popover at={{ x: r.left + r.width / 2, y: r.bottom }} owner={examplesButton} onclose={() => (examplesOpen = false)} label="Examples">
    <div class="pop-head"><span>Start from an example</span></div>
    {#if !empty}<p class="hint">It replaces what’s on the board. Undo brings it back.</p>{/if}
    <div class="examples-pop">{@render exampleButtons()}</div>
  </Popover>
{/if}

{#if cardOpen && cardAround && pickedVertex}
  {@const v = pickedVertex}
  <Popover at={{ x: cardAround.x, y: cardAround.y }} around={cardAround} side="right" onclose={() => (cardOpen = false)} label="Vertex {v.name}">
    <div class="pop-head"><span>Vertex</span></div>
    <label class="group">
      <span class="name">Name</span>
      <input type="text" maxlength="12" placeholder="none" value={v.name} oninput={(e) => commit(renameVertex(net, v.id, e.currentTarget.value), `name:${v.id}`)} />
    </label>
    <p class="hint">Click another vertex to join them with an edge.</p>
    <button type="button" class="btn-ghost delete" onclick={removePicked}>Delete vertex</button>
  </Popover>
{:else if cardOpen && cardAround && pickedEdge}
  {@const e = pickedEdge}
  <Popover at={{ x: cardAround.x, y: cardAround.y }} around={cardAround} side="right" onclose={() => (cardOpen = false)} label="Edge {nameOf(net, e.a)}–{nameOf(net, e.b)}">
    <div class="pop-head"><span>Edge {nameOf(net, e.a)}–{nameOf(net, e.b)}</span></div>
    <div class="group">
      <span class="name" id="edge-weight">Weight</span>
      <MathInput id="edge-weight-field" aria-labelledby="edge-weight" placeholder="none" bind:value={() => e.weight, (w) => setPicked({ weight: w }, `weight:${e.id}`)} />
    </div>
    <div class="group">
      <span class="name" id="edge-direction">Direction</span>
      <div class="segmented" role="radiogroup" aria-labelledby="edge-direction">
        {#each DIRECTION_CHOICES(e) as [d, label] (d)}
          <button type="button" role="radio" aria-checked={e.direction === d} class:on={e.direction === d} onclick={() => setPicked({ direction: d })}>{label}</button>
        {/each}
      </div>
    </div>
    <div class="group">
      <span class="name" id="edge-line">Line</span>
      <div class="segmented" role="radiogroup" aria-labelledby="edge-line">
        <button type="button" role="radio" aria-checked={!e.dashed} class:on={!e.dashed} onclick={() => setPicked({ dashed: false })}>Solid</button>
        <button type="button" role="radio" aria-checked={e.dashed} class:on={e.dashed} onclick={() => setPicked({ dashed: true })}>Dashed</button>
      </div>
    </div>
    <div class="group">
      <span class="name" id="edge-highlight">Highlight</span>
      <div class="segmented" role="radiogroup" aria-labelledby="edge-highlight">
        <button type="button" role="radio" aria-checked={!e.highlight} class:on={!e.highlight} onclick={() => setPicked({ highlight: false })}>Off</button>
        <button type="button" role="radio" aria-checked={e.highlight} class:on={e.highlight} onclick={() => setPicked({ highlight: true })}>On</button>
      </div>
      <p class="hint">A highlighted edge is drawn thick, to show a spanning tree or a route.</p>
    </div>
    <button type="button" class="btn-ghost delete" onclick={removePicked}>Delete edge</button>
  </Popover>
{/if}

<style>
  /* The whole window, with no card: the board is the page. */
  .editor { position: relative; height: 100dvh; background: #f3f5f8; }

  /* Bars floating over the board. */
  .dock {
    position: absolute; z-index: 2; display: flex; align-items: center; gap: 2px; padding: 4px;
    border: 1px solid var(--border); border-radius: 14px; background: #fff; box-shadow: 0 6px 20px -8px rgb(17 24 39 / 30%);
  }
  .top-left { position: absolute; z-index: 2; top: 0.75rem; left: 0.75rem; display: flex; gap: 0.5rem; }
  .top-left .dock { position: static; }
  .home { gap: 0.5rem; height: 2.85rem; padding: 0 0.85rem 0 0.6rem; color: var(--ink); font-weight: 800; font-size: 1rem; text-decoration: none; white-space: nowrap; }
  .home:hover { background: var(--blue-soft); }
  .exports { top: 0.75rem; right: 0.75rem; }
  .divider { width: 1px; height: 1.6rem; background: var(--border); margin: 0 0.3rem; flex: none; }
  .clear, .text-btn { padding: 0.4rem 0.7rem; border: 0; border-radius: 10px; background: none; color: var(--ink); font-size: 0.88rem; font-weight: 600; }
  .text-btn { display: inline-flex; align-items: center; gap: 0.35rem; }
  .text-btn:hover, .text-btn.on { background: var(--blue-soft); color: var(--blue-dark); }
  .clear:hover:not(:disabled), .clear:focus-visible { background: #fef2f2; color: #dc2626; }
  .clear:disabled { opacity: 0.45; cursor: default; }
  .message {
    position: absolute; z-index: 2; bottom: 1.1rem; left: 50%; transform: translateX(-50%); max-width: calc(100% - 1.5rem);
    margin: 0; padding: 0.4rem 0.8rem; border-radius: 10px; background: rgb(17 24 39 / 82%); color: #fff; font-size: 0.84rem; text-align: center; pointer-events: none;
  }
  .label-size { display: flex; gap: 2px; }
  .size { width: 2.15rem; height: 2.15rem; display: grid; place-items: center; border: 0; border-radius: 8px; background: none; color: var(--muted); font-family: 'Times New Roman', Times, serif; }
  .size:hover, .size.on { background: var(--blue-soft); color: var(--blue-dark); }

  .export-source { position: absolute; width: 0; height: 0; overflow: hidden; visibility: hidden; pointer-events: none; }
  .stage { position: absolute; inset: 0; overflow: hidden; }
  .page { position: absolute; inset: 0; display: block; width: 100%; height: 100%; touch-action: none; user-select: none; -webkit-user-select: none; cursor: crosshair; }
  .page.dragging, .page.dragging * { cursor: grabbing !important; }
  .sheet { fill: #fff; stroke: #d6dbe3; }
  .hit { fill: transparent; stroke: transparent; cursor: pointer; outline: none; }
  .hit.vertex { cursor: grab; }
  .hit:focus-visible { stroke: rgb(37 99 235 / 35%); }
  .lit { stroke: rgb(37 99 235 / 28%); stroke-linecap: round; pointer-events: none; }
  .ghost { stroke: #2563eb; pointer-events: none; }
  .ring { fill: none; stroke: #2563eb; pointer-events: none; }

  /* While the board is empty: examples over its middle, letting clicks round them reach the board. */
  .start-menu {
    position: absolute; z-index: 1; left: 50%; top: 50%; transform: translate(-50%, -42%); width: min(46rem, calc(100% - 2rem));
    display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 1.25rem; text-align: center;
    border: 1px solid var(--border); border-radius: 16px; background: rgb(255 255 255 / 94%); box-shadow: 0 6px 20px -8px rgb(17 24 39 / 25%);
  }
  .start-menu h2 { font-size: 1.25rem; font-weight: 800; }
  .note { margin: 0; color: var(--muted); font-size: 0.9rem; max-width: 30rem; }
  .tray { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.7rem; margin-top: 0.75rem; width: 100%; }
  .start {
    display: flex; flex-direction: column; align-items: center; gap: 0.25rem; padding: 0.7rem 0.5rem 0.65rem;
    border: 1.5px solid var(--border); border-radius: 14px; background: #fff; color: var(--ink); font-size: 0.88rem; font-weight: 600;
    transition: border-color 0.15s, background 0.15s, transform 0.15s;
  }
  .start:hover, .start:focus-visible { border-color: var(--blue-border); background: var(--blue-soft); transform: translateY(-1px); }
  .start svg { width: 100%; height: 4.5rem; margin-bottom: 0.2rem; }
  .start-note { color: var(--muted); font-size: 0.76rem; font-weight: 400; line-height: 1.3; }
  .examples-pop .tray { grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 0; }
  .examples-pop .start-note { display: none; }

  @media (max-width: 640px) {
    .tray { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .home span { display: none; }
  }
</style>
