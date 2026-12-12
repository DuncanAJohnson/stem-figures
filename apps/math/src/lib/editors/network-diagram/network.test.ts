import { describe, expect, it } from 'vitest'
import { DOT_R, drawNetwork, segmentHitsRect, segmentToRect, type Drawn, type Rect } from './figure'
import {
  addVertex, BOARD, connect, degree, deleteEdge, deleteVertex, describe as describeNetwork, emptyNetwork, EXAMPLES, exampleNetwork, MARGIN,
  moveVertex, nextName, renameVertex, setEdge, tidyNetwork, type Network,
} from './network'

/** A network built by clicking: vertices at these spots, then these pairs joined (by name). */
function built(spots: [number, number][], pairs: string[] = []): Network {
  let n = emptyNetwork()
  for (const [x, y] of spots) n = addVertex(n, x, y).network
  const id = (name: string) => n.vertices.find((v) => v.name === name)!.id
  for (const p of pairs) n = connect(n, id(p[0]), id(p[1]))!.network
  return n
}

const meet = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1

describe('vertices', () => {
  it('are lettered A, B, C… in turn, reusing a letter that was freed', () => {
    let n = built([[100, 100], [200, 100], [300, 100]])
    expect(n.vertices.map((v) => v.name)).toEqual(['A', 'B', 'C'])
    n = deleteVertex(n, n.vertices[1].id)
    n = addVertex(n, 400, 100).network
    expect(n.vertices.map((v) => v.name)).toEqual(['A', 'C', 'B'])
  })

  it('go on AA, AB… after Z', () => {
    const vs = Array.from({ length: 27 }, (_, i) => ({ id: `v${i + 1}`, name: i < 26 ? String.fromCharCode(65 + i) : 'AA', x: 0, y: 0 }))
    expect(nextName(vs.slice(0, 26))).toBe('AA')
    expect(nextName(vs)).toBe('AB')
  })

  it('stay on the board when added or dragged off it', () => {
    let n = built([[-50, 9999]])
    expect(n.vertices[0]).toMatchObject({ x: MARGIN, y: BOARD.h - MARGIN })
    n = moveVertex(n, n.vertices[0].id, 5000, -3)
    expect(n.vertices[0]).toMatchObject({ x: BOARD.w - MARGIN, y: MARGIN })
  })

  it('can be renamed', () => {
    const n = built([[100, 100]])
    expect(renameVertex(n, n.vertices[0].id, 'Home').vertices[0].name).toBe('Home')
  })

  it('take their edges with them when deleted', () => {
    const n = built([[100, 100], [300, 100], [200, 300]], ['AB', 'BC', 'CA'])
    const left = deleteVertex(n, n.vertices[0].id)
    expect(left.vertices.map((v) => v.name)).toEqual(['B', 'C'])
    expect(left.edges).toHaveLength(1)
  })
})

describe('edges', () => {
  it('join two vertices as a plain two-way edge', () => {
    const n = built([[100, 100], [300, 100]], ['AB'])
    expect(n.edges).toEqual([{ id: 'e1', a: 'v1', b: 'v2', weight: '', direction: 'both', highlight: false, dashed: false }])
  })

  it('can join the same two vertices again, and a vertex to itself as a loop', () => {
    const n = built([[100, 100], [300, 100]], ['AB', 'BA', 'AA'])
    expect(n.edges.map((e) => [e.id, e.a, e.b])).toEqual([['e1', 'v1', 'v2'], ['e2', 'v2', 'v1'], ['e3', 'v1', 'v1']])
    expect(connect(n, 'v1', 'v9')).toBeNull()
  })

  it('count toward degree once at each end, so a loop counts 2', () => {
    const n = built([[100, 100], [300, 100], [200, 300]], ['AB', 'AB', 'AA', 'BC'])
    expect(n.vertices.map((v) => degree(n, v.id))).toEqual([4, 3, 1])
    // Every edge has two ends.
    expect(n.vertices.reduce((s, v) => s + degree(n, v.id), 0)).toBe(2 * n.edges.length)
  })

  it('describe a loop and its way round', () => {
    const n = setEdge(built([[100, 100]], ['AA']), 'e1', { direction: 'forward', weight: '3' })
    expect(describeNetwork(n)).toBe('A network of 1 vertex and 1 edge; a loop at A, clockwise (3)')
  })

  it('take a weight, a direction, a highlight and dashes, and can be deleted', () => {
    let n = built([[100, 100], [300, 100]], ['AB'])
    n = setEdge(n, 'e1', { weight: '12', direction: 'back', highlight: true, dashed: true })
    expect(n.edges[0]).toMatchObject({ weight: '12', direction: 'back', highlight: true, dashed: true })
    expect(describeNetwork(n)).toBe('A network of 2 vertices and 1 edge; B to A (12), highlighted, dashed')
    expect(deleteEdge(n, 'e1').edges).toEqual([])
  })
})

