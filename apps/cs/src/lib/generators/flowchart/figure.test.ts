import { describe, expect, it } from 'vitest'
import { check, drawnFlow, expectGood, make, read } from './check'
import { insertStep, newLine, tabbed, STEP_KINDS, type StepKind } from './insert'
import { MAX_STEPS, moveBlanks, type Step } from './program'
import { settings } from './settings'

const PROGRAMS = [
  settings.defaults.steps, '', 'x = 1', 'a\nb\nc',
  'input age\nif age >= 13\n  price = 9\nelse\n  price = 5',
  'total = 0\nloop\n  input x\n  exit if x == 0\n  total = total + x\noutput total',
  'n = 1\nwhile n < 5\n  output n\n  n = n + 1\noutput done',
  'while n < 5\n  n = n + 1',
  'loop\n  exit if a\n  exit if b\n  exit if c',
  'loop\n  a\n  exit if a\n  b\n  exit if b\n  c\n  exit if c\n  d\n  e\nf',
  'loop\n  loop\n    loop\n      a\n      exit if x\n    exit if y\n  exit if z',
  'loop\n  if a\n    exit if b\n  else\n    exit if c\n  d\ne',
  'loop\n  if a\n    x = 1\n  else\n    exit if c\n    y\n',
  'loop\n  if a\n    if b\n      exit if c\n    else\n      exit if d\n  else\n    if e\n      exit if f\n    else\n      exit if g\nh',
  'loop\n  a\n  loop\n    b\nc', 'if a\n  loop\n    b\nelse\n  c\nd', 'if a\n  loop\n    b\nelse\n  loop\n    c\nd', 'loop\n  if a\n    loop\n      b\n  exit if d',
  'if a\nb', 'if a\nelse\n  b', 'if a\n  b', 'if a\n  if b\n    if c\n      if d\n        e\n      else\n        f\n    else\n      g',
  'if s >= 90\n  output A\nelse if s >= 80\n  output B\nelse if s >= 70\n  output C\nelse\n  output D',
  'loop\n  input x\n  exit if the number that was typed in is greater than the largest number so far or it is zero\n  total = the total so far with the number that was typed in added on to it now',
  'loop\n  output a very long message that takes more than one line in its box\n  exit if x\n  y',
  'loop\n  a\n  if b\n    c\n  exit if d\n  call swap(x, y)',
  'exit if a\nloop\n  exit if b\n  loop\n    while c\n      if d\n        input e\n      else\n        exit if f\n  g',
  `if ${'w'.repeat(80)}\n  input ${'W'.repeat(80)}\nelse\n  call ${'m'.repeat(70)}`,
]

