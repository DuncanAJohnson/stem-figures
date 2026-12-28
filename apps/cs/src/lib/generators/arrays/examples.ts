// This generator's example figures, gathered in $lib/examples/examples.ts.
// The first is the generator's social card.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'arrays'>[] = [
  {
    slug: 'binary-search-array-low-mid-high',
    title: 'Binary search array with low, mid and high',
    alt: 'Array 4, 9, 15, 21, 28, 36, 44, 51 with index numbers 0 to 7 above it. Arrows below point at index 4 for low, 5 for mid and 7 for high. The box holding 36 is shaded',
    caption:
      'The second step of a binary search. Low is 4 and high is 7, so mid is (4 + 7) ÷ 2, rounded down to 5. The value at mid is 36, shaded here. If the target is larger, low moves to 6. If it is smaller, high moves to 4.',
    settings: { pointers: 'low 4, mid 5, high 7' },
  },
  {
    slug: 'stack-with-top-pointer',
    title: 'Stack drawn as a column with a Top pointer',
    alt: 'Column of six boxes numbered [0] at the bottom to [5] at the top. The lowest three hold Ana, Raj and Mei, and an arrow labeled Top points at index 2',
    caption:
      'A stack held in an array of six, with Top pointing at the last item pushed. A pop returns Mei and moves Top down to 1. A push puts the new item at index 3 and moves Top up.',
    settings: { rows: 'Ana, Raj, Mei, , ,', layout: 'column', pointers: 'Top 2', shade: [] },
  },
  {
    slug: 'circular-queue-front-and-rear',
    title: 'Circular queue with Rear wrapped behind Front',
    alt: 'Row of eight boxes numbered 0 to 7 holding H, two empty boxes, then C, D, E, F and G. Rear points at index 0 and Front points at index 3',
    caption:
      'A circular queue in an array of eight. Front is at index 3 and Rear has wrapped around to index 0. Removing an item returns C and moves Front to 4. The next item added goes in at index 1.',
    settings: { rows: 'H, , , C, D, E, F, G', pointers: 'Front 3, Rear 0', shade: [] },
  },
  {
    slug: 'bubble-sort-passes-one-blank',
    title: 'Bubble sort, pass by pass, with one pass blank',
    alt: 'Three rows of five boxes. Start holds 7, 3, 9, 2, 5, Pass 1 holds 3, 7, 2, 5, 9 and Pass 2 is empty',
    caption:
      'A bubble sort with the second pass left for students. After Pass 1 the largest value, 9, is at the end. The answer for Pass 2 is 3, 2, 5, 7, 9.',
    settings: { rows: 'Start: 7, 3, 9, 2, 5\nPass 1: 3, 7, 2, 5, 9\nPass 2: , , , ,', index: 'none', pointers: '', shade: [] },
  },
  {
    slug: 'merge-sort-split-and-merge-diagram',
    title: 'Merge sort diagram with one merge row to fill in',
    alt: 'Five centered rows. 6, 2, 8, 1 splits into two pairs, then four single boxes, then two empty pairs, then 1, 2, 6, 8',
    caption:
      'A merge sort of four values. The list is split until each array holds one value, then merged in order. The fourth row is blank for students. Its answers are 2, 6 and 1, 8.',
    settings: {
      rows: '6, 2, 8, 1\n6, 2 | 8, 1\n6 | 2 | 8 | 1\n2, 6 | 1, 8\n1, 2, 6, 8', index: 'none', pointers: '', shade: [],
      blank: ['r3c0', 'r3c1', 'r3c2', 'r3c3'],
    },
  },
  {
    slug: '2d-array-one-row-shaded',
    title: '2D array with one row shaded',
    alt: 'Grid of three rows and four columns with row numbers 0 to 2 and column numbers 0 to 3. Row 1, holding 1, 8, 3 and 6, is shaded',
    caption:
      'A 2D array with three rows and four columns. Row 1 is shaded, for a question about a loop that adds up one row. Its total is 18. The value at row 1, column 2 is 3.',
    settings: { rows: '5, 0, 2, 7\n1, 8, 3, 6\n4, 9, 0, 2', layout: 'grid', shade: ['r1c0', 'r1c1', 'r1c2', 'r1c3'], pointers: '' },
  },
  {
    slug: 'empty-stack-top-at-minus-one',
    title: 'Empty stack with Top at −1',
    alt: 'Column of five empty boxes numbered [0] to [4] from the bottom. An arrow labeled Top points just below the lowest box, at index −1',
    caption:
      'An empty stack in an array of five. Top is −1, one below the first box, so a pop now would be an underflow. The first push moves Top to 0 and puts the item there.',
    settings: { rows: ', , , ,', layout: 'column', pointers: 'Top -1', shade: [] },
  },
  {
    slug: 'stack-memory-addresses-from-400',
    title: 'Stack in memory with addresses from 400',
    alt: 'Column of six boxes numbered 400 at the bottom to 405 at the top. The lowest four hold 17, 42, 8 and 23, and TopOfStack points at 403',
    caption:
      'A stack in memory, with addresses that start at 400. TopOfStack holds 403, the address of the last value added. After two values are removed it holds 401.',
    settings: { rows: '17, 42, 8, 23, ,', layout: 'column', index: 'other', pointers: 'TopOfStack 403', shade: [] },
  },
  {
    slug: 'insertion-sort-each-step',
    title: 'Insertion sort after each step',
    alt: 'Five labeled rows of five words. Start holds Pear, Fig, Plum, Kiwi, Date and Pass 4 holds them in alphabetical order. One box is shaded in each pass',
    caption:
      'An insertion sort of five words. In each pass the next word moves left to its place among the words already sorted, and its new position is shaded. In Pass 2, Plum is already in place.',
    settings: {
      rows: 'Start: Pear, Fig, Plum, Kiwi, Date\nPass 1: Fig, Pear, Plum, Kiwi, Date\nPass 2: Fig, Pear, Plum, Kiwi, Date\nPass 3: Fig, Kiwi, Pear, Plum, Date\nPass 4: Date, Fig, Kiwi, Pear, Plum',
      pointers: '', shade: ['r1c0', 'r2c2', 'r3c1', 'r4c0'],
    },
  },
]
