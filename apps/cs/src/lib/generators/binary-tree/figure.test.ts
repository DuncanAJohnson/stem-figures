import { describe, expect, it } from 'vitest'
import { textWidth } from '$lib/shared/text'
import { MAX_BOXES, buildFigure, type Figure } from './figure'
import { touches } from './layout'
import { MAX_NODES, moveMarks, readTree, readValues, traversals, type Node } from './read'
import { settings, type Settings } from './settings'

const make = (s: Partial<Settings>) => settings.tidy({ ...settings.defaults, ...s })
const fig = (s: Partial<Settings>) => buildFigure(make(s))
const values = (t: string) => readValues(t).values
const list = (nodes: Node[]) => nodes.map((n) => n.text).join(' ')
const orders = (s: Partial<Settings>) => {
  const t = traversals(readTree(make(s)).root)
  return [list(t.in), list(t.pre), list(t.post), list(t.level)]
}
const at = (f: Figure, key: string) => f.nodes.find((n) => n.key === key)!

describe('reading values', () => {
  it('splits at commas, or at spaces when there are none', () => {
    expect(values('45, 20,60')).toEqual(['45', '20', '60'])
    expect(values('45 20\n60')).toEqual(['45', '20', '60'])
    expect(values('45, 20 60\n10')).toEqual(['45', '20', '60', '10'])
    expect(values('New York, Boston,\nRio')).toEqual(['New York', 'Boston', 'Rio'])
    expect(values('"New York" “Rio, Brazil” Boston')).toEqual(['New York', 'Rio, Brazil', 'Boston'])
    expect(values('5" pipe, 6" pipe')).toEqual(['5" pipe', '6" pipe'])
  })
  it('reads _ or nothing between commas as a gap, and a dash as a value', () => {
    expect(values('5, _, 8')).toEqual(['5', '', '8'])
    expect(values('5, , 8, ,')).toEqual(['5', '', '8'])
    expect(values('5 _ 8 _')).toEqual(['5', '', '8'])
    expect(values('- * 4')).toEqual(['-', '*', '4'])
    expect(values('_, 5, "_"')).toEqual(['5', '_'])
  })
  it('explains what it can’t draw', () => {
    for (const t of ['', ' \n', ', ,', '_', '""']) expect(readValues(t)).toEqual({ values: [], problems: ['Type some values, like 45, 20, 60.'] })
    expect(readValues('5, "a').problems).toEqual(['A quotation mark isn’t closed.'])
    const many = readValues(Array(40).fill(1).join(' '))
    expect(many.values).toHaveLength(MAX_NODES)
    expect(many.problems).toHaveLength(1)
    expect(readValues('x'.repeat(50)).values[0]).toHaveLength(20)
    expect(readValues(`1${', _'.repeat(80)}, 2`).problems).toHaveLength(1)
  })
})

describe('adding in order', () => {
  it('makes a search tree', () => {
    expect(orders({})).toEqual(['10 20 25 30 45 60 75', '45 20 10 30 25 60 75', '10 25 30 20 75 60 45', '45 20 60 10 30 75 25'])
  })
  it('compares numbers by size, and words by letter whatever their case', () => {
    expect(orders({ values: '10 9 -2 1.5 100' })[0]).toBe('−2 1.5 9 10 100')
    expect(orders({ values: 'pear Fig apple Zoe' })[0]).toBe('apple Fig pear Zoe')
    const mixed = readTree(make({ values: '9, 10, x' }))
    expect(list(traversals(mixed.root).in)).toBe('10 9 x')
    expect(mixed.notes).toHaveLength(1)
  })
  it('sends an equal value right and says so', () => {
    const t = readTree(make({ values: '5 5 5' }))
    expect(t.root!.right!.right!.text).toBe('5')
    expect(t.notes).toEqual(['Typed more than once: 5. An equal value goes to the right.'])
  })
})

describe('level by level', () => {
  const level = (values: string, more: Partial<Settings> = {}) => ({ values, build: 'level' as const, ...more })
  it('puts children at 2i + 1 and 2i + 2', () => {
    expect(orders(level('+, *, -, 2, 3, 9, 4'))[0]).toBe('2 * 3 + 9 − 4')
    const t = readTree(make(level('1, _, 3, _, _, 6, 7')))
    expect(t.root!.left).toBeUndefined()
    expect([t.root!.right!.left!.text, t.root!.right!.right!.text]).toEqual(['6', '7'])
  })
  it('leaves out a value under a gap, and says which', () => {
    const t = readTree(make(level('1, _, 3, 4, 5')))
    expect(t.nodes.map((n) => n.text)).toEqual(['1', '3'])
    expect(t.problems).toEqual(['Not drawn, because the place above is a gap: 4, 5.'])
  })
  it('explains a dash', () => {
    expect(readTree(make(level('5, -, 8'))).notes).toHaveLength(1)
    expect(readTree(make(level('5, -3, 8'))).notes).toEqual([])
  })
})