describe('a network from storage', () => {
  it('keeps what it can read and drops the rest', () => {
    const n = tidyNetwork({
      vertices: [
        { id: 'v1', name: 'A', x: 100, y: 100 },
        { id: 'v1', name: 'again', x: 0, y: 0 },
        { id: 'v2', name: 'B', x: 2000, y: 100 },
        { id: 'v3', name: 7, x: 'far', y: 0 },
      ],
      edges: [
        { id: 'e1', a: 'v1', b: 'v2', weight: 5, direction: 'sideways', highlight: 'yes' },
        { id: 'e2', a: 'v2', b: 'v1', direction: 'forward' },
        { id: 'e3', a: 'v1', b: 'v1' },
        { id: 'e4', a: 'v1', b: 'v9' },
        { id: 'e1', a: 'v1', b: 'v2' },
      ],
    })
    expect(n.vertices).toEqual([
      { id: 'v1', name: 'A', x: 100, y: 100 },
      { id: 'v2', name: 'B', x: BOARD.w - MARGIN, y: 100 },
    ])
    expect(n.edges).toEqual([
      { id: 'e1', a: 'v1', b: 'v2', weight: '5', direction: 'both', highlight: false, dashed: false },
      { id: 'e2', a: 'v2', b: 'v1', weight: '', direction: 'forward', highlight: false, dashed: false },
      { id: 'e3', a: 'v1', b: 'v1', weight: '', direction: 'both', highlight: false, dashed: false },
    ])
  })

  it('is empty when there is nothing readable', () => {
    expect(tidyNetwork(null)).toEqual(emptyNetwork())
    expect(tidyNetwork('junk')).toEqual(emptyNetwork())
  })
})

describe('the examples', () => {
  it('are all readable networks, on the board', () => {
    for (const ex of EXAMPLES) expect(tidyNetwork(ex.network), ex.id).toEqual(ex.network)
  })

  it('highlight a true minimum spanning tree', () => {
    const n = exampleNetwork('spanning-tree')
    // Kruskal's algorithm: the lightest edges that don't close a cycle.
    const group = new Map(n.vertices.map((v) => [v.id, v.id]))
    const find = (v: string): string => (group.get(v) === v ? v : find(group.get(v)!))
    const tree = new Set<string>()
    for (const e of [...n.edges].sort((a, b) => Number(a.weight) - Number(b.weight))) {
      const [ra, rb] = [find(e.a), find(e.b)]
      if (ra !== rb) {
        group.set(ra, rb)
        tree.add(e.id)
      }
    }
    expect(new Set(n.edges.filter((e) => e.highlight).map((e) => e.id))).toEqual(tree)
    expect(tree.size).toBe(n.vertices.length - 1)
    // A unique tree: no two edges share a weight where it matters, so it's the answer.
    expect(n.edges.filter((e) => e.highlight).reduce((s, e) => s + Number(e.weight), 0)).toBe(23)
  })

  it('give the directed network one shortest route from S to T', () => {
    const n = exampleNetwork('directed')
    const name = (id: string) => n.vertices.find((v) => v.id === id)!.name
    const routes: { path: string; length: number }[] = []
    const walk = (at: string, path: string, length: number) => {
      if (name(at) === 'T') return void routes.push({ path, length })
      for (const e of n.edges.filter((e) => e.a === at && e.direction === 'forward')) walk(e.b, path + name(e.b), length + Number(e.weight))
    }
    walk(n.vertices.find((v) => v.name === 'S')!.id, 'S', 0)
    const best = Math.min(...routes.map((r) => r.length))
    expect(routes.filter((r) => r.length === best)).toEqual([{ path: 'SBACDT', length: 13 }])
  })

  it('give the Euler trail network exactly two odd vertices', () => {
    const n = exampleNetwork('euler')
    expect(n.vertices.filter((v) => degree(n, v.id) % 2).map((v) => v.name)).toEqual(['A', 'C'])
  })

  it('give the seven bridges four odd vertices, and count each loop 2 in the loops example', () => {
    const b = exampleNetwork('bridges')
    expect(b.vertices.map((v) => degree(b, v.id))).toEqual([3, 5, 3, 3])
    const l = exampleNetwork('loops')
    expect(l.vertices.map((v) => degree(l, v.id))).toEqual([5, 4, 3, 4])
  })

  it('are copies, so changing one leaves the example as it was', () => {
    const n = exampleNetwork('weighted')
    n.vertices[0].x = 0
    expect(exampleNetwork('weighted').vertices[0].x).not.toBe(0)
  })
})

