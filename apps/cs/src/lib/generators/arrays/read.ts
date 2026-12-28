// Reads what a teacher types: the rows of values, and the pointers.

import { NUMBER, follow, numbersApart } from '$lib/shared/typedList'
import { settings, type Settings } from './settings'

export const MAX_BOXES = 16
/** enough for every step of sorting a full row */
export const MAX_ROWS = 16
export const MAX_VALUE = 30
export const MAX_POINTERS = 4

export interface Row {
  label: string
  /** the separate arrays on the line, each a list of values, '' for an empty box */
  arrays: string[][]
}

const OPEN = /["“”]/
const PAIRS: Record<string, string> = { '[': ']', '{': '}', '(': ')' }

/** Past the quoted text that starts at `i`, with what's inside it, or
 *  undefined if there's none. Single quotes count only around a whole value,
 *  as in Python, so ’90s and don’t are just words. */
function quotedAt(text: string, i: number): { inside: string; end: number } | undefined {
  if (OPEN.test(text[i] ?? '')) {
    let inside = ''
    for (let j = i + 1; j < text.length; j++) {
      if (!OPEN.test(text[j])) inside += text[j]
      // "" is a quote mark inside.
      else if (OPEN.test(text[j + 1] ?? '')) inside += text[j++]
      else return { inside, end: j + 1 }
    }
  } else if (/['‘]/.test(text[i] ?? '')) {
    const m = /^['‘]([^'‘’\n]*)['’](?=\s*([,;|:\]})\t\n]|$))/.exec(text.slice(i))
    if (m) return { inside: m[1], end: i + m[0].length }
  }
}

/** A bracket with nothing after it is a value itself, as in a stack of brackets: (, [, ( */
const alone = (text: string, i: number) => /^\s*([,;|]|$)/.test(text.slice(i + 1))

/** Past the bracket that closes the one at `i`, or -1. */
function closeOf(text: string, i: number): number {
  if (!PAIRS[text[i]] || alone(text, i)) return -1
  const waiting = [PAIRS[text[i]]]
  for (let j = i + 1; j < text.length; j++) {
    const quoted = /[\s,;|:[{(]/.test(text[j - 1]) ? quotedAt(text, j) : undefined
    if (quoted) j = quoted.end - 1
    else if (PAIRS[text[j]]) waiting.push(PAIRS[text[j]])
    else if (text[j] === waiting.at(-1)) {
      waiting.pop()
      if (!waiting.length) return j + 1
    }
  }
  return -1
}

interface Piece {
  text: string
  /** the character it's cut at, '' for the last */
  end: string
  at: number
  /** quoted, or a whole bracket: not to be cut any further */
  whole: boolean
}

/** The line cut at its commas, tabs, bars and colons, and at semicolons when
 *  it has no comma, leaving quoted text and values in brackets whole. */
function pieces(line: string, semicolons = false): { list: Piece[]; unclosed: boolean } {
  const list: Piece[] = []
  let text = ''
  let whole = false
  let unclosed = false
  const cut = (end: string, at: number) => {
    list.push({ text: text.trim(), end, at, whole })
    text = ''
    whole = false
  }
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (!text.trim() && !whole) {
      const quoted = quotedAt(line, i)
      const close = quoted ? -1 : closeOf(line, i)
      if (quoted || (close > 0 && /^\s*([,;|]|$)/.test(line.slice(close)))) {
        text = quoted ? quoted.inside : line.slice(i, close)
        whole = true
        i = (quoted ? quoted.end : close) - 1
        // Spaces after the closing mark don't count.
        while (line[i + 1] === ' ') i++
        continue
      }
      if (OPEN.test(ch)) unclosed = true
    }
    if (ch === ',' || ch === '|' || (ch === ';' && semicolons)) {
      cut(ch, i)
      // A tab beside a comma only lines things up.
      while (/\s/.test(line[i + 1] ?? '')) i++
    } else if (ch === ':') {
      cut(ch, i)
      if (line[i + 1] === '\t') i++
    } else if (ch === '\t') {
      if (!(semicolons ? /^\s*[,;|]/ : /^\s*[,|]/).test(line.slice(i))) cut(ch, i)
    } else text += ch
  }
  // Nothing after a last tab isn't a box.
  if (text.trim() || whole || list.at(-1)?.end !== '\t') cut('', line.length)
  if (!semicolons && line.includes(';') && !list.some((p) => p.end === ',')) return pieces(line, true)
  return { list, unclosed }
}

/** One line: "Pass 1: 3, 7 | 2" is a label and two arrays. A colon ends a
 *  label only near the start and with a space after it, so 10:30 is a value. */
function readLine(line: string, canLabel = true): Row & { unclosed: boolean } {
  const { list, unclosed } = pieces(line)
  const colons = list.filter((p) => p.end === ':').length
  const labelled =
    canLabel && list[0].end === ':' && (/^(\s|$)/.test(line.slice(list[0].at + 1)) || (colons === 1 && /[a-z]/i.test(list[0].text)))
  // Numbers with only spaces between them.
  const spaced = !list.some((p) => /[,;\t]/.test(p.end))
  const arrays: string[][] = [[]]
  let held = ''
  for (const p of labelled ? list.slice(1) : list) {
    if (p.end === ':') {
      held += `${p.text}:${/\s/.test(line[p.at + 1] ?? '') ? ' ' : ''}`
      continue
    }
    arrays[arrays.length - 1].push(...(spaced && !held && !p.whole ? numbersApart(p.text) : [held + p.text]))
    held = ''
    if (p.end === '|') arrays.push([])
  }
  return { label: labelled ? list[0].text : '', arrays, unclosed }
}

/** Where an array in brackets starts on a line, and the name before it: a
 *  label, or in code a variable, as in int[] arr = new int[] {4, 9}. */
function leadOf(line: string): { name: string; at: number } | undefined {
  const label = /^[^,|\t:"“”[\](){}]*:/.exec(line)?.[0] ?? ''
  const equals = line.indexOf('=')
  let name = label.slice(0, -1).trim()
  let at = label.length
  if (equals >= 0) {
    const variable = /([\p{L}_][\p{L}\d_]*)\s*$/u.exec(line.slice(0, equals).replace(/(\[[^\]]*\]\s*)+$/, ''))
    if (variable && !/[,|"“”'‘’({]/.test(line.slice(0, equals))) {
      name ||= variable[1]
      at = equals + 1
    }
  }
  at += /^\s*(new\s[^=({\n]*(?=\{))?\s*/.exec(line.slice(at))![0].length
  return PAIRS[line[at]] ? { name, at } : undefined
}

/** The brackets that make up a text, with only spaces or a comma or a bar
 *  between them, or undefined if there's anything else in it. */
function groups(text: string) {
  const list: { open: string; inside: string }[] = []
  let commas = false
  let gap = ''
  for (let i = 0; i < text.length; i++) {
    const close = closeOf(text, i)
    if (close > 0) {
      commas ||= gap.includes(',')
      gap = ''
      list.push({ open: text[i], inside: text.slice(i + 1, close - 1) })
      i = close - 1
    } else if (/[\s,;|]/.test(text[i])) gap += text[i]
    else return
    if (/,\s*,/.test(gap)) return
  }
  return list.length ? { list, commas } : undefined
}

/** The rows in an array written with brackets: one, or one for each array inside it. */
function unwrap(inside: string): string[][][] {
  const inner = groups(inside)
  if (inner && !inner.list.some((g) => g.open === '(')) return inner.list.flatMap((g) => unwrap(g.inside))
  // A line break inside brackets is only a space, and so is a comma at the end.
  return [readLine(inside.replace(/\s*\n\s*/g, ' ').replace(/,\s*$/, ''), false).arrays]
}

/** The rows on a line that's written the way code or math writes an array, or undefined. */
function readBrackets(line: string): Row[] | undefined {
  const lead = leadOf(line)
  const found = lead && groups(line.slice(lead.at))
  if (!found) return
  const { list, commas } = found
  // (1, 2), (3, 4) is a list of points, which are values.
  if (list.length > 1 && list.some((g) => g.open === '(')) return
  const rows = list.map((g) => unwrap(g.inside))
  // [6, 2] [8, 1] is two arrays side by side.
  const arrays = list.length > 1 && !commas ? [rows.flat(2)] : rows.flat()
  return arrays.map((a) => ({ label: arrays.length === 1 ? lead.name : '', arrays: a }))
}

/** The lines with something on them, keeping an array in brackets that goes
 *  on over several lines in one piece. `n` is the line it starts on. */
function linesOf(text: string) {
  const lines = text.split('\n')
  const out: { line: string; n: number }[] = []
  for (let i = 0; i < lines.length; i++) {
    const n = i + 1
    const lead = leadOf(lines[i])
    let line = lines[i]
    if (lead && closeOf(line, lead.at) < 0) {
      const rest = lines.slice(i).join('\n')
      const close = closeOf(rest, lead.at)
      const end = close < 0 ? -1 : rest.slice(0, close).split('\n').length
      if (end > 1 && /^[\s;,]*(\n|$)/.test(rest.slice(close))) {
        line = lines.slice(i, i + end).join('\n')
        i += end - 1
      }
    }
    if (line.trim()) out.push({ line, n })
  }
  return out
}

export function readRows(text: string): { rows: Row[]; problems: string[] } {
  const problems = new Set<string>()
  const lines = linesOf(text).flatMap(({ line, n }): { row: Row; n: number }[] => {
    const rows = readBrackets(line)
    if (rows) return rows.map((row) => ({ row, n }))
    // One that's never closed is left out, and [ on its own is a value.
    const at = leadOf(line)?.at
    if (at !== undefined && closeOf(line, at) < 0 && !alone(line, at)) {
      problems.add(`Line ${n}: The ${line[at]} isn’t closed. To put it in a box, type double quotes around the value.`)
      line = line.slice(0, at) + line.slice(at + 1)
    }
    const { unclosed, ...row } = readLine(line)
    if (unclosed) problems.add(`Line ${n}: A quotation mark isn’t closed.`)
    return [{ row, n }]
  })
  if (!lines.length) {
    return { rows: [{ label: '', arrays: [['', '', '', '']] }], problems: ['Type some values with commas between them, like 4, 9, 15.'] }
  }
  if (lines.length > MAX_ROWS) problems.add(`Only the first ${MAX_ROWS} lines are drawn.`)
  const rows = lines.slice(0, MAX_ROWS).map(({ row: { label, arrays }, n }) => {
    if (arrays.flat().length > MAX_BOXES) problems.add(`Line ${n}: Only the first ${MAX_BOXES} boxes are drawn.`)
    if (arrays.flat().some((v) => v.length > MAX_VALUE)) problems.add(`Line ${n}: A value is cut off after ${MAX_VALUE} characters.`)
    let room = MAX_BOXES
    const kept: string[][] = []
    for (const a of arrays) {
      if (room <= 0) break
      kept.push(a.slice(0, room).map((v) => v.slice(0, MAX_VALUE)))
      room -= a.length
    }
    return { label, arrays: kept }
  })
  return { rows, problems: [...problems] }
}

type Marks = Pick<Settings, 'shade' | 'blank' | 'pointers'>

/** The marks after the values are edited: each stays with its value, and goes
 *  when the value does. The opening example's pointers go once most of its
 *  values have, unless they were typed (`own`). */
export function moveMarks(marks: Marks, before: string, after: string, own = false): Marks {
  const [a, b] = [before, after].map((text) => (text.trim() ? readRows(text).rows : []).map((r) => ({ name: JSON.stringify(r), values: r.arrays.flat() })))
  const rowTo = follow(a.map((r) => r.name), b.map((r) => r.name))
  const to = new Map<string, string>()
  a.forEach((row, r) => {
    const at = rowTo[r]
    if (at === undefined) return
    follow(row.values, b[at].values).forEach((c, i) => c !== undefined && to.set(`r${r}c${i}`, `r${at}c${c}`))
    // The empty boxes that fill out a short row of a grid.
    for (let c = Math.max(row.values.length, b[at].values.length); c < MAX_BOXES; c++) to.set(`r${r}c${c}`, `r${at}c${c}`)
  })
  // Rows split, joined or pasted over: their values are followed as one list.
  const cells = (rows: typeof a, used: (r: number) => boolean) => rows.flatMap((row, r) => (used(r) ? [] : row.values.map((value, c) => ({ value, key: `r${r}c${c}` }))))
  const [left, right] = [cells(a, (r) => rowTo[r] !== undefined), cells(b, (r) => rowTo.includes(r))]
  follow(left.map((v) => v.value), right.map((v) => v.value)).forEach((n, i) => n !== undefined && to.set(left[i].key, right[n].key))

  const moved = (list: string[]) => list.flatMap((key) => to.get(key) ?? []).sort()
  const values = a.flatMap((row, r) => row.values.map((_, c) => `r${r}c${c}`))
  const replaced = values.filter((key) => to.has(key)).length * 2 <= values.length
  const { pointers } = marks
  return { shade: moved(marks.shade), blank: moved(marks.blank), pointers: replaced && !own && pointers === settings.defaults.pointers ? '' : pointers }
}

/** A value as it has to be typed to be read back the same. */
const typed = (v: string) => (/[,|:;\t]|^["“”'‘[{(]/.test(v) || numbersApart(v).length > 1 ? `"${v.replace(/["“”]/g, '$&$&')}"` : v)

export const writeRow = (r: Row) => (r.label ? `${r.label}: ` : '') + r.arrays.map((a) => a.map(typed).join(', ')).join(' | ')

export interface Pointer {
  name: string
  index: number
}

/** "Top 2, Front 3", also with = or : before the number. */
export function readPointers(text: string): { pointers: Pointer[]; problems: string[] } {
  const pointers: Pointer[] = []
  const problems: string[] = []
  for (const part of text.split(/[,;\n]/).map((p) => p.trim()).filter(Boolean)) {
    const m = /^(.*?[^\s=:])(?:\s*[=:]\s*|\s+)([-−–]?\d{1,6})$/.exec(part)
    if (m) pointers.push({ name: m[1], index: Number(m[2].replace(/[−–]/, '-')) })
    else if (/^[-−–]?\d+$/.test(part)) problems.push(`Put a name before ${part}, like Top ${part}.`)
    else problems.push(`Put a whole number after “${part}”, like Top 2.`)
  }
  if (pointers.length > MAX_POINTERS) problems.push(`Only the first ${MAX_POINTERS} pointers are drawn.`)
  return { pointers: pointers.slice(0, MAX_POINTERS), problems }
}
