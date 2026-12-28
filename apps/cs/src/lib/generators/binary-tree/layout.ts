// Places a tree's nodes: parents centered over two children, an only child
// off to its own side, and subtrees as close together as they fit, so a deep
// tree stays narrow (the idea of Reingold and Tilford's tree drawing).

import type { Node } from './read'

export interface Sizes {
  /** half the width and height of a node */
  rx: number
  ry: number
  /** the least space between two nodes side by side */
  gap: number
  /** the least distance from one level to the next */
  drop: number
}

interface Point {
  node: Node
  x: number
}

/** The least space between a line and a node it isn't joined to. */
export const CLEAR = 5

/** Whether the line from a to b passes within CLEAR of the node at (x, y). */
export function touches(a: { x: number; y: number }, b: { x: number; y: number }, x: number, y: number, { rx, ry }: Pick<Sizes, 'rx' | 'ry'>) {
  // Scaled so the node with its clear space is a circle of radius 1 at the origin.
  const [w, h] = [rx + CLEAR, ry + CLEAR]
  const [ax, ay, bx, by] = [(a.x - x) / w, (a.y - y) / h, (b.x - x) / w, (b.y - y) / h]
  const [dx, dy] = [bx - ax, by - ay]
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy)))
  return Math.hypot(ax + t * dx, ay + t * dy) < 1 - 1e-6
}

export function placeTree(root: Node, sizes: Sizes): { places: Map<string, { x: number; y: number }>; width: number; height: number } {
  const { rx, ry, gap, drop } = sizes
  const apart = 2 * rx + gap
  const lines = (points: Point[]) => {
    const x = new Map(points.map((p) => [p.node, p.x]))
    return points.flatMap((p) => (p.node.parent && x.has(p.node.parent) ? [{ from: x.get(p.node.parent)!, to: p.x, level: p.node.level }] : []))
  }

  /** How far right of the left subtree's root the right one's has to be. */
  function distance(left: Point[], right: Point[]) {
    const edge = new Map<number, number>()
    for (const p of left) edge.set(p.node.level, Math.max(edge.get(p.node.level) ?? -Infinity, p.x))
    let d = apart
    for (const p of right) d = Math.max(d, (edge.get(p.node.level) ?? -Infinity) + apart - p.x)
    // A long sloping line can also run into a node in the other subtree.
    const [l, r] = [lines(left), lines(right)]
    const crosses = (from: ReturnType<typeof lines>, points: Point[], shift: number) =>
      from.some((e) => points.some((p) => {
        const row = p.node.level - e.level
        return (row === 0 || row === -1) && touches({ x: e.from, y: -drop }, { x: e.to, y: 0 }, p.x + shift, row * drop, sizes)
      }))
    while (crosses(l, right, d) || crosses(r, left, -d)) d += 2
    return d
  }

  /** The subtree's nodes, its own root at x = 0. */
  function place(node: Node): Point[] {
    const moved = (points: Point[], by: number) => points.map((p) => ({ ...p, x: p.x + by }))
    const left = node.left && place(node.left)
    const right = node.right && place(node.right)
    const half = left && right ? distance(left, right) / 2 : apart / 2
    return [{ node, x: 0 }, ...moved(left ?? [], -half), ...moved(right ?? [], half)]
  }

  const points = place(root)
  // A wide tree gets taller levels, so its top lines aren't nearly flat.
  const reach = Math.max(0, ...lines(points).map((e) => Math.abs(e.to - e.from)))
  const step = Math.max(drop, Math.min(drop * 1.6, reach * 0.32))
  const x0 = Math.min(...points.map((p) => p.x)) - rx
  return {
    places: new Map(points.map((p) => [p.node.key, { x: p.x - x0, y: ry + p.node.level * step }])),
    width: Math.max(...points.map((p) => p.x)) + rx - x0,
    height: 2 * ry + Math.max(...points.map((p) => p.node.level)) * step,
  }
}
