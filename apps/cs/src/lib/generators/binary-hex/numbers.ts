// Reads what's typed in Binary and Hex, one number a line, and adds binary
// numbers up. Anything that can't be read becomes a plain sentence, and the
// lines that can still draw.

import type { Settings } from './settings'

/** The longest row of bits that can be typed. */
export const MAX_BITS = 16
export const MAX_ROWS = { boxes: 8, sum: 3, table: 12 }
const MAX_GROUPS = 4
const MAX_LABEL = 30

/** One run of boxes. */
export interface Group {
  label: string
  /** the bits, or null for empty boxes */
  bits: string | null
  length: number
  /** how many bits come before the binary point, when there is one */
  point: number | null
  /** what the bits are worth; null when they're empty or have a point */
  value: number | null
}

export interface Row {
  /** the line it was typed on, from 0, which names its parts for clicking */
  line: number
  groups: Group[]
}

export interface Reading {
  rows: Row[]
  /** what couldn't be read, in sentences */
  problems: string[]
  /** things worth knowing that aren't mistakes */
  notes: string[]
  /** the warning when a sum doesn't fit */
  overflow: string
}

/** A number as people write it, with a real minus sign. */
export const written = (n: number) => String(n).replace('-', '−')

/** What a row of bits is worth. In two's complement the first bit counts as negative. */
export const valueOf = (bits: string, signed: boolean) => parseInt(bits, 2) - (signed && bits[0] === '1' ? 2 ** bits.length : 0)

/** A whole number's bits, negative ones in two's complement. */
export const bitsOf = (value: number, length: number) => (value < 0 ? value + 2 ** length : value).toString(2).padStart(length, '0')

export const rangeOf = (length: number, signed: boolean): [number, number] =>
  signed ? [-(2 ** (length - 1)), 2 ** (length - 1) - 1] : [0, 2 ** length - 1]

const rangeWords = (length: number, signed: boolean) => {
  const [low, high] = rangeOf(length, signed)
  return `${length} bits${signed ? ' in two’s complement' : ''}, which go from ${written(low)} to ${high}`
}

/** Adds rows of bits of one length, a column at a time. `carries[p]` is the
 *  carry into the column p places from the right, so the last one, past the
 *  left column, is what doesn't fit. */
export function addUp(rows: string[]): { answer: string; carries: number[] } {
  const length = rows[0].length
  const carries = [0]
  let answer = ''
  for (let p = 0; p < length; p++) {
    const total = carries[p] + rows.filter((r) => r[length - 1 - p] === '1').length
    answer = (total % 2) + answer
    carries.push(Math.floor(total / 2))
  }
  return { answer, carries }
}

type Read = { bits: string; point: number | null; note?: string } | { problem: string }

/** Reads one number to its bits. Typed bits keep the length they're typed; decimal and hex are padded to `length`. */
function readNumber(typed: string, base: Settings['base'], length: number, signed: boolean): Read {
  const t = typed.replace(/[−–]/g, '-')
  const quoted = `“${typed.length > 24 ? `${typed.slice(0, 23)}…` : typed}”`
  const joined = t.replace(/\s+/g, '')
  if (/[,;]/.test(t) || (joined !== t && !/^(0b)?[01]+(\.[01]+)?$/i.test(joined))) return { problem: `${quoted} looks like more than one number. Put each number on its own line.` }

  const whole = (value: number, hint = ''): Read => {
    const [low, high] = rangeOf(length, signed)
    if (value < low || value > high) return { problem: `${quoted} doesn’t fit in ${rangeWords(length, signed)}.${hint}` }
    return { bits: bitsOf(value, length), point: null }
  }
  // Hex stands for a pattern of bits, so B2 fits in 8 bits in two's complement too.
  const pattern = (value: number, hint = ''): Read =>
    value < 2 ** length ? { bits: bitsOf(value, length), point: null } : { problem: `${quoted} doesn’t fit in ${length} bits.${hint}` }
  const typedBits = (digits: string): Read => {
    const bits = digits.replace('.', '')
    if (bits.length > MAX_BITS) return { problem: `${quoted} has ${bits.length} bits. The most is ${MAX_BITS}.` }
    return { bits, point: digits.includes('.') ? digits.indexOf('.') : null }
  }

  if (joined.startsWith('-')) {
    if (!/^-\d+$/.test(joined)) return { problem: `${quoted} can’t be read. A minus sign goes with a whole decimal number, like −73.` }
    if (base !== 'dec') return { problem: `${quoted} has a minus sign, so it has to be decimal. Pick Decimal to convert it.` }
    if (!signed && Number(joined) !== 0) return { problem: `${quoted} is negative. Set Negative numbers to Two’s complement to use it.` }
    return whole(Number(joined) || 0)
  }
  if (/^0b[01]+(\.[01]+)?$/i.test(joined)) return typedBits(joined.slice(2))
  if (/^0x[\da-f]+$/i.test(joined)) return pattern(parseInt(joined, 16))
  if (joined.includes('.')) {
    if (/^[01]+\.[01]+$/.test(joined)) return typedBits(joined)
    return { problem: `${quoted} can’t be read. A number with a point has to be binary, like 0.1011.` }
  }
  const hint = /^[01]+$/.test(joined) ? ' If it’s binary, pick Binary.' : ''
  if (base === 'bin') {
    return /^[01]+$/.test(joined) ? typedBits(joined) : { problem: `${quoted} isn’t binary, which only uses 0 and 1. Pick the base it’s in.` }
  }
  if (base === 'hex') {
    return /^[\da-f]+$/i.test(joined) ? pattern(parseInt(joined, 16), hint) : { problem: `${quoted} isn’t hex, which only uses 0 to 9 and A to F.` }
  }
  if (!/^\d+$/.test(joined)) {
    return { problem: `${quoted} isn’t a decimal number.${/^[\da-f]+$/i.test(joined) ? ' If it’s hex, pick Hex.' : ''}` }
  }
  const read = whole(Number(joined), hint)
  if ('bits' in read && /^0[01]+$/.test(joined)) read.note = `${quoted} is read as the decimal number ${Number(joined)}. If it’s binary, pick Binary.`
  return read
}

