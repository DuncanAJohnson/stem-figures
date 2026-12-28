import { describe, expect, it } from 'vitest'
import { textWidth } from '$lib/shared/text'
import { buildFigure, fillAll, headingOf, moveFlip } from './figure'
import { addUp, bitsOf, readNumbers } from './numbers'
import { settings, type Settings } from './settings'

const make = (s: Partial<Settings>) => settings.tidy({ ...settings.defaults, ...s })
const read = (s: Partial<Settings>) => readNumbers(make(s))
const fig = (s: Partial<Settings>) => buildFigure(make(s))
const bits = (s: Partial<Settings>) => read(s).rows.map((r) => r.groups.map((g) => g.bits).join('|'))
const values = (s: Partial<Settings>) => read(s).rows.map((r) => r.groups[0].value)
const words = (s: Partial<Settings>) => fig(s).texts.map((t) => t.text)
const headings = (s: Partial<Settings>) => fig(s).texts.filter((t) => t.bold).map((t) => t.text)
const cells = (s: Partial<Settings>) => fig(s).table!.cells.map((c) => (c.blank ? '_' : c.text))

describe('reading numbers', () => {
  it('reads each base, a prefix winning over the picked base', () => {
    expect(bits({ numbers: '178\n0b1011\n0xB2' })).toEqual(['10110010', '00001011', '10110010'])
    expect(bits({ numbers: 'B2\n0b1011\n0B', base: 'hex' })).toEqual(['10110010', '00001011', '00001011'])
    expect(bits({ numbers: '0010 1100', base: 'bin' })).toEqual(['00101100'])
  })
  it('pads every number to the bits picked', () => {
    expect(bits({ numbers: '5\n0x5\n0b00101', bits: '16' })).toEqual(['0000000000000101', '0000000000000101', '0000000000000101'])
    expect(['4', '8', '16'].map((b) => bits({ numbers: '1011', base: 'bin', bits: b as Settings['bits'] })[0])).toEqual(['1011', '00001011', '0000000000001011'])
  })
  it('converts negatives in two’s complement', () => {
    expect(bits({ numbers: '-73\n−128\n127\n-1', neg: 'twos' })).toEqual(['10110111', '10000000', '01111111', '11111111'])
    expect(values({ numbers: '-73\n0xB2\n0b10111011', neg: 'twos' })).toEqual([-73, -78, -69])
  })
  it('gives empty boxes the shape of the row above', () => {
    const { rows } = read({ numbers: 'Before: 001011\nAfter:', base: 'bin' })
    expect(rows[1].groups[0]).toMatchObject({ label: 'After', bits: null, length: 8 })
    const float = read({ numbers: 'Mantissa: 0.1011 | Exponent: 001\nMantissa: | Exponent:', base: 'bin' }).rows[1]
    expect(float.groups.map((g) => [g.length, g.point])).toEqual([[5, 1], [3, null]])
  })
  it('keeps bits typed in groups, with a point or past the bits picked at their own length', () => {
    expect(bits({ numbers: '101 | 11', base: 'bin' })).toEqual(['101|11'])
    expect(bits({ numbers: '0.101', base: 'bin' })).toEqual(['0101'])
    const long = read({ numbers: '101100101', base: 'bin' })
    expect(long.rows[0].groups[0]).toMatchObject({ bits: '101100101', value: 357 })
    expect(long.notes).toEqual(['“101100101” has 9 bits, more than the 8 picked, so it gets 9 boxes.'])
  })
  it('fills out short bits with zeros in two’s complement, and says so when they looked negative', () => {
    for (const layout of ['boxes', 'table'] as const) {
      const short = read({ numbers: '1011', base: 'bin', neg: 'twos', layout })
      expect(short.rows[0].groups[0].value).toBe(11)
      expect(short.notes).toEqual(['“1011” is filled out with zeros to 00001011, which is 11. For a negative number, type all 8 bits.'])
    }
    expect(read({ numbers: '1011', base: 'bin', neg: 'twos', bits: '4' })).toMatchObject({ notes: [], rows: [{ groups: [{ value: -5 }] }] })
    expect(read({ numbers: '0011', base: 'bin', neg: 'twos' }).notes).toEqual([])
  })
  it('notes that numbers of only 0s and 1s are read as decimal', () => {
    const note = ['These numbers are read as decimal. If they’re binary, pick Binary.']
    expect(read({ numbers: '110\n101', layout: 'sum' }).notes).toEqual(note)
    expect(read({ numbers: '0110\nB: 0101' }).notes).toEqual(note)
    expect(read({ numbers: '110' }).notes).toEqual(['“110” is read as the decimal number 110. If it’s binary, pick Binary.'])
    for (const s of [{ numbers: '110\n101', base: 'bin' as const }, { numbers: '110\n12' }, { numbers: '1\n0' }, { numbers: '0b110\n101' }, {}]) expect(read(s).notes).toEqual([])
  })
  it('explains what it can’t read and keeps the rest', () => {
    const cases: [Partial<Settings>, RegExp][] = [
      [{ numbers: '300' }, /doesn’t fit in 8 bits, which go from 0 to 255/],
      [{ numbers: '178', neg: 'twos' }, /−128 to 127/],
      [{ numbers: '10110010' }, /pick Binary/],
      [{ numbers: '-73' }, /Set Negative numbers/],
      [{ numbers: '-73', base: 'hex' }, /Pick Decimal/],
      [{ numbers: '12', base: 'bin' }, /isn’t binary/],
      [{ numbers: 'B2' }, /pick Hex/],
      [{ numbers: 'G1', base: 'hex' }, /isn’t hex/],
      [{ numbers: '0x1B2' }, /doesn’t fit/],
      [{ numbers: '0.5' }, /has to be binary/],
      [{ numbers: '45, 90' }, /own line/],
      [{ numbers: '45 90' }, /own line/],
      [{ numbers: '1'.repeat(17), base: 'bin' }, /17 bits/],
      [{ numbers: '' }, /Type a number/],
    ]
    for (const [s, message] of cases) {
      expect(read(s).problems).toHaveLength(1)
      expect(read(s).problems[0]).toMatch(message)
    }
    const some = read({ numbers: '5\nhello\n7' })
    expect(some.rows.map((r) => r.line)).toEqual([0, 2])
    expect(some.problems[0]).toMatch(/^Line 2:/)
    expect(read({ numbers: '0011' }).notes[0]).toMatch(/decimal number 11/)
  })
})

