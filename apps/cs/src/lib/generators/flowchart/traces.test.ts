// Programs as teachers type them, in the style of each exam board, traced
// through the drawn flowchart: its arrows are followed box by box with real
// values, and the outputs are checked against the program's.

import { describe, expect, it } from 'vitest'
import { drawnFlow, expectGood, make } from './check'

/** An expression in any board's pseudocode, as a value. */
function value(text: string, vars: Record<string, unknown>): unknown {
  const js = text.replace(/\bMOD\b/gi, '%').replace(/\bAND\b/gi, '&&').replace(/\bOR\b/gi, '||').replace(/\bNOT\b/g, '!').replace(/\b(True|False)\b/g, (w) => w.toLowerCase())
    .replace(/≠|<>/g, '!=').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/(?<![<>=!])=(?!=)/g, '==')
  return new Function('vars', `with (vars) { return (${js}) }`)(vars)
}

/** Follows the arrows from Start, and gives what's output. */
function trace(steps: string, inputs: unknown[] = [], vars: Record<string, unknown> = {}): unknown[] {
  const f = make({ steps })
  const next = new Map(drawnFlow(f).map((l) => l.split(' ') as [string, string]))
  const [typed, out, seen] = [[...inputs], [] as unknown[], new Map<string, number>()]
  let at = 'start'
  for (let i = 0; i < 500; i++) {
    const box = f.boxes.find((b) => b.key === at)!
    const text = box.lines.join(' ')
    const n = seen.get(at) ?? 0
    seen.set(at, n + 1)
    let from = at
    if (box.shape === 'terminal' && at !== 'start') return text.startsWith('Return') ? [...out, value(text.slice(7), vars)] : out
    if (text.startsWith('INPUT ')) vars[text.slice(6)] = typed.shift()
    else if (text.startsWith('OUTPUT ')) out.push(value(text.slice(7), vars))
    else if (box.shape === 'process') {
      const [, name, to] = text.match(/^(\w+) ?(?:=|←|:=) ?(.+)$/)!
      vars[name] = to === 'next item' ? (vars.items as unknown[]).shift() : value(to, vars)
    } else if (box.shape === 'decision') {
      const [q, times] = [text.slice(0, -1), text.match(/^repeated (\w+) times\?$/)]
      const yes = times ? n >= Number(value(times[1], vars)) : q.startsWith('another item in') ? (vars.items as unknown[]).length > 0 : value(q, vars)
      // An inner loop's count starts over each time it's reached.
      if (times && yes) seen.set(at, 0)
      from = `${at}${yes ? 'y' : 'n'}`
    }
    at = next.get(from)!
  }
  return [...out, 'runs on']
}

