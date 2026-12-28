// Logic expressions as teachers type them, for every generator that takes
// one: Computer Science's Truth Tables and Logic Gate Circuits, and the Venn
// Diagram's shading on Math. One reader takes words (A AND NOT B), logic
// symbols (p ∧ ¬q → r), algebra (A·B + C', with ′ or a bar for NOT) and sets
// (A ∩ B′), and remembers which was typed, so a figure can write it back the
// same way. Nothing here draws anything.
//
// Two things can't be told from one symbol or one line: whether ^ is AND or
// XOR, and whether letters side by side (AB) are one input or a product. The
// whole box settles those (see styleOf), and wherever a teacher might have
// meant the other, `notes` says how it was read and what to type instead.
//
//   readExpr('A AND NOT B')          { ok: true, expr, notation: 'words', notes: [] }
//   readLines('S = A XOR B\nC = A AND B')   every line, sharing inputs
//   evaluate(expr, { A: true, B: false })
//   steps(expr)                      each part worked out along the way, inner first
//   write(expr, 'words')             { text, bars }, a bar being a NOT drawn over letters

export type BinaryOp = 'and' | 'or' | 'xor' | 'nand' | 'nor' | 'xnor' | 'implies' | 'iff'

export type Expr =
  | { op: 'var'; name: string }
  | { op: 'const'; value: boolean }
  | { op: 'not'; a: Expr }
  | { op: BinaryOp; a: Expr; b: Expr }

/** How an expression was written: AND, ∧, ·, ∩ or &&. */
export type Notation = 'words' | 'logic' | 'algebra' | 'sets' | 'code'

/** `notes` are sentences on anything that could have been read another way,
 *  and `split` the runs of letters read as several inputs. */
export type Read = { ok: true; expr: Expr; notation: Notation; notes: string[]; split: string[] } | { ok: false; error: string }

type Token =
  | { kind: 'name'; text: string }
  | { kind: 'const'; value: boolean }
  | { kind: 'op'; op: BinaryOp | 'minus' | 'caret'; shows: Notation | null }
  | { kind: 'not'; shows: Notation | null; text: string }
  | { kind: 'prime' | '(' | ')' }

const WORD_OPS: Record<string, BinaryOp> = {
  AND: 'and', OR: 'or', XOR: 'xor', EOR: 'xor', NAND: 'nand', NOR: 'nor', XNOR: 'xnor', IMPLIES: 'implies', IFF: 'iff',
}

/** Symbols, longest first, with the notation each shows. `^` depends on the whole box (see styleOf). */
const SYMBOLS: [string, BinaryOp | 'not' | 'prime' | 'minus' | '(' | ')', Notation | null][] = [
  ['<->', 'iff', 'logic'], ['<=>', 'iff', 'logic'], ['->', 'implies', 'logic'], ['=>', 'implies', 'logic'],
  ['&&', 'and', 'code'], ['||', 'or', 'code'],
  ['↔', 'iff', 'logic'], ['⇔', 'iff', 'logic'], ['≡', 'iff', 'logic'], ['→', 'implies', 'logic'], ['⇒', 'implies', 'logic'], ['⊃', 'implies', 'logic'],
  ['∧', 'and', 'logic'], ['∨', 'or', 'logic'], ['¬', 'not', 'logic'], ['~', 'not', 'logic'], ['⊻', 'xor', 'logic'],
  ['∩', 'and', 'sets'], ['∪', 'or', 'sets'], ['∖', 'minus', 'sets'], ['\\', 'minus', 'sets'], ['−', 'minus', 'sets'], ['-', 'minus', 'sets'], ['△', 'xor', 'sets'], ['∆', 'xor', 'sets'],
  ['⊕', 'xor', null], ['⊙', 'xnor', 'algebra'], ['⊼', 'nand', 'logic'], ['⊽', 'nor', 'logic'], ['↑', 'nand', 'logic'], ['↓', 'nor', 'logic'],
  ['·', 'and', 'algebra'], ['•', 'and', 'algebra'], ['⋅', 'and', 'algebra'], ['*', 'and', 'algebra'], ['.', 'and', 'algebra'], ['+', 'or', 'algebra'],
  ['&', 'and', 'code'], ['|', 'or', 'code'], ['!', 'not', 'code'],
  ["'", 'prime', null], ['′', 'prime', null], ['’', 'prime', null], ['‘', 'prime', null], ['\u0305', 'prime', null], ['\u0304', 'prime', null],
  ['(', '(', null], [')', ')', null], ['[', '(', null], [']', ')', null],
]

