// Logic expressions as teachers type them, for every generator that takes
// one: Computer Science's Truth Tables and Logic Gate Circuits, and the Venn
// Diagram's shading on Math. One reader takes words (A AND NOT B), logic
// symbols (p ∧ ¬q → r), algebra (A·B + C', with ′ or a bar for NOT) and sets
// (A ∩ B′), and remembers which was typed, so a figure can write it back the
// same way. Nothing here draws anything.
//
//   readExpr('A AND NOT B')          { ok: true, expr, notation: 'words' }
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

export type Read = { ok: true; expr: Expr; notation: Notation } | { ok: false; error: string }

type Token =
  | { kind: 'name'; text: string; tight: boolean }
  | { kind: 'const'; value: boolean; tight: boolean }
  | { kind: 'op'; op: BinaryOp | 'minus'; tight: boolean }
  | { kind: 'not' | 'prime' | '(' | ')'; tight: boolean }

const WORD_OPS: Record<string, BinaryOp> = {
  AND: 'and', OR: 'or', XOR: 'xor', EOR: 'xor', NAND: 'nand', NOR: 'nor', XNOR: 'xnor', IMPLIES: 'implies', IFF: 'iff',
}

/** Symbols, longest first, with the notation each shows. `^` depends on what's around it. */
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

function tokenize(raw: string): { tokens: Token[]; notation: Notation } {
  const text = raw.normalize('NFD').replace(/\s+/g, ' ').trim()
  // p ^ q means AND beside other logic symbols; alone, or in code, it's XOR.
  const caretIsAnd = /[∨∧¬~→↔⇒]|->|=>|\bv\b/.test(text)
  const tokens: Token[] = []
  let notation: Notation | null = null
  let primed = false
  let tight = false
  const saw = (n: Notation | null) => { if (n) notation ??= n }
  const operandBefore = () => {
    const last = tokens.at(-1)
    return !!last && (last.kind === 'name' || last.kind === 'const' || last.kind === ')' || last.kind === 'prime')
  }
  for (let i = 0; i < text.length; ) {
    if (text[i] === ' ') { tight = false; i++; continue }
    const word = /^[\p{L}][\p{L}\d]*(?:_\{?[\p{L}\d]+\}?)?/u.exec(text.slice(i))?.[0]
    if (word) {
      const upper = word.toUpperCase()
      if (upper in WORD_OPS) { tokens.push({ kind: 'op', op: WORD_OPS[upper], tight }); saw('words') }
      else if (upper === 'NOT') { tokens.push({ kind: 'not', tight }); saw('words') }
      else if (upper === 'TRUE' || upper === 'FALSE') tokens.push({ kind: 'const', value: upper === 'TRUE', tight })
      // The letter v typed for ∨, as in p v q: only where an operator belongs.
      else if (word === 'v' && operandBefore() && i + 1 < text.length && text[i + 1] === ' ') { tokens.push({ kind: 'op', op: 'or', tight }); saw('logic') }
      else tokens.push({ kind: 'name', text: word, tight })
      i += word.length
      tight = true
      continue
    }
    if (/[01]/.test(text[i]) && !/\d/.test(text[i + 1] ?? '')) {
      tokens.push({ kind: 'const', value: text[i] === '1', tight })
      i++
      tight = true
      continue
    }
    if (text[i] === '^') {
      tokens.push({ kind: 'op', op: caretIsAnd ? 'and' : 'xor', tight })
      saw(caretIsAnd ? 'logic' : 'code')
      i++
      tight = true
      continue
    }
    const symbol = SYMBOLS.find(([s]) => text.startsWith(s, i))
    if (!symbol) throw new ReadError(`“${String.fromCodePoint(text.codePointAt(i)!)}” isn’t something this can read.`)
    const [s, what, shows] = symbol
    if (what === 'not' || what === 'prime' || what === '(' || what === ')') tokens.push({ kind: what, tight })
    else tokens.push({ kind: 'op', op: what, tight })
    if (what === 'prime') primed = true
    saw(shows)
    i += s.length
    tight = true
  }
  // No operator to go by: A' alone, or AB' with letters side by side, is algebra.
  return { tokens, notation: notation ?? (primed ? 'algebra' : 'words') }
}

/** Tightest first. */
const LEVELS: (BinaryOp | 'minus')[][] = [['and', 'nand', 'minus'], ['xor', 'xnor'], ['or', 'nor'], ['implies'], ['iff']]

const OP_WORDS: Record<BinaryOp, string> = {
  and: 'AND', or: 'OR', xor: 'XOR', nand: 'NAND', nor: 'NOR', xnor: 'XNOR', implies: '→', iff: '↔',
}

/** Read one expression. `known` are names given to earlier lines, which are
 *  never split into letters. */
