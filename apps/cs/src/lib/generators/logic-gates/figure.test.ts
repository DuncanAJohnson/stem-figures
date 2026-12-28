import { describe, expect, it } from 'vitest'
import { buildCircuit, moveMarks } from './circuit'
import { buildFigure, labelWidth, type Figure, type Segment } from './figure'
import { settings, type Settings } from './settings'

const FULL_ADDER = 'S1 = A XOR B\nSum = S1 XOR C\nCarry = (A AND B) OR (S1 AND C)'
const make = (more: Partial<Settings>) => buildFigure(settings.tidy({ ...settings.defaults, ...more }))
const kinds = (text: string) => buildCircuit(text).nodes.filter((n) => n.kind === 'gate').map((n) => n.gate)

const level = (s: Segment) => s.y1 === s.y2
/** Every layout rule the figure breaks, in words. */
function faults(f: Figure): string[] {
  const out: string[] = []
  const boxes = [
    ...f.gates.map((g) => ({ what: g.key, ...g.box })),
    ...f.gates.flatMap((g) => g.labels.map((l) => ({ what: `${g.key} label`, x: l.x - labelWidth(l, l.size) / 2, y: l.y - l.size * 0.4, w: labelWidth(l, l.size), h: l.size * 0.8 }))),
    ...f.labels.map((l) => {
      const w = labelWidth(l, l.size)
      return { what: l.text, x: l.anchor === 'end' ? l.x - w : l.x, y: l.y - l.size * 0.4, w, h: l.size * 0.8 }
    }),
  ]
  for (const s of f.segments) {
    if (s.x1 !== s.x2 && s.y1 !== s.y2) out.push('slanted wire')
    const [top, low] = [Math.min(s.y1, s.y2), Math.max(s.y1, s.y2)]
    if (s.x1 < 0 || s.x2 > f.width || top < 0 || low > f.height) out.push('wire outside the figure')
    for (const b of boxes) {
      // The curved back of an OR lets its own wires in as far as the curve.
      const back = level(s) ? 12 : 0
      if (s.x2 > b.x + 0.1 + back && s.x1 < b.x + b.w - 0.1 && low > b.y + 0.1 && top < b.y + b.h - 0.1) out.push(`wire ${s.wire} through ${b.what}`)
    }
    for (const v of f.values) {
      const own = level(s) && Math.abs(s.y1 - (v.y + v.h / 2)) < 0.1
      if (!own && s.x2 > v.x && s.x1 < v.x + v.w && low > v.y && top < v.y + v.h) out.push(`wire through value ${v.key}`)
    }
  }
  f.segments.forEach((a, i) => f.segments.slice(i + 1).forEach((b) => {
    if (a.wire === b.wire || level(a) !== level(b)) return
    // Side by side closer than 5 counts as sharing a stretch: they'd print as one line.
    const [gap, overlap] = level(a)
      ? [Math.abs(a.y1 - b.y1), Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)]
      : [Math.abs(a.x1 - b.x1), Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1)]
    if (gap < 5 && overlap > -1) out.push(`wires ${a.wire} and ${b.wire} share a line`)
  }))
  // A wire's end must not touch another wire: only plain crosses.
  for (const a of f.segments) for (const b of f.segments) {
    if (a.wire === b.wire || !level(a) || level(b)) continue
    if (b.x1 < a.x1 - 1 || b.x1 > a.x2 + 1 || b.y2 < a.y1 - 1 || b.y1 > a.y1 + 1) continue
    if (Math.min(b.x1 - a.x1, a.x2 - b.x1, a.y1 - b.y1, b.y2 - a.y1) < 3) out.push(`wires ${a.wire} and ${b.wire} touch`)
  }
  for (const d of f.dots) if (f.segments.some((s) => s.wire !== d.wire && d.x > s.x1 - 4 && d.x < s.x2 + 4 && d.y > s.y1 - 4 && d.y < s.y2 + 4)) out.push('dot on another wire')
  boxes.filter((b) => !b.what.endsWith('label')).forEach((a, i, all) => all.slice(i + 1).forEach((b) => {
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) out.push(`${a.what} over ${b.what}`)
  }))
  for (const b of boxes) if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > f.width + 0.5 || b.y + b.h > f.height + 0.5) out.push(`${b.what} cut off`)
  if (f.clash) out.push('clash')
  return out
}

/** Follows the drawn lines from each gate pin back to what feeds it, to check the picture, not the plan. */
function joined(f: Figure, wire: number) {
  const mine = f.segments.filter((s) => s.wire === wire)
  const seen = new Set([mine[0]])
  for (let more = true; more; ) {
    more = false
    for (const s of mine) if (!seen.has(s) && [...seen].some((t) => s.x1 <= t.x2 && t.x1 <= s.x2 && s.y1 <= t.y2 && t.y1 <= s.y2)) { seen.add(s); more = true }
  }
  return seen.size === mine.length
}

