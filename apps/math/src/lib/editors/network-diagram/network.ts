// A network diagram as the Network Diagram Editor keeps it: vertices (dots
// with a name, at a spot on the board) and edges joining two of them. An edge
// can carry a weight (a number or a little math, such as 12 or x + 3), run one
// way (with an arrowhead at its end) or both ways, and be highlighted (drawn
// thick, for a spanning tree or a shortest route) or dashed. Two vertices may
// be joined by several edges, and an edge may join a vertex to itself (a
// loop), as multigraphs need.
//
// For computer science the vertices can be circles with their names inside,
// where a vertex can be a state machine's start or accepting state, and the
// network can have its adjacency matrix or list beside it (see beside.ts).
// Those settings are kept only when they're used, so a network without them
// is stored and drawn as it always was.
//
// Every change makes a new network, so undo can keep the old ones.

/** The board the network is drawn on, in figure units: vertices stay inside it. */
export const BOARD = { w: 960, h: 600 }
/** How close a vertex may come to the board's edge. */
export const MARGIN = 24

/**
 * Which way an edge runs: both ways, from `a` to `b`, or from `b` to `a`.
 * A loop (`a` and `b` the same) runs clockwise when 'forward' and
 * counterclockwise when 'back', as it looks on the page.
 */
export const DIRECTIONS = ['both', 'forward', 'back'] as const
export type Direction = (typeof DIRECTIONS)[number]

export interface Vertex {
  id: string
  name: string
  x: number
  y: number
  /** a start state, with an arrow coming in from outside (drawn with circles) */
  start?: true
  /** an accepting state, a double circle (drawn with circles) */
  accept?: true
}

export interface Edge {
  id: string
  /** the vertices it joins, by id */
  a: string
  b: string
  /** its weight as typed, or '' for none */
  weight: string
  direction: Direction
  /** drawn thick, to pick out a spanning tree or a route */
  highlight: boolean
  dashed: boolean
}

export interface Network {
  vertices: Vertex[]
  edges: Edge[]
  /** vertices as circles with the name inside, rather than dots */
  circles?: true
  /** the table drawn beside the network */
  beside?: 'matrix' | 'list'
  /** a two-way network's matrix with its repeated half shaded */
  shade?: true
  /** the table's cells left blank, by key (see matrixKey and listKey) */
  blanks?: string[]
}

/** The blankable cells' keys: a matrix cell by its row and column, a list cell by its row and which column it's in. */
export const matrixKey = (row: string, col: string) => `m ${row} ${col}`
export const listKey = (vertex: string, part: 'name' | 'adjacent') => `l ${vertex} ${part}`

export const emptyNetwork = (): Network => ({ vertices: [], edges: [] })

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** The n-th name in A, B, … Z, AA, AB, … */
function nthName(n: number): string {
  let name = ''
  for (let k = n + 1; k > 0; k = Math.floor((k - 1) / 26)) name = LETTERS[(k - 1) % 26] + name
  return name
}

/** The first name in A, B, C… that no vertex has yet. */
export function nextName(vertices: Vertex[]): string {
  const taken = new Set(vertices.map((v) => v.name.trim()))
  for (let n = 0; ; n++) if (!taken.has(nthName(n))) return nthName(n)
}

