// Lists of values as a teacher types them, and keeping what was clicked on a
// value (shaded, blanked, renamed) with that value while the list is edited.

export const NUMBER = /^[-−–+]?(\d+\.?\d*|\.\d+)$/

/** "4 9 15" as three numbers. Anything with a word in it stays whole, like New York. */
export function numbersApart(text: string): string[] {
  const parts = text.trim().split(/\s+/)
  return parts.length > 1 && parts.every((p) => NUMBER.test(p)) ? parts : [text.trim()]
}

/** Where each item of a list is after an edit, or undefined if it's gone. An
 *  item goes only to the same value, or to what it became when nothing but
 *  that item changed. */
export function follow(before: readonly string[], after: readonly string[]): (number | undefined)[] {
  const to: (number | undefined)[] = before.map(() => undefined)
  const most = Math.min(before.length, after.length)
  let top = 0
  while (top < most && before[top] === after[top]) to[top] = top++
  let low = 0
  while (low < most - top && before[before.length - 1 - low] === after[after.length - 1 - low]) {
    low++
    to[before.length - low] = after.length - low
  }
  const end = after.length - low
  const count = before.length - low - top
  if (count === 1 && end - top === 1) {
    to[top] = top
    return to
  }
  // Pasted over, say. With fewer than half of the values still there it's a
  // new list, and one that's in both is only a coincidence.
  const found: [number, number][] = []
  const last = new Map<string, number>()
  for (let i = top; i < top + count; i++) {
    const at = after.indexOf(before[i], (last.get(before[i]) ?? top - 1) + 1)
    if (at < 0 || at >= end) continue
    last.set(before[i], at)
    found.push([i, at])
  }
  if (found.length * 2 >= count) for (const [i, at] of found) to[i] = at
  return to
}

/** Whether no mark was dropped: every list is as long, and everything else is the same. */
const allThere = (before: object, after: object) => {
  const now = Object.values(after)
  return Object.values(before).every((v, i) => (typeof v === 'object' ? Object.keys(v).length === Object.keys(now[i]).length : v === now[i]))
}

/** The stretch of `text` that isn't in `other`. Which 1 was typed into "11"
 *  can't be told, so it covers every place the change could be. */
function changed(text: string, other: string): [number, number] {
  const most = Math.min(text.length, other.length)
  let top = 0
  while (top < most && text[top] === other[top]) top++
  let low = 0
  while (low < most && text[text.length - 1 - low] === other[other.length - 1 - low]) low++
  return [Math.min(top, most - low), text.length - Math.min(low, most - top)]
}

/** Gives the marks to keep each time a text box changes, worked out by `move`.
 *  Backspacing over "36, " in "36, 44" passes through "3644", where neither
 *  value is there to follow. So while the typing goes on in one place, the
 *  marks are worked out from the text and marks it started with, or from
 *  one letter ago when only that keeps them all. */
export function marksKeeper<M extends object>(move: (marks: M, before: string, after: string) => M) {
  let start: { text: string; marks: M } | undefined
  let given: { text: string; marks: string } | undefined
  return (marks: M, text: string, next: string): M => {
    const same = given?.text === text && given.marks === JSON.stringify(marks)
    if (!start || !same || !carriesOn(start.text, text, next)) start = { text, marks }
    let kept = move(start.marks, start.text, next)
    if (!allThere(start.marks, kept)) {
      const step = move(marks, text, next)
      if (allThere(start.marks, step)) {
        kept = step
        start = { text: next, marks: kept }
      }
    }
    given = { text: next, marks: JSON.stringify(kept) }
    return kept
  }
}

/** Whether the edit from `text` to `next` touches what changed since `start`. */
function carriesOn(start: string, text: string, next: string) {
  const [from, to] = changed(text, start)
  const [cut, end] = changed(text, next)
  return cut <= to && end >= from
}
