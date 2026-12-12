import { describe, expect, test } from 'vitest'
import { exampleDetails } from '$lib/examples/details.server'
import { EXAMPLES } from '$lib/examples/examples'
import { buildFromEquation } from './equation.js'
import { buildTapes, labelBox, partSizes } from './layout.js'
import { layoutMath } from '$lib/shared/mathSvg.js'
import {
  DEFAULT_SETTINGS, addTape, cleanSettings, newBrace, newPart, newTape, removeTape, setPartCount, settingsFromParams, settingsToQuery, unknownLabels, valueOf,
  type Settings,
} from './settings.js'

const roundTrip = (s: Settings) => settingsFromParams(new URLSearchParams(settingsToQuery(s)))
const tapes = (...rows: string[][]) => rows.map((labels) => newTape(labels))

describe('the page address', () => {
  test('defaults write nothing', () => {
    expect(settingsToQuery(cleanSettings({}))).toBe('')
    expect(cleanSettings({})).toEqual(DEFAULT_SETTINGS)
  })

  test('tapes, parts, braces and sizes round-trip, labels with | and = included', () => {
    const s = cleanSettings({
      tapes: [
        { name: 'Boys | girls', group: 2, parts: [newPart('x', { shade: 'hatch' }), newPart('30%=?', { mode: 'blank' })] },
        { name: '', parts: [newPart('3 1/2'), newPart('')] },
      ],
      braces: [newBrace('below', 1, 0, 1, 'a|b', { style: 'box', shade: 'dots' }), { ...newBrace('right', 0, 0, 1), mode: 'none' }],
      sizes: [{ label: 'x', size: '7' }, { label: '', size: '2' }],
      scale: 'equal',
      align: 'width',
      caption: '3x+4=x+12',
      captionMode: 'blank',
      labelSize: 'large',
    })
    expect(roundTrip(s)).toEqual(s)
  })

  test('no braces and no sizes are written, so the figure doesn’t open with the default’s', () => {
    const s = cleanSettings({ ...DEFAULT_SETTINGS, braces: [], sizes: [] })
    expect(roundTrip(s)).toEqual(s)
    expect(roundTrip(s).braces).toEqual([])
  })

  test('new tapes alone don’t take the opening figure’s braces or sizes', () => {
    const s = cleanSettings({ tapes: tapes(['?', '5']) })
    expect(s.braces).toEqual([])
    expect(s.sizes).toEqual([])
  })

  test('braces stay on their tape, in order, and a size is kept only for a label with no number', () => {
    const s = cleanSettings({
      tapes: tapes(['1', '2', '3'], ['x']),
      braces: [newBrace('above', 0, 2, 0), newBrace('below', 0, 1, 9), newBrace('above', 5, 0, 0), newBrace('right', 0, 0, 4), newBrace('below', 1, 3, 4)],
      sizes: [{ label: 'x', size: '4' }, { label: '2', size: '9' }, { label: 'x', size: '5' }, { label: 'y', size: '1' }],
    })
    expect(s.braces.map((b) => [b.side, b.tape, b.from, b.to])).toEqual([['above', 0, 0, 2], ['below', 0, 1, 2], ['right', 0, 0, 1]])
    expect(s.sizes).toEqual([{ label: 'x', size: '4' }])
  })

  test('an old address with a dashed part still opens, drawn solid', () => {
    const s = settingsFromParams(new URLSearchParams('tape=&part=45&part=%3F|dashed=1&brace=&size='))
    expect(s.tapes[0].parts).toEqual([newPart('45'), newPart('?')])
    expect(buildTapes(s).outlines).toHaveLength(1)
  })

  test('a curly brace has no shade; a box keeps its own', () => {
    const s = cleanSettings({ tapes: tapes(['1', '2']), braces: [newBrace('above', 0, 0, 1, '', { shade: 'gray' }), newBrace('above', 0, 0, 1, '', { style: 'box', shade: 'gray' }), { ...newBrace('below', 0, 0, 1), style: 'wavy' }] })
    expect(s.braces.map((b) => [b.style, b.shade])).toEqual([['curly', 'none'], ['box', 'gray'], ['curly', 'none']])
  })

  test('a tape always has a part, and there are at most 24', () => {
    const s = cleanSettings({ tapes: [{ parts: [] }, { parts: Array(30).fill(newPart('1')) }] })
    expect(s.tapes.map((t) => t.parts.length)).toEqual([1, 24])
  })
})