function random(seed: number) {
  return () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 }
}
function randomText(next: () => number) {
  const pick = <T>(list: T[]) => list[Math.floor(next() * list.length)]
  const names = ['A', 'B', 'C', 'D']
  const expr = (depth: number): string => {
    if (depth === 0 || next() < 0.2) return next() < 0.04 ? pick(['0', '1']) : pick(names)
    if (next() < 0.2) return `NOT (${expr(depth - 1)})`
    return `(${expr(depth - 1)}) ${pick(['AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR', '->', '<->'])} (${expr(depth - 1)})`
  }
  const lines = 1 + Math.floor(next() * 3)
  return Array.from({ length: lines }, (_, i) => {
    const line = `L${i + 1} = ${expr(2 + Math.floor(next() * 2))}`
    names.push(`L${i + 1}`)
    return line
  }).join('\n')
}

describe('gates', () => {
  it('come from the expression', () => {
    expect(kinds('X = (A AND B) OR NOT C')).toEqual(['and', 'not', 'or'])
    expect(kinds('A·B + C')).toEqual(['and', 'or'])
    expect(kinds('NOT (A NAND B) XNOR C')).toEqual(['nand', 'not', 'xnor'])
  })
  it('draw → as NOT and OR, and ↔ as XNOR', () => {
    expect(kinds('A -> B')).toEqual(['not', 'or'])
    expect(kinds('A <-> B')).toEqual(['xnor'])
    expect(make({ text: 'A -> B' }).arrows).toEqual({ implies: true, iff: false })
  })
  it('are drawn once when written the same, with the wire branching', () => {
    expect(kinds('X = (A AND B) OR C\nY = (A AND B) XOR C')).toEqual(['and', 'or', 'xor'])
    expect(make({ text: 'X = (A AND B) OR C\nY = (A AND B) XOR C' }).dots.length).toBe(2)
  })
  it('make a full adder of five gates from named lines', () => {
    expect(kinds(FULL_ADDER)).toHaveLength(5)
    expect(buildCircuit(FULL_ADDER).outputs).toEqual(['S1', 'Sum', 'Carry'])
  })
  it('work out every wire’s value', () => {
    const c = buildCircuit(FULL_ADDER, '111')
    expect(c.nodes.filter((n) => n.kind === 'output').map((n) => n.value)).toEqual([false, true, true])
  })
})

describe('input that can’t be read', () => {
  it('is explained, and the rest is drawn', () => {
    const f = make({ text: 'X = A AND B\nY = A OR' })
    expect(f.gates).toHaveLength(1)
    expect(f.problems).toEqual(['Line 2: Something is missing at the end.'])
  })
  it('never crashes', () => {
    for (const text of ['', '   ', '\n\n', '=', 'X =', 'X = X', '((((', ')', '@#$', 'A AND B AND C AND D AND E', 'X = 1', 'X = A', 'A A', '🙂', 'NOT', "A'"]) {
      for (const show of ['circuit', 'boxed', 'empty'] as const) expect(faults(make({ text, show, values: '1' })), text).toEqual([])
    }
    expect(make({ text: '' }).none).toBe(true)
  })
  it('stops at 20 gates', () => {
    const long = Array.from({ length: 24 }, (_, i) => 'ABCD'[i % 4]).join(' XOR ')
    const f = make({ text: `X = A AND B\nY = ${long}\nZ = NOT Y` })
    expect(f.gates).toHaveLength(1)
    expect(f.problems).toEqual(['Line 2: That makes too many gates to draw. The most is 20.'])
  })
  it('shortens very long names', () => {
    expect(make({ text: `${'Output'.repeat(12)} = A AND B` }).width).toBeLessThan(500)
  })
  it('names outputs typed without a name, skipping names in use', () => {
    expect(buildCircuit('X AND Y\nNOT X').outputs).toEqual(['Z', 'Q'])
  })
})

const SPREAD = [
  settings.defaults.text, FULL_ADDER, 'X = NOT (A OR B) XOR (B AND C)', 'D = (A OR B) AND C', 'Sum = A XOR B\nCarry = A AND B', 'Q = (A NAND B) OR C',
  'P = (A OR B) AND NOT C', 'X = A', 'X = A AND A', 'X = NOT NOT NOT A', 'X = 1 AND A', 'X = A\nY = A\nZ = A', 'X = (A XOR B) XOR (C XOR D)',
  'X = (A AND D) OR (B AND C)\nY = (A OR C) AND (B OR D)\nZ = A XOR D', 'X = (A -> B) <-> (C -> D)', 'X = (A NOR B) NOR (A NOR C) NOR (B NOR D)',
  'C_out = (A AND B) OR (C_in AND (A XOR B))', Array.from({ length: 21 }, (_, i) => 'ABCD'[i % 4]).join(' XOR '),
  'P = A AND B\nQ = P XOR (A OR C)\nR = P AND Q', `Y = ((NOT A) AND B) OR (A AND NOT B)`,
]

