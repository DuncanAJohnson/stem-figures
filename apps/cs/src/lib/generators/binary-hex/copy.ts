// Binary and Hex's About drawer words. See $lib/site/generatorCopy.ts.

import type { GeneratorCopy } from '$lib/site/generatorCopy'

export const copy: GeneratorCopy = {
  heading: 'Binary and Hex',
  intro: [
    'Type a number in decimal, binary or hex and get its bits in boxes under their place values, ready to paste into a test. You can also add two or three binary numbers with the carries shown, or make a decimal, binary and hexadecimal conversion table.',
    'Click any bit, digit, heading or cell to leave it blank for students. Click it again to fill it back in.',
  ],
  settings: [
    'Numbers in decimal, binary or hex, one on each line, with a label if you want one',
    'Boxes with place values, a sum with carries, or a conversion table',
    '4, 8 or 16 bits',
    'Negative numbers in two’s complement, with the first place value negative',
    'Headings or carries shown, left as small empty boxes, or hidden',
  ],
  faqs: [
    {
      q: 'How do I make empty boxes for students to fill in?',
      a: 'Type a label with nothing after it, such as After: on its own line. For a shift question, type Before: 00101100 and then After: on the next line. For a conversion question, type 178: to put 178 beside a row of empty boxes.',
    },
    {
      q: 'Can the table say denary instead of decimal?',
      a: 'Yes. Denary is the word UK exams use for decimal. Click the Decimal heading in the table to change it, and click again to change it back.',
    },
    {
      q: 'What happens when a sum overflows?',
      a: 'The answer keeps the number of bits you picked, and the panel tells you it overflowed. With Carries set to Show, the extra carry is written to the left of the first column.',
    },
    {
      q: 'How do I show a mantissa and exponent?',
      a: 'Set Read numbers as to Binary and type Mantissa: 0.1011000 | Exponent: 0011. The | splits the line into two groups, each with its label underneath, and the point is drawn between the boxes.',
    },
    {
      q: 'Why does it read 1010 as one thousand and ten?',
      a: 'A number with no prefix is read in the base picked under the box. Pick Binary there, or type 0b1010. In the same way, 0xB2 is always hex.',
    },
  ],
  imageAlt: 'The number 178 in eight boxes as 10110010, under the place values 128, 64, 32, 16, 8, 4, 2 and 1.',
  educationalLevel: ['Middle school', 'High school', 'College'],
}