describe('boxes', () => {
  it('heads each place, the first one negative in two’s complement', () => {
    expect(headings({})).toEqual(['128', '64', '32', '16', '8', '4', '2', '1'])
    for (const [b, top] of [['4', '−8'], ['8', '−128'], ['16', '−32768']] as const) {
      expect(headings({ numbers: '-3', neg: 'twos', bits: b })[0]).toBe(top)
    }
    expect([0, 1, 2, 3].map((i) => headingOf({ length: 4, point: 1 }, i, true))).toEqual(['−1', '1/2', '1/4', '1/8'])
  })
  it('heads rows of the same shape once', () => {
    expect(headings({ numbers: '5\n6' })).toHaveLength(8)
    expect(headings({ numbers: '5\n0b1010' })).toHaveLength(8)
    expect(headings({ numbers: '5\n0b101000001010' })).toHaveLength(20)
  })
  it('shows the value beside a headed row, and none beside empty or split rows', () => {
    expect(words({})).toContain('= 178')
    expect(words({ numbers: '-73', neg: 'twos' })).toContain('= −73')
    for (const s of [{ flip: ['v0'] }, { head: 'hide' as const }, { numbers: 'After:' }, { numbers: '1 | 2' }]) {
      expect(words(s).some((t) => t.startsWith('='))).toBe(false)
    }
  })
  it('blanks a clicked bit or heading, and fills a heading in when they start blank', () => {
    expect(words({ flip: ['b0g0p7'] })).toHaveLength(words({}).length - 1)
    const one = fig({ flip: ['h0g0p7'] })
    expect(one.boxes.filter((b) => b.thin)).toHaveLength(1)
    expect(headings({ head: 'blank' })).toEqual([])
    expect(headings({ head: 'blank', flip: ['h0g0p7'] })).toEqual(['128'])
  })
  it('puts the point between the right boxes', () => {
    const f = fig({ numbers: 'Mantissa: 0.1011000 | Exponent: 0011', base: 'bin', head: 'hide' })
    expect(f.dots).toHaveLength(1)
    expect(f.dots[0].x).toBeCloseTo(f.boxes[1].x)
    expect(f.boxes).toHaveLength(12)
  })
  it('never lets headings, bits or labels touch or leave the figure', () => {
    for (const labelSize of ['small', 'medium', 'large'] as const) {
      for (const numbers of ['-2\nLabel: 0b101', '0b0.101010101010101', 'A long label here: 0b101 | Another long label: 0b1']) {
        const f = fig({ numbers, neg: 'twos', bits: '16', labelSize })
        const spans = f.texts.map((t) => {
          const w = textWidth(t.text, t.size, t.bold)
          const from = t.anchor === 'start' ? t.x : t.anchor === 'end' ? t.x - w : t.x - w / 2
          return { from, to: from + w, y: t.y }
        })
        for (const a of spans) {
          expect(a.from).toBeGreaterThan(-0.01)
          expect(a.to).toBeLessThan(f.width + 0.01)
          for (const b of spans) if (a !== b && a.y === b.y) expect(a.to < b.from || b.to < a.from).toBe(true)
        }
      }
    }
  })
})