describe('layout', () => {
  it('keeps every rule over a spread of expressions and settings', () => {
    for (const text of SPREAD) {
      for (const labelSize of ['small', 'medium', 'large'] as const) {
        for (const symbols of ['curved', 'rect'] as const) {
          for (const more of [{}, { show: 'boxed', values: '1010' }, { labels: 'names', values: '01' }, { labels: 'numbers', blank: ['g1', 'g2', 'w1'] }] as Partial<Settings>[]) {
            const f = make({ text, labelSize, symbols, ...more })
            expect(faults(f), `${text} ${labelSize} ${symbols} ${JSON.stringify(more)}`).toEqual([])
          }
        }
      }
    }
  }, 60000)
  it('keeps every rule for random circuits of 1 to 3 outputs and up to 4 inputs', () => {
    const next = random(11)
    let drawn = 0
    for (let i = 0; i < 150; i++) {
      const text = randomText(next)
      const f = make({ text, ...(i % 3 === 0 ? { values: '1010', labels: 'names' as const } : {}), ...(i % 5 === 0 ? { labelSize: 'large' as const } : {}) })
      if (f.problems.length) continue
      drawn++
      expect(faults(f), text).toEqual([])
      for (const wire of new Set(f.segments.map((s) => s.wire))) expect(joined(f, wire), `${text} wire ${wire}`).toBe(true)
    }
    expect(drawn).toBeGreaterThan(100)
  }, 60000)
  it('puts dots only where a wire branches', () => {
    expect(make({}).dots).toEqual([])
    expect(make({ text: 'Sum = A XOR B\nCarry = A AND B' }).dots).toHaveLength(2)
  })
  it('keeps inputs in order down the side', () => {
    const names = make({ text: 'X = (C AND A) OR (D XOR B)' }).labels.filter((l) => l.anchor === 'end').sort((a, b) => a.y - b.y).map((l) => l.text)
    expect(names).toEqual(['A', 'B', 'C', 'D'])
  })
  it('ends wires on the curved back of an OR', () => {
    const f = make({ text: 'A OR B' })
    const g = f.gates[0].box
    for (const s of f.segments.filter((s) => s.x1 < g.x)) expect(s.x2 - g.x).toBeCloseTo(4.88, 1)
  })
})

describe('marks when the text changes', () => {
  const edit = (from: Partial<Settings>, text: string) => {
    const { blank, values } = moveMarks({ ...settings.defaults, ...from }, text)
    return { blank, values }
  }
  const s = { text: 'X = (A AND B) OR NOT C', blank: ['g1', 'i3', 'w2'], values: '101' }
  it('stay on the gate and wire they were put on', () => {
    expect(edit(s, 'Y  = (A AND B) OR NOT C')).toEqual({ blank: ['g1', 'i3', 'w2'], values: '101' })
    expect(edit(s, 'X = NOT C OR (B AND A)')).toEqual({ blank: ['g2', 'i3', 'w1'], values: '101' })
    expect(edit(s, 'W = NOT A\nX = (A AND B) OR NOT C').blank).toEqual(['g2', 'i3', 'w3'])
  })
  it('go when their gate does', () => {
    expect(edit(s, 'X = (A OR B) OR NOT C').blank).toEqual(['i3', 'w2'])
    expect(edit(s, '').blank).toEqual([])
    expect(edit({ text: 'S = A XOR B\nT = NOT S', blank: ['g2'] }, 'S = A AND B\nT = NOT S').blank).toEqual([])
  })
  it('keep each input’s 0 or 1 with its name', () => {
    expect(edit({ text: 'A AND C', values: '01' }, 'A AND B AND C')).toEqual({ blank: [], values: '0010' })
    expect(edit({ text: 'A AND C' }, 'A AND B AND C').values).toBe('')
  })
})

describe('clicks and settings', () => {
  it('hide a gate or blank a value without moving anything', () => {
    const before = make({ values: '101' })
    const after = make({ values: '101', blank: ['g1', 'i2', 'w1'] })
    expect(after.gates[0]).toMatchObject({ hidden: true, bubble: null })
    expect(after.gates[0].labels[0].text).toBe('?')
    expect(after.values.filter((v) => v.blank).map((v) => v.key).sort()).toEqual(['i2', 'w1'])
    expect([after.width, after.height, after.values.map((v) => v.x)]).toEqual([before.width, before.height, before.values.map((v) => v.x)])
  })
  it('never name a hidden gate', () => {
    expect(make({ labels: 'names', blank: ['g1'] }).gates[0].labels.map((l) => l.text)).toEqual(['?'])
  })
  it('ignore keys the figure no longer has', () => {
    expect(make({ blank: ['g9', 'w14', 'zz'] })).toEqual(make({}))
  })
  it('leave only the inputs and outputs in an empty box', () => {
    const f = make({ text: FULL_ADDER, show: 'empty' })
    expect([f.gates.length, f.segments.length, f.dots.length, f.labels.length]).toEqual([0, 0, 6, 6])
  })
  it('come back from the page address', () => {
    const s = settings.tidy({ text: FULL_ADDER, show: 'boxed', symbols: 'rect', labels: 'numbers', values: '101', blank: ['g2', 'w1'], labelSize: 'large' })
    expect(settings.fromParams(new URLSearchParams(settings.toQuery(s)))).toEqual(s)
    expect(settings.toQuery(settings.defaults)).toBe('')
    expect(settings.fromParams(new URLSearchParams('values=12&show=x&blank=%3Cb%3E')).values).toBe('')
  })
})
