// Truth Tables' About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Truth Tables',
  intro: [
    'Type a logic expression and get its truth table, worked out and ruled, ready to paste into a test. You can write it in words (A AND NOT B), in symbols (p ∧ ¬q) or in algebra (A·B + C\'), and the headings use whichever you typed.',
    'Leave the answers blank for students, or click single cells to blank them. The same expression can also be drawn as a Karnaugh map, with groups looped by dragging.',
  ],
  settings: [
    'Up to three expressions, one on each line, with up to four inputs in all',
    'A column for each step, a column for each step in color with arrows, one blank working space, or no middle columns',
    'Values as 0 and 1, or as T and F',
    'Blanks for the answers, everything but the inputs, or everything, and any cell you click',
    'A table, or a Karnaugh map for an expression with two to four inputs',
  ],
  faqs: [
    {
      q: 'How do I type the symbols?',
      a: 'You don’t need a special keyboard. Type p ^ ~q -> r and the headings show p ∧ ¬q → r. Use v for ∨ and <-> for ↔. For Boolean algebra, type A.B or AB for A·B, and put \' after a letter or bracket to draw a bar over it. In algebra an input with a longer name needs a capital and small letters, like Rain.',
    },
    {
      q: 'Does ^ mean AND or XOR?',
      a: 'It means AND beside logic symbols or letters such as p and q, and XOR in code with & or |. Where it could be either, a note under the box says how it was read. Type AND or XOR to be sure.',
    },
    {
      q: 'Can I put two outputs in one table?',
      a: 'Yes. Put each on its own line with a name, such as C = A AND B and then S = A XOR B. The table gets Inputs and Outputs headings and a column for each. A line can also use the name of a line above it.',
    },
    {
      q: 'Why does the order of the rows change with T and F?',
      a: 'Computer science exams count up in binary, from 0 0 to 1 1. Logic and math books usually start with every statement true and end with every statement false. The table follows the custom for the values you pick.',
    },
    {
      q: 'How do I fill in one row as a worked example?',
      a: 'Set Leave blank to Answers, then click the cells you want shown. Clicking a blank cell fills it in, and clicking a filled cell blanks it. Do the clicking last, since choosing a new Leave blank option starts over. If you change the expression, cells that no longer mean the same thing go back to normal.',
    },
    {
      q: 'Does it find the groups on a Karnaugh map?',
      a: 'No, you choose them. Press on a square and drag to loop a group. Drag past an edge to make a group that wraps around to the other side. Click a loop’s line to remove it. Loops are cleared if you change the expression to one with a different map.',
    },
  ],
  imageAlt: 'A truth table for p ∧ ¬q with columns p, q, ¬q and p ∧ ¬q, and arrows showing which columns each step uses.',
  educationalLevel: ['High school', 'College'],
}
