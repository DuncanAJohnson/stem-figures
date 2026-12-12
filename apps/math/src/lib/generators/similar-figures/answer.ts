// An example's answer key: the scale factor, and the value of every part
// labeled with typed math (an x to find), worked out by the generator's own
// geometry.

import { roundTo } from '$lib/shapes/parts.js'
import { measuresOf } from './geometry.js'
import { namerOf, type Part } from './names.js'
import { partsOf } from './parts.js'
import { readSimilar, type Settings } from './settings.js'

/** Math as it reads in print: 2x+3 as 2x + 3. */
const spaced = (t: string) => t.replace(/\s*([+=-])\s*/g, ' $1 ').replace(/-/g, '−').trim()

export function answerLines(s: Settings): string[] {
  const read = readSimilar(s)
  if (!read.base || !read.k) throw new Error(`The similar figures can’t be drawn: ${read.problem ?? Object.values(read.problems)[0]}`)
  const m = measuresOf(s.layout, s.shape, read.base, read.k, s.shared)
  const parts = partsOf(s.layout, s.shape, s.shared)
  const name = (p: string) => s[`name${p}`]?.trim() ?? ''
  // A part is named by its points, or by what or where it is when they have no names.
  const names = namerOf(s.layout, s.shape, parts, name)
  const called = (ids: string[], p: Part, sign: string) => (ids.every(name) ? `${sign}${ids.map(name).join('')}` : names.full(p))
  const unit = s.unit.trim() ? ` ${s.unit.trim()}` : ''
  const out = s.layout === 'altitude' ? [] : [`Scale factor: ${s.k.trim().replace(/\s+/g, '')}`]
  for (const l of parts.lengths) {
    if (s[`${l.id}Label`] !== 'text' || !s[`${l.id}Text`].trim() || !m.sized) continue
    out.push(`${called([l.from, l.to], l, '')} = ${spaced(s[`${l.id}Text`])} = ${roundTo(m.lengths[l.id], s.round)}${unit}`)
  }
  for (const a of parts.angles) {
    if (s[`${a.id}Label`] !== 'text' || !s[`${a.id}Text`].trim()) continue
    out.push(`${called([a.from, a.at, a.to], a, '∠')} = ${spaced(s[`${a.id}Text`])} = ${roundTo(m.angles[a.id], s.round)}°`)
  }
  return out
}
