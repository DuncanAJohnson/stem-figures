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
    ['p -> q', '1101'], ['p → q', '1101'], ['p <-> q', '1001'], ['p ∧ ¬q', '0010'], ['p v q', '0111'], ['p ^ ~q', '0010'], ['A ^ B', '0001'],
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

describe('what one symbol or line can’t settle', () => {
  const box = (text: string) => {
    const { statements, inputs, notes, errors } = readLines(text)
    return { answers: statements.map((s) => inputRows(inputs).map((row) => +evaluate(s.full, row)).join('')), inputs: inputs.join(' '), notes, errors: errors.map((e) => e.message) }
  }
  const AND = '^ is read as AND; for exclusive or, type XOR instead.'
  const XOR = '^ is read as XOR (exclusive or); for AND, type AND instead.'

  it.each<[string, string[], string[]]>([
    ['p ^ q', ['0001'], []],
    ['p v q\np ^ q', ['0111', '0001'], []],
    ['p ^ q\np -> q', ['0001', '1101'], []],
    ['A ^ B\n~A', ['0001', '1100'], []],
    ['A ^ B', ['0001'], [AND]],
    ['x ^ y', ['0001'], [AND]],
    ['A OR B\nA ^ B', ['0111', '0001'], [AND]],
    ['A AND B\nA ^ B', ['0001', '0110'], [XOR]],
    ['!A ^ B', ['1001'], [XOR]],
    ['A & B\nA ^ B', ['0001', '0110'], []],
    ['a && b\na ^ b', ['0001', '0110'], []],
  ])('reads ^ by the whole box: %j', (text, answers, notes) => expect(box(text)).toMatchObject({ answers, notes, errors: [] }))

  it.each([
    ['A V B', '0111'], ['pvq', '0111'], ['~pv~q', '1110'], ['(pvq)^p', '0011'], ['p v(q)', '0111'],
  ])('reads v as OR: %s', (text, answers) => expect(box(text).answers).toEqual([answers]))

  it.each<[string, string, string, number]>([
    ["F = xyz' + xy'z", '00000110', 'x y z', 0],
    ['ab + c', '01010111', 'a b c', 0],
    ["x'y + z", '01110101', 'x y z', 0],
    ['x1x2 + x3', '01010111', 'x1 x2 x3', 0],
    ['F = xy', '0001', 'x y', 1],
    ['X = AB', '0001', 'A B', 1],
    ['AB', '0001', 'A B', 1],
    ["AB'", '0010', 'A B', 1],
    ['NOT AB', '1110', 'A B', 1],
    ['~AB', '0100', 'A B', 1],
    ["AB' OR C", '01011101', 'A B C', 1],
    ['AB ⊕ C', '01010110', 'A B C', 1],
    ['on + A', '00011111', 'A n o', 1],
  ])('splits letters in algebra: %s', (text, answers, inputs, notes) => {
    const b = box(text)
    expect(b.answers).toEqual([answers])
    expect([b.inputs, b.notes.length, b.errors]).toEqual([inputs, notes, []])
  })

  it.each<[string, string, number]>([
    ['rain AND wind', 'rain wind', 0], ['sensor1 OR B', 'B sensor1', 0], ['X = door', 'door', 0], ['NOT rain', 'rain', 0], ['rain -> wet', 'rain wet', 0],
    ['Rain + Wind', 'Rain Wind', 0], ['doorOpen + sensor1', 'doorOpen sensor1', 0], ['rain AND wind\nX = A·B', 'A B rain wind', 0], ["door'", 'door', 0], ['X = jk', 'jk', 1],
    ['AB OR C', 'AB C', 1], ['Ab', 'Ab', 0], ['AB = A·B\nX = AB + C', 'A B C', 0], ['AB OR C\nX = AB', 'AB C', 1],
  ])('keeps names whole: %s', (text, inputs, notes) => {
    const b = box(text)
    expect([b.inputs, b.notes.length, b.errors]).toEqual([inputs, notes, []])
  })

  it('says how a run was read and what to type instead', () => {
    expect(box('X = AB').notes).toEqual(['“AB” is read as A AND B; for a single input, type “Ab”.'])
    expect(box('NOT AB').notes).toEqual(['“NOT AB” is read as NOT (A AND B); for a single input, type “Ab”.'])
    expect(box('~AB').notes).toEqual(['“~AB” is read as (NOT A) AND B; for a single input, type “Ab”.'])
    expect(box('AB OR C').notes).toEqual(['“AB” is read as one input; for more than one, type A AND B.'])
    expect(box('window + A').errors).toEqual(['That makes 6 inputs. The most is 4. Letters side by side are multiplied, so for one input called window, type “Window”.'])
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