/** A new id with this prefix that the network hasn't used. */
function newId(prefix: 'v' | 'e', n: Network): string {
  const used = (prefix === 'v' ? n.vertices : n.edges).map((x) => Number(x.id.slice(1))).filter(Number.isFinite)
  return `${prefix}${Math.max(0, ...used) + 1}`
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
/** A spot pulled inside the board, `margin` from its edge (more than MARGIN for a big circle). */
export const onBoard = (x: number, y: number, margin = MARGIN): [number, number] => [
  Math.round(clamp(x, margin, BOARD.w - margin)),
  Math.round(clamp(y, margin, BOARD.h - margin)),
]

export function addVertex(n: Network, x: number, y: number, margin = MARGIN): { network: Network; id: string } {
  const id = newId('v', n)
  const [px, py] = onBoard(x, y, margin)
  return { network: { ...n, vertices: [...n.vertices, { id, name: nextName(n.vertices), x: px, y: py }] }, id }
}

export function moveVertex(n: Network, id: string, x: number, y: number, margin = MARGIN): Network {
  const [px, py] = onBoard(x, y, margin)
  return { ...n, vertices: n.vertices.map((v) => (v.id === id ? { ...v, x: px, y: py } : v)) }
}

export function renameVertex(n: Network, id: string, name: string): Network {
  return { ...n, vertices: n.vertices.map((v) => (v.id === id ? { ...v, name } : v)) }
}

/** Every edge joining these two vertices, either way round (the loops at a vertex, when they're the same). */
export const edgesBetween = (n: Network, a: string, b: string) =>
  n.edges.filter((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))

export const isLoop = (e: Edge) => e.a === e.b

/** A vertex's degree: how many edge ends meet it, so a loop counts 2. */
export const degree = (n: Network, id: string) => n.edges.reduce((k, e) => k + (e.a === id ? 1 : 0) + (e.b === id ? 1 : 0), 0)

/**
 * Join two vertices with a new two-way edge, even if they're joined already
 * (a multiple edge). Joining a vertex to itself makes a loop.
 */
export function connect(n: Network, a: string, b: string): { network: Network; id: string } | null {
  if (!n.vertices.some((v) => v.id === a) || !n.vertices.some((v) => v.id === b)) return null
  const id = newId('e', n)
  const edge: Edge = { id, a, b, weight: '', direction: 'both', highlight: false, dashed: false }
  return { network: { ...n, edges: [...n.edges, edge] }, id }
}

/** A copy of something without its settings that are off, so they're never stored. */
function onlyOn<T extends object>(x: T): T {
  return Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined)) as T
}

/** Change how the whole figure is drawn; undefined turns a setting off. */
export const setLook = (n: Network, patch: Partial<Pick<Network, 'circles' | 'beside' | 'shade'>>): Network => onlyOn({ ...n, ...patch })

/** Make a vertex a start or accepting state, or neither. Both are drawn only on circles, so turning one on turns the vertices into circles. */
export function setVertexType(n: Network, id: string, type: 'start' | 'accept', on: boolean): Network {
  const vertices = n.vertices.map((v) => (v.id === id ? onlyOn({ ...v, [type]: on || undefined }) : v))
  return on ? { ...n, vertices, circles: true } : { ...n, vertices }
}

/** Blank a cell of the table beside the network, or fill it again. */
export function toggleBlank(n: Network, key: string): Network {
  const had = n.blanks ?? []
  const blanks = had.includes(key) ? had.filter((k) => k !== key) : [...had, key]
  return onlyOn({ ...n, blanks: blanks.length ? blanks : undefined })
}

/** The blanked cells that are still in the table: none for vertices that have gone, whose ids may be used again. */
function keptBlanks(blanks: string[], vertices: Vertex[]): string[] | undefined {
  const ids = vertices.map((v) => v.id)
  const keys = new Set(ids.flatMap((r) => [listKey(r, 'name'), listKey(r, 'adjacent'), ...ids.map((c) => matrixKey(r, c))]))
  const kept = [...new Set(blanks)].filter((k) => keys.has(k))
  return kept.length ? kept : undefined
}

export function setEdge(n: Network, id: string, patch: Partial<Omit<Edge, 'id' | 'a' | 'b'>>): Network {
  return { ...n, edges: n.edges.map((e) => (e.id === id ? { ...e, ...patch } : e)) }
}

/** Delete a vertex and every edge to it. */
export function deleteVertex(n: Network, id: string): Network {
  const vertices = n.vertices.filter((v) => v.id !== id)
  return onlyOn({
    ...n, vertices, edges: n.edges.filter((e) => e.a !== id && e.b !== id), blanks: n.blanks && keptBlanks(n.blanks, vertices),
  })
}

export function deleteEdge(n: Network, id: string): Network {
  return { ...n, edges: n.edges.filter((e) => e.id !== id) }
}

/** A vertex's name to show in the editor, when it has none. */
export const nameOf = (n: Network, id: string) => n.vertices.find((v) => v.id === id)?.name.trim() || '?'

