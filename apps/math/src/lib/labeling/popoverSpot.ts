// Where Popover.svelte puts itself on the screen, worked out from its size
// and the window's, so it can be tested without a browser. Whatever the
// rule picks, the panel ends up inside the window, a little in from its edges.

export type Spot = { left: number; top: number }
export type Side = 'below' | 'above' | 'left' | 'right'
type Box = { x: number; y: number; w: number; h: number }

export const GAP = 10
export const EDGE = 8

/** Moves a panel of this size just far enough to be inside the window. */
export function keepOnScreen(p: Spot, w: number, h: number, win: { w: number; h: number }): Spot {
  return {
    left: Math.max(EDGE, Math.min(p.left, win.w - EDGE - w)),
    top: Math.max(EDGE, Math.min(p.top, win.h - EDGE - h)),
  }
}

/**
 * Where a panel w × h opens for a spot `at`: on `side` of it, flipping to the
 * other side when there's no room. Given `around`, a box it must not cover,
 * it goes beside the box instead. Once `moved`, it stays where it was put.
 */
export function popoverSpot(o: {
  at: { x: number; y: number }; side: Side; around: Box | null; moved: Spot | null
  w: number; h: number; win: { w: number; h: number }
}): Spot {
  const { at, side, around: r, w, h, win } = o
  const inside = (p: Spot) => keepOnScreen(p, w, h, win)
  if (o.moved) return inside(o.moved)
  if (r) {
    const spots = {
      right: { left: r.x + r.w + GAP, top: r.y + r.h / 2 - h / 2 },
      left: { left: r.x - GAP - w, top: r.y + r.h / 2 - h / 2 },
      below: { left: r.x + r.w / 2 - w / 2, top: r.y + r.h + GAP },
      above: { left: r.x + r.w / 2 - w / 2, top: r.y - GAP - h },
    }
    // Centered on the box along it, but kept in the window that way.
    const along = (k: Side, p: Spot) => (k === 'left' || k === 'right' ? { ...p, top: inside(p).top } : { ...p, left: inside(p).left })
    const fits = (p: Spot) => p.left >= EDGE && p.top >= EDGE && p.left + w <= win.w - EDGE && p.top + h <= win.h - EDGE
    const order = [side, 'right', 'left', 'below', 'above'] as const
    const k = order.find((k) => fits(along(k, spots[k])))
    return k ? along(k, spots[k]) : inside(spots[side])
  }
  if (side === 'left' || side === 'right') {
    const right = side === 'right' ? at.x + GAP + w <= win.w - EDGE : at.x - GAP - w < EDGE
    return inside({ top: at.y - h / 2, left: right ? at.x + GAP : at.x - GAP - w })
  }
  const below = side === 'below' ? at.y + GAP + h <= win.h - EDGE : at.y - GAP - h < EDGE
  return inside({ top: below ? at.y + GAP : at.y - GAP - h, left: at.x - w / 2 })
}
