// Builds tapes from a typed equation, the way teachers draw one:
//
//   3x + 5 = 26        one tape (x, x, x, 5) with a brace over it for 26
//   45 + ? = 120       one tape (45, ?) with a brace for 120
//   4(x + 9) = 76      one tape of four groups of x and 9, thick lines between groups
//   3x + 4 = x + 12    two tapes, one for each side, the same length
//
// Only sums can be built: each term is a number, ?, a letter with a whole
// number in front (3x), or a group like 4(x + 9). With a total, the letter is
// drawn at its real length, worked out from the brace (solve.ts). With
// letters on both sides, the two tapes can only be the same length with x at
// its solved size, so that's typed in as x's drawn length.

import { MAX_PARTS, newBrace, newPart, valueOf, type Settings, type Tape } from './settings.js'

type Side = { parts: string[]; grouped: boolean; letters: Map<string, number>; constant: number; unknown: boolean }

const EXAMPLE = 'like 3x + 5 = 26'

/** Split a side at its + signs, outside parentheses. */
function terms(side: string): string[] {
  const out = ['']
  let depth = 0
  for (const c of side) {
    if (c === '(') depth++
    if (c === ')') depth--
    if (c === '+' && depth === 0) out.push('')
    else out[out.length - 1] += c
  }
  return out
}

function readSide(side: string): Side | string {
  const out: Side = { parts: [], grouped: false, letters: new Map(), constant: 0, unknown: false }
  const count = (letter: string, k: number) => out.letters.set(letter, (out.letters.get(letter) ?? 0) + k)
  const list = terms(side)
  for (const term of list) {
    if (!term) return `Each side needs something on both sides of a +, ${EXAMPLE}.`
    const group = /^(\d*)\(([a-zA-Z])\+([^()+]+)\)$/.exec(term)
    const letter = /^(\d*)([a-zA-Z])$/.exec(term)
    if (group) {
      const [, k, x, q] = group
      const n = Number(k || 1)
      const inner = valueOf(q)
      if (inner === null && !/^[a-zA-Z]$/.test(q)) return `Can’t read “${q}” in ${term}.`
      for (let i = 0; i < n && out.parts.length <= MAX_PARTS; i++) out.parts.push(x, q)
      count(x, n)
      if (inner === null) count(q, n)
      else out.constant += n * inner
      out.grouped = list.length === 1
    } else if (letter) {
      const n = Number(letter[1] || 1)
      if (!n) return `Can’t draw 0${letter[2]}.`
      for (let i = 0; i < n && out.parts.length <= MAX_PARTS; i++) out.parts.push(letter[2])
      count(letter[2], n)
    } else if (term === '?') {
      out.parts.push('?')
      out.unknown = true
    } else {
      const v = valueOf(term)
      if (v === null) return `Can’t read “${term}”: use numbers, ?, and letters like 3x, ${EXAMPLE}.`
      out.parts.push(term)
      out.constant += v
    }
  }
  return out
}

const tapeOf = (side: Side): Tape => ({ name: '', parts: side.parts.map((p) => newPart(p)), group: side.grouped ? 2 : 0 })
const show = (v: number) => String(Math.round(v * 10000) / 10000)

/** The settings an equation builds, or what's wrong with it. */
export function buildFromEquation(text: string): { settings: Partial<Settings> } | { problem: string } {
  const t = text.replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/[·×*]/g, '')
  if (!t) return { problem: `Type an equation, ${EXAMPLE}.` }
  const sides = t.split('=')
  if (sides.length !== 2 || !sides[0] || !sides[1]) return { problem: `Type an equation with one = sign, ${EXAMPLE}.` }
  if (/-|\//.test(t.replace(/\d+\/\d+/g, ''))) return { problem: `Only sums can be built into a tape: use + between the parts, ${EXAMPLE}.` }
  const [left, right] = sides.map(readSide)
  if (typeof left === 'string') return { problem: left }
  if (typeof right === 'string') return { problem: right }
  if (left.parts.length > MAX_PARTS || right.parts.length > MAX_PARTS) return { problem: `A tape can have up to ${MAX_PARTS} parts.` }

  const lone = (side: Side) => side.parts.length === 1 && valueOf(side.parts[0]) !== null
  const base: Partial<Settings> = { scale: 'scale', align: 'unit', sizes: [] }
  // A number alone on one side is the total: a brace over the other side's tape.
  if (lone(left) && lone(right)) return { problem: 'Put a letter or ? on one side to make a tape of parts.' }
  if (lone(left) || lone(right)) {
    const [parts, total] = lone(right) ? [left, right] : [right, left]
    const tape = tapeOf(parts)
    return { settings: { ...base, tapes: [tape], braces: [newBrace('above', 0, 0, tape.parts.length - 1, total.parts[0])] } }
  }

  // Both sides with parts: a tape for each, the same length when there's one letter to solve for.
  const settings: Partial<Settings> = { ...base, tapes: [tapeOf(left), tapeOf(right)], braces: [] }
  const letters = new Set([...left.letters.keys(), ...right.letters.keys()])
  if (letters.size === 1 && !left.unknown && !right.unknown) {
    const [x] = letters
    const a = (left.letters.get(x) ?? 0) - (right.letters.get(x) ?? 0)
    const value = a ? (right.constant - left.constant) / a : null
    if (value !== null && value > 0) settings.sizes = [{ label: x, size: show(value) }]
  }
  return { settings }
}