describe('editing', () => {
  test('more parts copy the last one’s label; fewer drop from the end', () => {
    const s = cleanSettings({ tapes: tapes(['8', 'w']) })
    expect(cleanSettings({ ...s, ...setPartCount(s, 0, 4) }).tapes[0].parts.map((p) => p.label)).toEqual(['8', 'w', 'w', 'w'])
    expect(cleanSettings({ ...s, ...setPartCount(s, 0, 1) }).tapes[0].parts.map((p) => p.label)).toEqual(['8'])
  })

  test('a new tape has as many empty parts as the one above', () => {
    const s = cleanSettings({ tapes: tapes(['1', '2', '3']) })
    expect(cleanSettings({ ...s, ...addTape(s) }).tapes[1].parts.map((p) => p.label)).toEqual(['', '', ''])
  })

  test('removing a tape takes its braces and keeps the others on their tapes', () => {
    const s = cleanSettings({
      tapes: tapes(['a'], ['b'], ['c']),
      braces: [newBrace('above', 1, 0, 0, 'on b'), newBrace('below', 2, 0, 0, 'on c'), newBrace('right', 0, 0, 2, 'all'), newBrace('right', 0, 1, 1, 'just b')],
    })
    const after = cleanSettings({ ...s, ...removeTape(s, 1) })
    expect(after.braces.map((b) => [b.label, b.tape, b.from, b.to])).toEqual([['on c', 1, 0, 0], ['all', 0, 0, 1]])
  })
})

describe('reading labels', () => {
  test.each([
    ['12', 12], ['2.5', 2.5], ['3/4', 0.75], ['3 1/2', 3.5], ['10%', 10], ['$1,200', 1200], [' 45 ', 45],
    ['x', null], ['?', null], ['', null], ['0', null], ['-3', null], ['2x', null], ['1/0', null],
  ])('%s', (text, want) => expect(valueOf(text)).toBe(want))

  test('a mixed number is a whole number beside a fraction', () => {
    const box = labelBox('3 1/2', 20)!
    const texts = box.items.filter((i) => i.kind === 'text').map((i) => i.kind === 'text' && i.text)
    expect(texts).toEqual(['3', '1', '2'])
    expect(box.items.filter((i) => i.kind === 'line')).toHaveLength(1)
  })

  test('the parts with no number, once each', () => {
    expect(unknownLabels(tapes(['x', '4', 'x', '?'], ['', 'x']))).toEqual(['x', '?', ''])
  })
})

describe('sizes', () => {
  test('numbers to scale; letters as the average numbered part when nothing settles them, or as typed', () => {
    const s = cleanSettings({ tapes: tapes(['x', 'x', 'x', '5'], ['26']) })
    // The lone 26 is a whole, not a unit, so x is drawn as 5.
    expect(partSizes(s)).toEqual([[5, 5, 5, 5], [26]])
    expect(partSizes(cleanSettings({ ...s, sizes: [{ label: 'x', size: '7' }] }))).toEqual([[7, 7, 7, 5], [26]])
  })

  test('letters and ? the braces settle are drawn at their real length, unless a length is typed', () => {
    expect(partSizes(DEFAULT_SETTINGS)).toEqual([[45, 75]])
    const s = cleanSettings({ tapes: tapes(['x', 'x', 'x', '5']), braces: [newBrace('above', 0, 0, 3, '26')] })
    expect(partSizes(s)).toEqual([[7, 7, 7, 5]])
    expect(partSizes(cleanSettings({ ...s, sizes: [{ label: 'x', size: '4' }] }))).toEqual([[4, 4, 4, 5]])
  })

  test('equal parts are all one unit', () => {
    expect(partSizes(cleanSettings({ tapes: tapes(['1', '20'], ['x']), scale: 'equal' }))).toEqual([[1, 1], [1]])
  })

  test('a blank tape for students is split evenly', () => {
    expect(partSizes(cleanSettings({ tapes: tapes(['', '', '']) }))).toEqual([[1, 1, 1]])
  })
})

