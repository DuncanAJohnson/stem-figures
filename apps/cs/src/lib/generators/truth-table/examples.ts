// This generator's example figures, gathered in $lib/examples/examples.ts.
// The first is the generator's social card.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'truth-table'>[] = [
  {
    slug: 'truth-table-with-steps-in-color-and-arrows',
    title: 'Truth table for p ∧ ¬q with each step in color',
    alt: 'Truth table with columns p, q, ¬q and p ∧ ¬q. The ¬q column is green and the p ∧ ¬q column is blue, with arrows above the table running from q to ¬q and from p and ¬q to p ∧ ¬q',
    caption:
      'A truth table for p ∧ ¬q using T and F, with the rows in the order logic books use, from T T down to F F. The ¬q column is worked out first. Arrows above the table show which columns each step uses. The answer is true only when p is true and q is false.',
    settings: { expr: 'p ∧ ¬q', middle: 'color', values: 'tf' },
  },
  {
    slug: 'xor-gate-truth-table-blank-output',
    title: 'XOR truth table with the output column blank',
    alt: 'Truth table with inputs A and B counting 00, 01, 10, 11 and an empty column headed A XOR B',
    caption:
      'A truth table for one XOR gate. The four rows of inputs are filled in and the A XOR B column is left for students to complete. The answers are 0, 1, 1, 0 from top to bottom.',
    settings: { expr: 'A XOR B', middle: 'none', blank: 'answers' },
  },
  {
    slug: 'truth-table-with-working-space-column',
    title: 'Three-input truth table with a working space',
    alt: 'Truth table with inputs A, B and C in eight rows, a wide empty column headed Working space, and an empty output column headed Z',
    caption:
      'An exam-style truth table with three inputs, a wide working space and an empty output column Z. It goes with Z = (A NAND B) XOR C, which you print in the question. The answers for Z are 1, 0, 1, 0, 1, 0, 0, 1 from top to bottom.',
    settings: { expr: 'Z = (A NAND B) XOR C', middle: 'space', blank: 'answers' },
  },
  {
    slug: 'de-morgan-law-truth-table-each-step',
    title: 'De Morgan’s law truth table with a column for each step',
    alt: 'Truth table with columns A, B, A·B, A with a bar, B with a bar, A·B with a bar over both letters, and A bar + B bar. The first row and the A·B column are filled in and the other steps are blank',
    caption:
      'A table for checking De Morgan’s law, with a column for each step of both sides. The first row and the A·B column are done as a start. When students fill in the rest, the last two columns match in every row, so the two expressions are equal.',
    settings: {
      expr: "(A·B)'\nA' + B'", middle: 'steps',
      flip: ['a0r1', 'a0r2', 'a0r3', 'a1r1', 'a1r2', 'a1r3', 's1r1', 's1r2', 's1r3', 's2r1', 's2r2', 's2r3'],
    },
  },
  {
    slug: 'half-adder-truth-table-sum-and-carry',
    title: 'Half adder truth table with sum and carry',
    alt: 'Truth table with inputs A and B and outputs C and S, under the headings Inputs and Outputs. C is 0, 0, 0, 1 and S is 0, 1, 1, 0',
    caption:
      'The truth table for a half adder, which adds two bits. The carry C is A AND B, and the sum S is A XOR B. Students can be asked which circuit the table describes, or which gate gives each output.',
    settings: { expr: 'C = A AND B\nS = A XOR B', middle: 'none' },
  },
  {
    slug: 'karnaugh-map-four-variables-one-group-looped',
    title: 'Four-variable Karnaugh map with one group looped',
    alt: 'Karnaugh map with AB across the top and CD down the side, both in the order 00, 01, 11, 10. A loop surrounds the four 1s in the middle',
    caption:
      'A Karnaugh map for (B AND D) OR (A AND NOT C AND NOT D). The four 1s in the middle are looped, which gives the term B AND D. The other term comes from the two 1s at the right of the top row, left for students to loop.',
    settings: { expr: '(B AND D) OR (A AND NOT C AND NOT D)', view: 'map', loops: ['c1r1w2h2'] },
  },
  {
    slug: 'karnaugh-map-corner-group-wraps-around',
    title: 'Karnaugh map with a group that wraps around the corners',
    alt: 'Karnaugh map with AB across the top and CD down the side. The four corner 1s are joined by a loop drawn as open quarters, one in each corner, and two 1s in the AB = 11 column have a loop of their own',
    caption:
      'A four-variable Karnaugh map with a group of four in the corners. The edges of a map count as touching, so the four corner squares are one group, drawn here with open ends. It gives the term with NOT B and NOT D. The group of two gives A·B·C.',
    settings: { expr: "B'·D' + A·B·C", view: 'map', loops: ['c2r2w1h2', 'c3r3w2h2'] },
  },
  {
    slug: 'blank-karnaugh-map-three-variables',
    title: 'Blank three-variable Karnaugh map to fill in',
    alt: 'Karnaugh map with AB across the top in the order 00, 01, 11, 10 and C down the side as 0 and 1. All eight squares are empty',
    caption:
      'An empty Karnaugh map with three inputs, labeled in the order 00, 01, 11, 10 so that neighboring squares differ by one input. Students fill in the eight squares from an expression or a truth table. This one is set up for X = AB + BC + AC.',
    settings: { expr: 'X = AB + BC + AC', view: 'map', blank: 'answers' },
  },
  {
    slug: 'conditional-and-contrapositive-truth-table',
    title: 'Conditional and contrapositive truth table (p → q)',
    alt: 'Truth table using T and F with columns p, q, ¬q, ¬p, p → q and ¬q → ¬p. The last two columns are both T, F, T, T',
    caption:
      'A truth table for the conditional p → q and its contrapositive ¬q → ¬p, with a column for each step. Both are false only when p is true and q is false. The last two columns match in every row, so the two statements are logically equivalent.',
    settings: { expr: 'p → q\n¬q → ¬p', middle: 'steps', values: 'tf' },
  },
]
