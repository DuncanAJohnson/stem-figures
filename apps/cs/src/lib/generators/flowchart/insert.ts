// Typing help for the steps box: what the add-step buttons put in, and the
// indent a new line starts with. Tab is left alone, so it still moves on to
// the next control.

/** The add-step buttons, with the lines each puts in (one more level where
 *  they start with a tab) and the part left selected, ready to type over. */
export const STEP_KINDS = {
  input: { name: 'Input', lines: ['input x'], pick: 'x' },
  output: { name: 'Output', lines: ['output x'], pick: 'x' },
  process: { name: 'Process', lines: ['x = x + 1'], pick: 'x = x + 1' },
  if: { name: 'If', lines: ['if x > 0', '\tyes step', 'else', '\tno step'], pick: 'x > 0' },
  loop: { name: 'Loop', lines: ['loop', '\tstep', '\texit if x == 0'], pick: 'step' },
  exit: { name: 'Exit if', lines: ['exit if x == 0'], pick: 'x == 0' },
} as const
export type StepKind = keyof typeof STEP_KINDS

/** The new text, with what to select in it. */
export interface Edit { text: string; from: number; to: number }

const indentIn = (line: string) => line.match(/^\s*/)![0]
const OPENS = /^\s*(if|else|elif|loop|repeat|while)\b(?! ?=(?!=))/i

/** One level of indenting, as this text does it: two spaces until it shows otherwise. */
const unitOf = (text: string) => {
  const used = text.split('\n').filter((l) => l.trim()).map(indentIn).filter(Boolean)
  return used.some((i) => i.startsWith('\t')) ? '\t' : (used.sort((a, b) => a.length - b.length)[0] ?? '  ')
}

/** The indent for a line after these ones: the same, or one more inside an if or a loop. */
function nextIndent(above: string[], unit: string) {
  const last = above.findLast((l) => l.trim()) ?? ''
  return indentIn(last) + (OPENS.test(last) ? unit : '')
}

/** Puts a step in on a line of its own, after the line the cursor is on, or on it if it's empty. */
export function insertStep(text: string, cursor: number, kind: StepKind): Edit {
  const { lines, pick } = STEP_KINDS[kind]
  const unit = unitOf(text)
  const all = text.split('\n')
  const at = text.slice(0, cursor).split('\n').length - 1
  const empty = !all[at].trim()
  const indent = empty && all[at] ? all[at] : nextIndent(all.slice(0, at + 1), unit)
  const added = lines.map((l) => indent + l.replace('\t', unit))
  const before = all.slice(0, empty ? at : at + 1)
  const start = before.reduce((n, l) => n + l.length + 1, 0)
  const from = start + added.join('\n').indexOf(pick, indent.length + (kind === 'input' || kind === 'output' ? lines[0].length - 1 : 0))
  return { text: [...before, ...added, ...all.slice(at + 1)].join('\n'), from, to: from + pick.length }
}

/** Enter keeps the indent going, one level deeper after an if, an else or a loop. */
export function newLine(text: string, from: number, to: number): Edit {
  const above = text.slice(0, from)
  const indent = above.split('\n').at(-1)!.trim() ? nextIndent(above.split('\n'), unitOf(text)) : above.split('\n').at(-1)!
  const cursor = from + 1 + indent.length
  return { text: `${above}\n${indent}${text.slice(to)}`, from: cursor, to: cursor }
}
