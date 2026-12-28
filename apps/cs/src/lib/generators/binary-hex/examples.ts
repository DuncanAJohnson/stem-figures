// This generator's example figures, gathered in $lib/examples/examples.ts.
// The first is the generator's social card.

import type { ExampleSpec } from '$lib/examples/types'

export const EXAMPLES: ExampleSpec<'binary-hex'>[] = [
  {
    slug: 'binary-place-values-8-bit-178',
    title: '178 in 8-bit binary with place values',
    alt: 'Eight boxes holding 1 0 1 1 0 0 1 0 under the headings 128, 64, 32, 16, 8, 4, 2 and 1, with = 178 at the right',
    caption:
      'The number 178 in 8-bit binary, with a place value over each box. The 1s are under 128, 32, 16 and 2, which add up to 178.',
    settings: {},
  },
  {
    slug: 'decimal-binary-hexadecimal-conversion-table-blanks',
    title: 'Decimal, binary and hex conversion table with blanks',
    alt: 'Conversion table with columns Decimal, 8-bit binary and Hexadecimal. The rows give 45 and 2D, then 01011010, then 171 and 10101011, then FF. The other cells are empty',
    caption:
      'A conversion table with four rows and some cells left for students. The complete rows are 45, 00101101, 2D; 90, 01011010, 5A; 171, 10101011, AB; and 255, 11111111, FF.',
    settings: { numbers: '45\n90\n171\n255', layout: 'table', flip: ['t0h', 't2b', 't2d', 't2h', 't3d', 't3h'] },
  },
  {
    slug: 'binary-addition-with-carries-8-bit',
    title: 'Adding two 8-bit binary numbers with the carries shown',
    alt: 'Binary addition of 01011011 and 00101110 with the answer 10001001 between two lines. Six small carries of 1 are written above the columns',
    caption:
      'The sum 01011011 + 00101110 = 10001001, which is 91 + 46 = 137. Each small 1 at the top is carried from the column to its right.',
    settings: { numbers: '01011011\n00101110', base: 'bin', layout: 'sum' },
  },
  {
    slug: 'binary-addition-question-blank-carries-and-answer',
    title: 'Binary addition question with room for carries',
    alt: 'Binary addition of 01101100 and 00111010 with a row of small empty boxes above for the carries and an empty space between two lines for the answer',
    caption:
      'A binary addition question with small boxes for the carries and space for the answer. The answer is 10100110, which is 108 + 58 = 166.',
    settings: { numbers: '01101100\n00111010', base: 'bin', layout: 'sum', head: 'blank', flip: ['a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7'] },
  },
  {
    slug: 'binary-shift-before-and-after-empty-boxes',
    title: 'Binary shift question with empty boxes for the result',
    alt: 'Two rows of eight boxes. The row labeled Before holds 0 0 1 0 1 1 0 0 and the row labeled After is empty',
    caption:
      'A bit pattern with an empty row under it for the result of a shift. After a right shift of two places it’s 00001011, and after a left shift of one place it’s 01011000.',
    settings: { numbers: 'Before: 00101100\nAfter:', base: 'bin', head: 'hide' },
  },
  {
    slug: 'twos-complement-negative-73-8-bit',
    title: '−73 in 8-bit two’s complement',
    alt: 'Eight boxes holding 1 0 1 1 0 1 1 1 under the headings −128, 64, 32, 16, 8, 4, 2 and 1, with = −73 at the right',
    caption:
      'The number −73 in 8-bit two’s complement. The first place is worth −128, so the total is −128 + 32 + 16 + 4 + 2 + 1 = −73.',
    settings: { numbers: '-73', neg: 'twos' },
  },
  {
    slug: 'floating-point-mantissa-and-exponent-boxes',
    title: 'Floating point number with a mantissa and exponent',
    alt: 'A group of eight boxes labeled Mantissa holding 0 1 0 1 1 0 0 0, with a binary point after the first bit, and a group of four boxes labeled Exponent holding 0 0 1 1',
    caption:
      'A floating point number with an 8-bit mantissa, 0.1011000, and a 4-bit exponent, 0011. The exponent is 3, so the point moves three places right to give 101.1, which is 5.5.',
    settings: { numbers: 'Mantissa: 0.1011000 | Exponent: 0011', base: 'bin', neg: 'twos', head: 'hide' },
  },
  {
    slug: 'adding-three-binary-numbers-carry-of-2',
    title: 'Adding three binary numbers with a carry of 2',
    alt: 'Binary addition of 00110111, 00011110 and 00101111 with the answer 10000100 between two lines and the carries above, some of them 2',
    caption:
      'Three binary numbers added in one sum: 55 + 30 + 47 = 132. Where a column and its carry add up to 4 or 5, the carry into the next column is 2.',
    settings: { numbers: '55\n30\n47', layout: 'sum' },
  },
  {
    slug: '16-bit-binary-from-hexadecimal-3fa9',
    title: 'Hexadecimal 3FA9 in 16-bit binary',
    alt: 'Sixteen boxes in four groups of four, holding 0011 1111 1010 1001, labeled 3FA9 at the left',
    caption:
      'The hexadecimal number 3FA9 as 16 bits. The small gaps split the bits into fours, and each four is one hex digit: 0011 is 3, 1111 is F, 1010 is A and 1001 is 9.',
    settings: { numbers: '3FA9: 0x3FA9', bits: '16', head: 'hide' },
  },
]
