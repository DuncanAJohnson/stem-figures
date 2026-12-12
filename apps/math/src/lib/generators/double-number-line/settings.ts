// Every choice the teacher makes, with its default. The page address carries
// any non-default values so a double number line can be bookmarked or shared.
//
// Every line has the same number of equal intervals, and each line has its own
// start and count-by, so the ticks always line up and every pair of numbers
// one above the other is the same ratio. What each tick shows on each line
// (its number, a blank box, a ?, or nothing) is kept as one letter per tick,
// "nnbqx", so it stays with its tick as the line's numbers change.
// readLines() works out what the settings mean.

import { CAPS, type Cap } from '$shared/graph/caps'
import { fmt, numberLabel, numberingOf, type Label, type Numbering } from '$shared/graph/numbering'
import { cleanLabelSize, type LabelSize } from '$shared/labelSize'
import { COLORS } from '$lib/shared/rowStyle.js'
import { parseNumber } from '$lib/shared/math.js'

export { CAPS }
export const INK = COLORS.black
/** The marked pair's dashed line or ring. */
export const MARK_INK = COLORS.blue
/** Answers written in the answer key. */
export const ANSWER_INK = COLORS.red

export const MIN_LINES = 2
export const MAX_LINES = 3
export const MIN_INTERVALS = 1
export const MAX_INTERVALS = 20

/** The equal parts typed in the panel, as a whole number from 1 to 20; null for anything that isn't a number, so the figure keeps what it had. */
export function typedParts(v: unknown): number | null {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''))
  return Number.isFinite(n) ? clamp(Math.round(n), MIN_INTERVALS, MAX_INTERVALS) : null
}

/** How a line's numbers are written: plain, with % after them, or with $ before them. */
export const FORMATS = { number: 'Number', percent: 'Percent', money: 'Money' } as const
export type Format = keyof typeof FORMATS

/** What a tick shows on a line: its number, a blank box, a ?, or nothing. */
export const SHOWS = { n: 'Number', b: 'Blank box', q: '?', x: 'Nothing' } as const
export type Show = keyof typeof SHOWS
/** Clicking a tick's number on the figure moves it on to the next of these. */
export const NEXT_SHOW: Record<Show, Show> = { n: 'b', b: 'q', q: 'x', x: 'n' }

/** How the marked pairs are linked: a dashed line between the lines, or a ring around the pair. */
export const MARK_STYLES = { dashed: 'Dashed line', ring: 'Ring' } as const
export type MarkStyle = keyof typeof MARK_STYLES

/** One line: its label on the left, where it starts, what it counts by, how its numbers are written, and what each tick shows. */
export type Line = { label: string; start: string; step: string; format: Format; shows: string }

export type Settings = {
  lines: Line[]
  /** how many equal parts the lines are split into; each line has one more tick than this */
  intervals: number
  /** the answer key: blank boxes and ?s filled in with their numbers */
  answers: boolean
  /** the ticks whose pairs are linked, counting from 0 at the left */
  marked: number[]
  markStyle: MarkStyle
  startCap: Cap
  endCap: Cap
  labelSize: LabelSize
}
/** Settings as they may arrive: from a form, a link, or a preset stored by an older version. */
export type RawSettings = Record<string, any>

/** Each line's defaults, by its place: a recipe's flour and milk, and a third line counting by 1. */
export const LINE_DEFAULTS: Line[] = [
  { label: 'flour (cups)', start: '0', step: '2', format: 'number', shows: '' },
  { label: 'milk (cups)', start: '0', step: '3', format: 'number', shows: '' },
  { label: '', start: '0', step: '1', format: 'number', shows: '' },
]

export const DEFAULT_SETTINGS: Settings = {
  lines: LINE_DEFAULTS.slice(0, 2).map((l) => ({ ...l })),
  intervals: 4,
  answers: false,
  marked: [],
  markStyle: 'dashed',
  startCap: 'none', // a double number line usually starts at 0, with no arrow
  endCap: 'triangle',
  labelSize: 'medium',
}

