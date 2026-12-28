// Linked Lists' About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Linked Lists',
  intro: [
    'Type the items in list order and get a linked list drawn with boxes and arrows, ready to paste into a test. You can also show it as the table of data and pointers that Cambridge and AQA papers use, with the rows stored in any order.',
    'Choose an insert or a delete to see the old link crossed out and the new ones drawn in. Click any item, pointer or table cell to leave it blank for students.',
  ],
  settings: [
    'Up to 8 items, or an empty list',
    'Boxes and arrows, a pointer table, or both',
    'Links one way or both ways',
    'A free list of up to 4 unused nodes',
    'An insert at any place in the list, or any item deleted',
    'Your own names for the start and free pointers, and a null sign of Ø, /, −1 or null',
  ],
  faqs: [
    {
      q: 'How do I make a “complete the pointer column” question?',
      a: 'Type the items in list order and choose Table. Use the arrow buttons to move the rows into the order they’re stored in. The pointers are worked out for you. Then click the pointers you want students to fill in, and the start pointer too if you like.',
    },
    {
      q: 'What is the free list for?',
      a: 'It joins up the unused nodes, so a program can find an empty one when it adds an item and give one back when it deletes. Cambridge questions often show its pointer beside the start pointer.',
    },
    {
      q: 'How do I ask students to show an insert or a delete themselves?',
      a: 'Set Change to None and paste that figure into the question. Then choose Insert or Delete and copy the figure again for your answer key.',
    },
    {
      q: 'How do I change the null sign or the word head?',
      a: 'Click it in the figure. The null sign changes everywhere at once. Until you pick one, the boxes use Ø and the table uses −1.',
    },
    {
      q: 'Does the table show the change?',
      a: 'No. An insert or a delete is drawn on the boxes and arrows, and the table shows the list before it. For a table after the change, type the new list and set the order of its rows.',
    },
  ],
  imageAlt: 'A linked list from head to 12, 25 and 31. The link from 12 to 25 is crossed out, and new arrows go from 12 to a new node, 18, and from 18 to 25.',
  educationalLevel: ['High school', 'College'],
}
