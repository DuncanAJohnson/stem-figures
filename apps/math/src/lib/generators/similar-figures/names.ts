// What each part of a pair of similar figures is called: in its popup on the
// figure, to a screen reader, in the settings and in an answer key. A part is
// called by its points' names (side DE, ∠ABC) when the teacher has given them.
// Without them it's called by what it is (the hypotenuse, the second object's
// shadow), and failing that by its place on its figure: side 2 of the copy,
// angle 1 of the first triangle. The letters the parts are kept under (P, QR)
// are never shown: a teacher who cleared the names never saw them.

import type { AnglePart, LayoutId, LengthPart, Parts, PointPart, ShapeId } from './parts.js'

export type Part = LengthPart | AnglePart
const isAngle = (p: Part): p is AnglePart => 'at' in p
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)

export type Namer = ReturnType<typeof namerOf>

/** `name` gives a point's name as the teacher has it, '' for none. */
export function namerOf(layout: LayoutId, shape: ShapeId, parts: Parts, name: (point: string) => string) {
  const named = (p: string) => name(p).trim()
  const ground = layout === 'shadow' || layout === 'mirror'
  // "its shadow" says whose: on the ground, the copy's parts are the second object's.
  const whose = (about: string, copy?: boolean) => (ground ? about.replace(/\bits /, `the ${copy ? 'second' : 'first'} object’s `) : about)
  const figure = (copy?: boolean) =>
    layout === 'altitude' ? '' : copy ? 'the copy' : layout === 'side' && shape !== 'triangle' ? 'the first figure' : 'the first triangle'
  /**
   * Side 2, angle 1, corner 3: counted along the first figure's parts that have
   * no other way to be told apart. A copy's part takes the number of the part
   * it matches, so side 2 of the copy matches side 2 of the first triangle.
   */
  function place<T extends { id: string; about?: string; copy?: boolean; match?: string }>(list: T[], p: T, word: string, of = true) {
    const match = p.copy && list.find((q) => q.id === p.match && !q.about)
    const which = match || p
    const n = list.filter((q) => !q.about && !!q.copy === !!which.copy).indexOf(which) + 1
    const fig = of ? figure(p.copy) : ''
    return `${word} ${n}${fig ? ` of ${fig}` : ''}`
  }

  // An angle can go by its corner alone when no other angle shares the corner (the bowtie's crossing has two).
  const byCorner = (p: AnglePart) => (named(p.at) && parts.angles.filter((a) => a.at === p.at).length === 1 ? `∠${named(p.at)}` : null)

  /** The part as named by its points, or null when they aren't named. */
  function byPoints(p: Part): string | null {
    if (!isAngle(p)) return named(p.from) && named(p.to) ? `${named(p.from)}${named(p.to)}` : null
    if (layout === 'side') return named(p.at) ? `∠${named(p.at)}` : null
    if ([p.from, p.at, p.to].every(named)) return `∠${named(p.from)}${named(p.at)}${named(p.to)}`
    return null
  }

  /** A short name, for a row in the settings under its figure's heading: "AB", "∠A", "the hypotenuse", "side 1". */
  function short(p: Part): string {
    const by = byPoints(p)
    if (by) return by
    if (p.about) return whose(p.about, p.copy)
    const corner = isAngle(p) ? byCorner(p) : null
    if (corner) return corner
    return place(isAngle(p) ? parts.angles : parts.lengths, p, isAngle(p) ? 'angle' : 'side', false)
  }

  /** The full name, as a popup's heading: "Side DE", "∠ABC, at the mirror", "Side 2 of the copy". */
  function full(p: Part): string {
    const by = byPoints(p) ?? (isAngle(p) && !p.about ? byCorner(p) : null)
    const about = p.about ? whose(p.about, p.copy) : ''
    if (by) return `${isAngle(p) || ground ? by : `Side ${by}`}${about ? `, ${about}` : ''}`
    if (about) return cap(about)
    return cap(place(isAngle(p) ? parts.angles : parts.lengths, p, isAngle(p) ? 'angle' : 'side'))
  }

  /** A point's name in its popup: "Point D", "Point M, the mirror", "Corner 2 of the copy". */
  function point(p: PointPart): string {
    const about = p.about ? whose(p.about, p.copy) : ''
    if (named(p.id)) return `Point ${named(p.id)}${about ? `, ${about}` : ''}`
    return about ? cap(about) : cap(place(parts.points, p, 'corner'))
  }

  /**
   * The other figure's part a popup says its part matches, inside a sentence:
   * "side AB on the first triangle", "∠E on the copy", "side 2 of the copy",
   * "the first object".
   */
  function matching(p: Part | PointPart): string {
    const pointLike = !('from' in p)
    const name = pointLike ? point(p) : full(p)
    // Named by its place, it already says which figure; on the ground or in the altitude layout the words say it.
    const placed = pointLike ? !named(p.id) && !p.about : !byPoints(p) && !p.about && !(isAngle(p) && byCorner(p))
    const lower = /^[A-Z][a-z]/.test(name) ? name[0].toLowerCase() + name.slice(1) : name
    return placed || ground || layout === 'altitude' ? lower : `${lower} on ${figure(p.copy)}`
  }

  return { short, full, point, matching, named: (p: Part) => byPoints(p) !== null }
}