class ReadError extends Error {}

const NAME = /^[\p{L}][\p{L}\d]*(?:_\{?[\p{L}\d]+\}?)?/u
/** p v q typed with no spaces: pvq, or the pv of pv~q. */
const TIGHT_V = /^v?[p-tA-Z](?:v[p-tA-Z])*v?$/

function tokenize(raw: string, whole = raw): Token[] {
  const text = raw.normalize('NFD').replace(/\s+/g, ' ').trim()
  // A v typed for ∨ isn't a letter of its own, except beside a + for OR.
  const vIsOr = !whole.includes('+')
  const lettersMultiply = /[+·•⋅*.⊙'′’‘\u0304\u0305]/.test(whole.normalize('NFD'))
  const tokens: Token[] = []
  const operandBefore = () => {
    const last = tokens.at(-1)
    return !!last && (last.kind === 'name' || last.kind === 'const' || last.kind === ')' || last.kind === 'prime')
  }
  for (let i = 0; i < text.length; ) {
    if (text[i] === ' ') { i++; continue }
    const word = NAME.exec(text.slice(i))?.[0]
    if (word) {
      i += word.length
      const upper = word.toUpperCase()
      const next = text[i] ?? ''
      if (Object.hasOwn(WORD_OPS, upper)) tokens.push({ kind: 'op', op: WORD_OPS[upper], shows: 'words' })
      else if (upper === 'NOT') tokens.push({ kind: 'not', shows: 'words', text: `${word} ` })
      else if (upper === 'TRUE' || upper === 'FALSE') tokens.push({ kind: 'const', value: upper === 'TRUE' })
      // Only where an operator belongs.
      else if (upper === 'V' && vIsOr && operandBefore() && /[ (~¬]/.test(next)) tokens.push({ kind: 'op', op: 'or', shows: 'logic' })
      else if (!lettersMultiply && word.length > 1 && word.includes('v') && TIGHT_V.test(word) && (word[0] !== 'v' || operandBefore()) && (!word.endsWith('v') || /[(~¬]/.test(next))) {
        for (const c of word) tokens.push(c === 'v' ? { kind: 'op', op: 'or', shows: 'logic' } : { kind: 'name', text: c })
      } else tokens.push({ kind: 'name', text: word })
      continue
    }
    if (/[01]/.test(text[i]) && !/\d/.test(text[i + 1] ?? '')) {
      tokens.push({ kind: 'const', value: text[i] === '1' })
      i++
      continue
    }
    if (text[i] === '^') {
      tokens.push({ kind: 'op', op: 'caret', shows: null })
      i++
      continue
    }
    const symbol = SYMBOLS.find(([s]) => text.startsWith(s, i))
    if (!symbol) throw new ReadError(`“${String.fromCodePoint(text.codePointAt(i)!)}” isn’t something this can read.`)
    const [s, what, shows] = symbol
    if (what === 'not') tokens.push({ kind: what, shows, text: s })
    else if (what === 'prime' || what === '(' || what === ')') tokens.push({ kind: what })
    else tokens.push({ kind: 'op', op: what, shows })
    i += s.length
  }
  return tokens
}

/** What the whole box says about how each line of it is written. */
interface Style {
  whole: string
  caret: 'and' | 'xor'
  /** how ^ was read, when it could have been either */
  caretNote: string
  /** things side by side are multiplied: A'B, A(B + C) */
  algebra: boolean
  /** the letters in a run, whether each is an input, and whether how it's read goes without saying */
  run: (name: string) => { parts: string[]; split: boolean; sure: boolean }
}

/** Letters that inputs are usually called, so a run of them is more likely a product than a word. */
const USUAL = /^[a-fp-sw-z]/i

function styleOf(bodies: string[]): Style {
  const whole = bodies.join('\n')
  const lines = bodies.map((body) => {
    try { return tokenize(body, whole) } catch { return [] }
  })
  const all = lines.flat()
  const ops = all.flatMap((t) => (t.kind === 'op' ? [t] : []))
  const names = all.flatMap((t) => (t.kind === 'name' ? [t.text] : []))
  const nots = all.flatMap((t) => (t.kind === 'not' ? [t.shows] : []))
  const uses = (...n: Notation[]) => ops.some((t) => t.shows && n.includes(t.shows))

  // ^ is ∧ to a logic teacher and XOR in code. Only & and | say it's code for
  // certain; with nothing to go by it's ∧, the shape it's typed for.
  const logical = uses('logic') || nots.includes('logic')
  const letters = names.some((n) => /^[p-t]\d*$/.test(n)) && !names.some((n) => /^\p{Lu}/u.test(n))
  const andTyped = ops.some((t) => t.op === 'and' && t.shows !== 'logic')
  const bang = nots.includes('code')
  const [caret, sure]: ['and' | 'xor', boolean] =
    uses('code') ? ['xor', !logical && !letters]
    : logical ? ['and', !andTyped]
    : letters ? ['and', !andTyped && !bang]
    : andTyped || bang ? ['xor', false]
    : ['and', false]

  const strong = uses('algebra')
  const others = uses('words', 'logic', 'sets', 'code') || ops.some((t) => t.op === 'caret')
  // A ′ or ⊕ is used in algebra but not only there.
  const soft = all.some((t) => t.kind === 'prime') || ops.some((t) => t.op === 'xor' && !t.shows)
  const joined = new Set(lines.filter((l) => l.some((t) => t.kind === 'op')).flatMap((l) => l.flatMap((t) => (t.kind === 'name' ? [t.text] : []))))

  const run = (name: string) => {
    const one = { parts: [name], split: false, sure: true }
    // AB, xy and x1x2 can be products; Rain, doorOpen, sensor1 and C_in are names.
    if (!/^(?:\p{L}{2,}|(?:\p{L}\d+){2,})$/u.test(name) || /^\p{Lu}\p{Ll}+$/u.test(name)) return one
    const caps = !/\p{Ll}/u.test(name)
    const parts = name.match(/\p{L}\d*/gu)!
    if (!caps && /\p{Lu}/u.test(name) && parts.length > 2) return one
    const distinct = new Set(parts).size === parts.length
    const usual = distinct && parts.every((p) => USUAL.test(p))
    const short = caps && parts.length <= 4
    if (strong && !others) return { parts, split: true, sure: usual || (caps && distinct) }
    if ((strong || soft) && (short || usual)) return { parts, split: true, sure: false }
    const likely = usual || (caps && parts.length === 2)
    if (likely) return { parts, split: !joined.has(name), sure: false }
    // Standing alone, a run like jk or ABBA could be either; door and rain are words.
    return !joined.has(name) && parts.length <= (/^\p{Ll}+$/u.test(name) ? 3 : 4) ? { parts, split: false, sure: false } : one
  }
  return {
    whole, caret, run,
    caretNote: sure ? '' : caret === 'and' ? '^ is read as AND; for exclusive or, type XOR instead.' : '^ is read as XOR (exclusive or); for AND, type AND instead.',
    algebra: strong || (soft && !uses('logic', 'sets', 'code')),
  }
}

/** What to type for a run of letters to stay one input: a capital, then small letters. Nothing does it for x1x2. */
const asOneInput = (name: string) => (/\d/.test(name) ? '' : name[0].toUpperCase() + name.slice(1).toLowerCase())

/** Tightest first. */
const LEVELS: (BinaryOp | 'minus')[][] = [['and', 'nand', 'minus'], ['xor', 'xnor'], ['or', 'nor'], ['implies'], ['iff']]

const OP_WORDS: Record<BinaryOp, string> = {
  and: 'AND', or: 'OR', xor: 'XOR', nand: 'NAND', nor: 'NOR', xnor: 'XNOR', implies: '→', iff: '↔',
}

/** Read one expression. `known` are names given to earlier lines, which are
 *  never split into letters. `style` comes from the box it's a line of. */
export function readExpr(text: string, known: readonly string[] = [], style: Style = styleOf([text])): Read {
  try {
    const tokens = tokenize(text, style.whole)
    if (!tokens.length) throw new ReadError('Type an expression, like A AND B.')
    const notes = new Set<string>()
    const split = new Set<string>()
    let at = 0
    const peek = () => tokens[at]
    const opOf = (t: Token) => (t.kind !== 'op' ? null : t.op === 'caret' ? style.caret : t.op)

    const runOf = (name: string) => (known.includes(name) ? { parts: [name], split: false, sure: true } : style.run(name))

    /** An input, or the product a run of letters stands for. `not` is a NOT just before it:
     *  the word covers the whole run, and a sign only its first letter. */
    const variable = (name: string, not?: Token & { kind: 'not' }): Expr => {
      const { parts, split: many, sure } = runOf(name)
      const product = parts.join(' AND ')
      if (!many) {
        if (!sure) notes.add(`“${name}” is read as one input; for more than one, type ${product}.`)
        return { op: 'var', name }
      }
      split.add(name)
      const word = not?.shows === 'words'
      const primed = peek()?.kind === 'prime'
      const one = asOneInput(name)
      const single = one ? `; for a single input, type “${one}”.` : '.'
      if (not && !primed) notes.add(`“${not.text}${name}” is read as ${word ? `NOT (${product})` : `(NOT ${parts[0]}) AND ${parts.slice(1).join(' AND ')}`}${single}`)
      else if (!sure) notes.add(`“${name}” is read as ${product}${single}`)
      const factors = parts.map((n): Expr => ({ op: 'var', name: n }))
      if (not && !word) factors[0] = { op: 'not', a: factors[0] }
      // AB' primes only the B.
      while (peek()?.kind === 'prime') { at++; factors.push({ op: 'not', a: factors.pop()! }) }
      const e = factors.reduce((a, b) => ({ op: 'and', a, b }))
      return word ? { op: 'not', a: e } : e
    }

    function primary(): Expr {
      const t = peek()
      if (!t) throw new ReadError('Something is missing at the end.')
      at++
      let expr: Expr
      if (t.kind === 'not') {
        const next = peek()
        if (next?.kind !== 'name' || !runOf(next.text).split) return { op: 'not', a: primary() }
        at++
        return variable(next.text, t)
      }
      if (t.kind === 'const') expr = { op: 'const', value: t.value }
      else if (t.kind === 'name') expr = variable(t.text)
      else if (t.kind === '(') {
        expr = level(LEVELS.length - 1)
        if (peek()?.kind !== ')') throw new ReadError('A bracket isn’t closed.')
        at++
      } else if (t.kind === ')') throw new ReadError(at === 1 ? 'There’s a closing bracket with no opening one.' : 'Something is missing before “)”.')
      else if (t.kind === 'op') throw new ReadError(`Something is missing before ${t.op === 'minus' ? '−' : t.op === 'caret' ? '^' : OP_WORDS[t.op]}.`)
      else throw new ReadError('A ′ needs a letter or bracket before it.')
      while (peek()?.kind === 'prime') { at++; expr = { op: 'not', a: expr } }
      return expr
    }

    /** Whether the next token starts another factor, side by side with the last: A(B + C), A'B. */
    const factorNext = () => {
      const t = peek()
      if (!t || !style.algebra) return false
      return t.kind === '(' || t.kind === 'name' || t.kind === 'not' || t.kind === 'const'
    }

    function level(n: number): Expr {
      if (n < 0) return primary()
      let a = level(n - 1)
      for (;;) {
        const t = peek()
        const op = t && opOf(t)
        if (t && op && LEVELS[n].includes(op)) {
          at++
          if (t.kind === 'op' && t.op === 'caret' && style.caretNote) notes.add(style.caretNote)
          // p → q → r is p → (q → r), as logic books read it.
          const b = op === 'implies' ? level(n) : level(n - 1)
          a = op === 'minus' ? { op: 'and', a, b: { op: 'not', a: b } } : { op, a, b }
        } else if (n === 0 && factorNext()) a = { op: 'and', a, b: level(n - 1) }
        else return a
      }
    }

    const expr = level(LEVELS.length - 1)
    const left = peek()
    if (left) {
      if (left.kind === ')') throw new ReadError('There’s a closing bracket with no opening one.')
      throw new ReadError(left.kind === 'name' ? `There’s no operator before “${left.text}”.` : 'There’s an operator missing.')
    }
    // No operator to go by: A' alone, or AB, is algebra.
    const shown = tokens.flatMap((t) => (t.kind === 'op' && t.op === 'caret' ? [style.caret === 'and' ? 'logic' : 'code'] as const : t.kind === 'op' || t.kind === 'not' ? [t.shows] : []))
    const notation = shown.find((n) => n) ?? (split.size || tokens.some((t) => t.kind === 'prime') ? 'algebra' : 'words')
    return { ok: true, expr, notation, notes: [...notes], split: [...split] }
  } catch (e) {
    if (e instanceof ReadError) return { ok: false, error: e.message }
    throw e
  }
}

/** One line of a box of expressions: `S = A XOR B`, or an expression alone. */
export interface Statement {
  /** what the line is called: typed, or '' */
  name: string
  /** the expression as typed, with earlier lines' names in it */
  expr: Expr
  /** the same with each earlier line's name replaced by what it stands for, so only inputs are left */
  full: Expr
  notation: Notation
  /** the expression's own text, without its name */
  text: string
  /** the line it's on, from 0 */
  line: number
}

export interface Lines {
  statements: Statement[]
  /** every input, in alphabetical order (A, B, C; p, q, r) */
  inputs: string[]
  errors: { line: number; message: string }[]
  /** how anything that could be read two ways was read, in sentences */
  notes: string[]
}

const HEAD = /^\s*([\p{L}][\p{L}\d]*(?:_\{?[\p{L}\d]+\}?)?)\s*=(?![=>])\s*/u

export const substitute = (e: Expr, by: Map<string, Expr>): Expr =>
  e.op === 'var' ? (by.get(e.name) ?? e) : e.op === 'const' ? e : e.op === 'not' ? { op: 'not', a: substitute(e.a, by) } : { ...e, a: substitute(e.a, by), b: substitute(e.b, by) }

/** Read a box of expressions, one a line. A line can use the name of one
 *  above it. Lines that can't be read are left out and explained. */
export function readLines(text: string, { maxLines = 3, maxInputs = 4 } = {}): Lines {
  const statements: Statement[] = []
  const errors: Lines['errors'] = []
  const named = new Map<string, Expr>()
  const notes = new Set<string>()
  let inputs: string[] = []
  const style = styleOf(text.split('\n').map((raw) => raw.replace(HEAD, '')))
  text.split('\n').forEach((raw, line) => {
    if (!raw.trim()) return
    if (statements.length >= maxLines) {
      errors.push({ line, message: `Only the first ${maxLines} expressions are used.` })
      return
    }
    const head = HEAD.exec(raw)
    const name = head?.[1] ?? ''
    const body = raw.slice(head?.[0].length ?? 0).trim()
    const read = readExpr(body, [...named.keys()], style)
    if (!read.ok) return void errors.push({ line, message: read.error })
    if (name && named.has(name)) return void errors.push({ line, message: `${name} is already the name of a line above.` })
    const full = substitute(read.expr, named)
    if (name && variables(full).includes(name)) return void errors.push({ line, message: `${name} can’t be worked out from itself.` })
    const all = [...new Set([...inputs, ...variables(full)])]
    if (all.length > maxInputs) {
      const word = read.split.reduce((a, b) => (b.length > a.length ? b : a), '')
      const why = word.length > 2 && asOneInput(word) ? ` Letters side by side are multiplied, so for one input called ${word}, type “${asOneInput(word)}”.` : ''
      return void errors.push({ line, message: `That makes ${all.length} inputs. The most is ${maxInputs}.${why}` })
    }
    if (name && inputs.includes(name)) return void errors.push({ line, message: `${name} is already an input above.` })
    inputs = all
    read.notes.forEach((n) => notes.add(n))
    if (name) named.set(name, full)
    statements.push({ name, expr: read.expr, full, notation: read.notation, text: body, line })
  })
  inputs.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  return { statements, inputs, errors, notes: [...notes] }
}

/** The variables an expression uses, in the order they appear. */
export function variables(e: Expr): string[] {
  if (e.op === 'var') return [e.name]
  if (e.op === 'const') return []
  if (e.op === 'not') return variables(e.a)
  return [...new Set([...variables(e.a), ...variables(e.b)])]
}

export function evaluate(e: Expr, values: Record<string, boolean>): boolean {
  switch (e.op) {
    case 'var': return !!values[e.name]
    case 'const': return e.value
    case 'not': return !evaluate(e.a, values)
  }
  const a = evaluate(e.a, values)
  const b = evaluate(e.b, values)
  switch (e.op) {
    case 'and': return a && b
    case 'or': return a || b
    case 'xor': return a !== b
    case 'nand': return !(a && b)
    case 'nor': return !(a || b)
    case 'xnor': case 'iff': return a === b
    case 'implies': return !a || b
  }
}

/** Every row of inputs, counting up in binary: 00, 01, 10, 11. */
export const inputRows = (inputs: readonly string[]): Record<string, boolean>[] =>
  Array.from({ length: 2 ** inputs.length }, (_, r) =>
    Object.fromEntries(inputs.map((name, i) => [name, !!((r >> (inputs.length - 1 - i)) & 1)])))

/** Two expressions equal exactly when they're written the same. */
export const exprKey = (e: Expr): string =>
  e.op === 'var' ? e.name : e.op === 'const' ? String(+e.value) : e.op === 'not' ? `not(${exprKey(e.a)})` : `${e.op}(${exprKey(e.a)},${exprKey(e.b)})`

/** Each part worked out on the way to the whole expression, inner parts
 *  first and each once, ending with the expression itself. Variables and
 *  constants aren't steps. */
export function steps(e: Expr): Expr[] {
  const found = new Map<string, Expr>()
  const visit = (x: Expr) => {
    if (x.op === 'var' || x.op === 'const') return
    visit(x.a)
    if (x.op !== 'not') visit(x.b)
    if (!found.has(exprKey(x))) found.set(exprKey(x), x)
  }
  visit(e)
  return [...found.values()]
}

/** Text with bars over stretches of it: `from` to `to` are character
 *  positions, and `level` counts up from 0 for the lowest bar. */
export interface Written {
  text: string
  bars: { from: number; to: number; level: number }[]
}

const WRITTEN_OPS: Record<Notation, Record<BinaryOp, string>> = {
  words: { and: ' AND ', or: ' OR ', xor: ' XOR ', nand: ' NAND ', nor: ' NOR ', xnor: ' XNOR ', implies: ' → ', iff: ' ↔ ' },
  logic: { and: ' ∧ ', or: ' ∨ ', xor: ' ⊕ ', nand: ' NAND ', nor: ' NOR ', xnor: ' XNOR ', implies: ' → ', iff: ' ↔ ' },
  algebra: { and: '·', or: ' + ', xor: ' ⊕ ', nand: '·', nor: ' + ', xnor: ' ⊕ ', implies: ' → ', iff: ' ↔ ' },
  sets: { and: ' ∩ ', or: ' ∪ ', xor: ' △ ', nand: ' ∩ ', nor: ' ∪ ', xnor: ' △ ', implies: ' → ', iff: ' ↔ ' },
  code: { and: ' && ', or: ' || ', xor: ' ^ ', nand: ' && ', nor: ' || ', xnor: ' ^ ', implies: ' → ', iff: ' ↔ ' },
}
const PLAIN: Partial<Record<BinaryOp, BinaryOp>> = { nand: 'and', nor: 'or', xnor: 'xor' }
const rank = (op: BinaryOp) => LEVELS.findIndex((l) => l.includes(op))

/** Write an expression in a notation, with only the brackets it needs, plus
 *  those that keep mixed operators clear. NOT is a bar in algebra, ′ in sets. */
export function write(e: Expr, notation: Notation): Written {
  const join = (...parts: (Written | string)[]): Written => {
    let text = ''
    const bars: Written['bars'] = []
    for (const p of parts) {
      if (typeof p === 'string') { text += p; continue }
      bars.push(...p.bars.map((b) => ({ ...b, from: b.from + text.length, to: b.to + text.length })))
      text += p.text
    }
    return { text, bars }
  }
  const barred = (w: Written): Written => ({
    text: w.text,
    bars: [...w.bars, { from: 0, to: w.text.length, level: Math.max(-1, ...w.bars.map((b) => b.level)) + 1 }],
  })
  const isBinary = (x: Expr): x is Extract<Expr, { op: BinaryOp }> => x.op !== 'var' && x.op !== 'const' && x.op !== 'not'
  // A gate with a NOT built in is written as NOT of the plain one, except where it has a word.
  const spelled = (x: Expr): Expr =>
    isBinary(x) && PLAIN[x.op] && notation !== 'words' && notation !== 'logic' ? { op: 'not', a: { op: PLAIN[x.op]!, a: x.a, b: x.b } } : x

  const go = (raw: Expr): Written => {
    const x = spelled(raw)
    if (x.op === 'var') return { text: x.name, bars: [] }
    if (x.op === 'const') return { text: notation === 'sets' ? (x.value ? 'U' : '∅') : x.value ? '1' : '0', bars: [] }
    if (x.op === 'not') {
      const inner = go(x.a)
      if (notation === 'algebra') return barred(inner)
      const s = spelled(x.a)
      const w = isBinary(s) || (notation === 'sets' && s.op === 'not') ? join('(', inner, ')') : inner
      return notation === 'sets' ? join(w, '′') : join(notation === 'words' ? 'NOT ' : notation === 'code' ? '!' : '¬', w)
    }
    const side = (child: Expr, right: boolean) => {
      const c = spelled(child)
      const w = go(child)
      if (!isBinary(c)) return w
      const same = c.op === x.op
      const associative = c.op === 'and' || c.op === 'or' || c.op === 'xor' || c.op === 'xnor' || c.op === 'iff'
      const bare = (same && associative) || (same && x.op !== 'implies' && !right) || (notation === 'algebra' && c.op === 'and' && rank(x.op) > 0 )
      return bare ? w : join('(', w, ')')
    }
    return join(side(x.a, false), WRITTEN_OPS[notation][x.op], side(x.b, true))
  }
  return go(e)
}

/** An expression as plain text, for screen readers and file names. */
export function plainText(e: Expr, notation: Notation = 'words') {
  return write(e, notation === 'algebra' ? 'words' : notation).text
}