describe('the sum', () => {
  it('adds the way integers do, with every carry in its column', () => {
    let seed = 7
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n
    let twos = 0
    for (const length of [4, 8, 16]) {
      for (let i = 0; i < 500; i++) {
        const list = Array.from({ length: 2 + (i % 2) }, () => random(2 ** length))
        const { answer, carries } = addUp(list.map((n) => bitsOf(n, length)))
        const total = list.reduce((a, b) => a + b, 0)
        expect(parseInt(answer, 2) + carries[length] * 2 ** length).toBe(total)
        // The carry into place p is whatever the lower places add up to past 2^p.
        carries.forEach((c, p) => expect(c).toBe(Math.floor(list.reduce((a, n) => a + (n % 2 ** p), 0) / 2 ** p)))
        twos += carries.filter((c) => c === 2).length
      }
    }
    expect(twos).toBeGreaterThan(100)
  })
  it('lines up each digit and carry on its column', () => {
    const f = fig({ numbers: '91\n46', layout: 'sum', bits: '16' })
    const xs = new Set(f.texts.filter((t) => t.text !== '+').map((t) => t.x))
    expect(xs.size).toBe(16)
    const small = Math.min(...f.texts.map((t) => t.size))
    const digitXs = [...xs].sort((a, b) => b - a)
    const carried = f.texts.filter((t) => t.size === small).map((t) => digitXs.indexOf(t.x)).sort((a, b) => a - b)
    expect(carried).toEqual([2, 3, 4, 5, 6, 7])
  })
  it('warns of overflow, and writes the extra carry only when carries show', () => {
    const s = { numbers: '200\n100', layout: 'sum' as const }
    expect(read(s).overflow).toMatch(/300/)
    expect(fig(s).spots.some((p) => p.key === 'c8')).toBe(true)
    for (const head of ['blank', 'hide'] as const) expect(fig({ ...s, head }).spots.some((p) => p.key === 'c8')).toBe(false)
    expect(fig({ ...s, head: 'blank' }).boxes).toHaveLength(7)
    expect(read({ numbers: '91\n46', layout: 'sum' }).overflow).toBe('')
  })
  it('judges overflow by the signed range in two’s complement', () => {
    expect(read({ numbers: '100\n100', layout: 'sum', neg: 'twos' }).overflow).toMatch(/200/)
    const fine = read({ numbers: '100\n-1', layout: 'sum', neg: 'twos' })
    expect(fine.overflow).toBe('')
    expect(fine.notes[0]).toMatch(/ignored/)
  })
  it('asks for two numbers, takes three, and pads typed bits', () => {
    expect(read({ numbers: '5', layout: 'sum' }).problems[0]).toMatch(/two or three/)
    const four = read({ numbers: '1\n2\n3\n4', layout: 'sum' })
    expect(four.rows).toHaveLength(3)
    expect(four.problems[0]).toMatch(/up to 3/)
    expect(bits({ numbers: '101\n000000001111', layout: 'sum', base: 'bin' })).toEqual(['00000101', '00001111'])
  })
})