/** name, steps, and runs: what's typed in (and lists to go through) with what comes out */
const PAPERS: [string, string, [unknown[], unknown[], Record<string, unknown>?][]][] = [
  ['AP CSP counting', 'sum ← 0\nn ← INPUT()\nREPEAT UNTIL (n = 0)\n{\n  sum ← sum + n\n  n ← n - 1\n}\nDISPLAY(sum)', [[[4], [10]], [[0], [0]]]],
  ['AP CSP braces at line ends', 'x ← INPUT()\nIF (x > 10) {\n  DISPLAY("big")\n} ELSE {\n  IF (x < 0) {\n    DISPLAY("negative")\n  }\n  DISPLAY("not big")\n}\nDISPLAY(x)', [[[11], ['big', 11]], [[3], ['not big', 3]], [[-1], ['negative', 'not big', -1]]]],
  ['AP CSP with no indenting', 'total ← 1\nREPEAT 5 TIMES\n{\ntotal ← total * 2\nIF (total MOD 4 = 0)\n{\nDISPLAY(total)\n}\n}\nDISPLAY(total + 1)', [[[], [4, 8, 16, 32, 33]]]],
  ['AP CSP list', 'most ← 0\nFOR EACH n IN scores\n{\n  IF (n > most)\n  {\n    most ← n\n  }\n}\nDISPLAY(most)', [[[], [9], { items: [3, 9, 4] }], [[], [0], { items: [] }]]],
  ['OCR for', 'total = 0\nfor i = 1 to 5\n  num = input("Enter a number")\n  total = total + num\nnext i\nprint(total / 5)', [[[1, 2, 3, 4, 5], [3]]]],
  ['OCR do until', 'do\n  answer = input("Password?")\n  if answer != "cat" then\n    print("Try again")\n  endif\nuntil answer == "cat"\nprint("Welcome")', [[['dog', 'cat'], ['Try again', 'Welcome']], [['cat'], ['Welcome']]]],
  ['OCR elseif', 'mark = int(input("Mark?"))\nif mark >= 70 then\n  grade = "A"\nelseif mark >= 50 then\n  grade = "B"\nelse\n  grade = "U"\nendif\nprint(grade)', [[[70], ['A']], [[69], ['B']], [[1], ['U']]]],
  ['AQA while', 'num ← USERINPUT\nWHILE num < 1 OR num > 10\n  OUTPUT "Out of range"\n  num ← USERINPUT\nENDWHILE\nOUTPUT num * 2', [[[0, 11, 4], ['Out of range', 'Out of range', 8]], [[1], [2]]]],
  ['AQA for step', 'FOR i ← 10 TO 0 STEP -5\n  FOR j ← 1 TO 2\n    OUTPUT i + j\n  ENDFOR\nENDFOR\nOUTPUT "done"', [[[], [11, 12, 6, 7, 1, 2, 'done']]]],
  ['AQA repeat', 'count ← 0\nREPEAT\n  count ← count + 1\n  IF count MOD 2 = 0 THEN\n    OUTPUT count\n  ELSE\n    OUTPUT 0 - count\n  ENDIF\nUNTIL count = 4', [[[], [-1, 2, -3, 4]]]],
  ['Cambridge then on its own line', 'INPUT x\nIF x > 5\n  THEN\n    OUTPUT "big"\n    IF x > 50\n      THEN\n        OUTPUT "huge"\n    ENDIF\n  ELSE\n    OUTPUT "small"\nENDIF\nOUTPUT "end"', [[[6], ['big', 'end']], [[60], ['big', 'huge', 'end']], [[5], ['small', 'end']]]],
  ['Cambridge flat then', 'INPUT x\nIF x > 5\n  THEN\n  OUTPUT "big"\n  ELSE\n  OUTPUT "small"\nENDIF\nOUTPUT x', [[[6], ['big', 6]], [[5], ['small', 5]]]],
  ['Cambridge then with its step', 'FOR Count ← 1 TO 3\n  INPUT Num\n  IF Num < 0\n    THEN OUTPUT "bad"\n    ELSE OUTPUT Num\n  ENDIF\nNEXT Count\nOUTPUT Count', [[[1, -1, 2], [1, 'bad', 2, 4]]]],
  ['Python range', 'total = 0\nfor i in range(1, 6):\n    total = total + i\n    print(i)  # each one\nprint(total)', [[[], [1, 2, 3, 4, 5, 15]]]],
  ['Python range down', '# lift off\nfor n in range(3, 0, -1):\n    print(n)\nprint("Go")', [[[], [3, 2, 1, 'Go']]]],
  ['Python while True', 'total = 0\nwhile True:\n    x = float(input("Next: "))\n    if x == 0:\n        print("Stopping")\n        break\n    elif x < 0:\n        print("Skip")\n    else:\n        total = total + x\nprint(total)', [[[5, -1, 6, 0], ['Skip', 'Stopping', 11]]]],
  ['Python break under else', 'n = 1\nwhile n < 10:\n    if n * n < 20:\n        print(n)\n    else:\n        print("too big")\n        break\n    n = n + 1\nprint(n)', [[[], [1, 2, 3, 4, 'too big', 5]]]],
  ['stops early', 'input age\nif age < 0\n  output "Invalid"\n  stop\nendif\noutput age + 1', [[[-1], ['Invalid']], [[9], [10]]]],
  ['stops in a loop', 'tries = 0\nwhile tries < 3\n  input pin\n  if pin == 1234 then\n    output "OK"\n    stop\n  tries = tries + 1\noutput "Locked"\nstop', [[[1, 1234], ['OK']], [[1, 2, 3], ['Locked']]]],
  ['one line each', 'input x\nif x > 5 then output "big" else output "small"\nif x > 9: output "very"', [[[10], ['big', 'very']], [[1], ['small']]]],
  ['one line else if', 'input x\nif x > 5 then output "a" else if x > 3 then output "b" else output "c"\noutput x', [[[6], ['a', 6]], [[4], ['b', 4]], [[1], ['c', 1]]]],
  ['do while, indented with the body', 'x = 1\ndo\n  output x\n  x = x * 2\n  while x < 10\noutput "end"', [[[], [1, 2, 4, 8, 'end']]]],
  ['do while in Java', 'x = 5;\ndo {\n  System.out.println(x);\n  x = x - 2;\n} while (x > 0);\nfor (i = 0; i < 2; i = i + 1) {\n  System.out.println(i);\n}', [[[], [5, 3, 1, 0, 1]]]],
  ['returns a value', 'input n\nfor d = 2 to n - 1\n  if n MOD d = 0 then\n    return d\nreturn n', [[[9], [3]], [[7], [7]]]],
  ['begin and end', 'BEGIN\n  INPUT x\n  REPEAT\n    x := x - 1\n    OUTPUT x\n  UNTIL x <= 0\nEND', [[[2], [1, 0]]]],
]

describe('programs from each board', () => {
  for (const [name, steps, runs] of PAPERS) it(name, () => {
    const f = make({ steps })
    expect(f.problems).toEqual([])
    for (const labelSize of ['small', 'medium', 'large'] as const) expectGood({ steps, labelSize })
    for (const [typed, out, vars] of runs) expect(trace(steps, typed, vars), `${name}, ${typed}`).toEqual(out)
  })
})
