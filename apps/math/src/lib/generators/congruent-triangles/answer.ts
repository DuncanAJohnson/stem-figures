// An example pair's answer key: the congruence statement, the shortcut its
// marks show, and the letter's value wherever two matching parts are labeled
// with expressions in it (2x + 4 and 3x − 1 make x = 5), as CPCTC gives it.

import { pretty } from '$lib/shapes/parts.js'
import { readLinear, show } from '../segment-addition/solve.js'
import { TRIANGLES } from './pair.js'
import { namesOf, readPair, type Settings } from './settings.js'
import { SHORTCUT_NAMES } from './shortcuts.js'

/** Typed math as it reads in print: "3x-1" as 3x − 1. */
const spaced = (t: string) => pretty(t).replace(/(\S)([+−])/g, '$1 $2 ').replace(/\s+/g, ' ').trim()

export function pairAnswer(s: Settings): string[] {
  const read = readPair(s)
  if (!read.pair) throw new Error(`The congruent triangles example makes no pair: ${read.problem ?? 'a measure can’t be read'}`)
  const names = namesOf(s)
  const lines = [TRIANGLES[s.layout].map((t) => `△${t.map((i) => names[i]).join('')}`).join(' ≅ ')]
  if (s.shortcut !== 'custom') lines[0] += ` by ${s.shortcut} (${SHORTCUT_NAMES[s.shortcut]})`
  for (const p of read.pair.pairs) {
    if (p.parts.length < 2 || s[`${p.id}Label1`] !== 'text' || s[`${p.id}Label2`] !== 'text') continue
    const [t1, t2] = [s[`${p.id}Text1`], s[`${p.id}Text2`]]
    const [e1, e2] = [readLinear(t1), readLinear(t2)]
    if (!e1 || !e2 || Math.abs(e1.a - e2.a) < 1e-9) continue
    const letter = e1.letter ?? e2.letter
    if (!letter || (e1.letter && e2.letter && e1.letter !== e2.letter)) continue
    lines.push(`${spaced(t1)} = ${spaced(t2)}, so ${letter} = ${show((e2.b - e1.b) / (e1.a - e2.a))}`)
  }
  return lines
}
