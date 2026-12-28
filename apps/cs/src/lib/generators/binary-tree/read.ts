// Reads the values a teacher types and builds the tree from them.

import { NUMBER, follow } from '$lib/shared/typedList'
import { MAX_VALUE, type Settings } from './settings'

export const MAX_NODES = 31
/** values and gaps together, level by level: six full levels */
export const MAX_SPOTS = 63

const QUOTE = /["“”]/
const DASH = /^[-−–]$/
const toNumber = (v: string) => Number(v.replace(/^[−–]/, '-'))

interface Piece {
  text: string
  quoted: boolean
}

/** The text cut at commas and line breaks, or at spaces when it has no comma.
 *  Quoted text stays whole. */
function pieces(text: string): { list: Piece[]; unclosed: boolean } {
  const list: Piece[] = []
  let unclosed = false
  // A comma inside quotes doesn't count.
  const byComma = text.replace(/(^|[,\s])["“”][^"“”]*["“”]/g, '$1').includes(',')
  let now: Piece = { text: '', quoted: false }
  const push = () => {
    list.push(now.quoted ? now : { ...now, text: now.text.trim() })
    now = { text: '', quoted: false }
  }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (QUOTE.test(ch) && !now.text.trim() && !now.quoted) {
      let end = i + 1
      while (end < text.length && !QUOTE.test(text[end])) end++
      if (end < text.length) {
        now = { text: text.slice(i + 1, end).trim(), quoted: true }
        i = end
        continue
      }
      unclosed = true
    }
    if (ch === ',') {
      push()
    } else if (ch === '\n' || (!byComma && /\s/.test(ch))) {
      if (now.quoted || now.text.trim()) push()
    } else if (!now.quoted || !/\s/.test(ch)) now.text += ch
  }
  if (now.quoted || now.text.trim()) push()
  return { list, unclosed }
}

/** The values in order, with '' for a gap. Gaps before the first value are dropped. */
export function readValues(text: string): { values: string[]; problems: string[] } {
  const problems: string[] = []
  const { list, unclosed } = pieces(text)
  let values = list.flatMap(({ text: t, quoted }) => {
    if (quoted) return [t]
    if (t === '_') return ['']
    // "45, 20 60" is three numbers with a comma missed out.
    const parts = t.split(/\s+/)
    return parts.length > 1 && parts.every((p) => NUMBER.test(p)) ? parts : [t]
  })
  if (unclosed) problems.push('A quotation mark isn’t closed.')
  while (values.length && !values[0]) values.shift()
  while (values.length && !values.at(-1)) values.pop()
  if (!values.length) problems.push('Type some values, like 45, 20, 60.')
  let count = 0
  const over = values.findIndex((v) => v && ++count > MAX_NODES)
  if (over >= 0) {
    values = values.slice(0, over)
    problems.push(`Only the first ${MAX_NODES} values are drawn.`)
  }
  if (values.length > MAX_SPOTS) {
    values = values.slice(0, MAX_SPOTS)
    problems.push(`Only the first ${MAX_SPOTS} places are drawn, counting gaps. That’s six levels.`)
  }
  if (values.some((v) => v.length > MAX_VALUE)) {
    values = values.map((v) => v.slice(0, MAX_VALUE).trim())
    problems.push(`A value is cut off after ${MAX_VALUE} characters.`)
  }
  return { values, problems }
}

/** A value as printed, with a real minus sign. */
const printed = (v: string) => (DASH.test(v) || NUMBER.test(v) ? v.replace(/^[-–]/, '−') : v)

export interface Node {
  /** n and its place in the list as typed, gaps counted, from 0 */
  key: string
  /** what's printed: the value, or the new name a click gave it */
  text: string
  /** the value typed */
  value: string
  level: number
  /** its index in an array, the root being 0 */
  at: number
  parent?: Node
  left?: Node
  right?: Node
}

export interface Tree {
  root?: Node
  /** every node, in the order typed */
  nodes: Node[]
  problems: string[]
  notes: string[]
}

export function readTree(s: Pick<Settings, 'values' | 'build' | 'names'>): Tree {
  const { values, problems } = readValues(s.values)
  const notes: string[] = []
  const nodes: Node[] = []
  const make = (i: number, parent?: Node, side?: 'left' | 'right') => {
    const key = `n${i}`
    const at = !parent ? 0 : 2 * parent.at + (side === 'left' ? 1 : 2)
    const node: Node = { key, value: values[i], text: s.names[key]?.trim() || printed(values[i]), level: parent ? parent.level + 1 : 0, at, parent }
    if (parent && side) parent[side] = node
    nodes.push(node)
    return node
  }

  if (s.build === 'level') {
    const byPlace: (Node | undefined)[] = []
    const orphans: string[] = []
    values.forEach((v, i) => {
      const parent = byPlace[(i - 1) >> 1]
      if (!v) return
      if (i && !parent) orphans.push(printed(v))
      else byPlace[i] = make(i, parent, i % 2 ? 'left' : 'right')
    })
    if (orphans.length) {
      const some = orphans.length > 4 ? `${orphans.slice(0, 4).join(', ')} and ${orphans.length - 4} more` : orphans.join(', ')
      problems.push(`Not drawn, because the place above is a gap: ${some}.`)
    }
    if (values.some((v) => DASH.test(v))) notes.push('A dash is printed as a minus sign. For a gap, type _ instead.')
  } else {
    const filled = values.filter(Boolean)
    const numbers = filled.every((v) => NUMBER.test(v))
    const compare = (a: string, b: string) => (numbers ? toNumber(a) - toNumber(b) : a.toLowerCase().localeCompare(b.toLowerCase(), 'en'))
    const twice = new Set<string>()
    values.forEach((v, i) => {
      if (!v) return
      if (!nodes.length) {
        make(i)
        return
      }
      let on = nodes[0]
      for (;;) {
        const c = compare(v, on.value)
        if (c === 0) twice.add(printed(on.value))
        const side = c < 0 ? 'left' : 'right'
        const next = on[side]
        if (!next) {
          make(i, on, side)
          return
        }
        on = next
      }
    })
    if (twice.size) notes.push(`Typed more than once: ${[...twice].join(', ')}. An equal value goes to the right.`)
    if (!numbers && filled.some((v) => NUMBER.test(v))) notes.push('Some values aren’t numbers, so they’re all compared alphabetically. 10 comes before 9.')
    if (filled.length < values.length) notes.push('Gaps are skipped when values are added in order.')
    const levels = Math.max(0, ...nodes.map((n) => n.level + 1))
    if (levels > 8) notes.push(`This tree is ${levels} levels deep. Values already in sorted order make a chain, so mix up the order for a shorter tree.`)
  }
  return { root: nodes[0], nodes, problems, notes }
}

type Marks = Pick<Settings, 'build' | 'shade' | 'flip' | 'names'>

/** The marks after the values are edited, or built another way: each stays
 *  with its value, in the tree, the table and the array, and goes when the
 *  value does. */
export function moveMarks(marks: Marks, before: string, after: string, build = marks.build): Marks {
  const a = readTree({ values: before, build: marks.build, names: {} })
  const b = readTree({ values: after, build, names: {} })
  const to = follow(readValues(before).values, readValues(after).values)
  /** A node's own key, n and its place as typed. */
  const keyTo = (key: string) => {
    const at = to[Number(key.slice(1))]
    return at === undefined ? '' : `n${at}`
  }
  const move = (key: string): string[] => {
    if (/^n\d+$/.test(key)) return keyTo(key) ? [keyTo(key)] : []
    const m = /^([ta])(\d+)([dlr]?)$/.exec(key)
    if (!m) return []
    const node = m[1] === 't' ? a.nodes[Number(m[2])] : a.nodes.find((n) => n.at === Number(m[2]))
    const now = node ? b.nodes.findIndex((n) => n.key === keyTo(node.key)) : -1
    if (now < 0) return []
    return [m[1] === 't' ? `t${now}${m[3]}` : `a${b.nodes[now].at}`]
  }
  const names = Object.entries(marks.names).flatMap(([key, name]) => move(key).map((k): [string, string] => [k, name]))
  return { build, shade: marks.shade.flatMap(move).sort(), flip: marks.flip.flatMap(move).sort(), names: Object.fromEntries(names.sort(([x], [y]) => (x < y ? -1 : 1))) }
}

/** What each traversal visits, in order. */
export function traversals(root?: Node) {
  const [pre, inn, post, level]: Node[][] = [[], [], [], []]
  const go = (n?: Node) => {
    if (!n) return
    pre.push(n)
    go(n.left)
    inn.push(n)
    go(n.right)
    post.push(n)
  }
  go(root)
  level.push(...[...pre].sort((a, b) => a.at - b.at))
  return { in: inn, pre, post, level }
}
