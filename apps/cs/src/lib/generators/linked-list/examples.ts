// This generator's example figures, gathered in $lib/examples/examples.ts.
// The first is the generator's social card.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'linked-list'>[] = [
  {
    slug: 'insert-node-into-linked-list',
    title: 'Inserting a node into a linked list',
    alt: 'Linked list from head: 12, 25, 31, null. The link from 12 to 25 is crossed out. A new node, 18, sits below, with arrows from 12 to 18 and from 18 to 25',
    caption:
      'Inserting 18 after 12. The new node’s pointer is set to 25 first, and then the pointer in 12 is changed to the new node. The old link is dashed and crossed out, and the new links are heavier and in color.',
    settings: { change: 'insert' },
  },
  {
    slug: 'singly-linked-list-with-head-pointer',
    title: 'Singly linked list with a head pointer',
    alt: 'Box labeled head with an arrow to a node holding 12, then arrows to 25 and 31. The pointer box of 31 holds the null sign Ø',
    caption:
      'A linked list of three nodes. Each node holds an item and a pointer to the next node. The head pointer leads to the first node, and the null sign in the last one marks the end of the list.',
    settings: { items: '12, 25, 31' },
  },
  {
    slug: 'linked-list-with-free-list',
    title: 'Linked list with a free list',
    alt: 'Two chains of nodes. Start points to Ada, Bo, Cy and Di. Free points to three empty nodes. Each chain ends with a null sign',
    caption:
      'A linked list of four names above a free list of three unused nodes. To add a name, the program takes the first node from the free list, so the free pointer moves to the second free node.',
    settings: { items: 'Ada, Bo, Cy, Di', start: 'Start', free: '3' },
  },
  {
    slug: 'linked-list-stored-as-array-pointers-blank',
    title: 'Linked list stored as an array, with pointers to fill in',
    alt: 'Empty Start box above a table with Index, Data and Pointer columns. Indexes 0 to 3 hold Neon, Iron, Zinc and Gold. The pointer for Iron is 0 and the rest are blank',
    caption:
      'The list Iron, Neon, Zinc, Gold stored in an array in a different order. One pointer is filled in: Iron is followed by index 0, which holds Neon. In the answer, Start is 1 and the pointers from index 0 down are 2, 0, 3 and −1.',
    settings: { items: 'Iron, Neon, Zinc, Gold', view: 'table', order: '1023', start: 'Start', blank: ['tp1', 'tp2', 'tp3', 'ts'] },
  },
  {
    slug: 'doubly-linked-list',
    title: 'Doubly linked list',
    alt: 'Three nodes holding 12, 25 and 31, each with a pointer box on both sides. Arrows run both ways between neighbors, and the outer pointer boxes hold null signs',
    caption:
      'A doubly linked list. Each node has a pointer to the previous node on the left and to the next node on the right. The first node has no previous node and the last has no next one, so those pointers are null.',
    settings: { links: 'both' },
  },
  {
    slug: 'delete-node-from-linked-list',
    title: 'Deleting a node from a linked list',
    alt: 'Linked list from head: Ant, Bee, Cat, Dog, null. Bee has a dashed outline. The link from Ant to Bee is crossed out and a new arrow runs from Ant under Bee to Cat',
    caption:
      'Deleting Bee from the list. Only one pointer changes: the pointer in Ant now leads to Cat. Bee still points to Cat, but nothing in the list leads to Bee.',
    settings: { items: 'Ant, Bee, Cat, Dog', change: 'delete', at: 2 },
  },
  {
    slug: 'insert-into-doubly-linked-list',
    title: 'Inserting a node into a doubly linked list',
    alt: 'Doubly linked list 12, 25, 31 with both links between 12 and 25 crossed out. A new node, 18, sits below with arrows to and from both 12 and 25',
    caption:
      'Inserting 18 between 12 and 25 when the links run both ways. Four pointers are set: both pointers in the new node, the next pointer in 12 and the previous pointer in 25.',
    settings: { links: 'both', change: 'insert' },
  },
  {
    slug: 'linked-list-table-with-start-and-free-pointers',
    title: 'Linked list table with start and free pointers',
    alt: 'Start holds 2 and Free holds 1, above a table of six rows. Kiwi, Apple, Mango and Fig are at indexes 0, 2, 3 and 5. Indexes 1 and 4 are empty',
    caption:
      'A list of four fruits in alphabetical order, stored in an array of six. Start holds 2, so the list begins with Apple, and the pointers lead to Fig, Kiwi and Mango. The unused rows, 1 and 4, are joined into the free list. A pointer of −1 ends each list.',
    settings: { items: 'Apple, Fig, Kiwi, Mango', view: 'table', order: '2a03b1', start: 'Start', free: '2' },
  },
]