const text = (v: unknown, fallback: string) => (v === undefined || v === null ? fallback : String(v))
const keyOf = <T extends string>(names: Record<T, string>, v: any, fallback: T): T => (typeof v === 'string' && v in names ? (v as T) : fallback)
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** What each of a line's ticks shows, one letter each, as long as the line has ticks; unknown letters and missing ticks show their numbers. */
export function cleanShows(v: unknown, ticks: number): string {
  const typed = typeof v === 'string' ? v : ''
  return Array.from({ length: ticks }, (_, k) => (typed[k] && typed[k] in SHOWS ? typed[k] : 'n')).join('')
}

/** A line from a form, a link or a stored preset, filling in what's missing from the defaults for its place. */
export function cleanLine(l: any, place: number, ticks: number): Line {
  const d = LINE_DEFAULTS[place] ?? LINE_DEFAULTS[2]
  const r = typeof l === 'object' && l !== null ? l : {}
  return {
    label: text(r.label, d.label),
    start: text(r.start, d.start),
    step: text(r.step, d.step),
    format: keyOf(FORMATS, r.format, d.format),
    shows: cleanShows(r.shows, ticks),
  }
}

/** Tidy raw values (from a form, a link or a stored preset) into usable settings. */
export function cleanSettings(s: RawSettings): Settings {
  const d = DEFAULT_SETTINGS
  const n = Number(s.intervals)
  const intervals = Number.isInteger(n) ? clamp(n, MIN_INTERVALS, MAX_INTERVALS) : d.intervals
  const given: unknown[] = Array.isArray(s.lines) ? s.lines.slice(0, MAX_LINES) : d.lines
  const lines = Array.from({ length: Math.max(MIN_LINES, given.length) }, (_, i) => cleanLine(given[i], i, intervals + 1))
  const marked: unknown[] = Array.isArray(s.marked) ? s.marked : []
  return {
    lines,
    intervals,
    answers: s.answers === true || s.answers === 'true',
    marked: [...new Set(marked.map(Number).filter((k) => Number.isInteger(k) && k >= 0 && k <= intervals))].sort((a, b) => a - b),
    markStyle: keyOf(MARK_STYLES, s.markStyle, d.markStyle),
    startCap: keyOf(CAPS, s.startCap, d.startCap),
    endCap: keyOf(CAPS, s.endCap, d.endCap),
    labelSize: cleanLabelSize(s.labelSize),
  }
}

// ——— The page address ———
// Line i (from 1) is label1, start1, step1, format1 and show1; a third line is
// lines=3. Its shows leave off the numbers at the end (nnbn is nnbnnn on a
// line of six ticks). Only what isn't the default is written.

const LINE_KEYS = { label: 'label', start: 'start', step: 'step', format: 'format', shows: 'show' } as const
const SCALARS = ['intervals', 'answers', 'markStyle', 'startCap', 'endCap', 'labelSize'] as const

export function settingsToQuery(s: Settings): string {
  const params = new URLSearchParams()
  if (s.lines.length !== DEFAULT_SETTINGS.lines.length) params.set('lines', String(s.lines.length))
  s.lines.forEach((line, i) => {
    const d = LINE_DEFAULTS[i] ?? LINE_DEFAULTS[2]
    for (const [key, name] of Object.entries(LINE_KEYS) as [keyof Line, string][]) {
      const v = key === 'shows' ? line.shows.replace(/n+$/, '') : line[key]
      if (v !== d[key]) params.set(`${name}${i + 1}`, v)
    }
  })
  for (const key of SCALARS) {
    if (s[key] !== DEFAULT_SETTINGS[key]) params.set(key, String(s[key]))
  }
  if (s.marked.length) params.set('mark', s.marked.join(','))
  return params.toString()
}

export function settingsFromParams(params: URLSearchParams): Settings {
  const count = clamp(Number(params.get('lines')) || MIN_LINES, MIN_LINES, MAX_LINES)
  const lines = Array.from({ length: count }, (_, i) => {
    const line: Record<string, string> = {}
    for (const [key, name] of Object.entries(LINE_KEYS)) {
      const v = params.get(`${name}${i + 1}`)
      if (v !== null) line[key] = v
    }
    return line
  })
  const s: RawSettings = { lines, marked: (params.get('mark') ?? '').split(',').filter(Boolean) }
  for (const key of SCALARS) if (params.has(key)) s[key] = params.get(key)
  return cleanSettings(s)
}

