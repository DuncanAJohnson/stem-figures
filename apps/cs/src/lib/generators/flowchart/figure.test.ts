import { describe, expect, it } from 'vitest'
import { textWidth } from '$lib/shared/text'
import { buildFigure, type Figure } from './figure'
import { insertStep, newLine, tabbed, STEP_KINDS, type StepKind } from './insert'
import { slantOf, type Point } from './layout'
import { MAX_STEPS, moveBlanks, readProgram, type Step } from './program'
import { settings, type Settings } from './settings'

const make = (more: Partial<Settings>) => buildFigure(settings.tidy({ ...settings.defaults, ...more }))
const read = (steps: string) => readProgram(steps)

interface Seg { line: number; a: Point; b: Point; level: boolean; x1: number; x2: number; y1: number; y2: number }
const segments = (f: Figure): Seg[] => f.lines.flatMap((l, line) => l.points.slice(1).flatMap((b, i) => {
  const a = l.points[i]
  if (Math.hypot(a.x - b.x, a.y - b.y) < 0.01) return []
  return [{ line, a, b, level: Math.abs(a.y - b.y) < 0.01, x1: Math.min(a.x, b.x), x2: Math.max(a.x, b.x), y1: Math.min(a.y, b.y), y2: Math.max(a.y, b.y) }]
}))
const near = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y) < 0.05
const onSegment = (p: Point, s: Seg) => p.x > s.x1 - 0.05 && p.x < s.x2 + 0.05 && p.y > s.y1 - 0.05 && p.y < s.y2 + 0.05
/** Whether a point is on or inside a box's own outline, or between a call's bars. */
function inBox(p: Point, b: Figure['boxes'][number], slack = 0, bars = false) {
  const [x, y] = [p.x - b.x, p.y - b.y]
  if (b.shape === 'decision') return Math.abs(x) / (b.w / 2) + Math.abs(y) / (b.h / 2) <= 1 + slack
  const slide = b.shape === 'io' ? (-y / b.h) * slantOf(b) : 0
  const half = b.shape === 'io' ? (b.w - slantOf(b)) / 2 : b.shape === 'call' && bars ? b.w / 2 - 9 : b.w / 2
  return Math.abs(x - slide) <= half + slack && Math.abs(y) <= b.h / 2 + slack
}