describe('the conversion table', () => {
  const numbers = '45\n0b1011010\n0xAB'
  it('starts with one number given in each row', () => {
    expect(cells({ numbers, layout: 'table' })).toEqual(['Decimal', '8-bit binary', 'Hexadecimal', '45', '_', '_', '_', '01011010', '_', '_', '_', 'AB'])
  })
  it('fills in every cell', () => {
    const flip = fillAll(read({ numbers, layout: 'table' }).rows)
    expect(cells({ numbers, layout: 'table', flip }).slice(3)).toEqual(['45', '00101101', '2D', '90', '01011010', '5A', '171', '10101011', 'AB'])
  })
  it('names its columns for the bits and the exam', () => {
    expect(cells({ numbers: '5', layout: 'table', bits: '16', flip: ['denary', 't0b', 't0h'] })).toEqual(['Denary', '16-bit binary', 'Hexadecimal', '5', '0000 0000 0000 0101', '0005'])
  })
})

describe('clicked parts after an edit', () => {
  const move = (from: Partial<Settings>, next: string) => moveFlip(make(from), next)
  it('stay with their line', () => {
    expect(move({ numbers: '178\n45', flip: ['b1g0p3', 'v1'] }, '7\n178\n45')).toEqual(['b2g0p3', 'v2'])
    expect(move({ numbers: '178\n45', flip: ['b0g0p3', 'v1'] }, '45')).toEqual(['v0'])
    expect(move({ numbers: '178', flip: ['b0g0p3'] }, '179')).toEqual(['b0g0p3'])
    expect(move({ numbers: '5\n6', layout: 'sum', flip: ['a0', 'c1', 'n1p2'] }, '7\n5\n6')).toEqual(['a0', 'c1', 'n2p2'])
  })
  it('go with a new list, but for an answer that is blank as a whole', () => {
    const whole = Array.from({ length: 8 }, (_, p) => `a${p}`)
    expect(move({ numbers: '5\n6', layout: 'sum', flip: ['a0', 'c1', 'n1p2'] }, '20\n30')).toEqual([])
    expect(move({ numbers: '5\n6', layout: 'sum', flip: whole }, '20\n30')).toEqual(whole)
  })
  it('keep headings over the first row of a run', () => {
    expect(move({ numbers: '178', flip: ['h0g0p7'] }, '5\n178')).toEqual(['h0g0p7'])
    expect(move({ numbers: '178', flip: ['h0g0p7'] }, '1 | 2\n178')).toEqual(['h1g0p7'])
  })
  it('keep what a table row shows, wherever it goes', () => {
    const from = { numbers: '45\n90\n171', layout: 'table' as const, flip: ['denary', 't1d'] }
    const row = (s: Partial<Settings>, n: number) => cells(s).slice(3 * n + 3, 3 * n + 6)
    const next = '7\n45\n90\n171'
    expect(row({ ...from, numbers: next, flip: move(from, next) }, 2)).toEqual(row(from, 1))
    expect(move(from, next)).toContain('denary')
  })
})

describe('what’s typed', () => {
  it('never fails, whatever is typed', () => {
    for (const layout of ['boxes', 'sum', 'table'] as const) {
      for (const head of ['show', 'blank', 'hide'] as const) {
        for (const base of ['bin', 'dec', 'hex'] as const) {
          for (const numbers of ['', '  \n ', ':', '|', '|||||||', 'a:b:c', '0x', '0b', '-', '.', '0.', '-0', '9'.repeat(400), 'W'.repeat(200) + ': 1', '1\n'.repeat(60), '1 | 0.1 | : | x', '%%%']) {
            const f = fig({ numbers, layout, head, base, neg: 'twos' })
            expect(f.width).toBeGreaterThan(20)
            expect(f.height).toBeGreaterThan(20)
            expect(JSON.stringify(f)).not.toMatch(/NaN|Infinity/)
            expect(new Set(f.spots.map((p) => p.key)).size).toBe(f.spots.length)
          }
        }
      }
    }
  })
  it('ignores clicked parts that are gone', () => {
    for (const layout of ['boxes', 'sum', 'table'] as const) {
      expect(fig({ layout, flip: ['b9g9p9', 'c40', 'a30', 't8d', 'nonsense'] })).toEqual(fig({ layout }))
    }
  })
  it('survives the page address', () => {
    const s = make({ numbers: 'Mantissa: 0.101 | Exponent: 0011\nB:', base: 'hex', layout: 'sum', bits: '16', neg: 'twos', head: 'blank', flip: ['a0', 'c3'], labelSize: 'large' })
    expect(settings.fromParams(new URLSearchParams(settings.toQuery(s)))).toEqual(s)
    expect(settings.toQuery(settings.defaults)).toBe('')
  })
})
