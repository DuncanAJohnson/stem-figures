// Reads the typed steps: one per line, the first word picking the shape and
// the indenting (or braces) saying what's inside what. It takes the pseudocode
// of the exam boards and simple Python. Anything that can't be used is left out
// and explained, and the rest is still drawn.

export type Shape = 'io' | 'process' | 'call'

/** Where a step was typed. `part` counts on from 1 when its line makes more than one box. */
interface Place { line: number; part?: number }

export type Step =
  | Place & { kind: 'box'; shape: Shape; text: string }
  /** a decision that leaves the loop around it when its answer is `leaveOn` */
  | Place & { kind: 'exit'; text: string; leaveOn: 'yes' | 'no' }
  | Place & { kind: 'if'; text: string; yes: Step[]; no: Step[] }
  /** `last` is the box a for loop adds after its steps, until the program is read */
  | Place & { kind: 'loop'; body: Step[]; last?: Step }
  /** leaves the loop around it */
  | Place & { kind: 'break' }
  /** ends the whole program, in an oval of its own */
  | Place & { kind: 'stop'; text: string }

/** A step's part of its keys: b3 is the first box from line 3, b3.1 the next. */
export const idOf = (step: Place) => `${step.line}${step.part ? `.${step.part}` : ''}`

/** The steps that are drawn as boxes, in reading order. */
export const boxed = (steps: Step[]): Step[] => steps.flatMap((s) =>
  s.kind === 'loop' ? boxed(s.body) : s.kind === 'break' ? [] : s.kind === 'if' ? [s, ...boxed(s.yes), ...boxed(s.no)] : [s])

export interface Program {
  steps: Step[]
  /** the program can reach its end */
  ends: boolean
  /** lines that couldn't be used, in words */
  problems: string[]
  /** things worth knowing that aren't mistakes */
  notes: string[]
}

export const MAX_STEPS = 30
export const MAX_STEP_TEXT = 80

/** How far a line is indented, with tabs stopping every 4 columns. */
export function indentOf(line: string) {
  let n = 0
  for (const ch of line) {
    if (ch === '\t') n += 4 - (n % 4)
    else if (ch === ' ' || ch === '\u00a0') n++
    else break
  }
  return n
}

/** One level of indenting: the list its steps go in, and where deeper ones would. */
interface Level {
  /** null until the first line after a { */
  indent: number | null
  list: Step[]
  inside: Step[] | null
  /** the line of the { that opened it, which only a } closes */
  brace?: number
  /** opened by a step on the same line as its if, so the next line sets how far in it is */
  inline?: boolean
  /** how far in a then on its own line was, where its else may be too */
  then?: number
}

const question = (text: string) => (/\?$/.test(text) ? text : `${text}?`)

/** The text with quotes, and with `brackets` what's in brackets too, covered up, so a search only finds the rest. */
function covered(text: string, brackets = true) {
  const hide = (t: string) => '\0'.repeat(t.length)
  let out = text.replace(/"[^"]*"|“[^”]*”|(?<!\w)'[^']*'/g, hide)
  for (let was = ''; brackets && was !== out;) { was = out; out = out.replace(/[([][^()[\]]*[)\]]/g, hide) }
  return out
}
/** Without the brackets around all of it. */
const unwrapped = (text: string) => (/^\(.*\)$/.test(text) && /^\0+$/.test(covered(text)) ? text.slice(1, -1).trim() : text)
/** The condition, without brackets around it, a trailing colon or "then". */
const condition = (text: string) => unwrapped(text.replace(/[\s:]+$/, '').replace(/\s(then|do)$/i, '').trim())

const SIGN = '(?:=(?!=)|←|<-|:=)'
/** An assignment, which makes its first word a variable's name: output = 5. */
const ASSIGNS = new RegExp(`^[\\w.]+(?:\\[[^\\]]*\\])? ?${SIGN}`)
const HEADER = /^(?:if|else ?if|elif|while|for)\b/i
const STEP = new RegExp(`^(?:if|input|output|print|display|write|call|break|stop)\\b|${ASSIGNS.source}`, 'i')

/** One step or block word, and how far along its line it starts. */
interface Piece { text: string; at: number }

