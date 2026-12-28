// Reads the typed steps: one per line, the first word picking the shape and
// the indenting saying what's inside what. Anything that can't be used is left
// out and explained, and the rest is still drawn.

export type Shape = 'io' | 'process' | 'call'

export type Step =
  | { kind: 'box'; line: number; shape: Shape; text: string }
  /** a decision that leaves the loop around it when its answer is `leaveOn` */
  | { kind: 'exit'; line: number; text: string; leaveOn: 'yes' | 'no' }
  | { kind: 'if'; line: number; text: string; yes: Step[]; no: Step[] }
  | { kind: 'loop'; line: number; body: Step[] }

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
interface Level { indent: number; list: Step[]; inside: Step[] | null }

const question = (text: string) => (/\?$/.test(text) ? text : `${text}?`)
/** The condition, without a trailing colon or "then". */
const condition = (text: string) => text.replace(/[\s:]+$/, '').replace(/\s(then|do)$/i, '').trim()
const quote = (text: string) => `“${text.length > 24 ? `${text.slice(0, 23)}…` : text}”`

export function readProgram(text: string): Program {
  const problems: string[] = []
  const notes: string[] = []
  const root: Step[] = []
  const levels: Level[] = []
  /** which lists are loops' bodies, which ifs came from an else if or have their else, and which exits were an if with a break */
  const loops = new Set<Step[]>()
  const chained = new Set<Step>()
  const closed = new Set<Step>()
  const breaks = new Set<Step>()
  let count = 0
  let tooMany = false

  text.split(/\r\n?|\n/).forEach((raw, i) => {
    const line = i + 1
    let words = raw.trim().replace(/\s+/g, ' ')
    if (!words) return
    if (words.length > MAX_STEP_TEXT) {
      words = words.slice(0, MAX_STEP_TEXT)
      problems.push(`Line ${line} is too long, so only its first ${MAX_STEP_TEXT} characters are used.`)
    }

    const indent = indentOf(raw)
    if (!levels.length) levels.push({ indent, list: root, inside: null })
    while (levels.length > 1 && indent < levels.at(-1)!.indent) levels.pop()
    if (indent > levels.at(-1)!.indent) {
      const { inside, list } = levels.at(-1)!
      if (!inside) problems.push(`Line ${line} is indented, but the line above it can’t hold steps. Only if, else and loop can.`)
      levels.push({ indent, list: inside ?? list, inside: null })
    }
    const level = levels.at(-1)!
    const above = level.list.at(-1)
    const inLoop = levels.some((l) => l.inside && l !== level && loops.has(l.inside))

    /** Whether there's room for another box. */
    const room = () => {
      if (count < MAX_STEPS) { count++; return true }
      if (!tooMany) problems.push(`Only the first ${MAX_STEPS} steps are drawn. The rest start at line ${line}.`)
      tooMany = true
      return false
    }
    const add = (step: Step, inside: Step[] | null = null) => {
      if (step.kind === 'loop' || room()) level.list.push(step)
      level.inside = inside
    }
    const missing = (word: string) => problems.push(`Line ${line}: put a condition after ${word}, like ${word} x > 0.`)

    // An = straight after the first word makes it a variable's name: output = 5.
    const variable = /^\w+ ?=(?!=)/.test(words)
    const bare = words.replace(/[\s:]+$/, '').toLowerCase()
    let m: RegExpMatchArray | null = null
    const starts = (re: RegExp) => !variable && (m = words.match(re)) !== null
    const rest = () => condition(m?.[1] ?? '')

    if (/^(end ?if|end ?loop|end ?while|next|start|stop|end|begin)$/.test(bare)) {
      if (/^(start|begin|stop|end)$/.test(bare)) notes.push('Start and End are added for you, so you don’t need to type them.')
      level.inside = null
    } else if (starts(/^(?:else ?if|elif)\b(.*)$/i)) {
      const open = above?.kind === 'if' ? lastBranch(above) : null
      if (!open) problems.push(`Line ${line}: this else if needs an if above it, indented the same.`)
      const step: Step = { kind: 'if', line, text: question(rest()), yes: [], no: [] }
      if (!rest()) { missing('else if'); level.inside = open?.no ?? null }
      else if (!open) add(step, step.yes)
      else {
        if (room()) open.no.push(step)
        chained.add(step)
        level.inside = step.yes
      }
    } else if (/^else$/.test(bare)) {
      const open = above?.kind === 'if' ? lastBranch(above) : null
      if (open) closed.add(open)
      else if (!above || !breaks.has(above)) problems.push(`Line ${line}: this else needs an if above it, indented the same.`)
      // Without an if, its steps are drawn as if the else weren't there.
      level.inside = open ? open.no : level.list
    } else if (starts(/^if\b(.*)$/i)) {
      if (rest()) {
        const step: Step = { kind: 'if', line, text: question(rest()), yes: [], no: [] }
        add(step, step.yes)
      } else { missing('if'); level.inside = level.list }
    } else if (starts(/^(?:exit|break|leave)(?: loop)? ?(?:if|when)\b(.*)$/i)) {
      if (!rest()) missing('exit if')
      else if (!inLoop) problems.push(`Line ${line}: exit if only works inside a loop. Indent it under one.`)
      else add({ kind: 'exit', line, text: question(rest()), leaveOn: 'yes' })
      level.inside = null
    } else if (/^(exit|break|leave)( loop)?$/.test(bare)) {
      if (!inLoop) problems.push(`Line ${line}: ${bare} only works inside a loop. Indent it under one.`)
      else {
        // "if x == 0" with only a "break" under it is an exit if.
        const holder = levels.length > 1 ? levels.at(-2)!.list : null
        const outer = holder?.at(-1)
        if (outer?.kind === 'if' && outer.yes === level.list && !outer.yes.length) {
          const exit: Step = { kind: 'exit', line: outer.line, text: outer.text, leaveOn: 'yes' }
          holder![holder!.length - 1] = exit
          breaks.add(exit)
          levels.at(-2)!.inside = null
        } else problems.push(`Line ${line}: write ${bare} as exit if and a condition, like exit if x == 0.`)
      }
      level.inside = null
    } else if (starts(/^until\b(.*)$/i)) {
      if (!rest()) missing('until')
      else if (above?.kind !== 'loop') problems.push(`Line ${line}: until needs a loop above it, indented the same.`)
      else if (room()) above.body.push({ kind: 'exit', line, text: question(rest()), leaveOn: 'yes' })
      level.inside = null
    } else if (starts(/^(?:loop |repeat )?while\b(.*)$/i)) {
      if (rest()) {
        const body: Step[] = room() ? [{ kind: 'exit', line, text: question(rest()), leaveOn: 'no' }] : []
        loops.add(body)
        add({ kind: 'loop', line, body }, body)
      } else { missing('while'); level.inside = level.list }
    } else if (starts(/^(?:loop|repeat)\b(.*)$/i)) {
      if (rest() && !/^forever$/i.test(rest())) problems.push(`Line ${line}: write loop on its own line, and put an exit if inside it to say when it stops.`)
      const body: Step[] = []
      loops.add(body)
      add({ kind: 'loop', line, body }, body)
    } else if (starts(/^(input|output|print|display)\b:?(.*)$/i)) {
      const what = (m![2] ?? '').trim().replace(/^\(([^()]*)\)$/, '$1').trim()
      add({ kind: 'box', line, shape: 'io', text: `${/^input/i.test(words) ? 'INPUT' : 'OUTPUT'}${what ? ` ${what}` : ''}` })
    } else if (starts(/^call\b:?(.*)$/i) && m![1].trim()) {
      add({ kind: 'box', line, shape: 'call', text: m![1].trim() })
    } else add({ kind: 'box', line, shape: 'process', text: words })
  })

  const drawn = trim(root)
  return { steps: drawn.steps, ends: drawn.falls, problems: [...new Set(problems)], notes: [...new Set(notes)] }

  /** The last if of an if / else if chain, when it has no else yet. */
  function lastBranch(step: Step & { kind: 'if' }): (Step & { kind: 'if' }) | null {
    if (closed.has(step)) return null
    const next = step.no[0]
    return next?.kind === 'if' && chained.has(next) ? lastBranch(next) : step
  }

  /** The steps that can be reached, with empty loops left out. `falls` is
   *  whether the step after them is reached, `leaves` whether they can leave
   *  the loop around them. */
  function trim(list: Step[]): { steps: Step[]; falls: boolean; leaves: boolean } {
    const steps: Step[] = []
    let leaves = false
    for (const step of list) {
      let falls = true
      if (step.kind === 'loop') {
        const body = trim(step.body)
        if (!body.steps.length) { notes.push(`The loop on line ${step.line} has no steps in it yet, so it isn’t drawn.`); continue }
        steps.push({ ...step, body: body.steps })
        falls = body.leaves
        if (!falls && body.falls) notes.push(`The loop on line ${step.line} has no exit if, so it runs forever. Nothing after it is reached or drawn.`)
      } else if (step.kind === 'if') {
        const [yes, no] = [trim(step.yes), trim(step.no)]
        if (!yes.steps.length && !no.steps.length) notes.push(`The if on line ${step.line} has no steps under it yet.`)
        steps.push({ ...step, yes: yes.steps, no: no.steps })
        falls = yes.falls || no.falls
        leaves ||= yes.leaves || no.leaves
      } else {
        steps.push(step)
        leaves ||= step.kind === 'exit'
      }
      if (!falls) return { steps, falls, leaves }
    }
    return { steps, falls: true, leaves }
  }
}

/** The blanked texts after the steps are edited: they stay with their lines
 *  when lines are put in or taken out above them. */
export function moveBlanks(blank: readonly string[], before: string, after: string): string[] {
  const [a, b] = [before.split('\n'), after.split('\n')]
  if (a.length === b.length) return [...blank]
  const most = Math.min(a.length, b.length)
  let top = 0
  while (top < most && a[top] === b[top]) top++
  let low = 0
  while (low < most - top && a[a.length - 1 - low] === b[b.length - 1 - low]) low++
  return blank.flatMap((key) => {
    const m = key.match(/^([byn])(\d+)$/)
    if (!m) return [key]
    const line = Number(m[2])
    if (line <= top) return [key]
    if (line > a.length - low) return [`${m[1]}${line + b.length - a.length}`]
    return []
  }).sort()
}