describe('layout', () => {
  /** Nodes that overlap, lines too near a node that isn't theirs, words too wide, and parts off the sheet. */
  function check(s: Partial<Settings>) {
    const f = fig(s)
    const tree = readTree(make(s))
    for (const n of tree.nodes) {
      const p = at(f, n.key)
      expect(p.x - f.rx).toBeGreaterThanOrEqual(1)
      expect(p.x + f.rx).toBeLessThanOrEqual(f.width - 1)
      expect(p.y + f.ry).toBeLessThanOrEqual(f.height - 1)
      expect(textWidth(p.text, f.size)).toBeLessThan(2 * f.rx)
      const [l, r] = [n.left && at(f, n.left.key), n.right && at(f, n.right.key)]
      if (l && r) expect((l.x + r.x) / 2).toBeCloseTo(p.x, 1)
      if (l) expect(l.x).toBeLessThan(p.x - f.rx)
      if (r) expect(r.x).toBeGreaterThan(p.x + f.rx)
      for (const m of tree.nodes) {
        const q = at(f, m.key)
        if (m !== n && q.y === p.y) expect(Math.abs(q.x - p.x)).toBeGreaterThan(2 * f.rx + 8)
        // The figure's numbers are rounded, so allow a hair less than the full clearance.
        if (m.parent && m !== n && m.parent !== n) expect(touches(at(f, m.parent.key), q, p.x, p.y, { rx: f.rx - 0.1, ry: f.ry - 0.1 })).toBe(false)
      }
    }
    return f
  }
  it('holds on random trees at every label size', () => {
    let seed = 11
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n
    for (let i = 0; i < 240; i++) {
      const wide = i % 3 === 0 ? 'thousand ' : ''
      const values = Array.from({ length: 1 + random(MAX_NODES) }, () => `${wide}${random(100)}`).join(', ')
      check({ values, labelSize: (['small', 'medium', 'large'] as const)[i % 3 === 0 ? random(3) : i % 3] })
    }
  })
  it('keeps a chain and a sparse tree narrow', () => {
    const chain = check({ values: Array.from({ length: 31 }, (_, i) => i + 1).join(' ') })
    expect(chain.width).toBeLessThan(850)
    expect(readTree(make({ values: Array.from({ length: 31 }, (_, i) => i + 1).join(' ') })).notes[0]).toMatch(/31 levels deep/)
    expect(check({ values: '50 10 40 20 30 25 27 26' }).width).toBeLessThan(260)
  })
  it('draws something for anything typed', () => {
    for (const values of ['', '_', '"', ',,,', 'x'.repeat(1500), '\u0000']) {
      for (const beside of ['none', 'table', 'array'] as const) expect(JSON.stringify(fig({ values, beside }))).not.toMatch(/null|NaN/)
    }
  })
})

describe('beside the tree', () => {
  it('writes the pointer table in the order typed, with −1 for no child', () => {
    const rows = (f: Figure) => f.table!.layout.cells.filter((c) => c.key).map((c) => c.text)
    expect(rows(fig({ values: '6, 3, 9, 1, 4', beside: 'table' }))).toEqual(['6', '1', '2', '3', '3', '4', '9', '−1', '−1', '1', '−1', '−1', '4', '−1', '−1'])
    expect(rows(fig({ values: '6, _, 9', build: 'level', beside: 'table' }))).toEqual(['6', '−1', '1', '9', '−1', '−1'])
  })
  it('puts gaps in the array, and says when it’s too long', () => {
    expect(fig({ values: '6, _, 9', build: 'level', beside: 'array' }).array!.boxes.map((b) => b.text)).toEqual(['6', '', '9'])
    expect(fig({ values: '5 4 3 2 1', beside: 'array' }).array!.boxes).toHaveLength(16)
    const deep = fig({ values: '1 2 3 4 5 6', beside: 'array' })
    expect(deep.array).toBeUndefined()
    expect(deep.problem).toContain(`63 boxes, and ${MAX_BOXES}`)
  })
})