/** Every layout rule the figure breaks, in words, and how many lines cross. */
function check(f: Figure) {
  const out: string[] = []
  let crossings = 0
  const segs = segments(f)
  const labels = f.labels.map((l) => ({ what: `label ${l.key}`, x1: l.x, x2: l.x + l.w, y1: l.y - f.size * 0.73, y2: l.y + f.size * 0.05 }))
  const boxes = f.boxes.map((b) => ({ what: `box ${b.key}`, x1: b.x - b.w / 2, x2: b.x + b.w / 2, y1: b.y - b.h / 2, y2: b.y + b.h / 2 }))
  for (const s of segs) {
    if (!s.level && Math.abs(s.a.x - s.b.x) > 0.01) out.push('slanted line')
    // A line may touch a box only with its end, and stays off everything else.
    for (const b of boxes) if (s.x2 > b.x1 + 0.1 && s.x1 < b.x2 - 0.1 && s.y2 > b.y1 + 0.1 && s.y1 < b.y2 - 0.1) {
      const io = f.boxes.find((x) => `box ${x.key}` === b.what)!.shape === 'io'
      const pokes = Math.min(s.x2 - b.x1, b.x2 - s.x1)
      if (!(io && s.level && pokes <= 8.1)) out.push(`line through ${b.what}`)
    }
    for (const l of labels) if (s.x2 > l.x1 - 2 && s.x1 < l.x2 + 2 && s.y2 > l.y1 - 2 && s.y1 < l.y2 + 2) out.push(`line through ${l.what}`)
  }
  segs.forEach((a, i) => segs.slice(i + 1).forEach((b) => {
    if (a.level === b.level) {
      const [gap, overlap] = a.level ? [Math.abs(a.a.y - b.a.y), Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)] : [Math.abs(a.a.x - b.a.x), Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1)]
      if (gap < 9 && overlap > 0.1) out.push(`lines ${a.line} and ${b.line} share a stretch`)
      return
    }
    const [h, v] = a.level ? [a, b] : [b, a]
    const p = { x: v.a.x, y: h.a.y }
    if (!onSegment(p, h) || !onSegment(p, v)) return
    const inside = [h, v].map((s) => !near(p, s.a) && !near(p, s.b))
    if (inside[0] && inside[1]) {
      crossings++
      if (!f.lines[h.line].hops.some((x) => near(x, p))) out.push('a crossing without its hop')
    } else if (a.line !== b.line) {
      // Where one line meets another, one of them ends or starts there.
      const ends = [f.lines[a.line], f.lines[b.line]].some((l) => near(l.points[0], p) || near(l.points.at(-1)!, p))
      if (!ends) out.push(`lines ${a.line} and ${b.line} touch at a corner`)
    }
  }))
  const all = [...boxes, ...labels]
  all.forEach((a, i) => {
    if (a.x1 < -0.5 || a.y1 < -0.5 || a.x2 > f.width + 0.5 || a.y2 > f.height + 0.5) out.push(`${a.what} cut off`)
    for (const b of all.slice(i + 1)) if (a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2) out.push(`${a.what} over ${b.what}`)
  })
  for (const s of segs) if (s.x1 < 0 || s.y1 < 0 || s.x2 > f.width || s.y2 > f.height) out.push('line cut off')
  for (const t of f.texts) {
    const b = f.boxes.find((x) => x.key === t.key)
    if (!b) continue
    const half = textWidth(t.text, f.size) / 2
    for (const x of [t.x - half, t.x + half]) for (const y of [t.y - f.size * 0.72, t.y + f.size * 0.1]) if (!inBox({ x, y }, b, 0, true)) out.push(`text out of ${b.key}`)
  }
  return { faults: out, crossings }
}

/** Follows the drawn lines from every box to the next, reading the words beside them. */
function drawnFlow(f: Figure): string[] {
  const segs = segments(f)
  const follow = (line: number, seen = new Set<number>()): string => {
    if (seen.has(line)) return 'nowhere'
    seen.add(line)
    const end = f.lines[line].points.at(-1)!
    const box = f.boxes.find((b) => inBox(end, b, 0.02))
    if (box) return f.lines[line].head ? box.key : `${box.key} without an arrowhead`
    const next = f.lines.findIndex((l, i) => i !== line && !near(l.points.at(-1)!, end) && segs.some((s) => s.line === i && onSegment(end, s)))
    return next < 0 ? 'nowhere' : follow(next, seen)
  }
  return f.lines.flatMap((l, i) => {
    const from = f.boxes.find((b) => inBox(l.points[0], b, 0.02))
    if (!from) return []
    // The word nearest the line's start is its own.
    const words = f.labels.filter((x) => x.key.slice(1) === from.key.slice(1))
    const far = (x: Figure['labels'][number]) => Math.hypot(Math.max(x.x - l.points[0].x, 0, l.points[0].x - x.x - x.w), x.y - f.size * 0.35 - l.points[0].y)
    const word = words.sort((a, b) => far(a) - far(b))[0]
    if (word && far(word) > f.size * 1.4) return [`${from.key} has no word by its line`]
    return [`${from.key}${word ? word.key[0] : ''} ${follow(i)}`]
  }).sort()
}

/** The same, worked out from the steps alone. */
function meantFlow(steps: Step[]): string[] {
  const out: string[] = []
  type Exit = string
  const go = (from: Exit[], to: string) => from.forEach((x) => out.push(`${x} ${to}`))
  const first = (list: Step[]): string => (list[0].kind === 'loop' ? first(list[0].body) : `b${list[0].line}`)
  const run = (list: Step[], from: Exit[], leaving: Exit[]): Exit[] => {
    for (const s of list) {
      const me = `b${s.line}`
      if (s.kind === 'loop') {
        const ways: Exit[] = []
        go(run(s.body, from, ways), first(s.body))
        from = ways
        continue
      }
      go(from, me)
      if (s.kind === 'box') from = [me]
      else if (s.kind === 'exit') { leaving.push(`${me}${s.leaveOn[0]}`); from = [`${me}${s.leaveOn === 'yes' ? 'n' : 'y'}`] }
      else from = [...run(s.yes, [`${me}y`], leaving), ...run(s.no, [`${me}n`], leaving)]
    }
    return from
  }
  go(run(steps, ['start'], []), 'end')
  return out.sort()
}