/** What the network is, for a screen reader. */
export function describe(n: Network): string {
  const count = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`
  if (!n.vertices.length) return 'An empty network'
  const parts = [`A network of ${count(n.vertices.length, 'vertex', 'vertices')} and ${count(n.edges.length, 'edge', 'edges')}`]
  for (const e of n.edges) {
    const [a, b] = [nameOf(n, e.a), nameOf(n, e.b)]
    let s = isLoop(e)
      ? `a loop at ${a}${e.direction === 'forward' ? ', clockwise' : e.direction === 'back' ? ', counterclockwise' : ''}`
      : e.direction === 'forward' ? `${a} to ${b}` : e.direction === 'back' ? `${b} to ${a}` : `${a}–${b}`
    if (e.weight.trim()) s += ` (${e.weight.trim()})`
    if (e.highlight) s += ', highlighted'
    if (e.dashed) s += ', dashed'
    parts.push(s)
  }
  if (n.circles) {
    for (const v of n.vertices) {
      if (v.start || v.accept) parts.push(`${nameOf(n, v.id)} is ${v.start && v.accept ? 'a start and accepting' : v.start ? 'a start' : 'an accepting'} state`)
    }
  }
  if (n.beside) parts.push(`beside it, its adjacency ${n.beside}`)
  return parts.join('; ')
}

/**
 * A network as it may come back from storage (or from an older version of
 * the editor): anything unreadable is dropped, vertices are pulled onto the
 * board, and edges to missing vertices go.
 */
export function tidyNetwork(raw: unknown): Network {
  const r = (raw ?? {}) as { [K in keyof Network]?: unknown }
  const vertices: Vertex[] = []
  const ids = new Set<string>()
  for (const v of Array.isArray(r.vertices) ? r.vertices : []) {
    if (!v || typeof v.id !== 'string' || ids.has(v.id) || !Number.isFinite(v.x) || !Number.isFinite(v.y)) continue
    ids.add(v.id)
    const [x, y] = onBoard(v.x, v.y)
    vertices.push({ id: v.id, name: typeof v.name === 'string' ? v.name.slice(0, 12) : '', x, y, ...(v.start === true && { start: true }), ...(v.accept === true && { accept: true }) })
  }
  const edges: Edge[] = []
  const edgeIds = new Set<string>()
  for (const e of Array.isArray(r.edges) ? r.edges : []) {
    if (!e || typeof e.id !== 'string' || edgeIds.has(e.id) || !ids.has(e.a) || !ids.has(e.b)) continue
    edgeIds.add(e.id)
    edges.push({
      id: e.id, a: e.a, b: e.b,
      weight: typeof e.weight === 'string' ? e.weight : typeof e.weight === 'number' ? String(e.weight) : '',
      direction: (DIRECTIONS as readonly string[]).includes(e.direction) ? e.direction : 'both',
      highlight: e.highlight === true,
      dashed: e.dashed === true,
    })
  }
  const blanks = Array.isArray(r.blanks) ? keptBlanks(r.blanks.filter((k) => typeof k === 'string'), vertices) : undefined
  return {
    vertices, edges,
    ...(r.circles === true && { circles: true }),
    ...((r.beside === 'matrix' || r.beside === 'list') && { beside: r.beside }),
    ...(r.shade === true && { shade: true }),
    ...(blanks && { blanks }),
  }
}

// ----- Examples to start from

/** A network written briefly: vertices as name → spot, edges as "AB 7" (weight after a space), "A>B" one way, "*" highlighted, "~" dashed. */
function written(vertices: Record<string, [number, number]>, edges: string[]): Network {
  const vs: Vertex[] = Object.entries(vertices).map(([name, [x, y]], i) => ({ id: `v${i + 1}`, name, x, y }))
  const id = (name: string) => vs.find((v) => v.name === name)!.id
  const es: Edge[] = edges.map((text, i) => {
    const [pair, weight = ''] = text.split(' ')
    const flags = pair.replace(/[A-Z]/g, '')
    const [a, b] = pair.replace(/[^A-Z]/g, '').split('')
    return {
      id: `e${i + 1}`, a: id(a), b: id(b), weight,
      direction: flags.includes('>') ? 'forward' : 'both', highlight: flags.includes('*'), dashed: flags.includes('~'),
    }
  })
  return { vertices: vs, edges: es }
}

const TOWNS: Record<string, [number, number]> = {
  A: [170, 300], B: [370, 130], C: [370, 470], D: [610, 130], E: [610, 470], F: [800, 300],
}

export interface Example {
  id: string
  name: string
  /** what it's for, in a few words */
  note: string
  network: Network
}

export const EXAMPLES: Example[] = [
  {
    id: 'weighted',
    name: 'Weighted network',
    note: 'Six towns and the roads between them, in km',
    network: written(TOWNS, ['AB 7', 'AC 5', 'BC 4', 'BD 8', 'CD 9', 'CE 6', 'DE 3', 'DF 5', 'EF 8']),
  },
  {
    id: 'spanning-tree',
    name: 'Minimum spanning tree',
    note: 'The same network with its minimum spanning tree highlighted',
    network: written(TOWNS, ['AB 7', '*AC 5', '*BC 4', 'BD 8', 'CD 9', '*CE 6', '*DE 3', '*DF 5', 'EF 8']),
  },
  {
    id: 'directed',
    name: 'Directed network',
    note: 'One-way edges from S to T, for a shortest route',
    network: written(
      { S: [160, 300], A: [380, 140], B: [380, 460], C: [600, 140], D: [600, 460], T: [820, 300] },
      ['S>A 4', 'S>B 2', 'B>A 1', 'A>C 5', 'B>D 9', 'C>D 2', 'C>T 6', 'D>T 3'],
    ),
  },
  {
    id: 'euler',
    name: 'Network for an Euler trail',
    note: 'No weights, for degree and Euler trail questions',
    network: written(
      { A: [320, 470], B: [640, 470], C: [640, 260], D: [480, 100], E: [320, 260] },
      ['AB', 'BC', 'CD', 'DE', 'EA', 'AC'],
    ),
  },
  {
    id: 'bridges',
    name: 'Seven bridges',
    note: 'The Königsberg bridges: multiple edges, and no Euler trail',
    network: written(
      { A: [400, 90], B: [400, 300], C: [400, 510], D: [720, 300] },
      ['AB', 'AB', 'BC', 'BC', 'AD', 'BD', 'CD'],
    ),
  },
  {
    id: 'loops',
    name: 'Loops and multiple edges',
    note: 'For counting degrees, where a loop counts 2',
    network: written(
      { A: [230, 300], B: [480, 130], C: [480, 470], D: [730, 300] },
      ['AA', 'AB', 'AB', 'AC', 'BC', 'BD', 'CD', 'DD'],
    ),
  },
]

/** Examples for computer science, with the vertices as circles. */
export const COMPUTING_EXAMPLES: Example[] = [
  {
    id: 'state-machine',
    name: 'State machine',
    note: 'Accepts any input containing 11',
    network: {
      vertices: [
        { id: 'v1', name: 'S₀', x: 260, y: 300, start: true },
        { id: 'v2', name: 'S₁', x: 480, y: 300 },
        { id: 'v3', name: 'S₂', x: 700, y: 300, accept: true },
      ],
      edges: ([['v1', 'v1', '0'], ['v1', 'v2', '1'], ['v2', 'v1', '0'], ['v2', 'v3', '1'], ['v3', 'v3', '0, 1']] as const).map(
        ([a, b, weight], i) => ({ id: `e${i + 1}`, a, b, weight, direction: 'forward', highlight: false, dashed: false }),
      ),
      circles: true,
    },
  },
  {
    id: 'matrix',
    name: 'Adjacency matrix',
    note: 'A weighted graph and its matrix. Click a cell to blank it',
    network: {
      ...written(
        { A: [250, 300], B: [410, 180], C: [410, 420], D: [610, 180], E: [610, 420] },
        ['AB 4', 'AC 7', 'BC 2', 'BD 5', 'CE 3', 'DE 1'],
      ),
      circles: true,
      beside: 'matrix',
    },
  },
]

/** A copy of an example to work on. */
export const exampleNetwork = (id: string): Network =>
  structuredClone([...EXAMPLES, ...COMPUTING_EXAMPLES].find((x) => x.id === id)!.network)