describe('layout', () => {
  for (const steps of PROGRAMS) it(`keeps every rule for ${JSON.stringify(steps.slice(0, 60))}`, () => {
    for (const labelSize of ['small', 'medium', 'large'] as const) for (const words of ['yes', 'true'] as const) expectGood({ steps, labelSize, words })
  })

  it('keeps every rule for random programs up to 5 levels deep', () => {
    let seed = 7
    const next = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 }
    const pick = <T>(list: T[]) => list[Math.floor(next() * list.length)]
    let left = 0
    const lines = (depth: number, inLoop: boolean): string[] => {
      const out: string[] = []
      const pad = '  '.repeat(depth)
      for (let n = 1 + Math.floor(next() * 4); n > 0 && left > 0; n--) {
        const what = next()
        left--
        if (depth && next() < 0.12) {
          out.push(`${pad}${inLoop ? pick(['break', 'break', 'stop']) : pick(['stop', 'return x'])}`)
          break
        }
        if (depth < 4 && what < 0.22) {
          out.push(`${pad}if ${pick(['a', 'x > 0', 'the list is empty and there is no more input'])}`, ...lines(depth + 1, inLoop))
          if (next() < 0.2) out.push(`${pad}elif b: ${pick(['x = 2', inLoop ? 'break' : 'stop'])}`)
          if (next() < 0.65) out.push(`${pad}else`, ...lines(depth + 1, inLoop))
        } else if (depth < 4 && what < 0.3) {
          out.push(`${pad}${pick(['for i = 1 to 5', 'FOR i ← 10 TO 1 STEP -1', 'for i in range(n):', 'for each x in list', 'repeat 5 times', 'repeat until (n > 10)', 'while True:'])}`, ...lines(depth + 1, true))
        } else if (depth < 4 && what < 0.34) {
          out.push(`${pad}do`, ...lines(depth + 1, true), `${pad}${pick(['until', 'while', '  until', '  while'])} n < 9`)
        } else if (what < 0.37) out.push(`${pad}if c then ${pick(['output 1', inLoop ? 'break' : 'halt'])} else ${pick(['output 2', 'stop'])}`)
        else if (depth < 4 && what < 0.44) {
          out.push(`${pad}${pick(['loop', 'loop', 'while n < 5'])}`, ...lines(depth + 1, true))
          if (next() < 0.35) out.push(`${pad}  exit if done`)
        } else if (inLoop && what < 0.62) out.push(`${pad}exit if ${pick(['q', 'x == 0', 'the number is less than the smallest'])}`)
        else out.push(`${pad}${pick(['input x', 'output total + 1', 'x = x + 1', 'call sort', 'output a message long enough to need two lines'])}`)
      }
      return out
    }
    let big = 0
    for (let i = 0; i < 1500; i++) {
      left = 4 + Math.floor(next() * 17)
      const steps: string[] = []
      while (left > 0) steps.push(...lines(0, false))
      if (make({ steps: steps.join('\n') }).boxes.length > 14) big++
      expectGood({ steps: steps.join('\n'), labelSize: pick(['small', 'medium', 'large']), words: pick(['yes', 'true']) })
    }
    expect(big).toBeGreaterThan(200)
  }, 60000)

  it('puts Yes on the left, unless only No leaves the loop', () => {
    const yesLeft = (steps: string) => {
      const f = make({ steps })
      const [y, n] = ['y', 'n'].map((k) => f.labels.find((l) => l.key.startsWith(k))!)
      return y.x < n.x
    }
    expect(yesLeft('if a\n  b\nelse\n  c')).toBe(true)
    expect(yesLeft('loop\n  if a\n    b\n  else\n    exit if c')).toBe(false)
  })
  it('puts one box after an exit beside it, as in the spec', () => {
    const f = make({ steps: PROGRAMS[5] })
    const at = (key: string) => f.boxes.find((b) => b.key === key)!
    expect(at('b5').y).toBe(at('b4').y)
    expect(at('b5').x).toBeGreaterThan(at('b4').x)
  })
})