describe('clicks', () => {
  it('thickens a line only between two shaded nodes', () => {
    expect(fig({ shade: ['n0', 'n1', 'n6'] }).lines.filter((l) => l.path)).toHaveLength(1)
  })
  it('blanks nodes, or fills them in when they start blank', () => {
    expect(fig({ flip: ['n1'] }).nodes.filter((n) => n.blank).map((n) => n.key)).toEqual(['n1'])
    expect(fig({ nodes: 'blank', flip: ['n1'] }).nodes.filter((n) => !n.blank).map((n) => n.key)).toEqual(['n1'])
  })
  it('renames what’s printed without moving the node', () => {
    const f = fig({ names: { n1: '99' }, beside: 'table' })
    expect(at(f, 'n1').text).toBe('99')
    expect(at(f, 'n1').x).toBe(at(fig({}), 'n1').x)
    expect(f.table!.layout.cells.find((c) => c.key === 't1d')!.text).toBe('99')
  })
  it('ignores parts that are gone', () => {
    expect(fig({ values: '5', shade: ['n9'], flip: ['t8l', 'n7'], names: { n30: 'x' } })).toEqual(fig({ values: '5' }))
  })
})

describe('editing the values', () => {
  const marks = { build: 'order' as const, shade: ['n1'], flip: ['a1', 'n1', 't1l'], names: { n0: 'root' } }
  it('keeps marks with their values', () => {
    // 5 goes to the root, so 45 is its right child and 20 the left child of that.
    expect(moveMarks(marks, '45, 20, 60', '5, 45, 20, 60')).toEqual({ ...marks, shade: ['n2'], flip: ['a5', 'n2', 't2l'], names: { n1: 'root' } })
    expect(moveMarks(marks, '45, 20, 60', '46, 20, 60')).toEqual(marks)
  })
  it('drops marks on values that are gone', () => {
    const none = { ...marks, shade: [], flip: [], names: {} }
    expect(moveMarks(marks, '45, 20, 60, 10, 30, 75, 25', '8, 3, 10, 1, 6')).toEqual(none)
    expect(moveMarks(marks, '45, 20, 60', '45, 60')).toEqual({ ...none, names: { n0: 'root' } })
  })
  it('keeps an array box with its value when the tree is built another way', () => {
    expect(moveMarks({ ...marks, flip: ['a3', 't3d'] }, '9, 20, 5, 30', '9, 20, 5, 30', 'level')).toMatchObject({ build: 'level', flip: ['t3d'] })
    expect(moveMarks({ ...marks, flip: ['a6'] }, '9, 20, 5, 30', '9, 20, 5, 30', 'level').flip).toEqual(['a3'])
  })
  it('never puts a mark on another value, whatever is pasted over', () => {
    let seed = 5
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n
    const list = () => Array.from({ length: 2 + random(8) }, () => (random(9) ? String(random(30)) : '_'))
    for (let run = 0; run < 3000; run++) {
      const a = list()
      const b = [...a]
      // Any stretch replaced with another, except one value with one, which is an edit.
      const [from, out] = [random(a.length), random(4)]
      b.splice(from, out, ...list().slice(0, random(4)))
      const build = (['order', 'level'] as const)[random(2)]
      const [before, after] = [readTree(make({ values: a.join(' '), build })), readTree(make({ values: b.join(' '), build }))]
      const all = { build, shade: before.nodes.map((n) => n.key), flip: before.nodes.flatMap((n, i) => [`t${i}d`, `a${n.at}`]), names: Object.fromEntries(before.nodes.map((n) => [n.key, n.value])) }
      const moved = moveMarks(all, a.join(' '), b.join(' '))
      const wrong = Object.entries(moved.names).filter(([key, was]) => after.nodes.find((n) => n.key === key)?.value !== was && after.nodes.some((n) => n.key === key))
      if (values(a.join(' ')).length !== values(b.join(' ')).length) expect(wrong, `${a} to ${b}`).toEqual([])
      else expect(wrong.length).toBeLessThan(2)
      const shown = (t: typeof after, key: string) => (key[0] === 't' ? t.nodes[parseInt(key.slice(1))] : t.nodes.find((n) => n.at === Number(key.slice(1))))?.value
      if (!wrong.length) for (const key of moved.flip) expect(Object.values(all.names)).toContain(shown(after, key))
    }
  })
})

describe('address', () => {
  it('opens the same figure', () => {
    const s = make({
      values: '+, -, _, "a, b"', build: 'level', nodes: 'blank', beside: 'array', labelSize: 'large',
      shade: ['n0'], flip: ['a1', 'n1'], names: { n0: 'a~b.c=%&', n1: 'é x' },
    })
    expect(settings.fromParams(new URLSearchParams(settings.toQuery(s)))).toEqual(s)
    expect(settings.toQuery(settings.defaults)).toBe('')
  })
  it('survives a broken one', () => {
    expect(settings.fromParams(new URLSearchParams({ names: 'n1.%E0%A4%A~x.y~n2~~n3.ok', build: 'no' }))).toEqual(make({ names: { n3: 'ok' } }))
  })
})
