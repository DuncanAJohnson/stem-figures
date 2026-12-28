// This generator's example figures, gathered in $lib/examples/examples.ts.
// The first is the generator's social card.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'binary-tree'>[] = [
  {
    slug: 'binary-search-tree-7-nodes',
    title: 'Binary search tree with 7 nodes',
    alt: 'Binary search tree with root 45. Its children are 20 and 60, 20 has children 10 and 30, 30 has left child 25, and 60 has right child 75',
    caption:
      'The binary search tree made by adding 45, 20, 60, 10, 30, 75 and 25 in that order. In-order it reads 10, 20, 25, 30, 45, 60, 75. Pre-order it reads 45, 20, 10, 30, 25, 60, 75.',
    settings: { values: '45, 20, 60, 10, 30, 75, 25' },
  },
  {
    slug: 'binary-search-tree-of-words',
    title: 'Binary search tree of words in alphabetical order',
    alt: 'Binary tree of animal names in ovals. Lion is the root with children Frog and Seal. Frog has children Bear and Hare, and Seal has right child Wolf',
    caption:
      'Six animal names added in the order Lion, Frog, Seal, Bear, Hare, Wolf. A word earlier in the alphabet goes left and a later one goes right, so an in-order traversal lists them from Bear to Wolf.',
    settings: { values: 'Lion, Frog, Seal, Bear, Hare, Wolf' },
  },
  {
    slug: 'binary-tree-pointer-table-with-blanks',
    title: 'Binary tree and its pointer table to complete',
    alt: 'Tree with root 6, children 3 and 9, and 1 and 4 under 3. Beside it is a table with rows 0 to 4 and columns Data, Left and Right. The pointers in rows 0 and 1 are blank',
    caption:
      'Each table row holds a node and the row numbers of its left and right children, with −1 for no child. Four pointers are left out for students. The answers are 1 and 2 in row 0, and 3 and 4 in row 1.',
    settings: { values: '6, 3, 9, 1, 4', beside: 'table', flip: ['t0l', 't0r', 't1l', 't1r'] },
  },
  {
    slug: 'min-heap-and-array',
    title: 'Min-heap drawn as a tree and an array',
    alt: 'Tree with root 3, children 8 and 5, then 12 and 9 under 8 and 7 under 5. Below it is an array holding 3, 8, 5, 12, 9, 7 with index numbers 0 to 5',
    caption:
      'A min-heap with six values, where every parent is smaller than its children. In the array the children of the value at index i are at 2i + 1 and 2i + 2, so 8 at index 1 has its children at 3 and 4.',
    settings: { values: '3, 8, 5, 12, 9, 7', build: 'level', beside: 'array' },
  },
  {
    slug: 'binary-search-tree-search-path',
    title: 'Search path in a binary search tree',
    alt: 'Binary search tree with 45, 20, 30 and 25 shaded and joined by thick lines. The nodes 60, 10 and 75 are not shaded',
    caption:
      'The path of a search for 25. It is less than 45, so the search goes left to 20. It is more than 20, so it goes right to 30, then left to 25. Four values are compared.',
    settings: { shade: ['n0', 'n1', 'n4', 'n6'] },
  },
  {
    slug: 'blank-binary-tree-template',
    title: 'Blank binary tree with 7 nodes to fill in',
    alt: 'Full binary tree of seven empty circles in three levels',
    caption:
      'An empty tree with three full levels. Students can write in seven values as a search tree or a heap. The middle value of the seven goes at the root of a search tree this shape.',
    settings: { values: '1, 2, 3, 4, 5, 6, 7', build: 'level', nodes: 'blank' },
  },
  {
    slug: 'expression-tree',
    title: 'Expression tree for (2 * 3) + (9 − 4)',
    alt: 'Expression tree with + at the root. Its left child * has children 2 and 3, and its right child − has children 9 and 4',
    caption:
      'The tree for (2 * 3) + (9 − 4). Post-order gives the expression in reverse Polish notation, 2 3 * 9 4 − +. Its value is 11.',
    settings: { values: '+, *, -, 2, 3, 9, 4', build: 'level' },
  },
  {
    slug: 'is-this-a-binary-search-tree',
    title: 'Tree that is not a binary search tree',
    alt: 'Tree with root 50, children 30 and 70, then 20 and 60 under 30 and a right child 80 under 70',
    caption:
      'Every node here is in order with its own children, but 60 is on the left side of 50. That breaks the rule for a binary search tree. Searching for 60 would go right from the root and miss it.',
    settings: { values: '50, 30, 70, 20, 60, _, 80', build: 'level' },
  },
]
