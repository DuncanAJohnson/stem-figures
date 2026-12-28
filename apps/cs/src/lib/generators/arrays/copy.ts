// Arrays, Stacks and Queues' About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Arrays, Stacks and Queues',
  intro: [
    'Type values with commas between them and get a row of numbered boxes, ready to paste into a test. Add pointers such as low, mid and high, Top, or Front and Rear, and they point at the index you give.',
    'The same boxes make a stack, a queue, a 2D array or a list after each pass of a sort. Bubble, insertion, selection and merge sort can write their own rows, and you can blank any box for students to fill in.',
  ],
  settings: [
    'Up to 16 rows of up to 16 boxes, with labels, empty boxes and gaps between separate arrays',
    'A row, a column with the first index at the bottom, or a grid with row and column numbers',
    'Index numbers from 0, from 1, from another start, or none',
    'Up to 4 named pointers',
    'Every row of a bubble, insertion, selection or merge sort, written from your first line',
    'Any box shaded or blanked with a click',
  ],
  faqs: [
    {
      q: 'Can I paste values from a spreadsheet or from code?',
      a: 'Yes. Each spreadsheet cell becomes a box, and an empty cell between two others is an empty box. An array from code works too, like [4, 9, 15] or int[] nums = {4, 9, 15}, with the variable’s name as the row’s label. [[1, 2], [3, 4]] makes two rows, with no label.',
    },
    {
      q: 'How do I draw a stack?',
      a: 'Type the values from the bottom up, with nothing between commas for the free spaces, like Ana, Raj, Mei, , , and choose Column. Then type Top 2 under Pointers. Top −1 points just below the stack, for an empty one.',
    },
    {
      q: 'How do I draw a circular queue?',
      a: 'Draw it as a row, the way most exam papers do. Type the values where they sit in the array, like H, , , C, D, E, F, G, and give Front and Rear their indexes. Rear can be behind Front when the queue has wrapped around.',
    },
    {
      q: 'Which rows does a sort show?',
      a: 'Bubble sort has a row for each pass and stops when the list is in order. Some courses also count a last pass that makes no swaps; type that row in if yours does. Insertion and selection sort have a row after each step, and selection sort swaps the smallest value left into place. Merge sort shows the list split down to single values, then merged back.',
    },
    {
      q: 'How do I leave a pass blank for students?',
      a: 'Click a box and choose Blank, which hides its value but keeps it in your text. To empty a whole row, delete its values and leave the commas, like Pass 2: , , , ,',
    },
    {
      q: 'Can I number a stack by memory address?',
      a: 'Yes. Under Index numbers choose Another start and type the first address, such as 400. Pointers then use those numbers too, like Top 402.',
    },
  ],
  imageAlt: 'An array of eight numbers with index numbers 0 to 7 above it and arrows below for low at 4, mid at 5 and high at 7.',
  educationalLevel: ['High school', 'College'],
}
