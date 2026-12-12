import { describe, expect, it } from 'vitest'
import { DOT_R, drawNetwork, segmentHitsRect, type Rect } from './figure'
import {
  addVertex, BOARD, connect, deleteEdge, deleteVertex, describe as describeNetwork, emptyNetwork, EXAMPLES, exampleNetwork, MARGIN,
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

  it('never join a vertex to itself, or the same two vertices twice', () => {
    const n = built([[100, 100], [300, 100]], ['AB'])
    expect(connect(n, 'v1', 'v1')).toBeNull()
    const again = connect(n, 'v2', 'v1')!
    expect(again.network).toBe(n)
    expect(again.id).toBe('e1')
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
        { id: 'e2', a: 'v2', b: 'v1' },
        { id: 'e3', a: 'v1', b: 'v1' },
        { id: 'e4', a: 'v1', b: 'v9' },
      ],
    })
    expect(n.vertices).toEqual([
      { id: 'v1', name: 'A', x: 100, y: 100 },
      { id: 'v2', name: 'B', x: BOARD.w - MARGIN, y: 100 },
    ])
    expect(n.edges).toEqual([{ id: 'e1', a: 'v1', b: 'v2', weight: '5', direction: 'both', highlight: false, dashed: false }])
  })

  it('is empty when there is nothing readable', () => {
    expect(tidyNetwork(null)).toEqual(emptyNetwork())
    expect(tidyNetwork('junk')).toEqual(emptyNetwork())
  })
})

describe('the examples', () => {
  it('are all readable networks with no loops or repeated edges, on the board', () => {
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
    const degree = (id: string) => n.edges.filter((e) => e.a === id || e.b === id).length
    expect(n.vertices.filter((v) => degree(v.id) % 2).map((v) => v.name)).toEqual(['A', 'C'])
  })

  it('are copies, so changing one leaves the example as it was', () => {
    const n = exampleNetwork('weighted')
    n.vertices[0].x = 0
    expect(exampleNetwork('weighted').vertices[0].x).not.toBe(0)
  })
})

describe('the drawing', () => {
  it('draws each edge from vertex to vertex, thick when highlighted, and an arrowhead centered on a one-way edge', () => {
    let n = built([[100, 300], [500, 300]], ['AB'])
    n = setEdge(n, 'e1', { direction: 'forward', highlight: true })
    const d = drawNetwork(n, 'medium')
    expect(d.edges[0]).toMatchObject({ from: [100, 300], to: [500, 300], dashed: false })
    expect(d.edges[0].width).toBeGreaterThan(drawNetwork(built([[100, 300], [500, 300]], ['AB']), 'medium').edges[0].width)
    const [tip, p, q] = d.heads[0]
    // Pointing from A to B, symmetric about the edge, centered on its middle.
    expect(tip[1]).toBeCloseTo(300)
    expect(tip[0]).toBeGreaterThan(p[0])
    expect(p[0]).toBeCloseTo(q[0])
    expect(p[1] + q[1]).toBeCloseTo(600)
    expect((tip[0] + p[0]) / 2).toBeCloseTo(300)
  })

  it('points a back edge from B to A', () => {
    const n = setEdge(built([[100, 300], [500, 300]], ['AB']), 'e1', { direction: 'back' })
    const [tip, p] = drawNetwork(n, 'medium').heads[0]
    expect(tip[0]).toBeLessThan(p[0])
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

  it('names a vertex on the side away from its edges', () => {
    // A at the left end of a single edge running right: its name goes on its left.
    const d = drawNetwork(built([[100, 300], [500, 300]], ['AB']), 'medium')
    const a = d.labels.find((l) => l.key === 'v:v1')!
    expect(a.rect.x1).toBeLessThan(100 - DOT_R)
  })

  it('keeps every label clear of every line, dot and other label in the examples, at every label size', () => {
    for (const ex of EXAMPLES) {
      for (const size of ['small', 'medium', 'large'] as const) {
        const d = drawNetwork(ex.network, size)
        for (const [i, l] of d.labels.entries()) {
          for (const e of d.edges) expect(segmentHitsRect(e.from, e.to, l.rect), `${ex.id} ${size} ${l.key} on ${e.id}`).toBe(false)
          for (const dot of d.dots) {
            const r = l.rect
            const near = Math.hypot(dot.at[0] - Math.max(r.x0, Math.min(dot.at[0], r.x1)), dot.at[1] - Math.max(r.y0, Math.min(dot.at[1], r.y1)))
            expect(near, `${ex.id} ${size} ${l.key} on ${dot.id}`).toBeGreaterThan(DOT_R)
          }
          for (const other of d.labels.slice(i + 1)) expect(meet(l.rect, other.rect), `${ex.id} ${size} ${l.key} on ${other.key}`).toBe(false)
        }
      }
    }
  })

  it('crops round everything drawn, labels included', () => {
    const d = drawNetwork(exampleNetwork('weighted'), 'large')
    const c = d.crop!
    for (const l of d.labels) {
      expect(l.rect.x0).toBeGreaterThanOrEqual(c.x)
      expect(l.rect.y0).toBeGreaterThanOrEqual(c.y)
      expect(l.rect.x1).toBeLessThanOrEqual(c.x + c.w)
      expect(l.rect.y1).toBeLessThanOrEqual(c.y + c.h)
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
})
