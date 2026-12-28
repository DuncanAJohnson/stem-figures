import { describe, expect, it } from 'vitest'
import { evaluate, inputRows, readExpr, readLines, steps, write, type Notation } from './logic'

const read = (text: string) => {
  const r = readExpr(text)
  if (!r.ok) throw new Error(`${text}: ${r.error}`)
  return r
}
/** The answer column, in binary order. */
const column = (text: string) => {
  const { statements: [s], inputs } = readLines(text)
  return inputRows(inputs).map((row) => +evaluate(s.full, row)).join('')
}
const again = (text: string, notation?: Notation) => {
  const r = read(text)
  return write(r.expr, notation ?? r.notation).text
}

describe('reading', () => {
  it.each([
    ['A AND B', '0001'], ['a or b', '0111'], ['A XOR B', '0110'], ['A NAND B', '1110'], ['A NOR B', '1000'], ['A XNOR B', '1001'],
    ['p -> q', '1101'], ['p → q', '1101'], ['p <-> q', '1001'], ['p ∧ ¬q', '0010'], ['p v q', '0111'], ['p ^ ~q', '0010'], ['A ^ B', '0110'],
    ['A·B', '0001'], ["A.B'", '0010'], ["AB'", '0010'], ["A'B + AB'", '0110'], ['A(B + C)', '00000111'], ["(A + B)'", '1000'], ['A\u0305 + B', '1101'],
    ['A && !B', '0010'], ['A || B', '0111'], ['A ∩ B′', '0010'], ['A − B', '0010'], ['A \\ B', '0010'], ['A ∪ B', '0111'],
    ['NOT A AND B', '0100'], ['NOT (A AND B)', '1110'], ['A OR B AND C', '00011111'], ['NOT NOT A', '01'], ['A OR 1', '11'],
    ['p → q → r', '11111101'],
  ])('%s', (text, answers) => expect(column(text)).toBe(answers))

  it.each(['', 'A AND', 'AND B', '(A OR B', 'A OR B)', 'A B', 'A @ B', '()', "' A", 'A AND )'])('explains what’s wrong with %j', (text) => {
    const r = readExpr(text)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error.length).toBeGreaterThan(5)
  })
})

describe('writing back', () => {
  it.each([
    ['X AND (A OR B)', 'X AND (A OR B)'], ['NOT (A OR B) XOR (B AND C)', '(NOT (A OR B)) XOR (B AND C)'], ['p ∧ ¬q', 'p ∧ ¬q'], ['A OR B OR C', 'A OR B OR C'],
    ['A·B + C', 'A·B + C'], ['A(B+C)', 'A·(B + C)'], ['(A ∩ B)′', '(A ∩ B)′'], ['!(A && B)', '!(A && B)'], ['(p → q) → r', '(p → q) → r'],
  ])('%s', (text, out) => expect(again(text).replace('(NOT (A OR B))', 'NOT (A OR B)')).toBe(out.replace('(NOT (A OR B))', 'NOT (A OR B)')))

  it('draws NOT as bars in algebra', () => {
    expect(write(read("(A·B')'").expr, 'algebra')).toEqual({ text: 'A·B', bars: [{ from: 2, to: 3, level: 0 }, { from: 0, to: 3, level: 1 }] })
    expect(write(read('A NAND B').expr, 'algebra')).toEqual({ text: 'A·B', bars: [{ from: 0, to: 3, level: 0 }] })
  })

  it('means the same when read again', () => {
    for (const text of ['A AND (B OR NOT C)', 'A NOR (B NAND C)', '(A XOR B) XNOR C', '(A → B) ↔ C', 'NOT (A AND NOT B) OR C', 'A NAND (B NAND C)', '(A NAND B) NAND C', 'A AND (B AND C)']) {
      for (const n of ['words', 'logic', 'sets', 'code'] as const) expect(column(again(text, n)), `${text} as ${n}`).toBe(column(text))
    }
  })
})

describe('lines', () => {
  it('lets a line use one above it', () => {
    const r = readLines('S = A XOR B\nT = S AND C')
    expect(r.errors).toEqual([])
    expect(r.inputs).toEqual(['A', 'B', 'C'])
    expect(inputRows(r.inputs).map((v) => +evaluate(r.statements[1].full, v)).join('')).toBe('00010100')
  })
  it('explains too many inputs, too many lines and repeated names', () => {
    expect(readLines('A AND B AND C AND D AND E').errors[0].message).toContain('5 inputs')
    expect(readLines('A\nB\nC\nD').errors[0]).toEqual({ line: 3, message: 'Only the first 3 expressions are used.' })
    expect(readLines('X = A\nX = B').errors[0].line).toBe(1)
    expect(readLines('X = X AND A').statements).toEqual([])
  })
  it('keeps the good lines when one is wrong', () => expect(readLines('A AND B\nA OR').statements).toHaveLength(1))
})

it('steps go inner first, each once', () => {
  expect(steps(read('(NOT A AND B) OR (NOT A AND C)').expr).map((e) => write(e, 'words').text)).toEqual([
    'NOT A', 'NOT A AND B', 'NOT A AND C', '(NOT A AND B) OR (NOT A AND C)',
  ])
})
