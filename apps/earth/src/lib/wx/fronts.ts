// Weather fronts drawn in black and white: the shapes, not colors, tell them
// apart. Cold: triangles. Warm: half circles. Both point the way the front
// moves. Stationary: triangles and half circles on opposite sides, taking
// turns. Occluded: triangles and half circles taking turns on the same side.

import { alongLine, r1, type Point } from '../shared/geom'

export const FRONTS = { cold: 'Cold front', warm: 'Warm front', stationary: 'Stationary front', occluded: 'Occluded front' } as const
export type FrontKind = keyof typeof FRONTS

export interface FrontSymbol {
  shape: 'triangle' | 'half'
  d: string
}

/**
 * The symbols along a front's line (in px). `side` is which side of the
 * line they go on, looking along it from its first point: 1 = right,
 * −1 = left. Put them on the side the front is moving toward.
 */
export function frontSymbols(points: Point[], kind: FrontKind, side: 1 | -1 = 1, spacing = 34, size = 7): FrontSymbol[] {
  return alongLine(points, spacing).map(({ at, angle }, n) => {
    const ux = Math.cos(angle)
    const uy = Math.sin(angle)
    let shape: FrontSymbol['shape'] = kind === 'warm' ? 'half' : 'triangle'
    let s = side
    if (kind === 'stationary' || kind === 'occluded') shape = n % 2 ? 'half' : 'triangle'
    if (kind === 'stationary' && n % 2) s = -side as 1 | -1
    // Right of travel on screen (y down) is the direction rotated clockwise.
    const nx = -uy * s
    const ny = ux * s
    const a = { x: at.x - ux * size, y: at.y - uy * size }
    const b = { x: at.x + ux * size, y: at.y + uy * size }
    if (shape === 'triangle') {
      const tip = { x: at.x + nx * size * 1.4, y: at.y + ny * size * 1.4 }
      return { shape, d: `M${r1(a.x)} ${r1(a.y)}L${r1(tip.x)} ${r1(tip.y)}L${r1(b.x)} ${r1(b.y)}Z` }
    }
    // The half circle bulges toward the side: from a to b, sweeping that way.
    return { shape, d: `M${r1(a.x)} ${r1(a.y)}A${size} ${size} 0 0 ${s > 0 ? 0 : 1} ${r1(b.x)} ${r1(b.y)}Z` }
  })
}