/** How many lines have to cross: one for each if with a way out of the same loop in both branches. */
function mustCross(steps: Step[]): number {
  const leaves = (list: Step[]): boolean => list.some((s) => s.kind === 'exit' || (s.kind === 'if' && (leaves(s.yes) || leaves(s.no))))
  return steps.reduce((n, s) => n + (s.kind === 'loop' ? mustCross(s.body) : s.kind === 'if' ? mustCross(s.yes) + mustCross(s.no) + (leaves(s.yes) && leaves(s.no) ? 1 : 0) : 0), 0)
}

function expectGood(more: Partial<Settings>) {
  const f = make(more)
  const { faults, crossings } = check(f)
  const why = `${more.steps}\n${JSON.stringify({ ...more, steps: '' })}`
  expect(faults, why).toEqual([])
  const { steps } = read(more.steps!)
  expect(crossings, why).toBeLessThanOrEqual(mustCross(steps))
  expect(drawnFlow(f), why).toEqual(meantFlow(steps))
}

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

  it('keeps every rule for random programs up to 4 levels deep', () => {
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
        if (depth < 4 && what < 0.22) {
          out.push(`${pad}if ${pick(['a', 'x > 0', 'the list is empty and there is no more input'])}`, ...lines(depth + 1, inLoop))
          if (next() < 0.65) out.push(`${pad}else`, ...lines(depth + 1, inLoop))
        } else if (depth < 4 && what < 0.4) {
          out.push(`${pad}${pick(['loop', 'loop', 'while n < 5'])}`, ...lines(depth + 1, true))
          if (next() < 0.35) out.push(`${pad}  exit if done`)
        } else if (inLoop && what < 0.6) out.push(`${pad}exit if ${pick(['q', 'x == 0', 'the number is less than the smallest'])}`)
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
      ['loop 5 times\n  a', /loop on its own/, 1], ['until x', /needs a loop/, 0], ['loop\n  exit', /write exit as exit if/, 0], ['if a\n  b\nelse\n  c\nelse\n  d', /needs an if/, 4],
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
    expect(f.problems).toEqual([`Only the first ${MAX_STEPS} steps are drawn. The rest start at line 31.`])
  })
  it('draws a loop with no exit, and says it runs forever', () => {
    const f = make({ steps: 'loop\n  a\nb' })
    expect(f.notes.join()).toMatch(/line 1 has no exit if, so it runs forever/)
    expect(f.boxes.map((b) => b.key)).toEqual(['start', 'b2'])
  })
  it('never crashes', () => {
    const bits = ['if', 'else', 'else if', 'loop', 'exit if', 'while', 'until', 'break', 'x', '  ', '    ', '\t', '\n', '\n', ':', ' a ', '?', '=', 'call', 'input', 'end if', '🙂', '<b>']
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
  it('types a tab partway along a line', () => expect(press('a| b')).toBe('a\t| b'))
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
  })
  it('leave only START and END', () => {
    const f = make({ show: 'ends' })
    expect(f.texts.map((t) => t.text)).toEqual(['START', 'END'])
    expect(f.frame).toBeTruthy()
  })
  it('survive a trip through the address', () => {
    const s = settings.tidy({ steps: 'if a & b\n\tc?\n  d = "50%"', show: 'ends', words: 'true', blank: ['y1', 'b2'], labelSize: 'large' })
    expect(settings.fromParams(new URLSearchParams(settings.toQuery(s)))).toEqual(s)
    expect(settings.toQuery(settings.defaults)).toBe('')
  })
})
