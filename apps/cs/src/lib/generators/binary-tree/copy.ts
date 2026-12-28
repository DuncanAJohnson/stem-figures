// Binary Trees' About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Binary Trees',
  intro: [
    'Type a list of values and get the tree they make, laid out and ready to paste into a test. Add them in order for a binary search tree, or level by level for a heap, an expression tree or any other shape.',
    'Put the pointer table or the array beside the tree, blank the parts students fill in, and shade the nodes on a search path. The settings list the traversal orders for your answer key.',
  ],
  settings: [
    'Up to 31 numbers or words, with nodes that widen to fit',
    'Values added in order as a search tree, or placed level by level with gaps',
    'Every node filled, or every node blank for students to fill in',
    'A pointer table with −1 for no child, or an array with index numbers from 0',
    'Any node shaded, blanked or renamed with a click, and any table cell or array box blanked',
    'In-order, pre-order, post-order and level-order lists to copy',
  ],
  faqs: [
    {
      q: 'How do I leave a gap in a tree?',
      a: 'Choose Level by level and type _ where there’s no node. The two places under a gap still count, so give each of them a _ too if more values follow. For example, 50, 30, 70, _, 40 gives 30 a right child and no left child.',
    },
    {
      q: 'How do I draw an expression tree?',
      a: 'Choose Level by level and type the operators and numbers from the top down. For (2 * 3) + (9 − 4), type +, *, -, 2, 3, 9, 4. A dash prints as a minus sign.',
    },
    {
      q: 'What happens to a value that’s typed twice?',
      a: 'In a search tree, an equal value goes to the right. Some courses send it left or don’t allow it, so check yours before using repeated values.',
    },
    {
      q: 'What do the numbers in the pointer table mean?',
      a: 'Each row is a node, in the order you typed the values. Left and Right give the row number of each child, and −1 means there’s no child. The root is in row 0.',
    },
    {
      q: 'Can I draw a tree that isn’t a search tree?',
      a: 'Yes. Level by level puts each value where you say, even when it breaks the rule for a search tree or a heap. That works for questions asking students to find what’s wrong.',
    },
  ],
  imageAlt: 'A binary search tree with 45 at the root, 20 and 60 under it, then 10, 30 and 75, and 25 at the bottom.',
  educationalLevel: ['High school', 'College'],
}
