// Every choice the teacher makes on the Tape Diagram Generator, with its
// default. The page address carries any non-default values, so a figure can
// be bookmarked or shared.
//
// The figure is one or more tapes stacked and lined up on the left, each a
// row of parts. A part is labeled with a number, typed math like x or ?, a
// blank line or nothing, and can be shaded. A tape can have a thick divider
// every few parts, for wholes split into fourths or groups of x + 3. Braces
// go over or under any run of parts on a tape, or down the right side across
// several tapes, each with its own label, drawn as a curly brace or as a box
// against the tape (the whole bar of a bar model), which can be shaded too.
//
// In the page address each tape is one value (tape=Boys|group=4), each part
// one (part=x|tape=1|shade=hatch), each brace one
// (brace=0-2|side=below|label=27|style=box) and each typed size one (size=x|7).
// Parts used to have a dashed outline; an old address with dashed=1 still
// opens, drawn solid.

import { cleanLabelSize, type LabelSize } from '$shared/labelSize'

export const MAX_TAPES = 5
export const MAX_PARTS = 24
export const MAX_BRACES = 8
export const MAX_GROUP = 12

/** How a label is shown: as typed, a blank line for students, or not at all. */
export const LABEL_MODES = { text: 'Text', blank: 'Blank line', none: 'None' } as const
export type LabelMode = keyof typeof LABEL_MODES

/** How a part is shaded: light colors, or patterns that survive a black-and-white copier. */
export const SHADES = { none: 'None', gray: 'Gray', blue: 'Blue', yellow: 'Yellow', hatch: 'Hatching', dots: 'Dots', cross: 'Cross-hatching' } as const
export type Shade = keyof typeof SHADES

/** Where a brace goes: over or under parts of one tape, or down the right side across tapes. */
export const SIDES = { above: 'Above', below: 'Below', right: 'Right side' } as const
export type Side = keyof typeof SIDES

/** How a brace is drawn: a curly brace, or a box right against the tape. */
export const BRACE_STYLES = { curly: 'Curly brace', box: 'Box' } as const
export type BraceStyle = keyof typeof BRACE_STYLES

/** How long parts are drawn: from their numbers, or all the same. */
export const SCALES = { scale: 'To scale', equal: 'Equal parts' } as const
export type Scale = keyof typeof SCALES

/** How tapes compare: one unit length for every tape, or every tape stretched to the same length. */
export const ALIGNS = { unit: 'Same unit on every tape', width: 'Every tape the same length' } as const
export type Align = keyof typeof ALIGNS

export type Part = { label: string; mode: LabelMode; shade: Shade }
/** A tape: its name on the left, its parts, and a thick divider every `group` parts (0 for none). */
export type Tape = { name: string; parts: Part[]; group: number }
/**
 * A brace. Above or below: from part `from` to part `to` of tape `tape`, both
 * included. On the right: from tape `from` to tape `to`. A box is shaded
 * with `shade`; a curly brace has none.
 */
export type Brace = { side: Side; tape: number; from: number; to: number; label: string; mode: LabelMode; style: BraceStyle; shade: Shade }
/** How long the parts labeled `label` are drawn (a letter, ?, or '' for empty parts), when they have no number of their own. */
export type Size = { label: string; size: string }

export type Settings = {
  tapes: Tape[]
  braces: Brace[]
  sizes: Size[]
  scale: Scale
  align: Align
  /** an equation or question written under the tapes */
  caption: string
  captionMode: LabelMode
  labelSize: LabelSize
}
export type RawSettings = Record<string, any>

export const newPart = (label = '', more: Partial<Part> = {}): Part => ({ label, mode: 'text', shade: 'none', ...more })
export const newTape = (labels: string[] = [''], name = ''): Tape => ({ name, parts: labels.map((l) => newPart(l)), group: 0 })
export const newBrace = (side: Side, tape: number, from: number, to: number, label = '', more: Partial<Brace> = {}): Brace => ({ side, tape, from, to, label, mode: 'text', style: 'curly', shade: 'none', ...more })

export const DEFAULT_SETTINGS: Settings = {
  tapes: [{ name: '', parts: [newPart('45'), newPart('?', { shade: 'gray' })], group: 0 }],
  braces: [newBrace('above', 0, 0, 1, '120')],
  sizes: [],
  scale: 'scale',
  align: 'unit',
  caption: '',
  captionMode: 'text',
  labelSize: 'medium',
}

const PART_DEFAULTS: Part = newPart()
const BRACE_DEFAULTS = { side: 'above', tape: 0, label: '', mode: 'text', style: 'curly', shade: 'none' }

const str = (v: unknown, max: number) => (v === undefined || v === null ? '' : String(v).slice(0, max))
const num = (v: unknown, fallback: number) => (v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : fallback)
const keyOf = <T extends string>(names: Record<T, string>, v: unknown, fallback: T): T => (typeof v === 'string' && v in names ? (v as T) : fallback)
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** What sizes a part: its label as typed, trimmed. */
export const sizeKey = (p: Pick<Part, 'label'>) => p.label.trim()