describe('the drawing', () => {
  const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 6)

  test('tapes line up on the left with one unit length', () => {
    const s = cleanSettings({ tapes: tapes(['75'], ['45', '?']), sizes: [{ label: '?', size: '30' }] })
    const g = buildTapes(s)
    expect(g.edges.map((e) => e[0])).toEqual([0, 0])
    close(g.edges[0][1], g.edges[1][2])
    close(g.edges[1][1] / g.edges[0][1], 45 / 75)
  })

  test('equal units are equal on every tape', () => {
    const g = buildTapes(cleanSettings({ tapes: tapes(['', ''], ['', '', '']), scale: 'equal' }))
    const widths = g.parts.map((p) => p.w)
    for (const w of widths) close(w, widths[0])
  })

  test('every tape the same length stretches each to the longest', () => {
    const g = buildTapes(cleanSettings({ tapes: tapes(['36'], ['8', 'w', 'w', 'w', 'w']), align: 'width' }))
    close(g.edges[0][1], g.edges[1][5])
    // The tapes are the same length, so w is 7: 8 + 4w = 36.
    close((g.edges[1][2] - g.edges[1][1]) / g.edges[1][1], 7 / 8)
  })

  test('a brace spans exactly its parts, and braces that overlap go in separate rows', () => {
    const s = cleanSettings({
      tapes: tapes(['1', '1', '1', '1']),
      braces: [newBrace('above', 0, 0, 3, 'all'), newBrace('above', 0, 0, 1, 'a'), newBrace('above', 0, 2, 3, 'b'), newBrace('below', 0, 1, 2, 'c')],
    })
    const g = buildTapes(s)
    const y = (k: number) => g.labels.find((l) => l.part === `brace:${k}`)!.cy
    expect(y(1)).toBeCloseTo(y(2))
    expect(y(0)).toBeLessThan(y(1))
    expect(y(3)).toBeGreaterThan(g.tops[0] + g.height)
    const [x1, x2] = [g.edges[0][1], g.edges[0][3]]
    expect(g.braces[3].startsWith(`M${x1.toFixed(1).replace(/\.0$/, '')},`)).toBe(true)
    expect(g.braces[3]).toContain(` ${Math.round(x2 * 10) / 10},`)
  })

  test('the gap between two tapes holds the braces under one and over the next', () => {
    const plain = buildTapes(cleanSettings({ tapes: tapes(['1'], ['1']) }))
    const braced = buildTapes(cleanSettings({ tapes: tapes(['1'], ['1']), braces: [newBrace('below', 0, 0, 0, 'a'), newBrace('above', 1, 0, 0, 'b')] }))
    const gap = (g: typeof plain) => g.tops[1] - g.tops[0] - g.height
    expect(gap(braced)).toBeGreaterThan(gap(plain) + 50)
  })

  test('a brace across tapes goes to the right of the longest, from the top tape’s top to the bottom one’s bottom', () => {
    const g = buildTapes(cleanSettings({ tapes: tapes(['', ''], ['', '', '']), scale: 'equal', braces: [newBrace('right', 0, 0, 1, '40')] }))
    const label = g.labels.find((l) => l.part === 'brace:0')!
    expect(label.x).toBeGreaterThan(g.edges[1][3])
    close(label.cy, (g.tops[0] + g.tops[1] + g.height) / 2)
  })

  test('thick lines between groups, thin ones inside', () => {
    const g = buildTapes(cleanSettings({ tapes: [{ ...newTape(Array(8).fill('')), group: 4 }] }))
    const widths = g.lines.map((l) => l.width)
    expect(widths).toHaveLength(7)
    expect(widths[3]).toBeGreaterThan(widths[0] * 2)
    expect(new Set([...widths.slice(0, 3), ...widths.slice(4)]).size).toBe(1)
  })

  test('a box sits right against the tape, as wide as its parts and as tall as the tape, its label inside', () => {
    const s = cleanSettings({
      tapes: tapes(['1 1/2', '2 1/4']),
      braces: [newBrace('above', 0, 0, 1, '?', { style: 'box', shade: 'gray' }), newBrace('above', 0, 0, 0, 'a'), newBrace('below', 0, 1, 1, 'b', { style: 'box' })],
    })
    const g = buildTapes(s)
    const [over, under] = g.boxes
    expect(over).toMatchObject({ brace: 0, shade: 'gray', x: 0, h: g.height })
    close(over.w, g.edges[0][2])
    close(over.y + over.h, g.tops[0])
    close(under.y, g.tops[0] + g.height)
    close(under.x, g.edges[0][1])
    const label = g.labels.find((l) => l.part === 'brace:0')!
    close(label.cy, over.y + over.h / 2)
    // The curly brace goes beyond the box.
    expect(g.labels.find((l) => l.part === 'brace:1')!.cy).toBeLessThan(over.y)
    expect(buildTapes(s).description).toContain('A box above parts 1 to 2 of tape 1, shaded gray, labeled ?.')
  })

  test('a box is made wide enough for its label', () => {
    const g = buildTapes(cleanSettings({ tapes: tapes(['10', '30']), braces: [newBrace('below', 0, 0, 0, 'a long label here', { style: 'box' })] }))
    const label = g.labels.find((l) => l.part === 'brace:0')!
    expect(g.boxes[0].w).toBeGreaterThan(label.box.w)
  })

  test('a box across tapes sits against the end of the longest it covers, then curly braces beyond it', () => {
    const g = buildTapes(cleanSettings({
      tapes: tapes(['', ''], ['', '', '']), scale: 'equal',
      braces: [newBrace('right', 0, 0, 1, '40'), newBrace('right', 0, 0, 1, 'all', { style: 'box' })],
    }))
    close(g.boxes[0].x, g.edges[1][3])
    close(g.boxes[0].y, g.tops[0])
    close(g.boxes[0].y + g.boxes[0].h, g.tops[1] + g.height)
    expect(g.labels.find((l) => l.part === 'brace:0')!.x).toBeGreaterThan(g.boxes[0].x + g.boxes[0].w)
  })

  test('a brace or box across tapes sits just past the tapes it covers, not the longest one', () => {
    // Ava and Ben are short, Total is long: the box over Ava and Ben and the brace beside them stay near them.
    const g = buildTapes(cleanSettings({
      tapes: tapes(['', ''], ['', ''], ['', '', '', '', '', '']), scale: 'equal',
      braces: [newBrace('right', 0, 0, 1, 'both', { style: 'box' }), newBrace('right', 0, 0, 1, 'all'), newBrace('right', 2, 2, 2, 'long')],
    }))
    const short = g.edges[0][2]
    close(g.boxes[0].x, short)
    const all = g.labels.find((l) => l.part === 'brace:1')!
    expect(all.x).toBeGreaterThan(g.boxes[0].x + g.boxes[0].w)
    expect(all.x).toBeLessThan(g.edges[2][6])
    expect(g.labels.find((l) => l.part === 'brace:2')!.x).toBeGreaterThan(g.edges[2][6])
  })

  test('a brace across a short tape and a longer one clears the longer', () => {
    const g = buildTapes(cleanSettings({ tapes: tapes(['', ''], ['', '', '', ''], ['']), scale: 'equal', braces: [newBrace('right', 0, 0, 1, 'a'), newBrace('right', 0, 1, 2, 'b', { style: 'box' })] }))
    expect(g.labels.find((l) => l.part === 'brace:0')!.x).toBeGreaterThan(g.edges[1][4])
    close(g.boxes[0].x, g.edges[1][4])
  })

  test('a brace across tapes clears a brace label between them that reaches past their end', () => {
    const g = buildTapes(cleanSettings({ tapes: tapes(['1', '1'], Array(8).fill('1')), braces: [newBrace('above', 1, 7, 7, 'a very long label here'), newBrace('right', 0, 0, 1, 'b')] }))
    const over = g.labels.find((l) => l.part === 'brace:0')!
    expect(over.x + over.box.w).toBeGreaterThan(g.edges[1][8])
    expect(g.labels.find((l) => l.part === 'brace:1')!.x).toBeGreaterThan(over.x + over.box.w)
  })

  test('names go to the left and the caption underneath', () => {
    const g = buildTapes(cleanSettings({ tapes: [newTape(['1'], 'Ava')], caption: 'x+1' }))
    const name = g.labels.find((l) => l.part === 'name:0')!
    expect(name.x + name.box.w).toBeLessThan(0)
    expect(g.labels.find((l) => l.part === 'caption')!.cy).toBeGreaterThan(g.height)
    expect(g.description).toBe('A tape diagram with one tape. Ava: 1. Below: x+1.')
  })

  test('the default says what it shows', () => {
    expect(buildTapes(DEFAULT_SETTINGS).description).toBe('A tape diagram with one tape. Tape 1: 45, ? (shaded gray). A brace above parts 1 to 2 of tape 1 labeled 120.')
  })
})

