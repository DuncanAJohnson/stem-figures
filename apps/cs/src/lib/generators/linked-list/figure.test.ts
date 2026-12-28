import { describe, expect, it } from 'vitest'
import { textWidth } from '$lib/shared/text'
import { marksKeeper } from '$lib/shared/typedList'
import { LABEL_SCALE } from '$shared/labelSize'
import { buildFigure, splitRows, type Figure } from './figure'
import { settings, type Settings } from './settings'
import { moveMarks, moveRow, readChange, readItems, storeList, storedOrder } from './store'

const make = (s: Partial<Settings>) => settings.tidy({ ...settings.defaults, ...s })
const fig = (s: Partial<Settings>) => buildFigure(make(s))
const line = (f: Figure, key: string) => f.lines.find((l) => l.key === key)
const spot = (f: Figure, key: string) => f.spots.find((p) => p.key === key)
const EIGHT = '1, 2, 3, 4, 5, 6, 7, 8'

// The same shuffles every run.
let seed = 7
const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n
function shuffled(text: string) {
  const list = [...text]
  for (let i = list.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list.join('')
}

describe('reading items', () => {
  it('reads items, and ignores a comma at the end', () => {
    expect(readItems(' 12, 25 ,31,')).toEqual({ items: ['12', '25', '31'], problems: [] })
    expect(readItems('  ')).toEqual({ items: [], problems: [] })
    expect(readItems(' , ,').items).toEqual([])
  })
  it('splits at commas, tabs, semicolons, lines and the spaces between numbers', () => {
    for (const t of ['12 25 31', '12\t25\t31', '12; 25; 31', '12\n25\n31\n', '12,\t25,\t31\t']) expect(readItems(t)).toEqual({ items: ['12', '25', '31'], problems: [] })
    for (const t of ['New York, Rio', 'New York\tRio', 'New York; Rio']) expect(readItems(t).items).toEqual(['New York', 'Rio'])
    expect(readItems('New York').items).toEqual(['New York'])
    expect(readItems('12\t\t31')).toMatchObject({ items: ['12', '31'], problems: [expect.any(String)] })
  })
  it('explains what it can’t draw, and draws the rest', () => {
    expect(readItems('1,,2')).toMatchObject({ items: ['1', '2'], problems: [expect.stringContaining('nothing typed between')] })
    expect(readItems(`${EIGHT}, 9`)).toMatchObject({ items: EIGHT.split(', '), problems: ['Only the first 8 items are drawn.'] })
    expect(readItems('x'.repeat(30))).toMatchObject({ items: ['x'.repeat(16)], problems: [expect.stringContaining('cut off')] })
  })
  it('keeps the change inside the list', () => {
    expect(readChange(make({ change: 'insert', at: 8 }), 3)).toEqual({ kind: 'insert', at: 3 })
    expect(readChange(make({ change: 'insert', at: 1 }), 0)).toEqual({ kind: 'insert', at: 0 })
    expect(readChange(make({ change: 'delete', at: 0 }), 3)).toEqual({ kind: 'delete', at: 1 })
    expect(readChange(make({ change: 'delete' }), 0)).toBeUndefined()
  })
})

describe('the stored table', () => {
  it('has pointers that lead through the list, whatever the order', () => {
    for (let run = 0; run < 300; run++) {
      const items = Array.from({ length: random(9) }, (_, i) => `v${i}`)
      const free = String(random(5)) as Settings['free']
      const s = make({ items: items.join(','), free, order: shuffled('01234567abcd').slice(0, random(13)) })
      const { rows, start, free: freeStart } = storeList(s, items)
      expect(rows).toHaveLength(items.length + Number(free))
      const follow = (from: number | undefined) => {
        const seen: number[] = []
        for (let at = from; at !== undefined && seen.length < 20; at = rows[at].next) {
          expect(rows[at].prev).toBe(seen.at(-1))
          seen.push(at)
        }
        return seen
      }
      expect(follow(start).map((i) => rows[i].data)).toEqual(items)
      expect(follow(freeStart).map((i) => rows[i].data)).toEqual(Array(Number(free)).fill(''))
      expect(new Set([...follow(start), ...follow(freeStart)]).size).toBe(rows.length)
      // What's printed is what was worked out.
      const table = buildFigure({ ...s, view: 'table' }).table!.layout
      const printed = Object.fromEntries(table.cells.filter((c) => c.key).map((c) => [c.key, c.text]))
      rows.forEach((r) => expect(printed[`tp${r.id}`]).toBe(r.next === undefined ? '−1' : String(r.next)))
    }
  })
  it('matches the spec’s example', () => {
    const { rows, start } = storeList(make({ order: '1023' }), ['Iron', 'Neon', 'Zinc', 'Gold'])
    expect(rows.map((r) => [r.data, r.next])).toEqual([['Neon', 2], ['Iron', 0], ['Zinc', 3], ['Gold', undefined]])
    expect(start).toBe(1)
  })
  it('moves a row by one, and forgets the order when it’s list order again', () => {
    const s = make({ free: '1' })
    const order = moveRow(s, 3, 0, 1)
    expect(order).toBe('102a')
    expect(moveRow({ ...s, order }, 3, 1, -1)).toBe('')
    expect(moveRow(s, 3, 0, -1)).toBe('')
    expect(moveRow(s, 3, 3, 1)).toBe('')
    expect(storedOrder({ ...s, order: '7b1a' }, 3)).toEqual(['1', 'a', '0', '2'])
  })
  it('has both pointer columns when links go both ways, and a free pointer only with free nodes', () => {
    expect(fig({ view: 'table', links: 'both' }).table!.layout.cells.slice(0, 3).map((c) => c.text)).toEqual(['Data', 'Previous pointer', 'Next pointer'])
    expect(spot(fig({ view: 'table' }), 'tf')).toBeUndefined()
    expect(spot(fig({ view: 'table', free: '2' }), 'tf')?.name).toContain('3')
  })
})

describe('the null sign', () => {
  const signs = (f: Figure) => [...new Set(Object.values(f.nulls))]
  it('is Ø in the boxes and −1 in the table until one is picked for both', () => {
    expect(signs(fig({}))).toEqual(['empty'])
    expect(signs(fig({ view: 'table' }))).toEqual(['minus'])
    expect(signs(fig({ view: 'both' }))).toEqual(['empty', 'minus'])
    expect(signs(fig({ view: 'both', free: '1', links: 'both', nul: 'word' }))).toEqual(['word'])
  })
  it('is in the start pointer of an empty list', () => {
    expect(Object.keys(fig({ items: '' }).nulls)).toEqual(['ps'])
    expect(Object.keys(fig({ items: '', view: 'table' }).nulls)).toEqual(['ts'])
  })
})

describe('a change', () => {
  const styles = (f: Figure) => Object.fromEntries(f.lines.map((l) => [l.key, l.dashed ? 'old' : l.width > 2 ? 'new' : 'plain']))
  it('inserts in the middle, at the front and at the end', () => {
    expect(styles(fig({ change: 'insert' }))).toEqual({ ps: 'plain', p0: 'old', np0: 'new', p1: 'plain', pn: 'new' })
    expect(styles(fig({ change: 'insert', at: 0 }))).toEqual({ ps: 'old', nps: 'new', p0: 'plain', p1: 'plain', pn: 'new' })
    const end = fig({ change: 'insert', at: 3 })
    expect(styles(end)).toEqual({ ps: 'plain', p0: 'plain', p1: 'plain', np2: 'new' })
    expect(Object.keys(end.nulls)).toEqual(['p2', 'pn'])
    expect(end.crosses).toHaveLength(1)
  })
  it('deletes from the middle, the front and the end', () => {
    expect(styles(fig({ change: 'delete', at: 2 }))).toEqual({ ps: 'plain', p0: 'old', np0: 'new', p1: 'plain' })
    expect(styles(fig({ change: 'delete', at: 1 }))).toEqual({ ps: 'old', nps: 'new', p0: 'plain', p1: 'plain' })
    const end = fig({ change: 'delete', at: 3 })
    expect(styles(end)).toEqual({ ps: 'plain', p0: 'plain', p1: 'old' })
    expect(Object.keys(end.nulls)).toEqual(['np1', 'p2'])
    expect(Object.keys(fig({ items: 'a', change: 'delete' }).nulls)).toEqual(['nps', 'p0'])
  })
  it('crosses out both old links and draws both new ones, both ways', () => {
    expect(styles(fig({ links: 'both', change: 'insert' }))).toMatchObject({ p0: 'old', q1: 'old', np0: 'new', nq1: 'new', pn: 'new', qn: 'new' })
    expect(styles(fig({ links: 'both', change: 'delete', at: 2 }))).toMatchObject({ p0: 'old', q2: 'old', np0: 'new', nq2: 'new', p1: 'plain', q1: 'plain' })
  })
})

describe('the layout', () => {
  it('splits rows evenly, but not where a change is drawn', () => {
    expect(splitRows(8, 8)).toEqual([8])
    expect(splitRows(8, 7)).toEqual([4, 4])
    expect(splitRows(7, 4)).toEqual([4, 3])
    expect(splitRows(8, 7, [4])).toEqual([5, 3])
    expect(splitRows(8, 3, [3, 4])).toEqual([2, 3, 3])
    expect(splitRows(0, 3)).toEqual([0])
  })
  it('keeps text at 9 points or more when printed 7.5 inches wide', () => {
    for (const labelSize of ['small', 'medium', 'large'] as const) {
      const f = fig({ items: EIGHT, labelSize })
      expect((f.labels.find((l) => l.text === '1')!.size * 720) / f.width).toBeGreaterThan(11.5)
    }
  })

  it('never prints a larger label size smaller', () => {
    const printed = (s: Partial<Settings>) => {
      const f = fig(s)
      return LABEL_SCALE[s.labelSize!] * Math.min(1, 720 / f.width)
    }
    for (const items of [EIGHT, '1, 2, 3, 4, 5, 6', '12, 25, 31, 47, 58, 60, 71', 'Constantinople, Rio, Wagga Wagga WWW, Ouagadougou, Bo'])
      for (const links of ['one', 'both'] as const)
        for (const change of ['none', 'insert', 'delete'] as const)
          for (const view of ['boxes', 'both'] as const)
            for (const at of [1, 3, 5]) {
              const sizes = (['small', 'medium', 'large'] as const).map((labelSize) => printed({ items, links, change, at, view, labelSize }))
              expect(sizes, JSON.stringify({ items, links, change, view, at })).toEqual([...sizes].sort((a, b) => a - b))
            }
  })

  const every: Partial<Settings>[] = []
  for (const items of ['', 'a', '12, 25', EIGHT, 'Constantinople, Rio, Wagga Wagga WWW, Ouagadougou, Bo, Cy, Di, Ed'])
    for (const links of ['one', 'both'] as const)
      for (const labelSize of ['small', 'large'] as const)
        for (const nul of ['auto', 'word'] as const)
          for (const change of ['none', 'insert', 'delete'] as const)
            for (const at of change === 'none' ? [0] : [0, 1, 2, 4, 5, 8]) every.push({ items, links, labelSize, nul, change, at, free: '2', start: 'StartPointer1234' })

  it('never runs an arrow through text or a node, or over another arrow', () => {
    for (const s of every) {
      const f = fig(s)
      const words = f.labels.map((l) => {
        const w = textWidth(l.text, l.size, l.bold)
        return { what: l.text, x: l.anchor === 'start' ? l.x : l.x - w / 2, y: l.y - l.size * 0.36, w, h: l.size * 0.72 }
      })
      const segments = f.lines.flatMap((l) => l.points.slice(1).map((b, i) => ({ key: l.key, a: l.points[i], b, first: i === 0 })))
      const span = (g: (typeof segments)[0]) => ({ x: Math.min(g.a[0], g.b[0]), y: Math.min(g.a[1], g.b[1]), w: Math.abs(g.a[0] - g.b[0]), h: Math.abs(g.a[1] - g.b[1]) })
      const meet = (p: { x: number; y: number; w: number; h: number }, q: typeof p) => p.x < q.x + q.w - 0.01 && q.x < p.x + p.w - 0.01 && p.y < q.y + q.h - 0.01 && q.y < p.y + p.h - 0.01
      for (const g of segments) {
        const around = { x: span(g).x - 0.5, y: span(g).y - 0.5, w: span(g).w + 1, h: span(g).h + 1 }
        for (const w of words) expect(meet(around, w), `${g.key} over ${w.what} in ${JSON.stringify(s)}`).toBe(false)
        // Only an arrow's first stretch may be inside a box: its own pointer box.
        if (!g.first) for (const b of f.boxes) expect(meet({ ...around, x: around.x + 0.6, y: around.y + 0.6, w: Math.max(0, around.w - 1.2) + 0.02, h: Math.max(0, around.h - 1.2) + 0.02 }, b), `${g.key} in a box in ${JSON.stringify(s)}`).toBe(false)
        for (const o of segments) {
          const sameDot = g.first && o.first && g.a[0] === o.a[0] && g.a[1] === o.a[1]
          if (o.key !== g.key && !sameDot) expect(meet(around, { x: span(o).x - 0.5, y: span(o).y - 0.5, w: span(o).w + 1, h: span(o).h + 1 }), `${g.key} over ${o.key} in ${JSON.stringify(s)}`).toBe(false)
        }
      }
    }
  })
  it('ends every arrow on the edge of a node', () => {
    for (const s of every) {
      const f = fig(s)
      for (const l of f.lines) {
        const [x, y] = l.points.at(-1)!
        const near = (p: number, q: number) => Math.abs(p - q) < 0.01
        const on = f.boxes.some((b) => ((near(x, b.x) || near(x, b.x + b.w)) && y >= b.y && y <= b.y + b.h) || ((near(y, b.y) || near(y, b.y + b.h)) && x >= b.x && x <= b.x + b.w))
        expect(on, `${l.key} in ${JSON.stringify(s)}`).toBe(true)
      }
    }
  })
})

describe('blanking', () => {
  it('hides a part without moving anything, and ignores parts that aren’t there', () => {
    const before = fig({ view: 'both', free: '1' })
    const after = fig({ view: 'both', free: '1', blank: ['d0', 'p0', 'p7', 'td1', 'tp2', 'zz'] })
    expect([after.width, after.height]).toEqual([before.width, before.height])
    expect(line(after, 'p0')).toBeUndefined()
    expect(after.labels.filter((l) => l.text === '12')).toHaveLength(0)
    expect(after.spots.filter((p) => p.on).map((p) => p.key).sort()).toEqual(['d0', 'p0', 'td1', 'tp2'])
    expect(after.label).toContain('blank')
  })
  it('gives every clickable part its own key', () => {
    for (const change of ['none', 'insert', 'delete'] as const) {
      const all = fig({ view: 'both', links: 'both', free: '4', change, at: 2 }).spots.map((p) => p.key)
      expect(new Set(all).size).toBe(all.length)
    }
  })
})

describe('editing the items', () => {
  const marks = { blank: ['d1', 'np1', 'pa', 'ps', 'tp1'], order: '102a', free: '1' as const, change: 'delete' as const, at: 2 }
  it('keeps blanks, stored rows and the change with their items', () => {
    expect(moveMarks(marks, '12, 25, 31', '5, 12, 25, 31')).toEqual({ ...marks, blank: ['d2', 'np2', 'pa', 'ps', 'tp2'], order: '213a', at: 3 })
    expect(moveMarks(marks, '12, 25, 31', '12, 26, 31')).toEqual(marks)
    expect(moveMarks(marks, '12, 25, 31', '25, 31')).toEqual({ ...marks, blank: ['d0', 'np0', 'pa', 'ps', 'tp0'], order: '', at: 1 })
  })
  it('drops what belonged to an item that’s gone', () => {
    expect(moveMarks(marks, '12, 25, 31', '12, 31')).toEqual({ ...marks, blank: ['pa', 'ps'], order: '', change: 'none', at: 1 })
    expect(moveMarks({ ...marks, change: 'insert' }, '12, 25, 31', '12, 31')).toMatchObject({ change: 'insert', at: 1 })
    expect(moveMarks({ ...marks, change: 'insert' }, '12, 25, 31', '7, 8')).toMatchObject({ change: 'insert', at: 0 })
    expect(moveMarks({ ...marks, change: 'none', at: 1 }, '12, 25, 31', '7, 8')).toMatchObject({ change: 'none', at: 1 })
  })
  it('keeps every mark on its own value as values are typed and taken out', () => {
    for (let run = 0; run < 400; run++) {
      // Every value is different, so a mark on another one shows.
      let values = Array.from({ length: 1 + random(6) }, (_, i) => String(100 + i))
      let text = values.join(', ')
      const on = random(values.length)
      const value = values[on]
      const keep = marksKeeper(moveMarks)
      let now: Parameters<typeof keep>[0] = { blank: [`d${on}`], order: shuffled('012345'), free: '0', change: 'delete', at: on + 1 }
      const type = (next: string) => {
        now = keep(now, text, next)
        text = next
      }
      for (let edit = 0; edit < 4; edit++) {
        const i = random(values.length)
        const start = values.slice(0, i).join(', ').length + (i ? 2 : 0)
        if (random(2) && values.length > 1 && values[i] !== value) {
          // Backspace over a value and its comma, a letter at a time.
          const last = i === values.length - 1
          const [from, count] = last ? [start - 2, values[i].length + 2] : [start, values[i].length + 2]
          for (let n = count - 1; n >= 0; n--) type(text.slice(0, from + n) + text.slice(from + n + 1))
          values = values.filter((_, j) => j !== i)
        } else if (values.length < 8) {
          const fresh = String(200 + run + edit * 1000)
          for (const [n, ch] of [...`${fresh}, `].entries()) type(text.slice(0, start + n) + ch + text.slice(start + n))
          values.splice(i, 0, fresh)
        }
        expect(text).toBe(values.join(', '))
        expect(now.blank.map((k) => values[Number(k[1])])).toEqual([value])
        expect([now.change, values[now.at - 1]]).toEqual(['delete', value])
      }
    }
  })
})

describe('the address', () => {
  it('keeps every setting', () => {
    const s = make({ items: 'Ada, Bo & Cy', view: 'both', links: 'both', free: '3', change: 'insert', value: 'é', at: 0, order: '1a0', start: 'Start', freeName: '', nul: 'slash', blank: ['np0', 'tp1'], labelSize: 'large' })
    expect(settings.fromParams(new URLSearchParams(settings.toQuery(s)))).toEqual(s)
    expect(settings.toQuery(settings.defaults)).toBe('')
  })
  it('ignores nonsense', () => {
    const s = settings.fromParams(new URLSearchParams('order=9zz11a&free=9&at=99&change=swap&blank=%3Cb%3E'))
    expect(s).toMatchObject({ order: '1a', free: '0', at: 8, change: 'none', blank: [] })
  })
})