/**
 * A label's number, if it is one: 12, 2.5, 3/4, 3 1/2, 10% or $1,200 (the
 * % and $ are only marks). Anything else, or 0 or less, is null.
 */
export function valueOf(label: string): number | null {
  const t = label.trim().replace(/[−–]/g, '-').replace(/[$%,\s]+$/g, '').replace(/^\$/, '').replace(/,(?=\d{3}\b)/g, '')
  if (!t) return null
  let v: number | null = null
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(t)
  const frac = /^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(t)
  if (mixed) v = Number(mixed[3]) ? Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]) : null
  else if (frac) v = Number(frac[2]) ? Number(frac[1]) / Number(frac[2]) : null
  else if (/^-?\d*\.?\d+$/.test(t)) v = Number(t)
  return v !== null && Number.isFinite(v) && v > 0 ? v : null
}

/** The labels whose parts have no number to size them (x, ?, '' for empty parts), in the order they first appear. */
export function unknownLabels(tapes: Tape[]): string[] {
  const out: string[] = []
  for (const t of tapes) for (const p of t.parts) if (valueOf(p.label) === null && !out.includes(sizeKey(p))) out.push(sizeKey(p))
  return out
}

function cleanPart(p: any): Part {
  return {
    label: str(p?.label, 40),
    mode: keyOf(LABEL_MODES, p?.mode, 'text'),
    shade: keyOf(SHADES, p?.shade, 'none'),
  }
}

/** Tidy raw values (from a form, a link or a stored preset) into usable settings. */
export function cleanSettings(s: RawSettings): Settings {
  const d = DEFAULT_SETTINGS
  const rawTapes: any[] = Array.isArray(s.tapes) && s.tapes.length ? s.tapes : d.tapes
  const tapes: Tape[] = rawTapes.slice(0, MAX_TAPES).map((t) => {
    const parts = (Array.isArray(t?.parts) ? t.parts : []).slice(0, MAX_PARTS).map(cleanPart)
    if (!parts.length) parts.push(newPart())
    const group = clamp(Math.round(num(t?.group, 0)), 0, MAX_GROUP)
    return { name: str(t?.name, 30), parts, group: group > 1 ? group : 0 }
  })

  // New tapes with no braces or sizes of their own don't take the opening figure's.
  const own = Array.isArray(s.tapes) && s.tapes.length
  const rawBraces: any[] = Array.isArray(s.braces) ? s.braces : own ? [] : d.braces
  const braces: Brace[] = []
  for (const b of rawBraces) {
    if (braces.length >= MAX_BRACES) break
    const side = keyOf<Side>(SIDES, b?.side, 'above')
    let from = Math.round(num(b?.from, -1))
    let to = Math.round(num(b?.to, -1))
    if (from > to) [from, to] = [to, from]
    const tape = side === 'right' ? 0 : Math.round(num(b?.tape, 0))
    if (side !== 'right' && !tapes[tape]) continue
    const last = side === 'right' ? tapes.length - 1 : tapes[tape].parts.length - 1
    if (to < 0 || from > last) continue
    const style = keyOf<BraceStyle>(BRACE_STYLES, b?.style, 'curly')
    braces.push({
      side, tape, from: clamp(from, 0, last), to: clamp(to, 0, last), label: str(b?.label, 40), mode: keyOf(LABEL_MODES, b?.mode, 'text'),
      style, shade: style === 'box' ? keyOf(SHADES, b?.shade, 'none') : 'none',
    })
  }

  // A typed size only for a label that's on the figure without a number, once each.
  const unknown = unknownLabels(tapes)
  const rawSizes: any[] = Array.isArray(s.sizes) ? s.sizes : own ? [] : d.sizes
  const sizes: Size[] = []
  for (const z of rawSizes) {
    const label = str(z?.label, 40).trim()
    const size = str(z?.size, 12).trim()
    if (size && unknown.includes(label) && !sizes.some((o) => o.label === label)) sizes.push({ label, size })
  }

  return {
    tapes,
    braces,
    sizes,
    scale: keyOf(SCALES, s.scale, d.scale),
    align: keyOf(ALIGNS, s.align, d.align),
    caption: str(s.caption ?? d.caption, 80),
    captionMode: keyOf(LABEL_MODES, s.captionMode, d.captionMode),
    labelSize: cleanLabelSize(s.labelSize),
  }
}

/** One value of the page address: the first part, then key=value for anything not the default. */
function joinParts(first: string, values: Record<string, unknown>, defaults: Record<string, unknown>) {
  const parts = Object.entries(values)
    .filter(([k, v]) => v !== defaults[k])
    .map(([k, v]) => `${k}=${typeof v === 'boolean' ? (v ? '1' : '0') : encodeURIComponent(String(v))}`)
  return [encodeURIComponent(first), ...parts].join('|')
}
function splitParts(value: string): [string, Record<string, string>] {
  const [first, ...rest] = String(value).split('|')
  const decode = (t: string) => {
    try {
      return decodeURIComponent(t)
    } catch {
      return t
    }
  }
  const values: Record<string, string> = {}
  for (const part of rest) {
    const i = part.indexOf('=')
    if (i > 0) values[part.slice(0, i)] = decode(part.slice(i + 1))
  }
  return [decode(first), values]
}

