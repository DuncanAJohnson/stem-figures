// This generator's example figures, gathered in $lib/examples/examples.ts.
// The first is the generator's social card.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'logic-gates'>[] = [
  {
    slug: 'logic-circuit-diagram-write-the-expression',
    title: 'Logic circuit diagram: write the expression',
    alt: 'A logic circuit in a box. Inputs A and B go to an OR gate followed by a NOT gate, inputs B and C go to an AND gate, and both results go to an XOR gate with output X',
    caption:
      'A logic circuit with three inputs and one output, drawn in a box. A OR B is inverted, B AND C is worked out separately, and the two results meet at an XOR gate. Students write the expression, X = NOT (A OR B) XOR (B AND C), or complete the truth table.',
    settings: { text: 'X = NOT (A OR B) XOR (B AND C)', show: 'boxed' },
  },
  {
    slug: 'draw-a-logic-circuit-empty-box-worksheet',
    title: 'Draw a logic circuit: empty box with inputs and output',
    alt: 'A large empty box with inputs A, B and C marked by dots on its left side and output P marked by a dot on its right side',
    caption: 'An empty box for students to draw a logic circuit in. The three inputs A, B and C are marked on the left and the output P on the right. The expression behind it is P = (A OR B) AND NOT C.',
    settings: { text: 'P = (A OR B) AND NOT C', show: 'empty' },
  },
  {
    slug: 'name-the-logic-gates-g1-g2',
    title: 'Name the logic gates labeled G1 and G2',
    alt: 'A logic circuit with inputs A and B into an OR gate labeled G1, whose output goes with input C into an AND gate labeled G2, with output D',
    caption: 'A two-gate circuit for D = (A OR B) AND C. The gates are labeled G₁ and G₂ so a question can ask for each one by name. G₁ is an OR gate and G₂ is an AND gate.',
    settings: { text: 'D = (A OR B) AND C', labels: 'numbers' },
  },
  {
    slug: 'half-adder-logic-circuit-sum-and-carry',
    title: 'Half adder logic circuit with sum and carry',
    alt: 'A half adder: inputs A and B each branch to an XOR gate with output Sum and an AND gate with output Carry',
    caption: 'A half adder, which adds two bits. Both inputs go to an XOR gate for the sum and to an AND gate for the carry. Dots mark where each input wire branches.',
    settings: { text: 'Sum = A XOR B\nCarry = A AND B' },
  },
  {
    slug: 'full-adder-logic-circuit',
    title: 'Full adder logic circuit',
    alt: 'A full adder with inputs A, B and C, two XOR gates, two AND gates and an OR gate, and outputs S1, Sum and Carry',
    caption: 'A full adder made of two half adders and an OR gate. S1 is A XOR B, Sum is S1 XOR C, and Carry is (A AND B) OR (S1 AND C). S1 is also shown as an output.',
    settings: { text: 'S1 = A XOR B\nSum = S1 XOR C\nCarry = (A AND B) OR (S1 AND C)' },
  },
  {
    slug: 'follow-the-values-through-a-logic-circuit',
    title: 'Follow the values through a logic circuit (worksheet)',
    alt: 'A logic circuit for X = (A AND B) OR NOT C with 1, 0 and 1 in boxes on inputs A, B and C, and empty boxes on the wires leaving the AND, NOT and OR gates',
    caption: 'A circuit for X = (A AND B) OR NOT C with the inputs set to A = 1, B = 0 and C = 1. Students fill in the empty box on the wire after each gate. Both gates in the first column give 0, so X is 0.',
    settings: { values: '1010', blank: ['w1', 'w2', 'w3'] },
  },
  {
    slug: 'iec-rectangular-logic-gate-symbols-missing-gate',
    title: 'Rectangular (IEC) logic gate symbols with a missing gate',
    alt: 'A circuit with rectangular symbols: inputs A and B into a box marked & with a small circle on its output, then that wire and input C into a dashed box with a question mark, and output Q',
    caption: 'A circuit drawn with rectangular IEC symbols. The first gate is a NAND: & with a small circle for the inversion. The second is hidden behind a question mark, so students work out from a truth table that it is an OR gate, Q = (A NAND B) OR C.',
    settings: { text: 'Q = (A NAND B) OR C', symbols: 'rect', blank: ['g2'] },
  },
  {
    slug: 'logic-gates-with-names-and-or-not-circuit',
    title: 'Logic circuit with the gate names labeled',
    alt: 'A logic circuit with inputs A and B into a gate labeled AND, input C into a gate labeled NOT, and both into a gate labeled OR, with output X',
    caption: 'The circuit for X = (A AND B) OR NOT C with each gate’s name on it, for class notes or for students meeting the symbols for the first time.',
    settings: { labels: 'names' },
  },
]