describe('building from an equation', () => {
  const build = (text: string) => {
    const r = buildFromEquation(text)
    if ('problem' in r) throw new Error(r.problem)
    const s = cleanSettings({ ...DEFAULT_SETTINGS, ...r.settings })
    return { labels: s.tapes.map((t) => t.parts.map((p) => p.label)), groups: s.tapes.map((t) => t.group), braces: s.braces.map((b) => [b.side, b.from, b.to, b.label]), sizes: s.sizes }
  }

  test('px + q = r is one tape with a brace for the total, x worked out from it', () => {
    expect(build('3x+5=26')).toEqual({ labels: [['x', 'x', 'x', '5']], groups: [0], braces: [['above', 0, 3, '26']], sizes: [] })
    expect(build('26 = 3x + 5').labels).toEqual([['x', 'x', 'x', '5']])
  })

  test('part-part-whole with a ?', () => {
    expect(build('45+?=120')).toMatchObject({ labels: [['45', '?']], braces: [['above', 0, 1, '120']] })
  })

  test('p(x + q) is p groups of x and q', () => {
    expect(build('4(x+9)=76')).toMatchObject({ labels: [['x', '9', 'x', '9', 'x', '9', 'x', '9']], groups: [2] })
  })

  test('letters on both sides are two tapes of the same length', () => {
    const b = build('3x + 4 = x + 12')
    expect(b).toEqual({ labels: [['x', 'x', 'x', '4'], ['x', '12']], groups: [0, 0], braces: [], sizes: [{ label: 'x', size: '4' }] })
    const r = buildFromEquation('3x + 4 = x + 12')
    if ('problem' in r) throw new Error()
    const g = buildTapes(cleanSettings({ ...r.settings }))
    expect(g.edges[0][4]).toBeCloseTo(g.edges[1][2], 6)
  })

  test('says what it can’t build', () => {
    const problem = (t: string) => {
      const r = buildFromEquation(t)
      return 'problem' in r ? r.problem : ''
    }
    expect(problem('3x-4=11')).toMatch(/Only sums/)
    expect(problem('3x+5')).toMatch(/one = sign/)
    expect(problem('5=5')).toMatch(/letter or \?/)
    expect(problem('x^2+1=5')).toMatch(/Can’t read/)
    expect(problem('30x=60')).toMatch(/up to 24 parts/)
  })
})

test('the examples are drawn as written', () => {
  const examples = EXAMPLES.filter((e) => e.generator === 'tape-diagram')
  expect(examples.length).toBeGreaterThanOrEqual(3)
  for (const e of examples) expect(exampleDetails(e).editPath).toMatch(/^\/tape-diagram\?/)
})

describe('labels with spaces', () => {
  test('keeps the space between words', () => {
    const box = labelBox('total cost', 16, true)!
    const texts = box.items.filter((i) => i.kind === 'text').map((i) => (i as { text: string }).text)
    expect(texts.join('')).toBe('totalcost')
    expect(texts.length).toBeGreaterThan(1)
    const one = labelBox('totalcost', 16, true)!
    expect(box.w).toBeGreaterThan(one.w)
  })
  test('lays out math with operators as before', () => {
    expect(labelBox('x + 3', 16)).toEqual(layoutMath('x + 3', 16))
  })
})