const SCALARS = ['scale', 'align', 'caption', 'captionMode', 'labelSize'] as const

export function settingsToQuery(s: Settings): string {
  const d = DEFAULT_SETTINGS
  const params = new URLSearchParams()
  for (const key of SCALARS) if (s[key] !== d[key]) params.set(key, String(s[key]))
  // The tapes, braces and sizes only when they aren't the opening ones; then all of them.
  const figure = (x: Settings) => JSON.stringify([x.tapes, x.braces, x.sizes])
  if (figure(s) !== figure(d)) {
    s.tapes.forEach((t, k) => {
      params.append('tape', joinParts(t.name, { group: t.group }, { group: 0 }))
      for (const p of t.parts) params.append('part', joinParts(p.label, { tape: k, mode: p.mode, shade: p.shade }, { ...PART_DEFAULTS, tape: 0 }))
    })
    for (const b of s.braces) params.append('brace', joinParts(`${b.from}-${b.to}`, { side: b.side, tape: b.tape, label: b.label, mode: b.mode, style: b.style, shade: b.shade }, BRACE_DEFAULTS))
    // No braces or sizes is written, or the figure would open with the default's.
    if (!s.braces.length) params.set('brace', '')
    for (const z of s.sizes) params.append('size', `${encodeURIComponent(z.label)}|${encodeURIComponent(z.size)}`)
    if (!s.sizes.length) params.set('size', '')
  }
  return params.toString()
}

export function settingsFromParams(params: URLSearchParams): Settings {
  const s: RawSettings = structuredClone(DEFAULT_SETTINGS)
  for (const key of SCALARS) if (params.has(key)) s[key] = params.get(key)
  if (params.has('tape')) {
    const tapes = params.getAll('tape').map((v) => {
      const [name, values] = splitParts(v)
      return { name, group: values.group ?? 0, parts: [] as Part[] }
    })
    for (const v of params.getAll('part')) {
      const [label, values] = splitParts(v)
      const t = tapes[Math.round(num(values.tape, 0))]
      t?.parts.push({ ...PART_DEFAULTS, ...values, label } as unknown as Part)
    }
    s.tapes = tapes
  }
  if (params.has('brace')) {
    s.braces = params
      .getAll('brace')
      .filter(Boolean)
      .map((v) => {
        const [range, values] = splitParts(v)
        const [from, to] = range.split('-').map(Number)
        return { ...BRACE_DEFAULTS, ...values, from, to }
      })
  }
  if (params.has('size')) {
    s.sizes = params
      .getAll('size')
      .filter(Boolean)
      .map((v) => {
        const [label, size] = v.split('|').map((t) => {
          try {
            return decodeURIComponent(t)
          } catch {
            return t
          }
        })
        return { label, size: size ?? '' }
      })
  }
  return cleanSettings(s)
}

/** A tape's name for the settings panel: its own, or its place. */
export const tapeName = (s: Settings, t: number) => s.tapes[t]?.name.trim() || `Tape ${t + 1}`

/** Set a tape's number of parts: new parts copy the last one's label, so equal units come out equal. */
export function setPartCount(s: Settings, t: number, count: number): Partial<Settings> {
  const tape = s.tapes[t]
  if (!tape) return {}
  const n = clamp(Math.round(count) || 1, 1, MAX_PARTS)
  const last = tape.parts[tape.parts.length - 1]
  const parts = n <= tape.parts.length ? tape.parts.slice(0, n) : [...tape.parts, ...Array.from({ length: n - tape.parts.length }, () => newPart(last.label, { mode: last.mode }))]
  return { tapes: s.tapes.map((x, k) => (k === t ? { ...x, parts } : x)) }
}

export function addTape(s: Settings): Partial<Settings> {
  if (s.tapes.length >= MAX_TAPES) return {}
  // As many parts as the tape above, empty, for a comparison or a blank tape to fill in.
  const above = s.tapes[s.tapes.length - 1]
  return { tapes: [...s.tapes, newTape(above.parts.map(() => ''))] }
}

/** Remove a tape, with the braces on it; braces on later tapes and across tapes keep to theirs. */
export function removeTape(s: Settings, t: number): Partial<Settings> {
  if (s.tapes.length <= 1) return {}
  const tapes = s.tapes.filter((_, k) => k !== t)
  const shift = (k: number) => (k > t ? k - 1 : k)
  const braces = s.braces.flatMap((b) => {
    if (b.side !== 'right') return b.tape === t ? [] : [{ ...b, tape: shift(b.tape) }]
    const covered = [] as number[]
    for (let k = b.from; k <= b.to; k++) if (k !== t) covered.push(shift(k))
    return covered.length ? [{ ...b, from: covered[0], to: covered[covered.length - 1] }] : []
  })
  return { tapes, braces }
}