/** Do two settings draw the same figure? */
export const sameFigure = (a: RawSettings, b: RawSettings) => settingsToQuery(cleanSettings(a)) === settingsToQuery(cleanSettings(b))

// ——— Reading the lines ———

/** Thousands commas in a written number: 1000 is 1,000 and −12500.75 is −12,500.75; digits after a decimal point are left alone. */
export const withCommas = (t: string) => t.replace(/(^|[^.\d])(\d{4,})/g, (_, before: string, digits: string) => before + digits.replace(/\B(?=(\d{3})+$)/g, ','))

/** A number as it's written on a line: in its numbering, after a $ or before a %, with thousands commas. */
export function valueLabel(v: number, format: Format, numbering: Numbering): Label {
  if (format === 'percent') return { text: withCommas(`${fmt(v)}%`) }
  if (format === 'money') {
    const cents = Math.round(Math.abs(v) * 100)
    const amount = cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100)
    return { text: withCommas(`${v < 0 && cents ? '−' : ''}$${amount}`) }
  }
  const l = numberLabel(v, numbering)
  return l.text !== undefined ? { text: withCommas(l.text) } : { ...l, num: withCommas(l.num), den: withCommas(l.den) }
}

/** The same, on one line of text: 3/4, $7, 140%. */
export const valueText = (v: number, format: Format, numbering: Numbering) => {
  const l = valueLabel(v, format, numbering)
  return l.text ?? `${l.sign}${l.num}/${l.den}`
}

/** One line, read: its numbers at every tick, how they're written, and anything to fix in its start or count-by. */
export type ReadLine = {
  values: number[]
  numbering: Numbering
  format: Format
  shows: Show[]
  problems: { start: string | null; step: string | null }
}

/** What a blank or ? on the figure stands for, for the answer key. */
export type Blank = { line: number; tick: number; text: string }

/**
 * What the settings mean: each line's numbers at every tick, written the way
 * its start and count-by were typed (fractions as fractions), and anything the
 * teacher should fix, as messages for the settings panel; and every blank box
 * and ? with the number it stands for. A line whose start or count-by can't
 * be used counts 0, 1, 2… so there is always a figure.
 */
export function readLines(s: Settings): { lines: ReadLine[]; blanks: Blank[] } {
  const lines = s.lines.map((line): ReadLine => {
    const problems: ReadLine['problems'] = { start: null, step: null }
    const start = parseNumber(line.start)
    const step = parseNumber(line.step)
    if (start === null) problems.start = 'Type a number, like 0, 2.5 or 1/2.'
    if (step === null) problems.step = 'Type a number, like 3, 0.5 or 1/4.'
    else if (step <= 0) problems.step = 'Count by a number bigger than 0.'
    const ok = !problems.start && !problems.step
    const a = ok ? start! : 0
    const b = ok ? step! : 1
    return {
      values: Array.from({ length: s.intervals + 1 }, (_, k) => Number((a + k * b).toPrecision(12))),
      numbering: ok ? numberingOf(line.start, line.step) : 'decimal',
      format: line.format,
      shows: [...line.shows] as Show[],
      problems,
    }
  })
  const blanks = lines.flatMap((l, i) =>
    l.shows.flatMap((show, k) => (show === 'b' || show === 'q' ? [{ line: i, tick: k, text: valueText(l.values[k], l.format, l.numbering) }] : [])),
  )
  return { lines, blanks }
}

/** A line's name for the panel and the answer key: its label, or Line 2. */
export const lineName = (s: Settings, i: number) => s.lines[i].label.trim() || `Line ${i + 1}`

/** The answer key, one line per blank: "milk (cups): 9, lined up with 6 on flour (cups)". */
export function answerLines(s: Settings): string[] {
  const { lines, blanks } = readLines(s)
  return blanks.map(({ line, tick, text }) => {
    const others = lines.flatMap((l, j) => (j === line ? [] : [`${valueText(l.values[tick], l.format, l.numbering)} on ${lineName(s, j)}`]))
    return `${lineName(s, line)}: ${text}, lined up with ${others.join(' and ')}`
  })
}