/** Bits made exactly `length` long with zeros on the left, or null when they don't fit. */
function fitted(bits: string, length: number) {
  const short = bits.replace(/^0+(?=.)/, '')
  return short.length > length ? null : short.padStart(length, '0')
}

export function readNumbers(s: Settings): Reading {
  const problems: string[] = []
  const notes: string[] = []
  const rows: Row[] = []
  const length = Number(s.bits)
  const signed = s.neg === 'twos'
  const lines = s.numbers.split('\n').map((text, line) => ({ text: text.trim(), line })).filter((l) => l.text)
  const say = (list: string[], line: number, message: string) => { list.push(lines.length > 1 ? `Line ${line + 1}: ${message}` : message) }
  const most = MAX_ROWS[s.layout]
  // Numbers like 110 and 101 may be binary. One note covers them all.
  const numbers = lines.flatMap((l) => l.text.split('|')).map((part) => part.slice(part.indexOf(':') + 1).replace(/\s/g, '')).filter(Boolean)
  const looksBinary = s.base === 'dec' && numbers.length > 0 && numbers.every((n) => /^[01]{2,}$/.test(n))

  for (const { text, line } of lines) {
    if (rows.length === most) {
      problems.push(s.layout === 'sum' ? 'A sum adds up to 3 numbers. The rest are left out.' : `Only the first ${most} numbers are drawn.`)
      break
    }
    const parts = text.split('|')
    if (s.layout !== 'boxes' && parts.length > 1) {
      say(problems, line, 'Groups split with | only work in the Boxes layout.')
      continue
    }
    if (parts.length > MAX_GROUPS) say(problems, line, `Only the first ${MAX_GROUPS} groups are drawn.`)
    const groups: Group[] = []
    let ok = true
    for (const [g, part] of parts.slice(0, MAX_GROUPS).entries()) {
      const colon = part.indexOf(':')
      const name = part.slice(0, Math.max(0, colon)).trim()
      if (name.length > MAX_LABEL && s.layout === 'boxes') say(notes, line, `The label is cut to ${MAX_LABEL} characters.`)
      const label = name.length > MAX_LABEL ? `${name.slice(0, MAX_LABEL - 1).trimEnd()}…` : name
      const typed = part.slice(colon + 1).trim()
      if (!typed) {
        if (s.layout === 'sum') {
          say(problems, line, 'Type a number to add.')
          ok = false
          break
        }
        // Empty boxes copy the row above, so Before and After line up.
        const like = s.layout === 'boxes' ? rows.at(-1)?.groups[g] : undefined
        groups.push({ label, bits: null, length: like?.length ?? length, point: like?.point ?? null, value: null })
        continue
      }
      const read = readNumber(typed, s.base, length, signed)
      let problem = 'problem' in read ? read.problem : ''
      if ('bits' in read) {
        if (read.note && !looksBinary) say(notes, line, read.note)
        let bits: string | null = read.bits
        // Bits typed with a point or in groups are the length they're typed.
        if (s.layout === 'boxes' && parts.length === 1 && read.point === null) {
          if (bits.length > length) say(notes, line, `“${typed}” has ${bits.length} bits, more than the ${length} picked, so it gets ${bits.length} boxes.`)
          bits = bits.padStart(length, '0')
        }
        if (signed && read.bits[0] === '1' && read.bits.length < length && parts.length === 1 && read.point === null) {
          say(notes, line, `“${typed}” is filled out with zeros to ${bits.padStart(length, '0')}, which is ${parseInt(bits, 2)}. For a negative number, type all ${length} bits.`)
        }
        if (s.layout !== 'boxes') {
          if (read.point !== null) problem = 'A binary point only works in the Boxes layout.'
          else if ((bits = fitted(bits, length)) === null) problem = `“${typed}” doesn’t fit in ${length} bits.`
        }
        if (!problem && bits) groups.push({ label, bits, length: bits.length, point: read.point, value: read.point === null ? valueOf(bits, signed) : null })
      }
      if (problem) {
        say(problems, line, problem)
        ok = false
        break
      }
    }
    if (ok) rows.push({ line, groups })
  }

  if (looksBinary && rows.some((r) => r.groups.some((g) => g.bits))) {
    notes.unshift(numbers.length > 1 ? 'These numbers are read as decimal. If they’re binary, pick Binary.' : `“${numbers[0]}” is read as the decimal number ${Number(numbers[0])}. If it’s binary, pick Binary.`)
  }
  if (!lines.length) problems.push(s.layout === 'sum' ? 'Type two or three numbers, one on each line.' : 'Type a number, like 178.')
  let overflow = ''
  if (s.layout === 'sum' && lines.length) {
    if (rows.length < 2) {
      if (!problems.length) problems.push('A sum needs two or three numbers, one on each line.')
    } else {
      const total = rows.reduce((sum, r) => sum + r.groups[0].value!, 0)
      const [low, high] = rangeOf(length, signed)
      if (total < low || total > high) overflow = `Overflow: the answer is ${written(total)}, which doesn’t fit in ${rangeWords(length, signed)}. The figure shows the ${length} bits that are left.`
      else if (signed && addUp(rows.map((r) => r.groups[0].bits!)).carries[length]) notes.push('The carry out of the left column is ignored in two’s complement. The answer is right.')
    }
  }
  return { rows, problems, notes, overflow }
}
