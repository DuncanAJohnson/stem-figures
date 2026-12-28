// Logic Gate Circuits' About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Logic Gate Circuits',
  intro: [
    'Type a logic expression such as X = (A AND B) OR NOT C and get its circuit, with the gates placed and the wires routed for you.',
    'Use it for questions that ask students to write the expression for a circuit, name a gate, follow 0s and 1s through the wires, or draw the circuit themselves in an empty box.',
  ],
  settings: [
    'One to three expressions, one a line, with up to 4 inputs in all; a line can use the name of a line above it',
    'The circuit, the circuit in a box, or an empty box with only the inputs and outputs marked',
    'Curved gate symbols (ANSI) or rectangular ones (IEC)',
    'Gates labeled G₁, G₂ and so on, or with their names',
    'A 0 or 1 for each input, with every other wire worked out',
    'Any gate hidden behind a “?” and any wire value left blank, by clicking it in the figure',
    'The size of the labels',
  ],
  faqs: [
    {
      q: 'What can I type in an expression?',
      a: 'The words AND, OR, NOT, XOR, NAND, NOR and XNOR, or symbols: A·B + C′ or ab + c′ as in algebra, or p ∧ ¬q as in logic (type p ^ ~q). If something could be read two ways, a note under the box says how it was read. Use brackets to group. NOT is done first, then AND and NAND, then XOR and XNOR, then OR and NOR.',
    },
    {
      q: 'How do I draw a half adder or a full adder?',
      a: 'Give each output its own line. Sum = A XOR B and Carry = A AND B make a half adder. For a full adder, type S1 = A XOR B, then Sum = S1 XOR C, then Carry = (A AND B) OR (S1 AND C). S1 is named so the later lines can share its gate, and it shows as an output too.',
    },
    {
      q: 'Can I move the gates?',
      a: 'No. The circuit is laid out for you, with wires that cross as little as possible. A dot marks where one wire branches. Wires that cross without a dot are not connected.',
    },
    {
      q: 'What happens to hidden gates when I change the expression?',
      a: 'A “?” or a blank value stays with its own gate, wherever the new circuit puts it. If that gate is gone, so is the mark. The Undo button brings both back.',
    },
    {
      q: 'Why is my → drawn with two gates?',
      a: 'There is no standard gate for “implies”, so A → B is drawn as (NOT A) OR B, which has the same truth table. A ↔ B is drawn as one XNOR gate.',
    },
    {
      q: 'Which gate symbols should I use?',
      a: 'Most exams, including GCSE, A level and Cambridge papers, use the curved symbols. Choose the rectangular ones if your course teaches the IEC set, where & is AND, ≥1 is OR, =1 is XOR and a small circle means NOT.',
    },
  ],
  imageAlt: 'A logic circuit in a box with inputs A, B and C, an OR gate, a NOT gate, an AND gate and an XOR gate leading to the output X.',
  educationalLevel: ['High school', 'College'],
}
