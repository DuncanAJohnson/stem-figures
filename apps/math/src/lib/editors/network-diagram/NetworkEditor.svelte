<script lang="ts">
  // The Network Diagram Editor: a sidebar on the left and the board beside it.
  // Three tools, picked in the sidebar or with a key:
  //   - Select (V): click a vertex or an edge to change it in the sidebar,
  //     drag a vertex to move it;
  //   - Add vertex (A): click the board to add a vertex, named A, B, C… in turn;
  //   - Connect (C): click a vertex, then another, to join them with an edge
  //     (or drag from one to the other); click a vertex twice for a loop.
  //     Two vertices can be joined again, and the edges bow apart.
  // A vertex can be dragged with any tool. Whatever is selected is changed in
  // the sidebar, so nothing ever covers the board. Examples to start from are
  // in the sidebar too, and so is how the whole figure looks: dots or circles,
  // and an adjacency matrix or list. That table has its own sheet by the board,
  // where a click on a cell blanks it.
  // The network is kept in this browser (nothing goes in the address), with
  // undo and redo, and exports and prints cropped to just the network and its
  // labels, and its table.
  import { CirclePlus, Copy, FileDown, ImageDown, LayoutTemplate, MousePointer2, Redo2, Spline, Undo2 } from '@lucide/svelte'
  import { onMount } from 'svelte'
  import { copyPng, downloadPng, downloadSvg } from '$shared/exporting'
  import { cleanLabelSize, LABEL_SIZES, type LabelSize } from '$shared/labelSize'
  import Section from '$shared/Section.svelte'
  import MathInput from '$lib/shared/MathInput.svelte'
  import { SITE_NAME } from '$lib/site/config'
  import BesideDrawing from './BesideDrawing.svelte'
  import NetworkDrawing from './NetworkDrawing.svelte'
  import { drawFigure, isTwoWay } from './beside'
  import {
    addVertex, BOARD, COMPUTING_EXAMPLES, connect, degree, deleteEdge, deleteVertex, describe, emptyNetwork, EXAMPLES, exampleNetwork, isLoop, moveVertex,
    MARGIN, nameOf, renameVertex, setEdge, setLook, setVertexType, tidyNetwork, toggleBlank, type Direction, type Edge, type Network,
  } from './network'

  let { name }: { name: string } = $props()

  const STORAGE_KEY = 'math-network-diagram'
  const HISTORY_LIMIT = 100
  const LABEL_ORDER: LabelSize[] = ['large', 'medium', 'small']
  const GLYPH: Record<LabelSize, number> = { large: 19, medium: 15, small: 11 }
  /** Screen room kept round the board: its toolbar sits in the room above it. */
  const ROOM = { top: 70, side: 16, bottom: 16 }
  /** How far a press moves, in screen pixels, before it's a drag rather than a click. */
  const DRAG = 4
  /** The table's sheet, in screen pixels: how tall its rows are when there's room, the space round it, and between it and the board. */
  const ROW = 34
  const SHEET_PAD = 12
  const SHEET_GAP = 14

  type Tool = 'select' | 'vertex' | 'connect'
  const TOOLS: { id: Tool; label: string; key: string; tip: string; icon: typeof MousePointer2 }[] = [
    { id: 'select', label: 'Select', key: 'V', tip: 'Select: click to change, drag to move', icon: MousePointer2 },
    { id: 'vertex', label: 'Add vertex', key: 'A', tip: 'Add vertex: click the board', icon: CirclePlus },
    { id: 'connect', label: 'Connect', key: 'C', tip: 'Connect: click one vertex, then another', icon: Spline },
  ]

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

  let tool = $state<Tool>('vertex')
  /** The selected vertex or edge, changed in the sidebar. */
  let picked = $state.raw<{ kind: 'vertex' | 'edge'; id: string } | null>(null)
  /** With Connect, the vertex clicked first, waiting for the second. */
  let pending = $state<string | null>(null)
  /** Where the pointer is on the board, and the vertex under it. */
  let pointer = $state.raw<[number, number] | null>(null)
  let hover = $state<string | null>(null)
  /** A press on the board under way: what it's on, where it began, and the network before it. */
  let press = $state.raw<{
    pointerId: number; kind: 'board' | 'vertex' | 'edge' | 'cell'; id: string; start: [number, number]; grab: [number, number]; before: Network; moved: boolean
  } | null>(null)

  const figure = $derived(drawFigure(net, labelSize))
  const drawn = $derived(figure.drawn)
  const table = $derived(figure.beside?.table)
  const empty = $derived(!net.vertices.length)
  const pickedVertex = $derived(picked?.kind === 'vertex' ? net.vertices.find((v) => v.id === picked!.id) : undefined)
  const pickedEdge = $derived(picked?.kind === 'edge' ? net.edges.find((e) => e.id === picked!.id) : undefined)
  /** Dragging from a vertex with Connect: a new edge being drawn, rather than the vertex moving. */
  const drawingEdge = $derived(tool === 'connect' && press?.kind === 'vertex' && press.moved)

  /** The board fitted into the space beside the sidebar, below the bars: the view box, and screen pixels per figure unit; and the table's sheet, right of the board or under it, whichever leaves them bigger. */
  const view = $derived.by(() => {
    const W = stageW || BOARD.w
    const H = stageH || BOARD.h + ROOM.top
    const room = { w: Math.max(100, W - 2 * ROOM.side), h: Math.max(100, H - ROOM.top - ROOM.bottom) }
    let scale = Math.min(room.w / BOARD.w, room.h / BOARD.h)
    /** The table's corner on the board's scale, and how much bigger than the figure it's drawn. */
    let sheet: { x: number; y: number; k: number } | null = null
    if (table) {
      // Rows tall enough to tap, if they fit in their share of the room.
      const row = Math.min(...table.cells.map((c) => c.h))
      const pad = 2 * SHEET_PAD
      const options = (['side', 'under'] as const).map((place) => {
        const share = place === 'side' ? { w: room.w * 0.42, h: room.h } : { w: room.w, h: room.h * 0.45 }
        const px = Math.min(ROW / row, (share.w - pad) / table.w, (share.h - pad) / table.h)
        const board = place === 'side'
          ? Math.min((room.w - table.w * px - pad - SHEET_GAP) / BOARD.w, room.h / BOARD.h)
          : Math.min(room.w / BOARD.w, (room.h - table.h * px - pad - SHEET_GAP) / BOARD.h)
        return { place, px, board }
      })
      const best = options[0].board * options[0].px >= options[1].board * options[1].px ? options[0] : options[1]
      scale = best.board
      const off = (SHEET_GAP + SHEET_PAD) / scale
      sheet = {
        x: best.place === 'side' ? BOARD.w + off : SHEET_PAD / scale,
        y: best.place === 'side' ? SHEET_PAD / scale : BOARD.h + off,
        k: best.px / scale,
      }
    }
    // Up against the sidebar and the top, so the board sits beside its settings; any spare room is right and below.
    const left = ROOM.side
    const top = ROOM.top
    return { x: -left / scale, y: -top / scale, w: W / scale, h: H / scale, scale, left, top, boardW: BOARD.w * scale, sheet }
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
    tool = net.vertices.length ? 'select' : 'vertex'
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
    if (picked && !(picked.kind === 'vertex' ? net.vertices : net.edges).some((x) => x.id === picked!.id)) picked = null
    if (pending && !net.vertices.some((v) => v.id === pending)) pending = null
  }

  function pick(next: { kind: 'vertex' | 'edge'; id: string } | null) {
    picked = next
  }

  function useTool(next: Tool) {
    tool = next
    pending = null
    message = ''
  }

  function startFrom(id: string) {
    const had = !empty
    commit(exampleNetwork(id))
    pick(null)
    pending = null
    tool = 'select'
    message = had ? 'Undo brings back your network.' : ''
  }

  function clearAll() {
    // The look stays (circles, say); its table's blanks go with the vertices.
    commit(setLook({ ...net, ...emptyNetwork(), blanks: undefined }, {}))
    pick(null)
    pending = null
    tool = 'vertex'
    message = 'Undo brings your network back.'
  }

  // ----- Pointers

  /** A point on the screen as a point on the board. */
  function boardPoint(event: { clientX: number; clientY: number }): [number, number] {
    const r = svg!.getBoundingClientRect()
    return [view.x + (event.clientX - r.left) / view.scale, view.y + (event.clientY - r.top) / view.scale]
  }

  /** How far from a vertex's middle a press counts as on it, and how big the ring round it is. */
  const hitR = $derived(Math.max(14 * sc, 9, drawn.circles?.r ?? 0))
  const ringR = $derived(drawn.circles ? drawn.circles.r + 4 * sc : 12 * sc)

  /** How close a vertex may come to the board's edge: a circle stays all on it. */
  const margin = $derived(Math.max(MARGIN, (drawn.circles?.r ?? 0) + 2))

  /** The vertex at this spot on the board, if any: the nearest within a fingertip. */
  function vertexAt([x, y]: [number, number]): string | null {
    let best: { id: string; d: number } | null = null
    for (const v of net.vertices) {
      const d = Math.hypot(v.x - x, v.y - y)
      if (d <= hitR && (!best || d < best.d)) best = { id: v.id, d }
    }
    return best?.id ?? null
  }

  function down(event: PointerEvent) {
    if (event.button !== 0 || press) return
    const target = event.target as Element
    const at = boardPoint(event)
    const cell = target.closest('[data-cell]')?.getAttribute('data-cell')
    const vertex = cell != null ? null : target.closest('[data-vertex]')?.getAttribute('data-vertex') ?? vertexAt(at)
    const edge = target.closest('[data-edge]')?.getAttribute('data-edge')
    const v = vertex ? net.vertices.find((x) => x.id === vertex) : undefined
    svg!.setPointerCapture(event.pointerId)
    message = ''
    press = {
      pointerId: event.pointerId,
      kind: cell != null ? 'cell' : v ? 'vertex' : edge ? 'edge' : 'board',
      id: cell ?? v?.id ?? edge ?? '',
      start: [event.clientX, event.clientY],
      grab: v ? [v.x - at[0], v.y - at[1]] : [0, 0],
      before: net,
      moved: false,
    }
  }

  function move(event: PointerEvent) {
    pointer = boardPoint(event)
    hover = vertexAt(pointer)
    if (!press || event.pointerId !== press.pointerId) return
    if (!press.moved && Math.hypot(event.clientX - press.start[0], event.clientY - press.start[1]) < DRAG) return
    if (!press.moved) press = { ...press, moved: true }
    if (press.kind === 'vertex' && tool !== 'connect') {
      net = moveVertex(net, press.id, pointer[0] + press.grab[0], pointer[1] + press.grab[1], margin)
    }
  }

  function leave() {
    if (!press) pointer = hover = null
  }

  function up(event: PointerEvent) {
    if (!press || event.pointerId !== press.pointerId) return
    const p = press
    press = null
    if (p.kind === 'vertex' && p.moved) {
      if (tool === 'connect') {
        // Dragged from one vertex to another: join them.
        const to = vertexAt(boardPoint(event))
        if (to && to !== p.id) join(p.id, to)
        return
      }
      // The drag undoes as one change.
      if (net !== p.before) {
        past = [...past, p.before].slice(-HISTORY_LIMIT)
        future = []
        lastMerge = null
      }
      return
    }
    if (p.moved) return
    if (p.kind === 'cell') {
      if (p.id) commit(toggleBlank(net, p.id))
    } else if (p.kind === 'vertex') clickVertex(p.id)
    else if (p.kind === 'edge') {
      pending = null
      pick({ kind: 'edge', id: p.id })
    } else if (tool === 'vertex') {
      const [x, y] = boardPoint(event)
      const added = addVertex(net, x, y, margin)
      commit(added.network)
      pick({ kind: 'vertex', id: added.id })
    } else {
      pending = null
      pick(null)
    }
  }

  function cancel() {
    if (press?.kind === 'vertex' && press.moved && tool !== 'connect') net = press.before
    press = null
  }

  /** A vertex clicked: with Connect, the first or second end of a new edge; else selected. */
  function clickVertex(id: string) {
    if (tool !== 'connect') return pick({ kind: 'vertex', id })
    if (pending && net.vertices.some((v) => v.id === pending)) join(pending, id)
    else {
      pending = id
      pick({ kind: 'vertex', id })
    }
  }

  /** Join two vertices (the same one twice for a loop), and select the new edge. */
  function join(a: string, b: string) {
    pending = null
    const joined = connect(net, a, b)
    if (!joined) return
    commit(joined.network)
    pick({ kind: 'edge', id: joined.id })
  }

  function keydown(event: KeyboardEvent) {
    const target = event.target as Element | null
    if (target?.closest?.('input, textarea, select, .caret-field, [contenteditable]')) return
    const key = event.key.toLowerCase()
    const plain = !event.metaKey && !event.ctrlKey && !event.altKey
    if ((event.metaKey || event.ctrlKey) && !event.altKey && (key === 'z' || key === 'y')) {
      event.preventDefault()
      if (key === 'y' || event.shiftKey) redo()
      else undo()
    } else if (event.key === 'Escape') {
      if (pending) pending = null
      else pick(null)
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && picked) {
      event.preventDefault()
      removePicked()
    } else if (plain && !event.shiftKey) {
      const t = TOOLS.find((x) => x.key.toLowerCase() === key)
      if (t) useTool(t.id)
    }
  }

  function removePicked() {
    if (!picked) return
    commit(picked.kind === 'vertex' ? deleteVertex(net, picked.id) : deleteEdge(net, picked.id))
    pick(null)
    pending = null
  }

  /** Enter or Space on a vertex, an edge or a cell acts as a click would. */
  function activate(event: KeyboardEvent, kind: 'vertex' | 'edge' | 'cell', id: string) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    if (kind === 'vertex') clickVertex(id)
    else if (kind === 'cell') commit(toggleBlank(net, id))
    else pick({ kind, id })
  }

  // ----- The sidebar

  const spot = (id: string): [number, number] => {
    const v = net.vertices.find((x) => x.id === id)!
    return [v.x, v.y]
  }

  const setPicked = (patch: Partial<Pick<Edge, 'weight' | 'direction' | 'highlight' | 'dashed'>>, merge: string | null = null) =>
    pickedEdge && commit(setEdge(net, pickedEdge.id, patch), merge)

  /** What to do next with the tool in hand. */
  const toolHint = $derived(
    tool === 'select' ? 'Click a vertex or an edge to change it. Drag a vertex to move it.'
    : tool === 'vertex' ? 'Click the board to add a vertex. Drag a vertex to move it.'
    : pending ? `Now click another vertex to join it to ${nameOf(net, pending)}, or ${nameOf(net, pending)} again for a loop.`
    : 'Click a vertex, then another, to join them with an edge. Click a vertex twice for a loop.',
  )

  const edgeTitle = (e: Edge) => (isLoop(e) ? `Loop at ${nameOf(net, e.a)}` : `Edge ${nameOf(net, e.a)}–${nameOf(net, e.b)}`)

  const DIRECTION_CHOICES = (e: Edge): [Direction, string][] => {
    if (isLoop(e)) return [['both', 'No arrow'], ['forward', 'Clockwise'], ['back', 'Counter\u00adclockwise']]
    const [a, b] = [nameOf(net, e.a), nameOf(net, e.b)]
    return [['both', 'Both ways'], ['forward', `${a} → ${b}`], ['back', `${b} → ${a}`]]
  }

  /** Make the selected vertex a start or accepting state, or not. */
  function setType(type: 'start' | 'accept', on: boolean) {
    if (!pickedVertex) return
    message = on && !net.circles ? 'Vertices are now circles.' : ''
    commit(setVertexType(net, pickedVertex.id, type, on))
  }

  const BESIDE: [Network['beside'], string][] = [[undefined, 'Nothing'], ['matrix', 'Adjacency matrix'], ['list', 'Adjacency list']]

  /** Each vertex's degree, for the sidebar when nothing is selected. */
  const degrees = $derived(net.vertices.map((v) => ({ id: v.id, name: nameOf(net, v.id), degree: degree(net, v.id) })))
  const odd = $derived(degrees.filter((d) => d.degree % 2).map((d) => d.name))

  // ----- Getting the network out, cropped to just the network and its labels

  function picture() {
    const crop = figure.crop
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
</script>

<svelte:window onkeydown={keydown} />

<div class="editor">
  <h1 class="visually-hidden">{name}</h1>
  <aside class="side no-print" aria-label="Tools and settings">
    <a class="home" href="/" data-tip="All {SITE_NAME}"><img src="/favicon.svg" alt="" width="22" height="22" /><span>{SITE_NAME}</span></a>

    <div class="card panel">
      <div class="tools" role="radiogroup" aria-label="Tool">
        {#each TOOLS as t (t.id)}
          <button
            type="button" role="radio" aria-checked={tool === t.id} class:on={tool === t.id} data-tip="{t.tip} ({t.key})"
            aria-keyshortcuts={t.key} onclick={() => useTool(t.id)}
          ><t.icon size={20} /><span>{t.label}</span></button>
        {/each}
      </div>
      <p class="hint" aria-live="polite">{toolHint}</p>
    </div>

    <div class="card panel">
      {#if pickedVertex}
        {@const v = pickedVertex}
        {@const loops = net.edges.filter((e) => isLoop(e) && e.a === v.id).length}
        <div class="head-row">
          <h2 class="card-head">Vertex {v.name.trim() || ''}</h2>
          <button type="button" class="link" onclick={() => pick(null)}>Done</button>
        </div>
        <label class="group">
          <span class="name">Name</span>
          <input type="text" maxlength="12" placeholder="none" value={v.name} oninput={(e) => commit(renameVertex(net, v.id, e.currentTarget.value), `name:${v.id}`)} />
        </label>
        <div class="group" role="group" aria-labelledby="vertex-type">
          <span class="name" id="vertex-type">Vertex type</span>
          <label class="check">
            <input type="checkbox" checked={!!net.circles && !!v.start} onchange={(ev) => setType('start', ev.currentTarget.checked)} />
            <span>Start <span class="hint">an arrow coming in</span></span>
          </label>
          <label class="check">
            <input type="checkbox" checked={!!net.circles && !!v.accept} onchange={(ev) => setType('accept', ev.currentTarget.checked)} />
            <span>Accepting <span class="hint">a double circle</span></span>
          </label>
        </div>
        <p class="fact">Degree {degree(net, v.id)}{#if loops}{' '}<span class="hint">(a loop counts 2)</span>{/if}</p>
        <button type="button" class="btn-ghost delete" onclick={removePicked}>Delete vertex</button>
      {:else if pickedEdge}
        {@const e = pickedEdge}
        <div class="head-row">
          <h2 class="card-head">{edgeTitle(e)}</h2>
          <button type="button" class="link" onclick={() => pick(null)}>Done</button>
        </div>
        <div class="group">
          <span class="name" id="edge-weight">Weight{net.circles ? ' or label' : ''}</span>
          {#if net.circles}
            <!-- Plain text, printed as typed: a state machine's "0, 1" or "a | b". -->
            <input type="text" aria-labelledby="edge-weight" placeholder="none" value={e.weight} oninput={(ev) => setPicked({ weight: ev.currentTarget.value }, `weight:${e.id}`)} />
          {:else}<MathInput id="edge-weight-field" aria-labelledby="edge-weight" placeholder="none" bind:value={() => e.weight, (w) => setPicked({ weight: w }, `weight:${e.id}`)} />{/if}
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
          <label class="check">
            <input type="checkbox" checked={e.highlight} onchange={(ev) => setPicked({ highlight: ev.currentTarget.checked })} />
            <span>Highlight <span class="hint">thick, for a spanning tree or a route</span></span>
          </label>
          <label class="check">
            <input type="checkbox" checked={e.dashed} onchange={(ev) => setPicked({ dashed: ev.currentTarget.checked })} />
            <span>Dashed</span>
          </label>
        </div>
        <button type="button" class="btn-ghost delete" onclick={removePicked}>Delete edge</button>
      {:else}
        <h2 class="card-head">Network</h2>
        {#if empty}
          <p class="hint">Nothing here yet. Add vertices on the board, or start from an example below.</p>
        {:else}
          <p class="fact">
            {net.vertices.length} {net.vertices.length === 1 ? 'vertex' : 'vertices'}, {net.edges.length} {net.edges.length === 1 ? 'edge' : 'edges'}
          </p>
          <div class="group">
            <span class="name">Degrees</span>
            <p class="degrees">{#each degrees as d, i (d.id)}{#if i}<span class="sep">{'\u00a0· '}</span>{/if}<span class="nowrap">{d.name} {d.degree}</span>{/each}</p>
            <p class="hint">
              {odd.length === 0 ? 'Every vertex has even degree.' : `Odd degree: ${odd.join(', ')}.`}
              {#if net.edges.some(isLoop)}A loop counts 2.{/if}
            </p>
          </div>
        {/if}
      {/if}
    </div>

    <div class="card panel">
      <h2 class="card-head">Figure</h2>
      <div class="group">
        <span class="name" id="vertices-as">Vertices</span>
        <div class="segmented" role="radiogroup" aria-labelledby="vertices-as">
          {#each [false, true] as on (on)}
            <button type="button" role="radio" aria-checked={!!net.circles === on} class:on={!!net.circles === on} onclick={() => !!net.circles !== on && commit(setLook(net, { circles: on || undefined }))}>{on ? 'Circles' : 'Dots'}</button>
          {/each}
        </div>
        {#if net.circles}<p class="hint">Names go inside. Type S_0 for S₀.</p>{/if}
      </div>
      <div class="group">
        <span class="name" id="beside-it">Beside it</span>
        <div class="segmented beside" role="radiogroup" aria-labelledby="beside-it">
          {#each BESIDE as [b, label] (label)}
            <button type="button" role="radio" aria-checked={net.beside === b} class:on={net.beside === b} onclick={() => net.beside !== b && commit(setLook(net, { beside: b }))}>{label}</button>
          {/each}
        </div>
        {#if net.beside === 'matrix' && isTwoWay(net)}
          <label class="check">
            <input type="checkbox" checked={!!net.shade} onchange={(ev) => commit(setLook(net, { shade: ev.currentTarget.checked || undefined }))} />
            <span>Shade the repeated half</span>
          </label>
        {/if}
        {#if net.beside}
          <p class="hint">
            {empty ? 'It appears once there is a vertex.' : `Click a cell to blank it, and again to fill it. The copied figure has it ${figure.beside?.under ? 'under' : 'beside'} the network.`}
          </p>
        {/if}
      </div>
    </div>

    <div class="card examples">
      {#key empty}
        <Section title="Examples" summary="Start from a ready-made network" icon={LayoutTemplate} open={empty}>
          {#if !empty}<p class="hint">An example replaces what’s on the board. Undo brings it back.</p>{/if}
          <div class="tray">
            {#each [...EXAMPLES, ...COMPUTING_EXAMPLES] as ex (ex.id)}
              {@const d = drawFigure(ex.network, 'medium')}
              <button type="button" class="start" data-tip={ex.note} onclick={() => startFrom(ex.id)}>
                <svg viewBox="{d.crop!.x} {d.crop!.y} {d.crop!.w} {d.crop!.h}" aria-hidden="true">
                  <NetworkDrawing drawn={d.drawn} />
                  {#if d.beside}<g transform="translate({d.beside.x} {d.beside.y})"><BesideDrawing table={d.beside.table} /></g>{/if}
                </svg>
                <span class="start-name">{ex.name}</span>
              </button>
            {/each}
          </div>
        </Section>
      {/key}
    </div>
  </aside>

  <div class="stage" style:--crop-w={figure.crop?.w ?? 0} style:--crop-h={figure.crop?.h ?? 1} bind:clientWidth={stageW} bind:clientHeight={stageH}>
    <!-- The board's toolbar, as wide as the board just above it: history on the left, label size and getting it out on the right. -->
    <div class="bar no-print" style:left="{view.left}px" style:top="{view.top - 56}px" style:width="{view.boardW}px">
    <div class="dock actions" role="toolbar" aria-label="Network actions">
      <button class="icon-btn" aria-label="Undo" data-tip="Undo" disabled={!past.length} onclick={undo}><Undo2 size={19} /></button>
      <button class="icon-btn" aria-label="Redo" data-tip="Redo" disabled={!future.length} onclick={redo}><Redo2 size={19} /></button>
      <span class="divider"></span>
      <button type="button" class="clear" data-tip="Clear the board (Undo brings it back)" disabled={empty} onclick={clearAll}>Clear</button>
    </div>
    <div class="dock exports" role="toolbar" aria-label="Label size and export">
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
    </div>
    {#if message}<p class="message no-print" aria-live="polite">{message}</p>{/if}

    <!-- The figure as it prints, unseen but when printing, for copying and downloading too. -->
    <svg
      bind:this={exportSvg} class="export-source" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"
      viewBox={figure.crop ? `${figure.crop.x} ${figure.crop.y} ${figure.crop.w} ${figure.crop.h}` : undefined}
    >
      <NetworkDrawing {drawn} />
      {#if figure.beside}<g transform="translate({figure.beside.x} {figure.beside.y})"><BesideDrawing table={figure.beside.table} /></g>{/if}
    </svg>

    <svg
      bind:this={svg}
      class="page tool-{tool}"
      class:dragging={press?.kind === 'vertex' && press.moved && !drawingEdge}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="{view.x} {view.y} {view.w} {view.h}"
      role="application"
      aria-label="Drawing board. {toolHint} {describe(net)}."
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={cancel}
      onpointerleave={leave}
    >
      <rect class="sheet" x="0" y="0" width={BOARD.w} height={BOARD.h} rx={10 * sc} stroke-width={1 * sc} />

      <!-- The selected edge, lit under the drawing. -->
      {#if pickedEdge}
        {@const e = drawn.edges.find((x) => x.id === pickedEdge.id)}
        {#if e}<path class="lit" d={e.whole} stroke-width={e.width + 9 * sc} />{/if}
      {/if}
      <!-- Where an edge would go, from the first vertex to the pointer (or the vertex under it). -->
      {#if tool === 'connect' && (pending || drawingEdge) && pointer}
        {@const from = spot(drawingEdge ? press!.id : pending!)}
        {@const to = hover && hover !== (drawingEdge ? press!.id : pending) ? spot(hover) : pointer}
        {#if !(hover && hover === (drawingEdge ? press!.id : pending))}
          <line class="ghost" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke-width={2 * sc} stroke-dasharray="{6 * sc} {5 * sc}" />
        {/if}
      {/if}

      <NetworkDrawing {drawn} />

      {#if pickedVertex}<circle class="ring" cx={pickedVertex.x} cy={pickedVertex.y} r={ringR} stroke-width={2.5 * sc} />{/if}
      {#if tool === 'connect' && hover && hover !== pickedVertex?.id}
        {@const [x, y] = spot(hover)}
        <circle class="ring soft" cx={x} cy={y} r={ringR} stroke-width={2 * sc} />
      {/if}

      <!-- What can be clicked: edges and their weights, then vertices and their names. -->
      {#each drawn.edges as d (d.id)}
        {@const e = net.edges.find((x) => x.id === d.id)}
        <path
          class="hit edge-hit" data-edge={d.id} d={d.whole} stroke-width={18 * sc}
          role="button" tabindex="0" aria-label={e ? edgeTitle(e) : 'Edge'}
          onkeydown={(ev) => activate(ev, 'edge', d.id)}
        />
      {/each}
      {#each drawn.labels as l (l.key)}
        <rect
          class="hit" data-edge={l.of.kind === 'edge' ? l.of.id : undefined} data-vertex={l.of.kind === 'vertex' ? l.of.id : undefined}
          x={l.rect.x0} y={l.rect.y0} width={l.rect.x1 - l.rect.x0} height={l.rect.y1 - l.rect.y0} role="presentation"
        />
      {/each}
      {#each net.vertices as v (v.id)}
        <circle
          class="hit vertex" data-vertex={v.id} cx={v.x} cy={v.y} r={hitR}
          role="button" tabindex="0" aria-label="Vertex {v.name || 'with no name'}"
          onkeydown={(ev) => activate(ev, 'vertex', v.id)}
        />
      {/each}

      <!-- The table on its own sheet; its cells blank and fill with a click. -->
      {#if table && view.sheet}
        {@const { x, y, k } = view.sheet}
        {@const pad = (SHEET_PAD * sc) / k}
        <g transform="translate({x} {y}) scale({k})" data-cell="">
          <rect class="sheet" x={-pad} y={-pad} width={table.w + 2 * pad} height={table.h + 2 * pad} rx={(10 * sc) / k} stroke-width={sc / k} />
          <BesideDrawing {table} />
          {#each table.cells as c (`${c.x} ${c.y}`)}
            {#if c.key}
              <rect
                class="hit cell" data-cell={c.key} x={c.x} y={c.y} width={c.w} height={c.h} stroke-width={(3 * sc) / k}
                role="button" tabindex="0" aria-pressed={c.blank} aria-label="{c.name}{c.blank ? ', blank' : ''}"
                onkeydown={(ev) => activate(ev, 'cell', c.key!)}
              />
            {/if}
          {/each}
        </g>
      {/if}
    </svg>
  </div>
</div>

<style>
  /* The whole window: the sidebar on the left, the board filling the rest. */
  .editor { position: relative; height: 100dvh; display: grid; grid-template-columns: 19rem minmax(0, 1fr); background: #f3f5f8; }

  .side { display: flex; flex-direction: column; gap: 0.85rem; min-height: 0; overflow-y: auto; padding: 0.75rem 0.5rem 4rem 0.75rem; }
  .home {
    flex: none; display: flex; align-items: center; gap: 0.5rem; height: 2.85rem; padding: 0 0.85rem 0 0.6rem; align-self: flex-start;
    border: 1px solid var(--border); border-radius: 14px; background: #fff; box-shadow: 0 6px 20px -8px rgb(17 24 39 / 30%);
    color: var(--ink); font-weight: 800; font-size: 1rem; text-decoration: none; white-space: nowrap;
  }
  .home:hover { background: var(--blue-soft); }
  .panel { display: flex; flex-direction: column; gap: 0.7rem; padding: 0.9rem 1rem 1rem; }
  .card-head { margin: 0; font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .head-row { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .link { border: 0; background: none; padding: 0.2rem 0.4rem; border-radius: 8px; color: var(--blue-dark); font-size: 0.84rem; font-weight: 600; }
  .link:hover { background: var(--blue-soft); }
  .group { display: flex; flex-direction: column; gap: 0.35rem; }
  .group .name { font-size: 0.75rem; font-weight: 700; color: var(--muted); }
  .group input { width: 100%; box-sizing: border-box; }
  .side .segmented button { flex: 1; display: inline-grid; place-items: center; padding: 0.3rem 0.4rem; line-height: 1.2; }
  .side .segmented.beside button { padding: 0.3rem 0.15rem; font-size: 0.8rem; }
  .hint { margin: 0; font-size: 0.82rem; color: var(--muted); font-weight: 400; }
  .fact { margin: 0; font-size: 0.92rem; font-weight: 600; }
  .degrees { margin: 0; font-size: 0.92rem; line-height: 1.5; }
  .nowrap { white-space: nowrap; }
  .sep { color: var(--muted); }
  .check { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; font-weight: 600; }
  .group .check input { width: auto; flex: none; margin: 0; }
  .check .hint { margin-left: 0.2rem; }
  .delete { color: var(--red); font-size: 0.85rem; padding: 0.45rem 0.8rem; border-radius: 10px; align-self: flex-start; }

  .tools { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
  .tools button {
    display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 0.5rem 0.25rem 0.4rem;
    border: 0; border-radius: 11px; background: var(--bg); color: var(--ink); font-size: 0.76rem; font-weight: 600; line-height: 1.15; text-align: center;
  }
  .tools button:hover { background: var(--blue-soft); color: var(--blue-dark); }
  .tools button.on { background: #2563eb; color: #fff; }
  /* Tool tips stay inside the narrow sidebar: the outer ones line up with their edge, and long ones wrap. */
  .tools button:hover::after, .tools button:focus-visible::after { width: max-content; max-width: 14rem; white-space: normal; text-align: center; line-height: 1.3; }
  .tools button:first-child:hover::after, .tools button:first-child:focus-visible::after { left: 0; transform: none; text-align: left; }
  .tools button:last-child:hover::after, .tools button:last-child:focus-visible::after { left: auto; right: 0; transform: none; text-align: right; }

  .examples { overflow: hidden; flex: none; }
  /* Example tips wrap inside their card's column, lined up with its outer edge. */
  .tray .start:hover::after, .tray .start:focus-visible::after { width: max-content; max-width: 14rem; white-space: normal; text-align: left; line-height: 1.3; }
  .tray > .start:nth-child(odd):hover::after, .tray > .start:nth-child(odd):focus-visible::after { left: 0; transform: none; }
  .tray > .start:nth-child(even):hover::after, .tray > .start:nth-child(even):focus-visible::after { left: auto; right: 0; transform: none; text-align: right; }
  .tray { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.55rem; margin-top: 0.4rem; }
  .examples .hint { margin-bottom: 0.2rem; }
  .start {
    display: flex; flex-direction: column; align-items: center; gap: 0.2rem; padding: 0.5rem 0.4rem 0.45rem;
    border: 1.5px solid var(--border); border-radius: 12px; background: #fff; color: var(--ink); font-size: 0.78rem; font-weight: 600; line-height: 1.2;
    transition: border-color 0.15s, background 0.15s;
  }
  .start:hover, .start:focus-visible { border-color: var(--blue-border); background: var(--blue-soft); }
  .start svg { width: 100%; height: 3.6rem; margin-bottom: 0.15rem; }

  /* Bars floating over the room above the board. */
  .bar { position: absolute; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .dock {
    display: flex; align-items: center; gap: 2px; padding: 4px;
    border: 1px solid var(--border); border-radius: 14px; background: #fff; box-shadow: 0 6px 20px -8px rgb(17 24 39 / 30%);
  }
  .divider { width: 1px; height: 1.6rem; background: var(--border); margin: 0 0.3rem; flex: none; }
  .clear { padding: 0.4rem 0.7rem; border: 0; border-radius: 10px; background: none; color: var(--ink); font-size: 0.88rem; font-weight: 600; }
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
  .stage { position: relative; overflow: hidden; min-height: 0; }
  .page { position: absolute; inset: 0; display: block; width: 100%; height: 100%; touch-action: none; user-select: none; -webkit-user-select: none; cursor: default; }
  .page.tool-vertex { cursor: crosshair; }
  .page.tool-connect { cursor: crosshair; }
  .page.dragging, .page.dragging * { cursor: grabbing !important; }
  .sheet { fill: #fff; stroke: #d6dbe3; }
  .hit { fill: transparent; stroke: transparent; cursor: pointer; outline: none; }
  .hit.edge-hit { fill: none; stroke-linecap: round; }
  .hit.vertex { cursor: grab; }
  .tool-connect .hit.vertex { cursor: pointer; }
  .hit.cell:hover { fill: rgb(37 99 235 / 12%); }
  .hit:focus-visible { stroke: rgb(37 99 235 / 35%); }
  .lit { fill: none; stroke: rgb(37 99 235 / 28%); stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
  .ghost { stroke: #2563eb; pointer-events: none; }
  .ring { fill: none; stroke: #2563eb; pointer-events: none; }
  .ring.soft { stroke: rgb(37 99 235 / 45%); }

  /* Narrow windows: the board on top, the sidebar below it. */
  @media (max-width: 760px) {
    .editor { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; }
    .stage { grid-row: 1; }
    .side { grid-row: 2; max-height: 42dvh; padding: 0.6rem 0.75rem 4rem; border-top: 1px solid var(--border); }
    .home span { display: none; }
    .size { width: 1.55rem; }
    .clear { padding: 0.4rem 0.45rem; }
    .dock { gap: 0; }
    .dock .divider { margin: 0 0.1rem; }
  }

  /* Just the figure, the size it downloads, or smaller to fit one page (with the room every page leaves at the bottom for the Help button). */
  @media print {
    @page { size: letter portrait; margin: 0.5in; }
    .editor { display: block; height: auto; background: none; }
    .page { display: none; }
    .stage { overflow: visible; }
    .export-source {
      position: static; display: block; visibility: visible; height: auto;
      width: min(var(--crop-w) * 1px, 100%, 9.3in * var(--crop-w) / var(--crop-h)); break-inside: avoid;
    }
  }
</style>
