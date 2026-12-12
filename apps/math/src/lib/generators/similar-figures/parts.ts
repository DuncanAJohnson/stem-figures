// The layouts the Similar Figures Generator draws, and the parts each one
// names: its points, the lengths and angles that can carry a label or a
// marking. A part's id is what its settings are kept under (`ABLabel`,
// `aAArcs`) and what a dragged label remembers.
//
// Side by side, the first figure's corners are A, B, C (and D) and the copy's
// P, Q, R (and S), each matching the one in the same place: A with P, B with
// Q. Its angles are named by their corner, as in the Triangle Generator. In
// the other layouts an angle's id starts with "a", since its point can have
// more than one angle (the bowtie's crossing has two).

import { sidesOf } from '$lib/shapes/layout.js'
import { KINDS, type KindId } from '$lib/shapes/quadrilateral/kinds.js'

export const LAYOUTS = ['side', 'nested', 'bowtie', 'altitude', 'shadow', 'mirror'] as const
export type LayoutId = (typeof LAYOUTS)[number]
export const LAYOUT_NAMES: Record<LayoutId, string> = {
  side: 'Side by side',
  nested: 'Nested triangles',
  bowtie: 'Bowtie (hourglass)',
  altitude: 'Altitude to the hypotenuse',
  shadow: 'Shadows',
  mirror: 'Mirror',
}
export const LAYOUT_ABOUT: Record<LayoutId, string> = {
  side: 'Two figures next to each other, the copy as many times the size as the scale factor.',
  nested: 'A line parallel to one side cuts off a smaller triangle that shares a corner with the big one.',
  bowtie: 'Two triangles meet at a point between parallel sides, the copy turned upside down.',
  altitude: 'A right triangle split by the altitude from its right angle into two smaller similar triangles.',
  shadow: 'Two upright objects on the ground and their shadows, with parallel rays from the sun.',
  mirror: 'Two upright objects on the ground and a mirror between them that reflects the top of one to the top of the other.',
}

export const SHAPES = ['triangle', ...KINDS.map((k) => k.id)] as const
export type ShapeId = 'triangle' | KindId

export const TRIANGLE_MEASURES = ['A', 'B', 'C', 'AB', 'BC', 'CA'] as const

/** Is the first figure a triangle given like the Triangle Generator's? */
export const triangleFirst = (layout: LayoutId, shape: ShapeId) => (layout === 'side' && shape === 'triangle') || layout === 'nested' || layout === 'bowtie'

export type PointPart = { id: string; about: string; copy?: boolean }
/**
 * A length between two points. `arrows` when it takes parallel arrows; `copy`
 * for the copy's, with `match` the first figure's part it matches.
 */
export type LengthPart = { id: string; from: string; to: string; about?: string; arrows?: boolean; copy?: boolean; match?: string }
/** An angle at a point, between the rays to two others. */
export type AnglePart = { id: string; at: string; from: string; to: string; about?: string; copy?: boolean; match?: string }
export type Parts = { points: PointPart[]; lengths: LengthPart[]; angles: AnglePart[] }

const FIRST = ['A', 'B', 'C', 'D']
const COPY = ['P', 'Q', 'R', 'S']

function sideBySide(shape: ShapeId): Parts {
  const n = shape === 'triangle' ? 3 : 4
  // The first figure's part a copy's part matches: P → A, QR → BC.
  const match = (id: string, copy: boolean) => (copy ? id.replace(/./g, (c) => String.fromCharCode(c.charCodeAt(0) - 15)) : undefined)
  const figure = (ids: string[], copy: boolean): Parts => ({
    points: ids.map((id) => ({ id, about: copy ? 'the copy’s corner' : 'a corner', copy })),
    lengths: sidesOf(ids).map(([id, from, to]) => ({ id, from, to, arrows: n === 4, copy, match: match(id, copy) })),
    angles: ids.map((id, i) => ({ id, at: id, from: ids[(i + n - 1) % n], to: ids[(i + 1) % n], copy, match: match(id, copy) })),
  })
  const [a, b] = [figure(FIRST.slice(0, n), false), figure(COPY.slice(0, n), true)]
  return { points: [...a.points, ...b.points], lengths: [...a.lengths, ...b.lengths], angles: [...a.angles, ...b.angles] }
}

const point = (id: string, about = '', copy = false) => ({ id, about, copy })