describe('reading steps', () => {
  const shapes = (steps: string) => make({ steps }).boxes.map((b) => [b.shape, b.lines.join(' ')]).filter(([s]) => s !== 'terminal')
  it('picks shapes by the first word, however it is typed', () => {
    expect(shapes('INPUT n\nprint n:\nDisplay: total\nprint("hi")\ncall sort\nx = 1')).toEqual([
      ['io', 'INPUT n'], ['io', 'OUTPUT n:'], ['io', 'OUTPUT total'], ['io', 'OUTPUT "hi"'], ['call', 'sort'], ['process', 'x = 1'],
    ])
    expect(shapes('output = 5\nloop = 2\nif_done = 1')).toEqual([['process', 'output = 5'], ['process', 'loop = 2'], ['process', 'if_done = 1']])
  })
  it('gives decisions one question mark', () => {
    expect(shapes('If x > 1 then:\n  a\nELSE IF y?\n  b').filter(([s]) => s === 'decision')).toEqual([['decision', 'x > 1?'], ['decision', 'y?']])
  })
  it('takes tabs, any even indent, and Windows line ends', () => {
    const want = read('if a\n  b\n  loop\n    c\n    exit if d\nelse\n  e')
    for (const by of ['\t', '    ', '   ', ' ']) {
      expect(read(['if a', '1b', '1loop', '2c', '2exit if d', 'else', '1e'].map((l) => l.replace(/^(\d)/, (n) => by.repeat(Number(n)))).join('\r\n'))).toEqual(want)
    }
    expect(want.problems).toEqual([])
  })
  it('reads while and until as loops with an exit', () => {
    expect(read('while x < 5\n  y').steps).toEqual([{ kind: 'loop', line: 1, body: [{ kind: 'exit', line: 1, text: 'x < 5?', leaveOn: 'no' }, { kind: 'box', line: 2, shape: 'process', text: 'y' }] }])
    expect(read('repeat\n  y\nuntil x == 0').steps).toEqual(read('loop\n  y\n  exit if x == 0').steps)
  })
  it('reads an if with only a break as an exit', () => {
    const p = read('loop\n  if x == 0\n    break\n  else\n    y\n  z')
    expect(p.problems).toEqual([])
    expect((p.steps[0] as Step & { kind: 'loop' }).body.map((s) => s.kind)).toEqual(['exit', 'box', 'box'])
  })
  it('explains what it can’t use, and draws the rest', () => {
    const cases: [string, RegExp, number][] = [
      ['a\n  b', /Line 2 is indented/, 2], ['else\n  a', /needs an if/, 1], ['exit if x\na', /only works inside a loop/, 1], ['if\n  a', /condition after if/, 1],
      ['loop until\n  a', /condition after until/, 1], ['loop five\n  a', /loop on its own/, 1], ['until x', /needs a loop/, 0], ['if a\n  b\nelse\n  c\nelse\n  d', /needs an if/, 4],
      ['x'.repeat(200), /too long/, 1],
    ]
    for (const [steps, problem, boxes] of cases) {
      const f = make({ steps })
      expect(f.problems.join(' '), steps).toMatch(problem)
      expect(f.boxes.filter((b) => b.shape !== 'terminal').length, steps).toBe(boxes)
      expect(check(f).faults).toEqual([])
    }
  })
  it('stops at the most steps', () => {
    const f = make({ steps: Array.from({ length: 50 }, () => 'a').join('\n') })
    expect(f.boxes.length).toBe(MAX_STEPS + 2)
    expect(f.problems).toEqual([`Only the first ${MAX_STEPS} boxes are drawn. The rest start at line 31.`])
  })
  it('draws a loop with no exit, and says it runs forever', () => {
    const f = make({ steps: 'loop\n  a\nb' })
    expect(f.notes.join()).toMatch(/line 1 has no exit if, so it runs forever/)
    expect(f.boxes.map((b) => b.key)).toEqual(['start', 'b2'])
  })
  const ways = (steps: string) => read(steps).steps
  it('draws a for loop as a start, a test and a step', () => {
    expect(shapes('for i in range(5):\n  print(i)').map(([, t]) => t).sort()).toEqual(['OUTPUT i', 'i < 5?', 'i = 0', 'i = i + 1'])
    const cases: [string, string[]][] = [
      ['for i in range(1, 6)', ['i = 1', 'i < 6?', 'i = i + 1']], ['for i in range(a, len(b), 2)', ['i = a', 'i < len(b)?', 'i = i + 2']], ['for i in range(9, 0, -3)', ['i = 9', 'i > 0?', 'i = i - 3']],
      ['FOR i ← 1 TO 10', ['i ← 1', 'i <= 10?', 'i ← i + 1']], ['for i = 1 to 5', ['i = 1', 'i <= 5?', 'i = i + 1']], ['For i := 9 To 1 Step -2', ['i := 9', 'i >= 1?', 'i := i - 2']], ['for i = 9 downto n', ['i = 9', 'i >= n?', 'i = i - 1']],
    ]
    for (const [line, want] of cases) for (const end of ['', '\nNEXT i', '\nENDFOR', '\nend for', '\n  next i']) {
      const f = make({ steps: `${line}\n  a${end}` })
      expect(f.problems).toEqual([])
      expect(['b1', 'b1.1', 'b1.2'].map((k) => f.boxes.find((b) => b.key === k)!.lines.join(' ')), line).toEqual(want)
      expect(f.boxes.length).toBe(6)
    }
    expect(shapes('x ← 1\nfor i in range(3)\n  a')[1]).toEqual(['process', 'i ← 0'])
  })
  it('draws loops through a list, and a number of times', () => {
    expect(shapes('for each x in list\n  a').map(([, t]) => t)).toEqual(['another item in list?', 'x = next item', 'a'])
    expect(ways('REPEAT 5 TIMES\n  a')).toMatchObject([{ body: [{ text: 'repeated 5 times?', leaveOn: 'yes' }, { text: 'a' }] }])
    expect(read('for a while\n  b').problems.join()).toMatch(/write the for as/)
  })
  it('reads every way of typing an input', () => {
    for (const line of ['x = input()', 'x = int(input("Age?"))', 'x ← USERINPUT', 'x ← INPUT()', 'read x', 'x = float(input())', 'INPUT(x)', 'input x']) expect(shapes(line), line).toEqual([['io', 'INPUT x']])
    expect(shapes('a, b = input().split()')).toEqual([['io', 'a, b = input().split()']])
    expect(shapes('total = total + input\nprint(str(x))')).toEqual([['process', 'total = total + input'], ['io', 'OUTPUT str(x)']])
  })
  it('leaves out comments, but not dividing', () => {
    expect(shapes('# a\nx = 7 // 2\n    // b\ny = 1  # c\noutput "#1 // no comment here"').map(([, t]) => t)).toEqual(['x = 7 // 2', 'y = 1', 'OUTPUT "#1 // no comment here"'])
  })
  it('ends the program at a stop inside an if or a loop, and only there', () => {
    for (const word of ['stop', 'end', 'halt', 'exit', 'return', 'STOP', 'exit()']) {
      const f = make({ steps: `if a\n  b\n  ${word}\nc` })
      expect(drawnFlow(f), word).toEqual(['b1n b4', 'b1y b2', 'b2 b3', 'b4 end', 'start b1'])
      expect(f.boxes.find((b) => b.key === 'b3')).toMatchObject({ shape: 'terminal', lines: ['End'] })
    }
    expect(make({ steps: 'a\nstop' }).boxes.map((b) => b.key)).toEqual(['start', 'b1', 'end'])
    expect(ways('if a\n  b\nend\nc').map((s) => s.kind)).toEqual(['if', 'box'])
    expect(read('a\nstop\nb').notes.join()).toMatch(/never gets to line 3/)
  })
  it('leaves the loop at a break anywhere in an if', () => {
    expect(drawnFlow(make({ steps: 'loop\n  if a\n    b\n    break\n  c\nd' }))).toEqual(['b2n b5', 'b2y b3', 'b3 b6', 'b5 b2', 'b6 end', 'start b2'])
    expect(drawnFlow(make({ steps: 'while True:\n  if a\n    b\n  else\n    break\nd' }))).toEqual(['b2n b6', 'b2y b3', 'b3 b2', 'b6 end', 'start b2'])
  })
  it('reads a test at the bottom of a loop, wherever it’s lined up', () => {
    for (const by of ['', '  ']) {
      expect(ways(`repeat\n  a\n${by}until x`), by).toEqual(ways('do\n  a\n  exit if x'))
      expect(ways(`do\n  a\n${by}while x\nb`), by).toMatchObject([{ body: [{ text: 'a' }, { text: 'x?', leaveOn: 'no' }] }, { text: 'b' }])
    }
    expect(ways('repeat\n  a\n  while x\n    b\nuntil y')).toMatchObject([{ body: [{ text: 'a' }, { kind: 'loop' }, { text: 'y?' }] }])
  })
  it('reads one-line ifs, and gives an else to the nearest if', () => {
    expect(ways('if a then b else c')).toMatchObject([{ text: 'a?', yes: [{ text: 'b' }], no: [{ text: 'c' }] }])
    expect(ways('if a then if b then x else y')).toMatchObject([{ yes: [{ text: 'b?', yes: [{ text: 'x' }], no: [{ text: 'y' }] }], no: [] }])
    expect(ways('if a: b\nelif c: d\nelse: e')).toMatchObject([{ yes: [{ text: 'b' }], no: [{ text: 'c?', yes: [{ text: 'd' }], no: [{ text: 'e' }] }] }])
  })
  it('says what to type for what it can’t draw, and leaves out its steps', () => {
    const cases: [string, RegExp][] = [
      ['CASE x OF\n  1: a\n  OTHERWISE b\nENDCASE\nc', /Use if, else if/], ['switch (x) {\n  case 1: a\n}\nc', /Use if, else if/], ['def f(x):\n  return x\nc', /use call/], ['PROCEDURE f()\n  a\nENDPROCEDURE\nc', /use call/],
      ['FUNCTION f(x)\n{\n  a\n}\nc', /use call/],
    ]
    for (const [steps, problem] of cases) {
      expect(read(steps).problems, steps).toEqual([expect.stringMatching(problem)])
      expect(ways(steps), steps).toMatchObject([{ text: 'c' }])
    }
    expect(read('call f\nswitch the light on\nstop the timer\ncase = 2').problems).toEqual([])
  })
  it('never crashes', () => {
    const bits = ['if', 'else', 'else if', 'loop', 'exit if', 'while', 'until', 'break', 'x', '  ', '    ', '\t', '\n', '\n', ':', ' a ', '?', '=', 'call', 'input', 'end if', '{', '}', 'then', 'for i = 1 to 3', 'for x in y', 'do', 'stop', 'end', 'repeat 2 times', 'def f', 'next i', '"', '(', '#', '🙂', '<b>']
    let seed = 3
    for (let i = 0; i < 1500; i++) {
      let steps = ''
      for (let j = 0; j < 25; j++) { seed = (seed * 48271) % 2147483647; steps += bits[seed % bits.length] }
      expect(check(make({ steps })).faults, steps).toEqual([])
    }
  })
})

