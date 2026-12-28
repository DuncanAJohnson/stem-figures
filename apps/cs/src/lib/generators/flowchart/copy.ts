// Flowcharts' About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Flowcharts',
  intro: [
    'Type the steps of an algorithm, one on each line, and get its flowchart. The first word of a line picks the shape, and indented lines go inside the if or loop above them. The layout is done for you.',
    'Click boxes or arrow labels to blank them for students to fill in. For a question where students draw the whole flowchart, print just START and END in an empty frame.',
  ],
  settings: [
    'Up to 30 steps: input, output, if, else if, else, loop, exit if, while, call and process boxes',
    'Loops with the test at the top, in the middle or at the bottom, and loops and ifs inside each other',
    'Yes and No, or True and False, on the arrows out of a decision',
    'Any box or arrow label blank, by clicking it',
    'The full flowchart, or START and END only',
  ],
  faqs: [
    {
      q: 'How do I make a while loop or a repeat until loop?',
      a: 'Use loop, and put exit if where the test belongs. At the bottom it repeats until something is true. At the top it tests before each time around. You can also type while x < 5, or end a loop with until x == 5, and the test is put in the right place.',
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