/** A layout's parts; `shared` is for shadows that end at the same point. */
export function partsOf(layout: LayoutId, shape: ShapeId = 'triangle', shared = false): Parts {
  if (layout === 'side') return sideBySide(shape)
  if (layout === 'nested' || layout === 'bowtie') {
    const nested = layout === 'nested'
    return {
      points: [point('A', nested ? 'the shared corner' : 'where they meet'), point('B'), point('C'), point('D', 'the copy’s, matching B', true), point('E', 'the copy’s, matching C', true)],
      lengths: [
        { id: 'AB', from: 'A', to: 'B' },
        { id: 'CA', from: 'C', to: 'A' },
        { id: 'BC', from: 'B', to: 'C', arrows: true },
        { id: 'AD', from: 'A', to: 'D', copy: true, match: 'AB' },
        { id: 'AE', from: 'A', to: 'E', copy: true, match: 'CA' },
        { id: 'DE', from: 'D', to: 'E', arrows: true, copy: true, match: 'BC' },
        ...(nested
          ? [
              { id: 'BD', from: 'B', to: 'D', about: 'the part between' },
              { id: 'CE', from: 'C', to: 'E', about: 'the part between' },
            ]
          : []),
      ],
      angles: [
        { id: 'aA', at: 'A', from: 'B', to: 'C' },
        { id: 'aB', at: 'B', from: 'A', to: 'C' },
        { id: 'aC', at: 'C', from: 'A', to: 'B' },
        ...(nested ? [] : [{ id: 'aP', at: 'A', from: 'D', to: 'E', copy: true, match: 'aA' }]),
        { id: 'aD', at: 'D', from: 'A', to: 'E', copy: true, match: 'aB' },
        { id: 'aE', at: 'E', from: 'A', to: 'D', copy: true, match: 'aC' },
      ],
    }
  }
  if (layout === 'altitude') {
    return {
      points: [point('A'), point('B'), point('C', 'the right angle'), point('D', 'where the altitude lands')],
      lengths: [
        { id: 'AD', from: 'A', to: 'D' },
        { id: 'BD', from: 'D', to: 'B' },
        { id: 'AB', from: 'A', to: 'B', about: 'the hypotenuse' },
        { id: 'CA', from: 'C', to: 'A' },
        { id: 'BC', from: 'B', to: 'C' },
        { id: 'CD', from: 'C', to: 'D', about: 'the altitude' },
      ],
      angles: [
        { id: 'aA', at: 'A', from: 'B', to: 'C' },
        { id: 'aB', at: 'B', from: 'A', to: 'C' },
        { id: 'aCA', at: 'C', from: 'A', to: 'D' },
        { id: 'aCB', at: 'C', from: 'D', to: 'B' },
      ],
    }
  }
  if (layout === 'shadow') {
    const points = [
      point('P', 'the first object’s foot'), point('Q', 'its top'), point('R', shared ? 'where the shadows end' : 'where its shadow ends'),
      point('S', 'the second object’s foot', true), point('T', 'its top', true), ...(shared ? [] : [point('U', 'where its shadow ends', true)]),
    ]
    if (shared) {
      return {
        points,
        lengths: [
          { id: 'PQ', from: 'P', to: 'Q', about: 'the first object' },
          { id: 'PR', from: 'P', to: 'R', about: 'its shadow' },
          { id: 'ST', from: 'S', to: 'T', about: 'the second object', copy: true, match: 'PQ' },
          { id: 'SR', from: 'S', to: 'R', about: 'its shadow', copy: true, match: 'PR' },
          { id: 'SP', from: 'S', to: 'P', about: 'between the objects' },
        ],
        angles: [{ id: 'aR', at: 'R', from: 'P', to: 'Q', about: 'the sun’s angle' }],
      }
    }
    return {
      points,
      lengths: [
        { id: 'PQ', from: 'P', to: 'Q', about: 'the first object' },
        { id: 'PR', from: 'P', to: 'R', about: 'its shadow' },
        { id: 'QR', from: 'Q', to: 'R', about: 'the sun’s ray', arrows: true },
        { id: 'ST', from: 'S', to: 'T', about: 'the second object', copy: true, match: 'PQ' },
        { id: 'SU', from: 'S', to: 'U', about: 'its shadow', copy: true, match: 'PR' },
        { id: 'TU', from: 'T', to: 'U', about: 'the sun’s ray', arrows: true, copy: true, match: 'QR' },
      ],
      angles: [
        { id: 'aR', at: 'R', from: 'P', to: 'Q', about: 'the sun’s angle' },
        { id: 'aU', at: 'U', from: 'S', to: 'T', about: 'the sun’s angle', copy: true, match: 'aR' },
      ],
    }
  }
  return {
    points: [point('P', 'the first object’s foot'), point('Q', 'its top'), point('M', 'the mirror'), point('S', 'the second object’s foot', true), point('T', 'its top', true)],
    lengths: [
      { id: 'PQ', from: 'P', to: 'Q', about: 'the first object' },
      { id: 'PM', from: 'P', to: 'M', about: 'its distance to the mirror' },
      { id: 'ST', from: 'S', to: 'T', about: 'the second object', copy: true, match: 'PQ' },
      { id: 'SM', from: 'M', to: 'S', about: 'its distance to the mirror', copy: true, match: 'PM' },
    ],
    angles: [
      { id: 'aMQ', at: 'M', from: 'P', to: 'Q', about: 'at the mirror' },
      { id: 'aQ', at: 'Q', from: 'P', to: 'M', about: 'the angle at its top' },
      { id: 'aMT', at: 'M', from: 'T', to: 'S', about: 'at the mirror', copy: true, match: 'aMQ' },
      { id: 'aT', at: 'T', from: 'M', to: 'S', about: 'the angle at its top', copy: true, match: 'aQ' },
    ],
  }
}

const unique = (list: string[]) => [...new Set(list)]
const every = (pick: (p: Parts) => string[]) =>
  unique(LAYOUTS.flatMap((l) => (l === 'side' ? (['triangle', 'square'] as ShapeId[]) : ['triangle' as ShapeId]).flatMap((sh) => [false, true].flatMap((shared) => pick(partsOf(l, sh, shared))))))

/** Every point, length and angle id any layout uses, for the settings' keys. */
export const ALL_POINTS = every((p) => p.points.map((x) => x.id))
export const ALL_LENGTHS = every((p) => p.lengths.map((x) => x.id))
export const ALL_ANGLES = every((p) => p.angles.map((x) => x.id))
