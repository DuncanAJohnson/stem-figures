// Computer Science Figures' generators. See ./index.ts.

import type { CatalogEntry } from './index'

export const CS: CatalogEntry[] = [
  {
    id: 'truth-table',
    site: 'cs',
    name: 'Truth Tables',
    path: '/truth-table',
    blurb: 'A truth table or Karnaugh map from any logic expression, with the columns you want left blank.',
    description:
      'Make printable truth tables and Karnaugh maps for computer science tests and worksheets. Type an expression in words, symbols or Boolean algebra, add a column for each step or one for working, use 0 and 1 or T and F, and leave any cell blank.',
    keywords: ['truth table', 'karnaugh map', 'k-map', 'boolean algebra', 'boolean logic', 'logic expression', 'and or not', 'xor', 'nand', 'nor', 'half adder', 'propositional logic', 'tautology', 'conditional statement', 'de morgan', 'truth table worksheet', 'gcse computer science', 'a level computer science'],
  },
  {
    id: 'logic-gates',
    site: 'cs',
    name: 'Logic Gate Circuits',
    path: '/logic-gates',
    blurb: 'A logic circuit drawn from the expression you type, or an empty box for students to draw in.',
    description:
      'Make printable logic gate circuit diagrams for computer science tests and worksheets. Type an expression and get the circuit with standard curved or rectangular gates, label or hide any gate, follow 0s and 1s along the wires, or print an empty box to draw in.',
    keywords: ['logic gates', 'logic circuit', 'logic diagram', 'circuit diagram', 'and gate', 'or gate', 'not gate', 'nand gate', 'nor gate', 'xor gate', 'half adder', 'full adder', 'boolean expression', 'digital logic', 'inverter', 'iec symbols', 'ansi symbols', 'logic gates worksheet', 'gcse computer science'],
  },
  {
    id: 'binary-hex',
    site: 'cs',
    name: 'Binary and Hex',
    path: '/binary-hex',
    blurb: 'Binary place values, shifts, addition with carries, and binary, decimal and hex conversion tables.',
    description:
      'Make printable binary and hexadecimal figures for computer science tests and worksheets. Show a number in boxes under its place values, add binary numbers with the carries, build a conversion table, use two’s complement, and leave any digit blank.',
    keywords: ['binary', 'hexadecimal', 'hex', 'denary', 'decimal', 'base 2', 'base 16', 'binary place value', 'binary addition', 'overflow', 'binary shift', 'two’s complement', 'twos complement', 'negative binary', 'floating point', 'mantissa exponent', 'conversion table', 'number systems', 'bits and bytes', 'binary worksheet'],
  },
  {
    id: 'arrays',
    site: 'cs',
    name: 'Arrays, Stacks and Queues',
    path: '/arrays',
    blurb: 'Numbered boxes with named pointers, for arrays, stacks, queues, 2D arrays and every pass of a sort.',
    description:
      'Make printable array, stack and queue diagrams for computer science tests and worksheets. Type the values, number the boxes from any index, add pointers like Top, Front and mid, and show each pass of a bubble, insertion, selection or merge sort.',
    keywords: ['array', 'array diagram', 'list', 'stack', 'queue', 'circular queue', 'push pop', 'enqueue dequeue', '2d array', 'index', 'pointer', 'binary search', 'linear search', 'bubble sort', 'insertion sort', 'selection sort', 'merge sort', 'sorting algorithms', 'data structures', 'ap computer science'],
  },
  {
    id: 'flowchart',
    site: 'cs',
    name: 'Flowcharts',
    path: '/flowchart',
    blurb: 'Type the steps, one per line, and get a flowchart with loops and decisions, laid out for you.',
    description:
      'Make printable algorithm flowcharts for computer science tests and worksheets. Type short steps, with if, else and loop, and the shapes, arrows and layout are drawn for you. Blank any box, or print just START and END for students to fill in.',
    keywords: ['flowchart', 'flow chart', 'flow diagram', 'algorithm', 'algorithm flowchart', 'decision', 'loop', 'iteration', 'selection', 'if else', 'while loop', 'repeat until', 'pseudocode', 'trace table', 'process', 'input output', 'computational thinking', 'flowchart worksheet', 'ap csp'],
  },
  {
    id: 'linked-list',
    site: 'cs',
    name: 'Linked Lists',
    path: '/linked-list',
    blurb: 'A linked list as boxes and arrows or a pointer table, with a free list, an insertion or a deletion.',
    description:
      'Make printable linked list diagrams for computer science tests and worksheets. Type the items and get nodes with pointers, one way or both ways, or the same list as a table of indexes and pointers, with a free list, and show a node being inserted or deleted.',
    keywords: ['linked list', 'singly linked list', 'doubly linked list', 'node', 'pointer', 'head', 'start pointer', 'null', 'free list', 'insert a node', 'delete a node', 'data structures', 'array of records', 'pointer table', 'linked list worksheet', 'a level computer science', 'ap computer science'],
  },
  {
    id: 'binary-tree',
    site: 'cs',
    name: 'Binary Trees',
    path: '/binary-tree',
    blurb: 'A binary search tree, heap or expression tree from a list of values, with its pointer table or array.',
    description:
      'Make printable binary tree diagrams for computer science tests and worksheets. Type values and they’re added to a search tree in order, or placed level by level for heaps and expression trees. Shade a path, blank any node, or add the pointer table or array.',
    keywords: ['binary tree', 'binary search tree', 'bst', 'heap', 'min heap', 'max heap', 'expression tree', 'tree traversal', 'inorder', 'preorder', 'postorder', 'in-order', 'root', 'leaf', 'node', 'pointer table', 'data structures', 'binary tree worksheet', 'ap computer science'],
  },
]