describe('typing help', () => {
  const put = (text: string, kind: StepKind, cursor = text.length) => {
    const e = insertStep(text, cursor, kind)
    return [e.text, e.text.slice(e.from, e.to)]
  }
  it('adds a step after the cursor’s line, inside an if or a loop', () => {
    expect(put('', 'input')).toEqual(['input x', 'x'])
    expect(put('loop\n  a', 'exit')).toEqual(['loop\n  a\n  exit if x == 0', 'x == 0'])
    expect(put('loop\nb', 'output', 2)).toEqual(['loop\n  output x\nb', 'x'])
    expect(put('loop\n\ta', 'if')).toEqual(['loop\n\ta\n\tif x > 0\n\t\tyes step\n\telse\n\t\tno step', 'x > 0'])
    expect(put('if a\n    b\n', 'process')).toEqual(['if a\n    b\n    x = x + 1', 'x = x + 1'])
  })
  it('puts in steps that can all be read', () => {
    for (const kind of Object.keys(STEP_KINDS) as StepKind[]) expect(read(insertStep('loop\n  a', 8, kind).text).problems, kind).toEqual([])
  })
  it('keeps the indent going on Enter', () => {
    expect(newLine('loop', 4, 4)).toEqual({ text: 'loop\n  ', from: 7, to: 7 })
    expect(newLine('loop\n  a', 8, 8).text).toBe('loop\n  a\n  ')
    for (const line of ['for i = 1 to 5', 'do', 'else:', 'IF (x) {']) expect(newLine(line, line.length, line.length).text).toBe(`${line}\n  `)
    for (const line of ['else output 5', 'if x then y', 'do = 5']) expect(newLine(line, line.length, line.length).text).toBe(`${line}\n`)
  })
})

