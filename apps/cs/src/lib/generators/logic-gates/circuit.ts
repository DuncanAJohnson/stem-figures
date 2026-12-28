// Which gates a box of expressions needs and what is wired to what, before
// anything has a place. Every wire carries the output of one node (an input,
// a constant or a gate), so a wire is known by that node's number.

import { evaluate, readLines, variables, type Expr, type Lines } from '$shared/logic/logic'

export type GateKind = 'and' | 'or' | 'xor' | 'not' | 'nand' | 'nor' | 'xnor'

export interface Node {
  kind: 'input' | 'const' | 'gate' | 'output'
  gate?: GateKind
  /** the nodes wired to it, top to bottom */
  ins: number[]
  /** what an input, constant or output is called */
  name: string
  /** what a click on it is remembered by: g1 for a gate, i1 for an input */
  key: string
  /** the wire's 0 or 1, worked out from the input values */
  value: boolean
}

export interface Circuit {
  nodes: Node[]
  /** every input, top to bottom */
  inputs: string[]
  outputs: string[]
  /** → or ↔ was typed, which have no gate of their own */
  arrows: { implies: boolean; iff: boolean }
  problems: string[]
  /** how anything that could be read two ways was read */
  notes: string[]
}

export const MAX_GATES = 20

const usesOp = (e: Expr, op: Expr['op']): boolean =>
  e.op === op || (e.op !== 'var' && e.op !== 'const' && (usesOp(e.a, op) || (e.op !== 'not' && usesOp(e.b, op))))

/** Names for outputs typed without one. */
function spareNames(taken: Set<string>) {
  const names = ['X', 'Y', 'Z', 'Q', 'P', 'R', 'S', 'T'].filter((n) => !taken.has(n))
  return () => names.shift()!
}

export function buildCircuit(text: string, bits = ''): Circuit {
  const read: Lines = readLines(text)
  const problems: { line: number; message: string }[] = [...read.errors]
  const taken = new Set([...read.inputs, ...read.statements.map((s) => s.name)])
  const spare = spareNames(taken)

  // Lines are taken until the gates run out.
  let kept = read.statements
  let nodes = wire(kept)
  while (nodes.filter((n) => n.kind === 'gate').length > MAX_GATES) {
    const last = kept.at(-1)!
    if (problems.at(-1)?.message.startsWith('That makes too many gates')) problems.pop()
    problems.push({ line: last.line, message: `That makes too many gates to draw. The most is ${MAX_GATES}.` })
    kept = kept.slice(0, -1)
    nodes = wire(kept)
  }

  function wire(statements: Lines['statements']): Node[] {
    const used = new Set(statements.flatMap((s) => variables(s.full)))
    const inputs = read.inputs.filter((name) => used.has(name))
    const values = Object.fromEntries(inputs.map((name, i) => [name, bits[i] === '1']))
    const list: Node[] = inputs.map((name, i) => ({ kind: 'input', ins: [], name, key: `i${i + 1}`, value: values[name] }))
    const byName = new Map(inputs.map((name, i) => [name, i]))
    const gates = new Map<string, number>()
    // The same gate on the same wires is drawn once, and its wire branches.
    const gate = (kind: GateKind, ins: number[]) => {
      const id = `${kind} ${ins.join(' ')}`
      const found = gates.get(id)
      if (found !== undefined) return found
      const v = (i: number): Expr => ({ op: 'const', value: list[ins[i]].value })
      const value = evaluate(kind === 'not' ? { op: 'not', a: v(0) } : { op: kind, a: v(0), b: v(1) }, {})
      list.push({ kind: 'gate', gate: kind, ins, name: '', key: `g${gates.size + 1}`, value })
      gates.set(id, list.length - 1)
      return list.length - 1
    }
    const add = (e: Expr): number => {
      if (e.op === 'var') return byName.get(e.name)!
      if (e.op === 'const') return list.push({ kind: 'const', ins: [], name: e.value ? '1' : '0', key: '', value: e.value }) - 1
      if (e.op === 'not') return gate('not', [add(e.a)])
      const [a, b] = [add(e.a), add(e.b)]
      if (e.op === 'implies') return gate('or', [gate('not', [a]), b])
      return gate(e.op === 'iff' ? 'xnor' : e.op, [a, b])
    }
    const ends = statements.map((s) => {
      const node = add(s.expr)
      if (s.name) byName.set(s.name, node)
      return node
    })
    statements.forEach((s, i) => list.push({ kind: 'output', ins: [ends[i]], name: s.name, key: '', value: list[ends[i]].value }))
    return list
  }

  for (const n of nodes) if (n.kind === 'output') n.name ||= spare()
  const several = text.trim().split('\n').length > 1
  return {
    nodes,
    inputs: nodes.filter((n) => n.kind === 'input').map((n) => n.name),
    outputs: nodes.filter((n) => n.kind === 'output').map((n) => n.name),
    arrows: { implies: kept.some((s) => usesOp(s.expr, 'implies')), iff: kept.some((s) => usesOp(s.expr, 'iff')) },
    notes: read.notes,
    problems: problems.sort((a, b) => a.line - b.line).map((p) => (several ? `Line ${p.line + 1}: ${p.message}` : p.message)),
  }
}

/** What every input and gate works out, by its key, in letters: g1 is
 *  "and(A,B)#1". The order of a gate's inputs doesn't matter, and gates that
 *  work out the same thing are told apart by their number. */
function contents(nodes: Node[]) {
  const says: string[] = []
  const count = new Map<string, number>()
  const byKey = new Map<string, string>()
  for (const n of nodes) {
    says.push(n.kind === 'gate' ? `${n.gate}(${n.ins.map((i) => says[i]).sort()})` : `${n.kind} ${n.name}`)
    if (!n.key) continue
    const what = says.at(-1)!
    count.set(what, (count.get(what) ?? 0) + 1)
    byKey.set(n.key, `${what}#${count.get(what)}`)
  }
  return byKey
}

/** The settings with new text: hidden gates, blank values and the inputs' 0s
 *  and 1s stay with the gate, wire or input they were on, or go with it. */
export function moveMarks<S extends { text: string; blank: string[]; values: string }>(from: S, text: string): S {
  const [old, now] = [buildCircuit(from.text), buildCircuit(text)]
  const was = contents(old.nodes)
  const is = new Map([...contents(now.nodes)].map(([key, what]) => [what, key]))
  const blank = from.blank.flatMap((key) => {
    // A gate's wire (w1) goes with its gate (g1).
    const to = is.get(was.get(key.replace('w', 'g')) ?? '')
    return to ? [key[0] === 'w' ? to.replace('g', 'w') : to] : []
  })
  const sameInputs = old.inputs.join() === now.inputs.join()
  const values = !from.values || sameInputs ? from.values : [0, 1, 2, 3].map((i) => (from.values[old.inputs.indexOf(now.inputs[i])] === '1' ? '1' : '0')).join('')
  return { ...from, text, blank, values }
}
