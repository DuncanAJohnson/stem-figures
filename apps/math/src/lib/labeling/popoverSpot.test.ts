import { describe, expect, it } from 'vitest'
import { EDGE, GAP, keepOnScreen, popoverSpot } from './popoverSpot'

const win = { w: 1280, h: 460 }
const open = (at: { x: number; y: number }, h: number, more: Partial<Parameters<typeof popoverSpot>[0]> = {}) =>
  popoverSpot({ at, side: 'below', around: null, moved: null, w: 272, h, win, ...more })

describe('popoverSpot', () => {
  it('opens below the spot when it fits, centered on it', () => {
    expect(open({ x: 600, y: 100 }, 180)).toEqual({ left: 600 - 136, top: 100 + GAP })
  })

  it('flips above when there is no room below', () => {
    expect(open({ x: 600, y: 400 }, 180)).toEqual({ left: 464, top: 400 - GAP - 180 })
  })

  it('stays inside the window when it fits neither below nor above', () => {
    // A short laptop screen, the angle's arc halfway down: 240 px tall fits neither way.
    const p = open({ x: 600, y: 230 }, 240)
    expect(p.top).toBeGreaterThanOrEqual(EDGE)
    expect(p.top + 240).toBeLessThanOrEqual(win.h - EDGE)
  })

  it('keeps to the window when taller than it', () => {
    expect(open({ x: 600, y: 230 }, 600).top).toBe(EDGE)
  })

  it('does not move a panel that is already on screen', () => {
    expect(keepOnScreen({ left: 300, top: 200 }, 272, 180, win)).toEqual({ left: 300, top: 200 })
  })

  it('pulls a panel that has grown past the bottom back up, just enough', () => {
    // Opened below the arc at 240, then a text box appeared inside it.
    expect(keepOnScreen({ left: 300, top: 240 }, 272, 260, win)).toEqual({ left: 300, top: win.h - EDGE - 260 })
  })

  it('goes beside a box it must not cover, on the side asked for when there is room', () => {
    const around = { x: 100, y: 100, w: 200, h: 40 }
    expect(open({ x: 0, y: 0 }, 180, { around, side: 'right' })).toEqual({ left: 300 + GAP, top: 120 - 90 })
    // No room on the right: the left is tried next, then below.
    expect(open({ x: 0, y: 0 }, 180, { around: { ...around, x: 1000 }, side: 'right' })).toEqual({ left: 1000 - GAP - 272, top: 30 })
  })

  it('keeps a moved panel where it was put, inside the window', () => {
    expect(open({ x: 0, y: 0 }, 180, { moved: { left: 50, top: 60 } })).toEqual({ left: 50, top: 60 })
    expect(open({ x: 0, y: 0 }, 180, { moved: { left: 5000, top: 5000 } })).toEqual({ left: 1280 - EDGE - 272, top: 460 - EDGE - 180 })
  })
})