/** Splits a line that holds more than one: braces, and steps after a then, else or colon. */
export function pieces(text: string, at = 0): Piece[] {
  const from = (i: number) => {
    const rest = text.slice(i)
    return pieces(rest.trim(), at + i + rest.length - rest.trimStart().length)
  }
  const open = covered(text, false)
  if (!ASSIGNS.test(text) && (/^[{}]|\{$/.test(open) || /^[^{]*\}$/.test(open) || (/^(?:if|else|elif|while|for|loop|repeat|do)\b/i.test(open) && open.includes('{')))) {
    const i = open.search(/[{}]/)
    const before = text.slice(0, i).trim()
    const after = text.slice(i + 1).trim()
    // Braces do the work of indenting, so what's around them counts as no further in.
    return [...(before ? pieces(before, at) : []), { text: text[i], at }, ...(after ? pieces(after, at) : [])]
  }
  if (ASSIGNS.test(text)) return [{ text, at }]
  const word = text.match(/^(then|else)\b(?! ?if\b) ?:? ?(?=[^\s:])/i)
  if (word && word[0].length < text.length) return [{ text: word[1], at }, ...branch(word[0].length)]
  if (HEADER.test(text)) {
    const plain = covered(text)
    const m = plain.match(/ then (?=\S)|:(?!=) ?(?=[a-z_])/i) ?? plain.match(/ do (?=\S)/i)
    const i = m ? m.index! + m[0].length : 0
    if (m && (!/do/i.test(m[0]) || STEP.test(text.slice(i)))) return [{ text: text.slice(0, m.index), at }, ...branch(i)]
  }
  return [{ text, at }]

  /** The step from here on, and the else after it. An else after a second if is that one's. */
  function branch(i: number): Piece[] {
    text = text.replace(/;? end ?if$/i, '')
    const m = covered(text.slice(i)).match(/;? else\b/i)
    if (!m || /\bif\b/i.test(covered(text.slice(i, i + m.index!)))) return from(i)
    const start = i + m.index!
    const rest = text.slice(start).replace(/^;? /, '')
    // The else goes with the if, so it's as far in as that.
    return [...pieces(text.slice(i, start).trim(), at + i), ...pieces(rest, at)]
  }
}

/** Leaves out a comment, and the ; that ends a line in some languages. A // between two values divides, and "the # of" isn't a comment. */
function withoutComment(text: string) {
  if (/^(#|\/\/)/.test(text)) return ''
  const plain = covered(text, false)
  const hash = plain.search(/\s#(?! of\b)/)
  const slashes = plain.search(/\s\/\/ ?[a-z]+ [a-z]+/i)
  const end = [hash >= 0 && /[=(:←]/.test(plain.slice(0, hash)) ? hash : -1, slashes].filter((i) => i > 0)
  return (end.length ? text.slice(0, Math.min(...end)) : text).replace(/[\s;]+$/, '')
}

/** What a for loop's boxes say: one before the loop, its test, and one at the start or end of each time around. */
interface Counting { before?: string; test: string; first?: string; last?: string; /** the step's sign can't be told */ unsure?: boolean }

function readFor(rest: string, sign: string): Counting | null {
  const parts = rest.split(/ ?; ?/)
  if (parts.length === 3 && parts.every(Boolean)) return { before: parts[0], test: parts[1], last: parts[2] }

  const count = (name: string, by: string, from: string, to: string, step: string, included: boolean): Counting => {
    const down = step.match(/^[-−] ?([\w.]+|\(.*\))$/)
    return {
      before: `${name} ${by} ${from}`, test: `${name} ${down ? '>' : '<'}${included ? '=' : ''} ${to}`,
      last: `${name} ${by} ${name} ${down ? '-' : '+'} ${down ? down[1] : step}`, unsure: !down && !/^[\d.]+$/.test(step),
    }
  }
  let m = rest.match(/^(?:each )?(?:int )?(\w+) ?(=|←|<-|:=| from | in ) ?(.+?) (to|down ?to) (.+?)(?: (?:step|by) (.+))?$/i)
  if (m && !(m[2] === ' in ' && / /.test(m[3]))) {
    const step = (m[6] ?? '1').replace(/^\+/, '')
    return count(m[1], /^ /.test(m[2]) ? sign : m[2], m[3], m[5], /^d/i.test(m[4]) ? `-${step.replace(/^[-−] ?/, '')}` : step, true)
  }
  m = rest.match(/^(?:each )?(\w+) in range ?(\(.*\))$/i)
  if (m && unwrapped(m[2]) !== m[2]) {
    const inner = unwrapped(m[2])
    const plain = covered(inner)
    const cuts = [-1, ...[...plain].flatMap((ch, i) => (ch === ',' ? [i] : [])), inner.length]
    const values = cuts.slice(1).map((end, i) => inner.slice(cuts[i] + 1, end).trim())
    if (values.length > 3 || !values.every(Boolean)) return null
    const [from, to, step = '1'] = values.length === 1 ? ['0', values[0]] : values
    return count(m[1], sign, from, to, step, false)
  }
  m = rest.match(/^(?:each )?(\w+(?:, ?\w+)*) in (.+)$/i)
  return m ? { test: `another item in ${m[2]}`, first: `${m[1]} ${sign} next item` } : null
}

/** The variable an input goes in, for x = int(input("Age?")) and the like. */
function inputTo(text: string): string | null {
  const m = text.match(new RegExp(`^(?:(?:int|float|double|string|str|var|let|const|set) )?([\\w.]+(?:\\[[^\\]]*\\])?) ?${SIGN} ?(.+)$`, 'i'))
  if (!m) return null
  let value = m[2]
  for (let wrap; (wrap = value.match(/^(?:int|integer|float|real|double|str|string|bool|eval|string_to_int|string_to_real) ?(\(.*\))$/i)) && unwrapped(wrap[1]) !== wrap[1];) value = unwrapped(wrap[1])
  const call = value.match(/^(?:input|userinput) ?(\(.*\))?$/i)
  return call && (!call[1] || call[1] === '()' || unwrapped(call[1]) !== call[1]) ? m[1] : null
}

/** What can't be drawn, and what to type instead. */
const CANT: [RegExp, string][] = [
  [/^(?:switch ?(?:\(.*\)|[\w.]+):?|(?:select )?case\b.*(?: of|:)|select case\b.*|case ["'\d]\S*|case of\b.*|match\b.*:)$/i, 'case and switch can’t be drawn. Use if, else if and else instead.'],
  [/^(?:procedure|function|subroutine|def|(?:private |public )?sub(?= \w+ ?\()|class(?= \w+.*:$))\b/i, 'a procedure or function can’t be drawn here. Type only the steps inside it, and use call and its name where another program runs it.'],
  [/^continue$/i, 'continue can’t be drawn. Put the rest of the loop’s steps inside an if instead.'],
]
const ENDS = /^(?:end ?(?:if|loop|while|for|repeat|do|case|switch|select|procedure|function|sub|subroutine)|next|wend|pass)$/

export function readProgram(text: string): Program {
  const problems: string[] = []
  const notes: string[] = []
  const root: Step[] = []
  /** where the steps under a line that can't be drawn go */
  const skipped: Step[] = []
  /** the loops' bodies, with the word that opened each, a for's variable, and whether an until or while can still end it */
  const loops = new Map<Step[], { word: string; name?: string; open: boolean }>()
  /** which ifs came from an else if, which have their else, and what an end has closed */
  const chained = new Set<Step>()
  const closed = new Set<Step>()
  const ended = new Set<Step>()
  /** how many boxes each line has made */
  const made = new Map<number, number>()
  let count = 0
  let tooMany = false

  const all = text.split(/\r\n?|\n/).flatMap((raw, i) => {
    const words = withoutComment(raw.trim().replace(/\s+/g, ' '))
    return words ? pieces(words).map((p) => ({ text: p.text, line: i + 1, indent: indentOf(raw) + p.at, inline: p.at > 0 })) : []
  })
  /** the assignment sign the rest of the program uses, for a for loop without its own */
  const sign = all.map((p) => p.text.match(/^[\w.]+(?:\[[^\]]*\])? ?(←|<-|:=)/)?.[1] ?? p.text.match(/^for \w+ ?(←|<-|:=)/i)?.[1]).find(Boolean) ?? '='
  const levels: Level[] = [{ indent: all[0]?.indent ?? 0, list: root, inside: null }]

  all.forEach(({ text: words, line, indent, inline }, i) => {
    if (tooMany) return
    const problem = (what: string) => problems.push(`Line ${line}: ${what}`)
    const top = () => levels.at(-1)!
    if (words === '{') {
      const { inside, list } = top()
      if (!inside && list !== skipped) problem('this { needs an if or a loop above it.')
      levels.push({ indent: null, list: inside ?? list, inside: null, brace: line })
      return
    }
    if (words === '}') {
      const at = levels.findLastIndex((l) => l.brace)
      if (at < 0) return void problem('this } has no { to match.')
      levels.length = at
      top().inside = null
      return
    }

    const variable = ASSIGNS.test(words)
    const bare = words.replace(/[\s:]+$/, '').toLowerCase()
    const isThen = bare === 'then'
    const isElse = !variable && /^(?:else|elif)/.test(bare)
    // Lined up with a then on its own line, an else belongs to the same if.
    const holder = isElse ? levels.findLastIndex((l) => l.then === indent) : -1
    if (holder >= 0 && !levels.slice(holder + 1).some((l) => l.brace)) levels.length = holder + 1
    else {
      if (top().inline && !inline && indent > levels.at(-2)!.indent!) Object.assign(top(), { indent, inline: false })
      while (levels.length > 1 && !top().brace && indent < top().indent!) levels.pop()
      top().indent ??= indent
      const ofIf = (isThen || isElse) && top().list.at(-1)?.kind === 'if'
      if (indent > top().indent! && !ofIf && (top().inside || !top().brace)) {
        const { inside, list } = top()
        if (!inside && list !== skipped) problems.push(`Line ${line} is indented, but the line above it can’t hold steps. Only if, else and loops can.`)
        levels.push({ indent, list: inside ?? list, inside: null, inline })
      }
    }
    const level = top()
    if (level.list === skipped) return
    const above = level.list.at(-1)
    const inLoop = levels.some((l) => loops.has(l.list))
    const next = all[i + 1]
    const holds = !!next && (next.text === '{' || next.indent > indent)

    /** Whether there's room for more boxes. */
    const room = (n = 1) => {
      if (count + n <= MAX_STEPS) { count += n; return true }
      problems.push(`Only the first ${count} boxes are drawn. The rest start at line ${line}.`)
      tooMany = true
      return false
    }
    const place = (): Place => {
      const part = made.get(line) ?? 0
      made.set(line, part + 1)
      return part ? { line, part } : { line }
    }
    const fit = (t: string) => {
      if (t.length <= MAX_STEP_TEXT) return t
      problems.push(`Line ${line} is too long, so only its first ${MAX_STEP_TEXT} characters are used.`)
      return t.slice(0, MAX_STEP_TEXT)
    }
    const add = (step: Step, inside: Step[] | null = null) => {
      if (step.kind === 'loop' || step.kind === 'break' || room()) level.list.push(step)
      level.inside = inside
      level.then = undefined
    }
    const box = (shape: Shape, t: string) => add({ kind: 'box', ...place(), shape, text: fit(t) })
    const exit = (t: string, leaveOn: 'yes' | 'no'): Step => ({ kind: 'exit', ...place(), text: question(fit(t)), leaveOn })
    const addLoop = (word: string, body: Step[] = [], open = false, more: { name?: string; last?: Step } = {}) => {
      loops.set(body, { word, open, name: more.name })
      add({ kind: 'loop', line, body, last: more.last }, body)
    }
    const missing = (word: string) => problem(`put a condition after ${word}, like ${word} x > 0.`)
    /** The loop this line can put a test at the bottom of: the one just above, or the one it's in. */
    const openLoop = () => [above?.kind === 'loop' && !ended.has(above) ? above.body : level.list, level.list].find((b) => loops.get(b)?.open)
    const testLast = (body: Step[], t: string, leaveOn: 'yes' | 'no') => {
      if (room()) body.push(exit(t, leaveOn))
      loops.get(body)!.open = false
      level.inside = null
    }

    let m: RegExpMatchArray | null = null
    const starts = (re: RegExp) => !variable && (m = words.match(re)) !== null
    const rest = () => condition(m?.[1] ?? '')
    const cant = variable ? undefined : CANT.find(([re]) => re.test(words))
    const word = words.match(/^\w*/)![0].toLowerCase()
    const stop = words.match(/^return\b ?(.+)$/i)

    if (cant) {
      if (!problems.some((p) => p.endsWith(cant[1]))) problem(cant[1])
      level.inside = skipped
    } else if (isThen) {
      if (above?.kind === 'if' && level.inside) level.then = indent
      else problem('this then needs an if above it.')
    } else if (/^(?:start|begin)(?: program)?$/.test(bare)) {
      if (level.list === root && !root.length) notes.push(ADDED)
      level.inside ??= level.list
    } else if (ENDS.test(bare) || (/^next \w+$/.test(bare) && [...loops.values()].some((l) => l.name === bare.slice(5)))) {
      if (above && bare !== 'pass') ended.add(above)
      level.inside = null
    } else if (bare === 'end' && (above?.kind === 'if' || above?.kind === 'loop') && !ended.has(above)) {
      ended.add(above)
      level.inside = null
    } else if (/^(?:(?:stop|end|halt|exit|quit)(?: program)?|return|(?:sys\.)?(?:exit|quit) ?\(.*\))$/.test(bare) || (stop && !variable)) {
      if (/^exit$/.test(bare) && inLoop) notes.push(`Line ${line}: exit ends the whole program. To leave only the loop, type break.`)
      add({ kind: 'stop', ...place(), text: stop ? `Return ${fit(unwrapped(stop[1]))}` : 'End' })
    } else if (starts(/^(?:else ?if|elif)\b(.*)$/i)) {
      const open = above?.kind === 'if' ? lastBranch(above) : null
      if (!open) problem('this else if needs an if above it, indented the same.')
      if (!rest()) { missing('else if'); level.inside = open?.no ?? null }
      else {
        const step: Step = { kind: 'if', ...place(), text: question(fit(rest())), yes: [], no: [] }
        if (!open) add(step, step.yes)
        else {
          if (room()) open.no.push(step)
          chained.add(step)
          level.inside = step.yes
        }
      }
    } else if (/^else$/.test(bare)) {
      const open = above?.kind === 'if' ? lastBranch(above) : null
      if (open) closed.add(open)
      else problem('this else needs an if above it, indented the same.')
      // Without an if, its steps are drawn as if the else weren't there.
      level.inside = open ? open.no : level.list
    } else if (starts(/^if\b(.*)$/i)) {
      if (rest()) {
        const step: Step = { kind: 'if', ...place(), text: question(fit(rest())), yes: [], no: [] }
        add(step, step.yes)
      } else { missing('if'); level.inside = level.list }
    } else if (starts(/^(?:exit|break|leave)(?: loop)? ?(?:if|when)\b(.*)$/i)) {
      if (!rest()) missing('exit if')
      else if (!inLoop) problem('exit if only works inside a loop. Indent it under one.')
      else add(exit(rest(), 'yes'))
      level.inside = null
    } else if (/^(?:(?:break|leave)(?: loop)?|exit (?:loop|for|while|do|repeat))$/.test(bare)) {
      if (!inLoop) problem(`${bare} only works inside a loop. Indent it under one.`)
      else add({ kind: 'break', line })
      level.inside = null
    } else if (starts(/^until\b(.*)$/i)) {
      const body = openLoop()
      if (!rest()) missing('until')
      else if (!body) problem('until needs a loop or repeat above it, indented the same.')
      else testLast(body, rest(), 'yes')
      level.inside = null
    } else if (starts(/^(?:(?:loop |repeat |do )?while|(?:loop|repeat|do) until)\b(.*)$/i)) {
      const leaveOn = /^\w+ until/i.test(words) ? 'yes' : 'no'
      const body = openLoop()
      // With no steps of its own, a while after a loop's steps is that loop's test.
      const isLast = !holds && body?.length && (body === level.list ? !next || next.text === '}' || next.indent < indent : /^(?:while|loop)/i.test(words))
      if (!rest()) { missing(leaveOn === 'yes' ? 'until' : 'while'); level.inside = level.list }
      else if (isLast) testLast(body, rest(), leaveOn)
      else if (leaveOn === 'no' && /^(?:true|1)$/i.test(rest())) addLoop(word)
      else addLoop(word, room() ? [exit(rest(), leaveOn)] : [])
    } else if (starts(/^for\b(.*)$/i)) {
      const loop = readFor(rest(), sign)
      if (!loop) {
        problem('write the for as for i = 1 to 5, for i in range(5) or for each x in list.')
        level.inside = level.list
      } else if (room(1 + [loop.before, loop.first, loop.last].filter(Boolean).length)) {
        const process = (t: string): Step => ({ kind: 'box', ...place(), shape: 'process', text: fit(t) })
        if (loop.before) level.list.push(process(loop.before))
        const body = [exit(loop.test, 'no'), ...(loop.first ? [process(loop.first)] : [])]
        addLoop('for', body, false, { name: rest().match(/^(?:each )?(?:int )?(\w+)/i)?.[1].toLowerCase(), last: loop.last ? process(loop.last) : undefined })
        if (loop.unsure) notes.push(`Line ${line} is drawn as counting up. To count down, put a minus sign in front of the step, like -1.`)
      }
    } else if (starts(/^(?:loop|repeat|do)(?: for)? (.+) times?:?$/i)) {
      if (room()) addLoop(word, [exit(`repeated ${m![1]} times`, 'yes')])
    } else if (starts(/^(?:loop|repeat)\b(.*)$/i) || starts(/^do()(?: forever)?:?$/i)) {
      // A do can end with a loop on its own.
      if (word === 'loop' && !rest() && !holds && above?.kind === 'loop' && loops.get(above.body)?.word === 'do' && !ended.has(above)) {
        ended.add(above)
        level.inside = null
        return
      }
      if (rest() && !/^forever$/i.test(rest())) problem(`write ${word} on its own line, or like ${word} 5 times or ${word} while x < 5.`)
      addLoop(word, [], true)
    } else if (starts(/^(input|userinput|read|output|print|println|display|write|console\.log|System\.out\.println|System\.out\.print)\b:?(.*)$/i)) {
      const what = unwrapped((m![2] ?? '').trim())
      box('io', `${/^(input|userinput|read)/i.test(words) ? 'INPUT' : 'OUTPUT'}${what ? ` ${what}` : ''}`)
    } else if (starts(/^call\b:?(.*)$/i) && m![1].trim()) box('call', m![1].trim())
    else {
      const name = inputTo(words)
      // An input worked into something longer keeps its own words.
      const reads = new RegExp(`${SIGN}.*\\b(?:input ?\\(|userinput\\b)`, 'i').test(covered(words, false))
      box(name || reads ? 'io' : 'process', name ? `INPUT ${name}` : words)
    }
  })
  for (const l of levels) if (l.brace && !tooMany) problems.push(`Line ${l.brace}: this { has no } to match.`)

  const drawn = trim(root)
  const last = drawn.steps.at(-1)
  if (last?.kind === 'stop' && last.text === 'End') {
    // At the very end it's the End that's there anyway.
    drawn.steps.pop()
    drawn.falls = true
    if (last.line === root.at(-1)!.line) notes.push(ADDED)
  }
  return { steps: drawn.steps, ends: drawn.falls, problems: [...new Set(problems)], notes: [...new Set(notes)] }

  /** The last if of an if / else if chain, when it has no else yet. */
  function lastBranch(step: Step & { kind: 'if' }): (Step & { kind: 'if' }) | null {
    if (closed.has(step) || ended.has(step)) return null
    const next = step.no[0]
    return next?.kind === 'if' && chained.has(next) ? lastBranch(next) : step
  }

  /** The steps that can be reached, with empty loops left out. `falls` is
   *  whether the step after them is reached, `leaves` whether they can leave
   *  the loop around them, and `stops` whether they can end the program. */
  function trim(list: Step[]): { steps: Step[]; falls: boolean; leaves: boolean; stops: boolean } {
    const steps: Step[] = []
    let [leaves, stops] = [false, false]
    for (const [i, step] of list.entries()) {
      let falls = true
      let forever = false
      if (step.kind === 'loop') {
        const { last, ...loop } = step
        const body = trim(step.body)
        if (last && body.falls) body.steps.push(last)
        if (!body.steps.length || body.steps[0].kind === 'break') { notes.push(`The loop on line ${step.line} has no steps in it yet, so it isn’t drawn.`); continue }
        if (step.body.length === 1 && step.body[0].kind === 'exit') notes.push(`The loop on line ${step.line} has no steps in it yet, only its test.`)
        steps.push({ ...loop, body: body.steps })
        falls = body.leaves
        stops ||= body.stops
        forever = !falls && body.falls && !body.stops
        if (forever) notes.push(`The loop on line ${step.line} has no exit if, so it runs forever. Nothing after it is reached or drawn.`)
      } else if (step.kind === 'if') {
        const [yes, no] = [trim(step.yes), trim(step.no)]
        if (!yes.steps.length && !no.steps.length) notes.push(`The if on line ${step.line} has no steps under it yet.`)
        const only = [yes, no].findIndex((b) => b.steps[0]?.kind === 'break')
        if (only < 0) steps.push({ ...step, yes: yes.steps, no: no.steps })
        else {
          // A branch with only a break is a way out, and the other branch just comes next.
          const { line, part, text } = step
          steps.push({ kind: 'exit', line, ...(part && { part }), text, leaveOn: only ? 'no' : 'yes' }, ...(only ? yes : no).steps)
        }
        falls = yes.falls || no.falls
        leaves ||= yes.leaves || no.leaves
        stops ||= yes.stops || no.stops
      } else {
        steps.push(step)
        leaves ||= step.kind === 'exit' || step.kind === 'break'
        stops ||= step.kind === 'stop'
        falls = step.kind === 'box' || step.kind === 'exit'
      }
      if (falls) continue
      const unreached = list.slice(i + 1).find((s) => s.kind !== 'stop')
      if (!forever && unreached) notes.push(`The program never gets to line ${unreached.line}, so that part isn’t drawn.`)
      return { steps, falls, leaves, stops }
    }
    return { steps, falls: true, leaves, stops }
  }
}

const ADDED = 'Start and End are added for you, so you don’t need to type them.'

/** How alike two lines are, from 0 to 1, by what's the same at their starts and ends. */
function alike(a: string, b: string): number {
  if (a === b) return 1
  const most = Math.min(a.length, b.length)
  let [top, low] = [0, 0]
  while (top < most && a[top] === b[top]) top++
  while (low < most - top && a.at(-1 - low) === b.at(-1 - low)) low++
  return (top + low) / Math.max(a.length, b.length)
}

/** The blanked texts after the steps are edited: each stays with its line while
 *  that's still much the same line, wherever it moves to. A different program
 *  starts with none. */
export function moveBlanks(blank: readonly string[], before: string, after: string): string[] {
  if (!blank.length || before === after) return [...blank]
  const [a, b] = [before, after].map((t) => t.split('\n').map((l) => l.trim()))
  // The pairs of lines, in order, that are the most alike in all.
  const best = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  const score = (i: number, j: number) => { const n = alike(a[i], b[j]); return n < 0.5 ? 0 : n }
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) {
    best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], best[i + 1][j + 1] + score(i, j))
  }
  const now = new Map<number, number>()
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    const same = score(i, j)
    if (same && best[i][j] === best[i + 1][j + 1] + same) now.set(++i, ++j)
    else if (best[i][j] === best[i + 1][j]) i++
    else j++
  }
  const kept = [...now.keys()].filter((line) => a[line - 1]).length
  if (kept * 2 < Math.min(...[a, b].map((lines) => lines.filter(Boolean).length)) || !kept) return []
  return blank.flatMap((key) => {
    const m = key.match(/^([byn])(\d+)(\.\d+)?$/)
    if (!m) return [key]
    const line = now.get(Number(m[2]))
    return line ? [`${m[1]}${line}${m[3] ?? ''}`] : []
  }).sort()
}
