// Marks made on a figure by clicking (a blank cell, a hidden gate, a loop)
// belong to what they were put on. As the typed expression changes, `move`
// carries each mark to where its content is now and drops the ones whose
// content is gone.
//
// Marks are always carried from where the typing started, not from the last
// letter, so passing through other expressions on the way to one that has
// the gate or cell again doesn't lose them. The text and its marks change
// together, so the toolbar's undo brings both back.
//
//   const type = followText(gen, moveMarks)      gen from generatorState
//   type('A AND B OR C')                         sets the text and its marks

interface Settings<S> {
  snapshot(): S
  apply(next: S): void
  same(a: S, b: S): boolean
}

/** `move` returns the settings with the new text and the marks that belong on it. */
export function followText<S>({ snapshot, apply, same }: Settings<S>, move: (from: S, text: string) => S) {
  let from = snapshot()
  let last = from
  return (text: string) => {
    // A click, an undo or a preset since the last letter: carry marks from there.
    const now = snapshot()
    if (!same(now, last)) from = now
    apply(move(from, text))
    last = snapshot()
    // An emptied box starts over.
    if (!text.trim()) from = last
  }
}
