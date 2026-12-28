// Flowcharts' About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Flowcharts',
  intro: [
    'Type the steps of an algorithm, one on each line, and get its flowchart. The first word of a line picks the shape, and indented lines go inside the if or loop above them. The layout is done for you.',
    'Click boxes or arrow labels to blank them for students to fill in. For a question where students draw the whole flowchart, print just START and END in an empty frame.',
  ],
  settings: [
    'Up to 30 boxes: input, output, process, decision, call and End',
    'If, else if and else, with for, while, repeat until and do while loops',
    'Loops with the test at the top, in the middle or at the bottom, and loops and ifs inside each other',
    'Yes and No, or True and False, on the arrows out of a decision',
    'Any box or arrow label blank, by clicking it',
    'The full flowchart, or START and END only',
  ],
  faqs: [
    {
      q: 'What pseudocode can I type?',
      a: 'Most of what exam boards use, such as AP CSP, OCR, AQA and Cambridge, and simple Python. Blocks can be indented or in braces, and words like ENDIF and NEXT i are fine. Case statements, procedures and functions can’t be drawn, and a message says what to type instead.',
    },
    {
      q: 'How is a for loop drawn?',
      a: 'As a box that sets the start, a decision that tests it, and a box that adds the step before going back to the test. For i = 1 to 5 tests i <= 5, and for i in range(5) tests i < 5. A loop through a list asks if there is another item.',
    },
    {
      q: 'How do I make a while loop or a repeat until loop?',
      a: 'Type while x < 5 with the steps indented under it, or repeat, the steps, and then until x == 5. For a test anywhere else, use loop and put exit if where the test belongs.',
    },
    {
      q: 'How do I end the program early?',
      a: 'Type stop inside an if or a loop. That branch gets its own End. Break leaves only the loop it is in.',
    },
    {
      q: 'What do the shapes mean?',
      a: 'An oval is the start or end. A parallelogram is input or output. A rectangle is a process, such as working out a total. A diamond is a decision with two ways out. A rectangle with double sides calls a subprogram, also called a subroutine or procedure.',
    },
    {
      q: 'Can I move a box or an arrow?',
      a: 'No. The layout follows from the steps, so changing a step never leaves an arrow behind. If a flowchart gets too wide, try shorter text or fewer levels of indenting.',
    },
    {
      q: 'Why does one line hop over another?',
      a: 'It happens when both sides of an if can leave the same loop. One of the two lines has to cross the other branch, and the small bump shows that the lines pass without joining.',
    },
    {
      q: 'Does it make the trace table too?',
      a: 'No. A trace table is an empty table with a column for each variable and one for the output, which is quick to add in your document.',
    },
  ],
  imageAlt: 'A flowchart that inputs n, then outputs n and subtracts 3 until n is below zero.',
  educationalLevel: ['Middle school', 'High school', 'College'],
}
