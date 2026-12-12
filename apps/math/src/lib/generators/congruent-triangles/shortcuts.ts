// The marks a congruence shortcut puts on a pair: which matching sides get
// ticks and which matching angles get arcs, numbered in order (one tick, two
// ticks…) so each pair reads as its own. Of the ways a shortcut can be shown
// (SAS at any of the three angles, say), the one using the most parts the
// figure gives for free is picked, like the shared side of a kite, and those
// free parts are marked only when the teacher asks.

import { FREE, type LayoutId, type PairId } from './pair.js'

export const SHORTCUTS = ['SSS', 'SAS', 'ASA', 'AAS', 'HL'] as const
export type Shortcut = (typeof SHORTCUTS)[number]

/** What each shortcut stands for, for the settings panel. */
export const SHORTCUT_NAMES: Record<Shortcut, string> = {
  SSS: 'Side-Side-Side',
  SAS: 'Side-Angle-Side',
  ASA: 'Angle-Side-Angle',
  AAS: 'Angle-Angle-Side',
  HL: 'Hypotenuse-Leg',
}

type Use = PairId[]

// Sides next to each angle, the side across from it, and the angles at each end of a side.
const NEXT_TO: Record<string, [PairId, PairId]> = { A1: ['S12', 'S31'], A2: ['S12', 'S23'], A3: ['S23', 'S31'] }
const ACROSS: Record<string, PairId> = { A1: 'S23', A2: 'S31', A3: 'S12' }
const ENDS: Record<string, [PairId, PairId]> = { S12: ['A1', 'A2'], S23: ['A2', 'A3'], S31: ['A3', 'A1'] }
const ANGLE_AT = ['A1', 'A2', 'A3'] as const

/** Every way to show a shortcut, as the pairs it marks in order. `right` is the role (0–2) of a right angle, if there is one. */
function ways(shortcut: Shortcut, right: number | null): Use[] {
  switch (shortcut) {
    case 'SSS':
      return [['S12', 'S23', 'S31']]
    case 'SAS':
      return ANGLE_AT.map((a) => [NEXT_TO[a][0], a, NEXT_TO[a][1]])
    case 'ASA':
      return (['S12', 'S23', 'S31'] as const).map((s) => [ENDS[s][0], s, ENDS[s][1]])
    case 'AAS':
      return (['S12', 'S23', 'S31'] as const).flatMap((between) => {
        const [a, b] = ENDS[between]
        return [[a, b, ACROSS[a]], [a, b, ACROSS[b]]] as Use[]
      })
    case 'HL': {
      if (right === null) return []
      const a = ANGLE_AT[right]
      return NEXT_TO[a].map((leg) => [leg, ACROSS[a]])
    }
  }
}

/**
 * The marks for a shortcut: congruence ticks or arcs by pair (pairs left out
 * get none), or null when the shortcut can't be shown (HL without a right angle).
 */
export function shortcutMarks(shortcut: Shortcut, layout: LayoutId, right: number | null, markFree: boolean): Partial<Record<PairId, number>> | null {
  const free = FREE[layout]
  let options = ways(shortcut, right)
  if (layout === 'overlap') {
    // The long sides are marked by their outer pieces, which only says they match when the near pieces are marked too.
    options = options.filter((use) => !use.includes('S12') || use.includes('S31')).map((use) => use.map((p) => (p === 'S12' ? 'P' : p)))
  }
  if (!options.length) return null
  const freeCount = (use: Use) => use.filter((p) => free.includes(p)).length
  const best = options.reduce((a, b) => (freeCount(b) > freeCount(a) ? b : a))
  const marks: Partial<Record<PairId, number>> = {}
  let [ticks, arcs] = [0, 0]
  for (const p of best) {
    const n = p.startsWith('A') ? ++arcs : ++ticks
    if (markFree || !free.includes(p)) marks[p] = n
  }
  return marks
}