/** Every straight piece of every edge, as drawn. */
const pieces = (d: Drawn) => d.edges.flatMap((e) => e.pts.slice(1).map((q, k) => ({ id: e.id, p: e.pts[k], q })))

describe('the drawing', () => {
  it('draws each edge from vertex to vertex, thick when highlighted, with the arrowhead at its end touching the dot', () => {
    let n = built([[100, 300], [500, 300]], ['AB'])
    n = setEdge(n, 'e1', { direction: 'forward', highlight: true })
    const d = drawNetwork(n, 'medium')
    expect(d.edges[0]).toMatchObject({ pts: [[100, 300], [500, 300]], dashed: false })
    expect(d.edges[0].whole).toBe('M100.0,300.0 L500.0,300.0')
    expect(d.edges[0].width).toBeGreaterThan(drawNetwork(built([[100, 300], [500, 300]], ['AB']), 'medium').edges[0].width)
    const [tip, p, q] = d.heads[0]
    // Pointing from A to B, symmetric about the edge, its tip at the edge of B's dot.
    expect(tip[1]).toBeCloseTo(300)
    expect(tip[0]).toBeCloseTo(500 - DOT_R)
    expect(tip[0]).toBeGreaterThan(p[0])
    expect(p[0]).toBeCloseTo(q[0])
    expect(p[1] + q[1]).toBeCloseTo(600)
    // The line stops inside the arrowhead, short of its tip.
    const end = Number(d.edges[0].d.split(/[ ,L]+/).at(-2))
    expect(end).toBeGreaterThan(p[0])
    expect(end).toBeLessThan(tip[0])
  })

  it('points a back edge from B to A', () => {
    const n = setEdge(built([[100, 300], [500, 300]], ['AB']), 'e1', { direction: 'back' })
    const [tip, p] = drawNetwork(n, 'medium').heads[0]
    expect(tip[0]).toBeLessThan(p[0])
    expect(tip[0]).toBeCloseTo(100 + DOT_R)
  })

  it('puts a weight beside the middle of its edge, clear of the line', () => {
    const n = setEdge(built([[100, 300], [500, 300]], ['AB']), 'e1', { weight: '12' })
    const w = drawNetwork(n, 'medium').labels.find((l) => l.key === 'e:e1')!
    expect((w.rect.x0 + w.rect.x1) / 2).toBeCloseTo(300)
    expect(w.rect.y1 < 299 || w.rect.y0 > 301).toBe(true)
  })

  it('keeps a weight clear of a one-way edge’s arrowhead', () => {
    const n = setEdge(built([[100, 300], [500, 300]], ['AB']), 'e1', { weight: '12', direction: 'forward' })
    const d = drawNetwork(n, 'medium')
    const w = d.labels.find((l) => l.key === 'e:e1')!
    for (const [x, y] of d.heads[0]) expect(x > w.rect.x0 && x < w.rect.x1 && y > w.rect.y0 && y < w.rect.y1).toBe(false)
  })

  it('bows several edges between the same two vertices apart, each with its own weight', () => {
    let n = built([[100, 300], [500, 300]], ['AB', 'BA', 'AB'])
    n = setEdge(setEdge(setEdge(n, 'e1', { weight: '4' }), 'e2', { weight: '5' }), 'e3', { weight: '6' })
    const d = drawNetwork(n, 'medium')
    const middles = d.edges.map((e) => e.pts[Math.floor(e.pts.length / 2)][1]).sort((a, b) => a - b)
    // One above, one straight, one below, well apart.
    expect(middles[1]).toBeCloseTo(300)
    expect(middles[1] - middles[0]).toBeGreaterThan(30)
    expect(middles[2] - middles[1]).toBeGreaterThan(30)
    expect(d.labels.filter((l) => l.of.kind === 'edge')).toHaveLength(3)
    // Two edges: both bowed, one each side.
    const two = drawNetwork(built([[100, 300], [500, 300]], ['AB', 'AB']), 'medium')
    const [m1, m2] = two.edges.map((e) => e.pts[12][1])
    expect(Math.sign(m1 - 300) * Math.sign(m2 - 300)).toBe(-1)
  })

  it('draws a loop off its vertex, away from its other edges, with its arrow and weight', () => {
    // A with an edge to its right: the loop goes left.
    let n = built([[300, 300], [600, 300]], ['AB', 'AA'])
    n = setEdge(n, 'e2', { direction: 'forward', weight: '2' })
    const d = drawNetwork(n, 'medium')
    const loop = d.edges.find((e) => e.id === 'e2')!
    expect(loop.pts[0]).toEqual([300, 300])
    expect(loop.pts.at(-1)![0]).toBeCloseTo(300)
    expect(loop.pts[12][0]).toBeLessThan(270)
    const [tip] = d.heads[0]
    expect(Math.hypot(tip[0] - 300, tip[1] - 300)).toBeCloseTo(DOT_R)
    const w = d.labels.find((l) => l.key === 'e:e2')!
    expect(w.rect.x1).toBeLessThan(Math.min(...loop.pts.map((p) => p[0])))
    // Clockwise on the page: leaving A down and to the left, coming back from above. Counterclockwise the other way.
    expect(loop.pts[2][1]).toBeGreaterThan(300)
    expect(tip[1]).toBeLessThan(300)
    const back = drawNetwork(setEdge(n, 'e2', { direction: 'back' }), 'medium')
    expect(back.edges.find((e) => e.id === 'e2')!.pts[2][1]).toBeLessThan(300)
    expect(back.heads[0][0][1]).toBeGreaterThan(300)
  })

  it('names a vertex on the side away from its edges', () => {
    // A at the left end of a single edge running right: its name goes on its left.
    const d = drawNetwork(built([[100, 300], [500, 300]], ['AB']), 'medium')
    const a = d.labels.find((l) => l.key === 'v:v1')!
    expect(a.rect.x1).toBeLessThan(100 - DOT_R)
  })

  it('names a vertex with two loops and several edges in clear space, with room round it, outside its loops', () => {
    const inside = (q: [number, number], poly: [number, number][]) => {
      let odd = false
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [a, b] = [poly[i], poly[j]]
        if (a[1] > q[1] !== b[1] > q[1] && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd
      }
      return odd
    }
    const busy: [string, Network][] = [
      ['cross', built([[480, 300], [200, 300], [760, 300], [480, 80], [480, 520]], ['AA', 'AA', 'AB', 'AC', 'AD', 'AE'])],
      ['star', built([[480, 300], [200, 300], [760, 300], [340, 60], [620, 60], [340, 540], [620, 540]], ['AA', 'AA', 'AB', 'AC', 'AD', 'AE', 'AF', 'AG'])],
      ['multi', built([[480, 300], [200, 300], [760, 300], [480, 80]], ['AA', 'AA', 'AB', 'AC', 'AD', 'AB'])],
      ['corner', built([[480, 300], [300, 300], [480, 120]], ['AA', 'AA', 'AB', 'AC', 'AB', 'AC'])],
    ]
    for (const [id, n0] of busy) {
      let n = n0
      for (const e of n.edges) n = setEdge(n, e.id, { weight: e.id.slice(1) })
      for (const [size, scale] of [['small', 0.8], ['medium', 1], ['large', 1.4]] as const) {
        const d = drawNetwork(n, size)
        const name = d.labels.find((l) => l.key === 'v:v1')!.rect
        const room = Math.min(...pieces(d).map((e) => segmentToRect(e.p, e.q, name) - 1))
        expect(room, `${id} ${size}`).toBeGreaterThanOrEqual(0.4 * 20 * scale - 0.01)
        const mid: [number, number] = [(name.x0 + name.x1) / 2, (name.y0 + name.y1) / 2]
        const loops = d.edges.filter((e) => ['e1', 'e2'].includes(e.id))
        for (const l of loops) expect(inside(mid, l.pts as [number, number][]), `${id} ${size} in ${l.id}`).toBe(false)
        // The two loops keep apart: neither's tip is inside the other.
        expect(inside(loops[0].pts[12] as [number, number], loops[1].pts as [number, number][])).toBe(false)
        expect(inside(loops[1].pts[12] as [number, number], loops[0].pts as [number, number][])).toBe(false)
      }
    }
  })

  it('shares one gap between two loops at a vertex with no other room, side by side', () => {
    // A with edges up and left: both loops go in the wide gap down and to the right, apart.
    const d = drawNetwork(built([[300, 300], [100, 300], [300, 100]], ['AB', 'AC', 'AA', 'AA']), 'medium')
    const tips = d.edges.filter((e) => e.id === 'e3' || e.id === 'e4').map((e) => e.pts[12])
    for (const [x, y] of tips) expect(x > 300 || y > 300).toBe(true)
    expect(Math.hypot(tips[0][0] - tips[1][0], tips[0][1] - tips[1][1])).toBeGreaterThan(40)
  })

  it('draws two loops at a lone vertex up and down', () => {
    const d = drawNetwork(built([[300, 300]], ['AA', 'AA']), 'medium')
    expect(d.edges[0].pts[12][1]).toBeLessThan(270)
    expect(d.edges[1].pts[12][1]).toBeGreaterThan(330)
  })

  it('keeps every label clear of every line, dot and other label in the examples and a multigraph, at every label size', () => {
    let multi = built([[200, 300], [500, 150], [500, 450], [800, 300]], ['AB', 'AB', 'AC', 'BC', 'BD', 'CD', 'CD', 'CC', 'AA'])
    for (const e of multi.edges) multi = setEdge(multi, e.id, { weight: e.id.slice(1) + '0', direction: e.a === e.b ? 'forward' : 'both' })
    for (const [id, net] of [...EXAMPLES.map((ex) => [ex.id, ex.network] as const), ['multigraph', multi] as const]) {
      for (const size of ['small', 'medium', 'large'] as const) {
        const d = drawNetwork(net, size)
        for (const [i, l] of d.labels.entries()) {
          for (const e of pieces(d)) expect(segmentHitsRect(e.p, e.q, l.rect), `${id} ${size} ${l.key} on ${e.id}`).toBe(false)
          for (const dot of d.dots) {
            const r = l.rect
            const near = Math.hypot(dot.at[0] - Math.max(r.x0, Math.min(dot.at[0], r.x1)), dot.at[1] - Math.max(r.y0, Math.min(dot.at[1], r.y1)))
            expect(near, `${id} ${size} ${l.key} on ${dot.id}`).toBeGreaterThan(DOT_R)
          }
          for (const other of d.labels.slice(i + 1)) expect(meet(l.rect, other.rect), `${id} ${size} ${l.key} on ${other.key}`).toBe(false)
        }
      }
    }
  })

  it('crops round everything drawn, labels and loops included', () => {
    const d = drawNetwork(exampleNetwork('weighted'), 'large')
    const c = d.crop!
    for (const l of d.labels) {
      expect(l.rect.x0).toBeGreaterThanOrEqual(c.x)
      expect(l.rect.y0).toBeGreaterThanOrEqual(c.y)
      expect(l.rect.x1).toBeLessThanOrEqual(c.x + c.w)
      expect(l.rect.y1).toBeLessThanOrEqual(c.y + c.h)
    }
    const loop = drawNetwork(built([[300, 300]], ['AA']), 'medium')
    for (const [x, y] of loop.edges[0].pts) {
      expect(x).toBeGreaterThan(loop.crop!.x)
      expect(y).toBeGreaterThan(loop.crop!.y)
    }
    expect(drawNetwork(emptyNetwork(), 'medium').crop).toBeNull()
  })

  it('grows its labels with the label size', () => {
    const n = setEdge(built([[100, 300], [500, 300]], ['AB']), 'e1', { weight: '12' })
    const width = (size: 'small' | 'large') => {
      const r = drawNetwork(n, size).labels.find((l) => l.key === 'e:e1')!.rect
      return r.x1 - r.x0
    }
    expect(width('large')).toBeGreaterThan(width('small'))
  })
})

describe('segmentHitsRect', () => {
  const r = { x0: 0, y0: 0, x1: 10, y1: 10 }
  it('finds a segment crossing, inside or missing a box', () => {
    expect(segmentHitsRect([-5, 5], [15, 5], r)).toBe(true)
    expect(segmentHitsRect([2, 2], [3, 3], r)).toBe(true)
    expect(segmentHitsRect([-5, -5], [-1, 20], r)).toBe(false)
    expect(segmentHitsRect([11, 0], [20, 10], r)).toBe(false)
  })

  it('and how far a segment that misses it is', () => {
    expect(segmentToRect([-5, 5], [15, 5], r)).toBe(0)
    expect(segmentToRect([13, -5], [13, 20], r)).toBeCloseTo(3)
    expect(segmentToRect([13, 14], [20, 20], r)).toBeCloseTo(5)
  })
})