describe('Tab', () => {
  /** Presses Tab with | marking the selection's ends (one | for a cursor), and marks them again. */
  const press = (marked: string, back = false) => {
    const from = marked.indexOf('|')
    const rest = marked.replace('|', '')
    const to = rest.includes('|') ? rest.indexOf('|') : from
    const e = tabbed(rest.replace('|', ''), from, to, back)
    return e.from === e.to ? `${e.text.slice(0, e.from)}|${e.text.slice(e.from)}` : `${e.text.slice(0, e.from)}|${e.text.slice(e.from, e.to)}|${e.text.slice(e.to)}`
  }
  it('indents the line it is pressed at the start of, as the rest of the text does', () => {
    expect(press('loop\n|a')).toBe('loop\n  |a')
    expect(press('loop\n  if x\n  |b')).toBe('loop\n  if x\n    |b')
    expect(press('loop\n\ta\n|b')).toBe('loop\n\ta\n\t|b')
    expect(read(tabbed('loop\n  a\nexit if x', 9, 9).text).problems).toEqual([])
  })
  it('indents the whole line from anywhere on it, and the cursor stays on the same text', () => {
    expect(press('a| b')).toBe('  a| b')
    expect(press('loop\noutput n|')).toBe('loop\n  output n|')
    expect(press('loop\n|')).toBe('loop\n  |')
    expect(press('loop\nout|put| n')).toBe('loop\n  out|put| n')
  })
  it('indents every line selected, and Shift+Tab takes it back', () => {
    expect(press('loop\n|a\n\nb|\nc')).toBe('loop\n|  a\n\n  b|\nc')
    expect(press('loop\n|a\nb\n|c')).toBe('loop\n|  a\n  b\n|c')
    expect(press('loop\n|  a\n  b|\nc', true)).toBe('loop\n|a\nb|\nc')
    expect(press('loop\n  a|b', true)).toBe('loop\na|b')
    expect(press('loop\n\ta|b', true)).toBe('loop\na|b')
    expect(press('a|b', true)).toBe('a|b')
  })
})