export function readExpr(text: string, known: readonly string[] = []): Read {
  try {
    const { tokens, notation } = tokenize(text)
    if (!tokens.length) throw new ReadError('Type an expression, like A AND B.')
    const algebra = notation === 'algebra'
    let at = 0
    const peek = () => tokens[at]

    const variable = (name: string): Expr => {
      // In algebra, letters side by side are multiplied: AB + C is A·B + C.
      if (algebra && !known.includes(name) && /^\p{Lu}{2,4}$/u.test(name)) {
        return [...name].map((n): Expr => ({ op: 'var', name: n })).reduce((a, b) => ({ op: 'and', a, b }))
      }
      return { op: 'var', name }
    }

    function primary(): Expr {
      const t = peek()
      if (!t) throw new ReadError('Something is missing at the end.')
      at++
      let expr: Expr
      if (t.kind === 'not') return { op: 'not', a: primary() }
      if (t.kind === 'const') expr = { op: 'const', value: t.value }
      else if (t.kind === 'name') {
        expr = variable(t.text)
        // AB' primes only the B.
        if (expr.op === 'and' && peek()?.kind === 'prime') {
          at++
          expr = { op: 'and', a: expr.a, b: { op: 'not', a: expr.b } }
        }
      } else if (t.kind === '(') {
        expr = level(LEVELS.length - 1)
        if (peek()?.kind !== ')') throw new ReadError('A bracket isn’t closed.')
        at++
      } else if (t.kind === ')') throw new ReadError(at === 1 ? 'There’s a closing bracket with no opening one.' : 'Something is missing before “)”.')
      else if (t.kind === 'op') throw new ReadError(`Something is missing before ${t.op === 'minus' ? '−' : OP_WORDS[t.op]}.`)
      else throw new ReadError('A ′ needs a letter or bracket before it.')
      while (peek()?.kind === 'prime') { at++; expr = { op: 'not', a: expr } }
      return expr
    }

    /** Whether the next token starts another factor, side by side with the last: A(B + C), A'B. */
    const factorNext = () => {
      const t = peek()
      if (!t || !algebra) return false
      return t.kind === '(' || t.kind === 'name' || t.kind === 'not' || t.kind === 'const'
    }

    function level(n: number): Expr {
      if (n < 0) return primary()
      let a = level(n - 1)
      for (;;) {
        const t = peek()
        if (t?.kind === 'op' && LEVELS[n].includes(t.op)) {
          at++
          // p → q → r is p → (q → r), as logic books read it.
          const b = t.op === 'implies' ? level(n) : level(n - 1)
          a = t.op === 'minus' ? { op: 'and', a, b: { op: 'not', a: b } } : { op: t.op, a, b }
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
    return { ok: true, expr, notation }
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
}

export const substitute = (e: Expr, by: Map<string, Expr>): Expr =>
  e.op === 'var' ? (by.get(e.name) ?? e) : e.op === 'const' ? e : e.op === 'not' ? { op: 'not', a: substitute(e.a, by) } : { ...e, a: substitute(e.a, by), b: substitute(e.b, by) }

/** Read a box of expressions, one a line. A line can use the name of one
 *  above it. Lines that can't be read are left out and explained. */
export function readLines(text: string, { maxLines = 3, maxInputs = 4 } = {}): Lines {
  const statements: Statement[] = []
  const errors: Lines['errors'] = []
  const named = new Map<string, Expr>()
  let inputs: string[] = []
  text.split('\n').forEach((raw, line) => {
    if (!raw.trim()) return
    if (statements.length >= maxLines) {
      errors.push({ line, message: `Only the first ${maxLines} expressions are used.` })
      return
    }
    const head = /^\s*([\p{L}][\p{L}\d]*(?:_\{?[\p{L}\d]+\}?)?)\s*=(?![=>])\s*/u.exec(raw)
    const name = head?.[1] ?? ''
    const body = raw.slice(head?.[0].length ?? 0).trim()
    const read = readExpr(body, [...named.keys()])
    if (!read.ok) return void errors.push({ line, message: read.error })
    if (name && named.has(name)) return void errors.push({ line, message: `${name} is already the name of a line above.` })
    const full = substitute(read.expr, named)
    if (name && variables(full).includes(name)) return void errors.push({ line, message: `${name} can’t be worked out from itself.` })
    const all = [...new Set([...inputs, ...variables(full)])]
    if (all.length > maxInputs) return void errors.push({ line, message: `That makes ${all.length} inputs. The most is ${maxInputs}.` })
    if (name && inputs.includes(name)) return void errors.push({ line, message: `${name} is already an input above.` })
    inputs = all
    if (name) named.set(name, full)
    statements.push({ name, expr: read.expr, full, notation: read.notation, text: body, line })
  })
  inputs.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  return { statements, inputs, errors }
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
