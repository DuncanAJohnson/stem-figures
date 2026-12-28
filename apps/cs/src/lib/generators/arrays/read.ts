// Reads what a teacher types: the rows of values, and the pointers.

export const MAX_BOXES = 16
/** enough for every step of sorting a full row */
export const MAX_ROWS = 16
export const MAX_VALUE = 30
export const MAX_POINTERS = 4

export interface Row {
  label: string
  /** the separate arrays on the line, each a list of values, '' for an empty box */
  arrays: string[][]
}

const OPEN = /["“”]/

/** The line cut at its commas, bars and first colon, leaving quoted text whole. */
function pieces(line: string) {
  const out: { text: string; end: string; at: number }[] = []
  let text = ''
  let unclosed = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (OPEN.test(ch) && !text.trim()) {
      // Quoted: up to the closing mark, with "" for a quote mark inside.
      let inside = ''
      let j = i + 1
      for (; j < line.length; j++) {
        if (!OPEN.test(line[j])) inside += line[j]
        else if (OPEN.test(line[j + 1] ?? '')) inside += line[j++]
        else break
      }
      if (j < line.length) {
        text = inside
        i = j
        // Spaces after the closing mark don't count.
        while (line[i + 1] === ' ') i++
        continue
      }
      unclosed = true
    }
    if (ch === ',' || ch === '|' || ch === ':') {
      out.push({ text: text.trim(), end: ch, at: i })
      text = ''
    } else text += ch
  }
  out.push({ text: text.trim(), end: '', at: line.length })
  return { list: out, unclosed }
}

/** One line: "Pass 1: 3, 7 | 2" is a label and two arrays. A colon ends a
 *  label only near the start and with a space after it, so 10:30 is a value. */
function readLine(line: string): Row & { unclosed: boolean } {
  const { list, unclosed } = pieces(line)
  const colons = list.filter((p) => p.end === ':').length
  const labelled =
    list[0].end === ':' && (/^(\s|$)/.test(line.slice(list[0].at + 1)) || (colons === 1 && /[a-z]/i.test(list[0].text)))
  const arrays: string[][] = [[]]
  let held = ''
  for (const p of labelled ? list.slice(1) : list) {
    if (p.end === ':') {
      held += `${p.text}:${line[p.at + 1] === ' ' ? ' ' : ''}`
      continue
    }
    arrays[arrays.length - 1].push(held + p.text)
    held = ''
    if (p.end === '|') arrays.push([])
  }
  return { label: labelled ? list[0].text : '', arrays, unclosed }
}

export function readRows(text: string): { rows: Row[]; problems: string[] } {
  const problems: string[] = []
  const lines = text.split('\n').flatMap((line, i) => (line.trim() ? [{ line, n: i + 1 }] : []))
  if (!lines.length) {
    return { rows: [{ label: '', arrays: [['', '', '', '']] }], problems: ['Type some values with commas between them, like 4, 9, 15.'] }
  }
  if (lines.length > MAX_ROWS) problems.push(`Only the first ${MAX_ROWS} lines are drawn.`)
  const rows = lines.slice(0, MAX_ROWS).map(({ line, n }) => {
    const { label, arrays, unclosed } = readLine(line)
    if (unclosed) problems.push(`Line ${n}: A quotation mark isn’t closed.`)
    if (arrays.flat().length > MAX_BOXES) problems.push(`Line ${n}: Only the first ${MAX_BOXES} boxes are drawn.`)
    if (arrays.flat().some((v) => v.length > MAX_VALUE)) problems.push(`Line ${n}: A value is cut off after ${MAX_VALUE} characters.`)
    let room = MAX_BOXES
    const kept: string[][] = []
    for (const a of arrays) {
      if (room <= 0) break
      kept.push(a.slice(0, room).map((v) => v.slice(0, MAX_VALUE)))
      room -= a.length
    }
    return { label, arrays: kept }
  })
  return { rows, problems }
}

/** A value as it has to be typed to be read back the same. */
const typed = (v: string) => (/[,|:]/.test(v) || OPEN.test(v[0] ?? '') ? `"${v.replace(/["“”]/g, '$&$&')}"` : v)

export const writeRow = (r: Row) => (r.label ? `${r.label}: ` : '') + r.arrays.map((a) => a.map(typed).join(', ')).join(' | ')

export interface Pointer {
  name: string
  index: number
}

/** "Top 2, Front 3", also with = or : before the number. */
export function readPointers(text: string): { pointers: Pointer[]; problems: string[] } {
  const pointers: Pointer[] = []
  const problems: string[] = []
  for (const part of text.split(/[,;\n]/).map((p) => p.trim()).filter(Boolean)) {
    const m = /^(.*?[^\s=:])(?:\s*[=:]\s*|\s+)([-−–]?\d{1,6})$/.exec(part)
    if (m) pointers.push({ name: m[1], index: Number(m[2].replace(/[−–]/, '-')) })
    else if (/^[-−–]?\d+$/.test(part)) problems.push(`Put a name before ${part}, like Top ${part}.`)
    else problems.push(`Put a whole number after “${part}”, like Top 2.`)
  }
  if (pointers.length > MAX_POINTERS) problems.push(`Only the first ${MAX_POINTERS} pointers are drawn.`)
  return { pointers: pointers.slice(0, MAX_POINTERS), problems }
}