describe('clicks and settings', () => {
  it('blank a text without moving anything', () => {
    const [before, after] = [make({}), make({ blank: ['b3', 'n5', 'b99', 'zz'] })]
    expect(before.texts.map((t) => t.text).sort()).toEqual(['End', 'INPUT n', 'No', 'OUTPUT n', 'Start', 'Yes', 'n < 0?', 'n = n - 3'])
    expect(after.texts.map((t) => t.text)).not.toContain('OUTPUT n')
    expect(after.texts.map((t) => t.text)).not.toContain('No')
    expect(after.boxes).toEqual(before.boxes)
    expect(after.label).not.toContain('OUTPUT n')
  })
  it('keep blanks with their lines as lines come and go above them', () => {
    expect(moveBlanks(['b2', 'b3', 'y3', 'end'], 'a\nb\nc', 'a\nnew\nb\nc')).toEqual(['b3', 'b4', 'end', 'y4'])
    expect(moveBlanks(['b2', 'b3'], 'a\nb\nc', 'a\nc')).toEqual(['b2'])
    expect(moveBlanks(['b2'], 'a\nb', 'a\nbc')).toEqual(['b2'])
    expect(moveBlanks(['b2.1', 'y2.1'], 'a\nfor i = 1 to 5\n  b', 'x\na\nfor i = 1 to 50\n  b')).toEqual(['b3.1', 'y3.1'])
  })
  it('go when the line or the whole program is a different one', () => {
    const old = 'input n\nloop\n  output n\n  n = n - 3\n  exit if n < 0'
    expect(moveBlanks(['b1', 'b3', 'n5', 'end'], old, 'input age\nif age >= 13\n  price = 9\nelse\n  price = 5')).toEqual([])
    expect(moveBlanks(['b1', 'b3', 'end'], old, '')).toEqual([])
    expect(moveBlanks(['b1', 'b4'], old, old.replace('n = n - 3', 'call sort'))).toEqual(['b1'])
  })
  it('leave only START and END', () => {
    const f = make({ show: 'ends' })
    expect(f.texts.map((t) => t.text)).toEqual(['START', 'END'])
    expect(f.frame).toBeTruthy()
  })
  it('survive a trip through the address', () => {
    const s = settings.tidy({ steps: 'if a & b\n\tc?\n  d = "50%"', show: 'ends', words: 'true', blank: ['b1.2', 'b2', 'y1.1'], labelSize: 'large' })
    expect(settings.fromParams(new URLSearchParams(settings.toQuery(s)))).toEqual(s)
    expect(settings.toQuery(settings.defaults)).toBe('')
  })
})
