import { expect, it } from 'vitest'
import { followText } from './followText'

interface S { text: string; marks: string[] }
/** Marks are letters, each staying while the text has it. */
const box = (start: S) => {
  let s = start
  const gen = { snapshot: () => structuredClone(s), apply: (n: S) => { s = structuredClone(n) }, same: (a: S, b: S) => JSON.stringify(a) === JSON.stringify(b) }
  const type = followText<S>(gen, (from, text) => ({ text, marks: from.marks.filter((m) => text.includes(m)) }))
  return { type, set: (n: Partial<S>) => { s = { ...s, ...n } }, get marks() { return s.marks.join('') } }
}

it('brings a mark back when its content comes back', () => {
  const b = box({ text: 'ab', marks: ['a', 'b'] })
  b.type('a')
  expect(b.marks).toBe('a')
  b.type('ab')
  expect(b.marks).toBe('ab')
})
it('starts again from a click, an undo or an emptied box', () => {
  const b = box({ text: 'ab', marks: ['a', 'b'] })
  b.type('a')
  b.set({ marks: [] })
  b.type('ab')
  expect(b.marks).toBe('')
  b.set({ marks: ['a'] })
  b.type('')
  b.type('ab')
  expect(b.marks).toBe('')
})
