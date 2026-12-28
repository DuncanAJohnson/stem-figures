// This generator's example figures, gathered in $lib/examples/examples.ts.
// The first is the generator's social card.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'flowchart'>[] = [
  {
    slug: 'loop-flowchart-for-a-trace-table',
    title: 'Loop flowchart for a trace table question',
    alt: 'Flowchart: Start, INPUT n, OUTPUT n, n = n - 3, then the decision n < 0? with No going back up to OUTPUT n and Yes going down to End',
    caption:
      'A flowchart with one loop, for tracing by hand. It outputs n, takes away 3, and goes around again until n is below zero. With an input of 7, it outputs 7, 4 and 1.',
    settings: {},
  },
  {
    slug: 'if-else-flowchart-ticket-price',
    title: 'If / else flowchart for a ticket price',
    alt: 'Flowchart: Start, INPUT age, then the decision age >= 13? with Yes leading to price = 9 and No to price = 5. Both join above OUTPUT price and End',
    caption:
      'A flowchart with one decision. A person aged 13 or over pays 9, and anyone younger pays 5. Students can be asked for the output when the age is 12, 13 and 14, which checks the boundary.',
    settings: { steps: 'input age\nif age >= 13\n  price = 9\nelse\n  price = 5\noutput price' },
  },
  {
    slug: 'fill-in-the-blanks-flowchart-running-total',
    title: 'Fill in the blanks flowchart for a running total',
    alt: 'Flowchart: Start, total = 0, an empty parallelogram, then an empty diamond. No goes to total = total + x and back up to the empty parallelogram. Yes goes down to OUTPUT total and End',
    caption:
      'A flowchart that adds up numbers until a 0 is typed, with two boxes left for students to complete. The parallelogram is INPUT x and the diamond is x == 0? The test is in the middle of the loop, so the 0 is never added.',
    settings: { steps: 'total = 0\nloop\n  input x\n  exit if x == 0\n  total = total + x\noutput total', blank: ['b3', 'b4'] },
  },
  {
    slug: 'blank-flowchart-start-and-end-only',
    title: 'Blank flowchart space with START and END',
    alt: 'A bordered empty space with START and a short arrow at the top and END at the bottom',
    caption:
      'An empty frame for students to draw their own flowchart between START and END. It suits questions like “Draw a flowchart that inputs ten numbers and outputs the largest.”',
    settings: { show: 'ends' },
  },
  {
    slug: 'while-loop-flowchart-count-to-five',
    title: 'While loop flowchart that counts to five',
    alt: 'Flowchart: Start, count = 1, then the decision count <= 5? True leads down to OUTPUT count and count = count + 1, then back up to the decision. False leads around to End',
    caption:
      'A while loop, with its test at the top. It outputs 1, 2, 3, 4 and 5, and stops when count reaches 6. If count started at 6, the loop would not run at all.',
    settings: { steps: 'count = 1\nwhile count <= 5\n  output count\n  count = count + 1', words: 'true' },
  },
  {
    slug: 'flowchart-with-several-decisions-grades',
    title: 'Flowchart with several decisions: letter grades',
    alt: 'Flowchart: Start, INPUT score, then the decisions score >= 90?, score >= 80? and score >= 70? one after another, leading to grade = A, B, C or F, then OUTPUT grade and End',
    caption:
      'An if with two else if branches and an else. Each No leads to the next test, so only one grade is ever set. A score of 85 fails the first test, passes the second and gives a B.',
    settings: {
      steps: 'input score\nif score >= 90\n  grade = "A"\nelse if score >= 80\n  grade = "B"\nelse if score >= 70\n  grade = "C"\nelse\n  grade = "F"\noutput grade',
    },
  },
  {
    slug: 'flowchart-find-the-largest-number',
    title: 'Flowchart to find the largest of ten numbers',
    alt: 'Flowchart: Start, largest = 0, count = 0, then a loop with INPUT num, the decision num > largest? whose Yes leads to largest = num, then count = count + 1 and the decision count == 10?, which goes back up on No. Yes leads to OUTPUT largest and End',
    caption:
      'A decision inside a loop. The loop reads ten numbers and keeps the largest so far. It starts from 0, so a good follow-up is to ask what goes wrong when every number is negative.',
    settings: {
      steps: 'largest = 0\ncount = 0\nloop\n  input num\n  if num > largest\n    largest = num\n  count = count + 1\n  exit if count == 10\noutput largest',
    },
  },
  {
    slug: 'nested-loop-flowchart-times-tables',
    title: 'Nested loop flowchart for times tables',
    alt: 'Flowchart: Start, row = 1, col = 1, OUTPUT row * col, col = col + 1, then the decision col > 3? whose No goes back to OUTPUT row * col. Yes leads to row = row + 1 and the decision row > 3?, whose No goes back to col = 1. Yes leads to End',
    caption:
      'One loop inside another. The inner loop runs three times for each time around the outer loop, so there are nine outputs: 1, 2, 3, 2, 4, 6, 3, 6 and 9.',
    settings: {
      steps: 'row = 1\nloop\n  col = 1\n  loop\n    output row * col\n    col = col + 1\n    exit if col > 3\n  row = row + 1\n  exit if row > 3',
    },
  },
  {
    slug: 'login-flowchart-three-attempts-blank-labels',
    title: 'Login flowchart with three attempts and blank arrow labels',
    alt: 'Flowchart: Start, tries = 0, then a loop with INPUT password, the decision password correct?, tries = tries + 1 and the decision tries == 3? Four arrows out of the decisions have no labels. Under the loop, a box with double sides reads open or lock account, then End',
    caption:
      'A loop with two ways out: the password is right, or three tries have been used. The Yes and No labels are blank for students to add. The box with double sides calls a subprogram that opens or locks the account.',
    settings: {
      steps: 'tries = 0\nloop\n  input password\n  exit if password correct\n  tries = tries + 1\n  exit if tries == 3\ncall open or lock account',
      blank: ['n4', 'n6', 'y4', 'y6'],
    },
  },
]
