// What an example page says about its figure beyond the caption: the
// generator address that draws it and its answer key, both worked out by the
// generator's own code (its settings and the reading of them it draws from),
// so they can't drift from the figure. Server-only, so example pages don't
// ship every generator's solving to the browser.
//
// It also checks each example: a setting the generator doesn't take as
// written (a misspelled choice, measures that make no triangle) fails the build.

import { settingsFor as solidSettings } from '$lib/generators/3d-shape/settings'
import { partName, radiusOf, readShape } from '$lib/generators/3d-shape/solve'
import * as barGraph from '$lib/generators/bar-graph/settings'
import * as boxPlot from '$lib/generators/box-plot/settings'
import * as dotPlot from '$lib/generators/dot-plot/settings'
import * as doubleLine from '$lib/generators/double-number-line/settings'
import { circleAnswer } from '$lib/generators/circle/answer'
import * as circle from '$lib/generators/circle/settings'
import { pairAnswer } from '$lib/generators/congruent-triangles/answer'
import * as congruent from '$lib/generators/congruent-triangles/settings'
import { buildCumulative } from '$lib/generators/cumulative-frequency/layout'
import * as cumulative from '$lib/generators/cumulative-frequency/settings'
import { parseEquation, readEquations } from '$lib/generators/coordinate-grid/equations'
import * as grid from '$lib/generators/coordinate-grid/settings'
import * as histogram from '$lib/generators/histogram/settings'
import { family as kiteFamily } from '$lib/generators/kite/family'
import { lengthSettings, answerLine as lengthAnswer } from '$lib/generators/length-reading/settings'
import * as mapping from '$lib/generators/mapping-diagram/settings'
import { buildPieChart, hiddenText } from '$lib/generators/pie-chart/layout'
import * as pieChart from '$lib/generators/pie-chart/settings'
import { protractorSettings, answerLine as protractorAnswer } from '$lib/generators/protractor/settings'
import { buildPolar } from '$lib/generators/polar-graph/layout'
import { piecesOf, readRow } from '$lib/generators/polar-graph/polar'
import * as polar from '$lib/generators/polar-graph/settings'
import type { Interval } from '$lib/generators/number-line/inequality'
import { buildCurve } from '$lib/generators/normal-curve/layout'
import { areaOf, unfold } from '$lib/generators/net/layout'
import * as net from '$lib/generators/net/settings'
import { partName as netPartName, readNet } from '$lib/generators/net/solve'
import * as normal from '$lib/generators/normal-curve/settings'
import * as numberLine from '$lib/generators/number-line/settings'
import { family as parallelogramFamily } from '$lib/generators/parallelogram/family'
import { family as rectangleFamily } from '$lib/generators/rectangle/family'
import * as polygon from '$lib/generators/regular-polygon/settings'
import * as scatter from '$lib/generators/scatter-plot/settings'
import * as segment from '$lib/generators/segment-addition/settings'
import { answerLines as similarLines } from '$lib/generators/similar-figures/answer'
import * as similar from '$lib/generators/similar-figures/settings'
import { show as showLength, solve as solveSegments } from '$lib/generators/segment-addition/solve'
import { describeCorrelation, leastSquares } from '$lib/stats/regression'
import * as stemAndLeaf from '$lib/generators/stem-and-leaf/settings'
import * as tableOfValues from '$lib/generators/table-of-values/settings'
import * as tapeDiagram from '$lib/generators/tape-diagram/settings'
import { family as trapezoidFamily } from '$lib/generators/trapezoid/family'
import * as tree from '$lib/generators/tree-diagram/settings'
import * as triangle from '$lib/generators/triangle/settings'
import { buildCenters } from '$lib/generators/triangle-centers/layout'
import * as centers from '$lib/generators/triangle-centers/settings'
import * as twoWay from '$lib/generators/two-way-table/settings'
import { answerLines as unitCubesAnswer } from '$lib/generators/unit-cubes/layout'
import * as unitCubes from '$lib/generators/unit-cubes/settings'
import { unitCircleAnswer } from '$lib/generators/unit-circle/answer'
import * as unitCircle from '$lib/generators/unit-circle/settings'
import * as venn from '$lib/generators/venn-diagram/settings'
import * as shapeParts from '$lib/shapes/parts'
import * as quadKinds from '$lib/shapes/quadrilateral/kinds'
import * as quad from '$lib/shapes/quadrilateral/settings'
import { fmt, niceText, numberingOf } from '$shared/graph/numbering'
import type { Example, ExampleGeneratorId, SettingsById } from './types'

export interface ExampleDetails {
  /** the generator page drawing this figure, e.g. "/triangle?A=30&AB=10" */
  editPath: string
  /** the answer key's heading and lines */
  answer: { heading: string; lines: string[] } | null
}

interface Definition<S> {
  tidy(stored: unknown): S
  toQuery(s: S): string
  fromParams(params: URLSearchParams): S
}

/** Most of Math's generators keep their settings as three functions rather
 *  than one definition; the address is also what tells two figures apart, as
 *  in each generator's page. */
interface SettingsFunctions<S> {
  cleanSettings(s: Record<string, any>): S
  settingsToQuery(s: S): string
  settingsFromParams(params: URLSearchParams): S
}
const definitionOf = <S>(m: SettingsFunctions<S>): Definition<S> => ({
  tidy: (stored) => m.cleanSettings(stored && typeof stored === 'object' ? (stored as Record<string, any>) : {}),
  toQuery: m.settingsToQuery,
  fromParams: m.settingsFromParams,
})

type Answer<S> = (s: S) => ExampleDetails['answer']

/** Typed math as it reads in print: "x>=-2" as x ≥ −2, "y=x^2-4" as y = x² − 4. */
const mathText = (typed: string) =>
  typed
    .replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/!=/g, '≠').replace(/pi/g, 'π').replace(/_n/g, 'ₙ')
    .replace(/\^2/g, '²').replace(/\^3/g, '³')
    .replace(/,/g, ', ')
    .replace(/([^\s(,=<>≤≥≠])([+-])/g, '$1 $2 ')
    .replace(/([=<>≤≥≠])/g, ' $1 ')
    .replace(/-/g, '−')
    .replace(/\s+/g, ' ')
    .trim()

function gridAnswer(s: SettingsById['coordinate-grid']): ExampleDetails['answer'] {
  const axes = grid.readAxes(s)
  const box = { x0: axes.x.start, x1: axes.x.start + axes.x.blocks * axes.x.step, y0: axes.y.start, y1: axes.y.start + axes.y.blocks * axes.y.step }
  const drawn = readEquations(s.equations.map((r) => r.text), box, s.angle)
  const out = s.equations.flatMap((row, i) => {
    const read = parseEquation(row.text, s.angle)
    if (!read) return []
    if (drawn[i]?.problem) throw new Error(`The coordinate grid example can’t draw ${row.text}: ${drawn[i]!.problem}`)
    if (read.points) return [read.points.map((p) => `${p.name ?? ''}(${fmt(p.x)}, ${fmt(p.y)})`).join(', ')]
    const { line } = read
    if (line && Math.abs(line.b) > 1e-12) return [`${mathText(row.text)}: slope ${fmt(-line.a / line.b)}, y-intercept ${fmt(-line.c / line.b)}`]
    return [mathText(row.text)]
  })
  return out.length ? { heading: 'Answer key', lines: out } : null
}

/** A polar graph's rows: each point in x and y too (where a negative r puts it), and the θ range each curve is drawn over. */
function polarAnswer(s: SettingsById['polar-graph']): ExampleDetails['answer'] {
  const unit = polar.angleUnit(s)
  const notes = buildPolar(s).notes
  const angle = (t: number) => (unit === 'degrees' ? niceText(t / (Math.PI / 180), 'degree') : niceText(t, 'pi'))
  const two = (v: number) => fmt(Math.round(v * 100) / 100)
  const out = s.equations.flatMap((row, i) => {
    const read = readRow(row.text, unit)
    if (!read) return []
    if (notes[i]) throw new Error(`The polar graph example can’t draw ${row.text}: ${notes[i]}`)
    const text = mathText(row.text.replace(/theta/g, 'θ'))
    if (read.points) {
      return read.points.map((p) => {
        const away = p.r < 0 ? `, plotted at ${angle((p.t + Math.PI) % (2 * Math.PI))} since r is negative` : ''
        return `${p.name ?? ''}(${fmt(p.r)}, ${angle(p.t)}): x = ${two(p.r * Math.cos(p.t))}, y = ${two(p.r * Math.sin(p.t))}${away}`
      })
    }
    if (read.line !== undefined) return [`${text}: a line through the pole`]
    const range = piecesOf(read.curve!)[0].range
    return [`${text}: drawn for ${angle(range.from)} ≤ θ ≤ ${angle(range.to)}`]
  })
  return out.length ? { heading: 'Answer key', lines: out } : null
}

/** A set of numbers in interval notation: [−2, ∞), (−3, 4], {2}. */
function intervalText(set: Interval[], numbering: Parameters<typeof niceText>[1]) {
  const end = (v: number) => (v === Infinity ? '∞' : v === -Infinity ? '−∞' : niceText(v, numbering))
  if (!set.length) return 'no solution'
  return set
    .map(({ lo, hi }) => (lo.v === hi.v ? `{${end(lo.v)}}` : `${lo.closed ? '[' : '('}${end(lo.v)}, ${end(hi.v)}${hi.closed ? ']' : ')'}`))
    .join(' ∪ ')
}

function numberLineAnswer(s: SettingsById['number-line']): ExampleDetails['answer'] {
  const line = numberLine.readLine(s)
  const out = s.equations.flatMap((row, i) => {
    const read = line.rows[i]
    if (!read) return []
    if (read.problem) throw new Error(`The number line example can’t draw ${row.text}: ${read.problem}`)
    const numbering = numberingOf(row.text)
    const value = (v: number) => niceText(v, numbering)
    if (read.sequence) return [`${mathText(row.text)} for n = ${row.first} to ${row.last}: ${read.points!.map((p) => value(p.v)).join(', ')}`]
    if (read.points) return [read.points.map((p) => (p.label ? `${p.label} = ${value(p.v)}` : value(p.v))).join(', ')]
    return [`${mathText(row.text)}: ${intervalText(read.set!, numbering)}`]
  })
  return out.length ? { heading: 'Answer key', lines: out } : null
}

/** A length as the shapes' labels write it: rounded to the figure's places, with its unit. */
const lengthIn = (s: { unit: string; round: number }) => (v: number) => `${shapeParts.roundTo(v, s.round)}${s.unit.trim() ? ` ${s.unit.trim()}` : ''}`
/** An area's unit, cm², or none. */
const squared = (s: { unit: string }) => (s.unit.trim() ? ` ${s.unit.trim()}²` : '')

function triangleAnswer(s: SettingsById['triangle']): ExampleDetails['answer'] {
  const read = triangle.readTriangle(s)
  const t = read.triangle
  if (!t) throw new Error(`The triangle example makes no triangle: ${read.problem ?? 'a measure can’t be read'}`)
  const name = (v: 'A' | 'B' | 'C') => s[`name${v}`].trim() || v
  const sideName = (side: 'AB' | 'BC' | 'CA') => `${name(side[0] as 'A')}${name(side[1] as 'A')}`
  const length = lengthIn(s)
  // The measures the teacher left for the generator to solve.
  const sides = t.sized ? triangle.SIDES.filter((k) => !s[k].trim()).map((k) => `${sideName(k)} = ${length(t.sides[k])}`) : []
  const angles = triangle.ANGLES.filter((v) => !s[v].trim()).map((v) => `∠${name(v)} = ${shapeParts.roundTo(t.angles[v], s.round)}°`)
  const out = [...sides, ...angles]
  // A height drawn is for area: its length, and the area.
  const area = 0.5 * t.sides.AB * t.sides.CA * Math.sin((t.angles.A * Math.PI) / 180)
  const heights = triangle.HEIGHTS.filter((h) => s[h])
  if (t.sized && heights.length) {
    for (const h of heights) {
      const v = h[1] as 'A' | 'B' | 'C'
      const onto = ({ A: 'BC', B: 'CA', C: 'AB' } as const)[v]
      out.push(`Height from ${name(v)} to ${sideName(onto)} = ${length((2 * area) / t.sides[onto])}`)
    }
    out.push(`Area = ${shapeParts.roundTo(area, s.round)}${squared(s)}`)
  }
  return { heading: 'Answer key', lines: out }
}

function triangleCentersAnswer(s: SettingsById['triangle-centers']): ExampleDetails['answer'] {
  const read = centers.readTriangle(s)
  const t = read.triangle
  if (!t) throw new Error(`The triangle centers example makes no triangle: ${read.problem ?? 'a measure can’t be read'}`)
  const name = (v: 'A' | 'B' | 'C') => s[`name${v}`].trim() || v
  const length = lengthIn(s)
  const { lengths } = buildCenters(s, t, read.given)
  const widest = Math.max(t.angles.A, t.angles.B, t.angles.C)
  const kind = Math.abs(widest - 90) < 1e-6 ? 'right' : widest > 90 ? 'obtuse' : 'acute'
  const o = centers.centerName(s) || 'the center'
  const where = kind === 'acute' ? 'inside the triangle' : kind === 'right' ? (s.center === 'circumcenter' ? 'at the middle of the hypotenuse' : 'at the right angle’s corner') : 'outside the triangle'
  const lines = [`The triangle is ${kind}.`]
  const sized = (id: centers.Segment) => (t.sized && lengths[id] !== undefined ? length(lengths[id]!) : null)
  if (s.center === 'circumcenter') {
    lines.push(`${o} is ${where}, the same distance from every corner.`)
    const r = sized('cA') ?? (t.sized ? length(t.sides.BC / (2 * Math.sin((t.angles.A * Math.PI) / 180))) : null)
    if (r) lines.push(`${o}${name('A')} = ${o}${name('B')} = ${o}${name('C')} = ${r}`)
  } else if (s.center === 'incenter') {
    lines.push(`${o} is inside the triangle, the same distance from every side.`)
    const area = 0.5 * t.sides.AB * t.sides.CA * Math.sin((t.angles.A * Math.PI) / 180)
    if (t.sized) lines.push(`Distance from ${o} to each side = ${length((2 * area) / (t.sides.AB + t.sides.BC + t.sides.CA))}`)
  } else if (s.center === 'centroid') {
    lines.push(`${o} is inside the triangle, two thirds of the way along each median: the part from the corner is twice the part to the midpoint.`)
    const [long, short] = [sized('cA'), s.reach === 'side' ? sized('oBC') : null]
    if (long && short) lines.push(`${name('A')}${o} = ${long}, ${o}${s.pointBC.trim() || 'D'} = ${short}`)
  } else if (s.center === 'orthocenter') {
    lines.push(`${o} is ${where}.`)
  } else {
    for (const m of centers.midsegmentsOf(s)) {
      const side = `${name(m[0] as 'A')}${name(m[1] as 'A')}`
      lines.push(`The midsegment is parallel to ${side} and half as long${t.sized ? `: ${length(t.sides[m] / 2)}` : ''}.`)
    }
  }
  return { heading: 'Answer key', lines }
}

function polygonAnswer(s: SettingsById['regular-polygon']): ExampleDetails['answer'] {
  const read = polygon.readPolygon(s)
  const p = read.polygon
  if (!p) throw new Error(`The regular polygon example can’t be drawn: ${read.problem}`)
  const length = lengthIn(s)
  const perimeter = p.n * p.side
  return {
    heading: 'Answer key',
    lines: [
      `${polygon.polygonName(p.n)}: ${p.n} sides`,
      `Side ${length(p.side)}, apothem ${length(p.apothem)}, radius ${length(p.radius)}`,
      `Each interior angle ${shapeParts.roundTo(p.interior, s.round)}°, central angle ${shapeParts.roundTo(p.central, s.round)}°`,
      `Perimeter ${length(perimeter)}, area ${shapeParts.roundTo((perimeter * p.apothem) / 2, s.round)}${squared(s)}`,
    ],
  }
}

/** A quadrilateral's sides and angles as the generator writes them (as typed
 *  when given, rounded when worked out), any heights and diagonals drawn, and
 *  its perimeter and area. */
function quadrilateralAnswer(s: quad.Settings): ExampleDetails['answer'] {
  const read = quad.readQuadrilateral(s)
  if (!read.shape) throw new Error(`The ${s.kind} example makes no quadrilateral: ${read.problem ?? Object.values(read.problems)[0]}`)
  const { corners, angles, sides } = read.shape
  const kind = quadKinds.kindOf(s.kind)
  const n = quad.names(s)
  const unit = s.unit.trim()
  const round = (v: number) => shapeParts.roundTo(v, s.round)
  const length = (v: number) => `${round(v)}${unit ? ` ${unit}` : ''}`
  const typed = (m: quadKinds.Corner | quadKinds.Side) => {
    const source = kind.equal?.[m as quadKinds.Side] ?? m
    return kind.givens.includes(source) ? shapeParts.pretty(s[source].trim()) : ''
  }
  const side = (k: quadKinds.Side) => `${n[k[0] as quadKinds.Corner]}${n[k[1] as quadKinds.Corner]} = ${typed(k) ? `${typed(k)}${unit ? ` ${unit}` : ''}` : length(sides[k])}`
  const angle = (v: quadKinds.Corner) => `∠${n[v]} = ${typed(v) || round(angles[v])}°`
  const distance = (p: quadKinds.Point, q: quadKinds.Point) => Math.hypot(q[0] - p[0], q[1] - p[1])
  // From a corner straight to the line through A and B.
  const [A, B] = [corners.A, corners.B]
  const toAB = (p: quadKinds.Point) => Math.abs((B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0])) / distance(A, B)
  const area = Math.abs(quadKinds.CORNERS.reduce((sum, v, i) => {
    const [p, q] = [corners[v], corners[quadKinds.CORNERS[(i + 1) % 4]]]
    return sum + p[0] * q[1] - q[0] * p[1]
  }, 0)) / 2
  const perimeter = quadKinds.SIDES.reduce((sum, k) => sum + sides[k], 0)
  const squared = unit === 'units' ? ' square units' : unit ? ` ${unit}²` : ''

  const out = [`Sides: ${quadKinds.SIDES.map(side).join(', ')}`, `Angles: ${quadKinds.CORNERS.map(angle).join(', ')}`]
  const heights = quad.HEIGHTS.filter((h) => s[h])
  const typedHeight = kind.givens.includes('h') ? `${shapeParts.pretty(s.h.trim())}${unit ? ` ${unit}` : ''}` : ''
  if (heights.length) out.push(`Height to ${n.A}${n.B}: ${typedHeight || length(toAB(corners[heights[0][1] as quadKinds.Corner]))}`)
  const diagonals = quad.DIAGONALS.filter((d) => s[d])
  if (diagonals.length) out.push(`Diagonals: ${diagonals.map((d) => `${n[d[1] as quadKinds.Corner]}${n[d[2] as quadKinds.Corner]} = ${length(distance(corners[d[1] as quadKinds.Corner], corners[d[2] as quadKinds.Corner]))}`).join(', ')}`)
  out.push(`Perimeter: ${length(perimeter)}`, `Area: ${round(area)}${squared}`)
  return { heading: 'Answer key', lines: out }
}

/** A 3D shape's volume and surface area from its solved measures, rounded as
 *  its labels are, with π left in when the multiple of π is a tidy number.
 *  None for a figure labeled only in letters (r and h), which has no numbers. */
function solidAnswer(s: SettingsById['prism']): ExampleDetails['answer'] {
  const read = readShape(s)
  const v = read.values
  if (!v) throw new Error(`The ${s.shape} example doesn’t make a shape: ${read.problem ?? Object.values(read.problems)[0]}`)
  const { form } = read
  const showsMeasure = (k: (typeof form.parts)[number]) => {
    const mode = s[`${k}Label`]
    return mode === 'measure' || (mode === 'auto' && read.given[k] !== null)
  }
  if (!form.parts.some(showsMeasure)) return null
  const unit = s.unit.trim()
  const rounded = (x: number) => String(Number(x.toFixed(s.round)))
  const length = (x: number) => `${rounded(x)}${unit ? ` ${unit}` : ''}`
  const power = (p: 2 | 3) => (unit === 'units' ? ` ${p === 2 ? 'square' : 'cubic'} units` : unit ? ` ${unit}${p === 2 ? '²' : '³'}` : '')
  const tidy = (k: number) => Math.abs(k - Math.round(k * 100) / 100) < 1e-9
  /** k·π, as "48π ≈ 150.8" when k is tidy, or thirds as "16π/3 ≈ 16.8". */
  const withPi = (k: number, p: 2 | 3) => {
    const exact = tidy(k) ? `${Number(k.toFixed(2))}π` : tidy(3 * k) ? `${Number((3 * k).toFixed(2))}π/3` : ''
    return exact ? `${exact} ≈ ${rounded(k * Math.PI)}${power(p)}` : `${rounded(k * Math.PI)}${power(p)}`
  }
  const plain = (x: number, p: 2 | 3) => `${rounded(x)}${power(p)}`
  const name = (k: 'height' | 'slant' | 'edge' | 'lean' | 'hyp' | 'apothem') => {
    const n = partName(s, form, k)
    return n[0].toUpperCase() + n.slice(1)
  }
  // Measures worked out from the others, which the figure may not show.
  const solved = (['hyp', 'apothem', 'height', 'slant', 'edge', 'lean'] as const)
    .filter((k) => form.parts.includes(k) && read.given[k] === null)
    .map((k) => `${name(k)}: ${length(v[k])}`)

  const r = form.parts.includes('radius') ? radiusOf(s, v.radius) : 0
  const h = v.height
  let volume = ''
  let area = ''
  if (form.shape === 'sphere') [volume, area] = [withPi((4 / 3) * r ** 3, 3), withPi(4 * r * r, 2)]
  else if (form.shape === 'hemisphere') [volume, area] = [withPi((2 / 3) * r ** 3, 3), withPi(3 * r * r, 2)]
  else if (form.shape === 'cylinder') {
    volume = withPi(r * r * h, 3)
    if (!form.oblique) area = withPi(2 * r * r + 2 * r * h, 2)
  } else if (form.shape === 'cone') {
    volume = withPi((r * r * h) / 3, 3)
    if (!form.oblique) area = withPi(r * r + r * v.slant, 2)
  } else {
    // The base's area and perimeter.
    const [base, perimeter] =
      form.base === 'rectangle' ? [v.length * v.width, 2 * (v.length + v.width)]
      : form.base === 'regular' ? [(form.sides * v.side * v.apothem) / 2, form.sides * v.side]
      : [(v.triBase * v.triHeight) / 2, form.base === 'right' ? v.triBase + v.triHeight + v.hyp : v.triBase + 2 * v.hyp]
    if (form.shape === 'prism') {
      volume = plain(base * h, 3)
      if (!form.oblique) area = plain(2 * base + perimeter * h, 2)
    } else {
      volume = plain((base * h) / 3, 3)
      // A rectangular base's long and short sides have different slant heights.
      if (!form.oblique) {
        area = form.base === 'regular'
          ? plain(base + (perimeter * v.slant) / 2, 2)
          : plain(base + v.length * v.slant + v.width * Math.hypot(h, v.length / 2), 2)
      }
    }
  }
  const areaName = form.shape === 'hemisphere' ? 'Surface area, with the flat face' : 'Surface area'
  return { heading: 'Answer key', lines: [...solved, `Volume: ${volume}`, ...(area ? [`${areaName}: ${area}`] : [])] }
}

/** A net's worked-out measures, each face's area and the surface area,
 *  rounded as its labels are. */
function netAnswer(s: SettingsById['net']): ExampleDetails['answer'] {
  const read = readNet(s)
  const v = read.values
  if (!v) throw new Error(`The net example doesn’t make a shape: ${read.problem ?? Object.values(read.problems)[0]}`)
  const { form } = read
  const length = lengthIn(s)
  const rounded = (x: number) => shapeParts.roundTo(x, s.round)
  const area = (x: number) => `${rounded(x)}${s.unit.trim() === 'units' ? ' square units' : squared(s)}`
  const name = (k: (typeof form.parts)[number]) => {
    const n = netPartName(s, form, k)
    return n[0].toUpperCase() + n.slice(1)
  }
  const solved = form.parts
    .filter((k) => !(form.inputs as string[]).includes(k) || read.given[k] === null)
    .filter((k) => k !== 'angle')
    .map((k) => `${name(k)}: ${length(v[k])}`)
  if (form.parts.includes('angle')) solved.push(`Sector angle: ${rounded(v.angle)}°`)
  const faces = unfold(s, { ...read, values: v }).faces.map(areaOf)
  const total = faces.reduce((t, a) => t + a, 0)
  // Faces of the same area, counted together: 2 × 15 cm².
  const counts = new Map<string, number>()
  for (const a of faces) counts.set(rounded(a), (counts.get(rounded(a)) ?? 0) + 1)
  const list = [...counts].map(([a, n]) => `${n > 1 ? `${n} × ` : ''}${a}${s.unit.trim() === 'units' ? ' square units' : squared(s)}`).join(' + ')
  return { heading: 'Answer key', lines: [...solved, `Faces: ${list}`, `Surface area: ${area(total)}`] }
}

function boxPlotAnswer(s: SettingsById['box-plot']): ExampleDetails['answer'] {
  const { rows } = boxPlot.readPlot(s)
  const out = rows.flatMap((r, i) => {
    if (!r) return []
    if (!r.summary || r.problem) throw new Error(`The box plot example can’t draw data set ${i + 1}: ${r.problem ?? 'no numbers'}`)
    const { min, q1, median, q3, max } = r.summary
    const f = boxPlot.fmt
    const outliers = r.outliers.length ? ` · Outliers: ${r.outliers.map(f).join(', ')}` : ''
    return [`${r.name ? `${r.name}: ` : ''}Minimum ${f(min)} · Q1 ${f(q1)} · Median ${f(median)} · Q3 ${f(q3)} · Maximum ${f(max)} · IQR ${f(q3 - q1)}${outliers}`]
  })
  return { heading: 'Answer key', lines: out }
}

function dotPlotAnswer(s: SettingsById['dot-plot']): ExampleDetails['answer'] {
  const read = dotPlot.readPlot(s)
  const problem = Object.values(read.problems).find(Boolean)
  if (problem) throw new Error(`The dot plot example can’t be drawn as written: ${problem}`)
  const stats = dotPlot.statsOf(read.stacks)
  if (!stats) throw new Error('The dot plot example has no data')
  const n = (v: number) => niceText(v, read.numbering)
  return {
    heading: 'Answer key',
    lines: [
      `Number of values: ${stats.n}`,
      `Mode: ${stats.modes.map(n).join(' and ')} (${stats.most} ${stats.modes.length > 1 ? 'times each' : 'times'})`,
      `Median: ${n(stats.median)}`,
      `Range: ${n(stats.max - stats.min)} (from ${n(stats.min)} to ${n(stats.max)})`,
    ],
  }
}

function scatterAnswer(s: SettingsById['scatter-plot']): ExampleDetails['answer'] {
  const read = scatter.readScatter(s)
  const problem = Object.values(read.problems).find(Boolean)
  if (problem) throw new Error(`The scatter plot example can’t be drawn as written: ${problem}`)
  if (read.all.length < 2) return null
  // The least-squares line and r, whether or not the figure shows them, to two places.
  const fit = leastSquares(read.all)
  const lines = [`Number of points: ${read.all.length}`]
  if (fit) lines.push(`Line of best fit (least squares): ${scatter.equationText(fit, 2)}`)
  if (read.r !== null) lines.push(`r = ${scatter.rounded(read.r, 2)} (${describeCorrelation(read.r)}), r² = ${scatter.rounded(read.r * read.r, 2)}`)
  return { heading: 'Answer key', lines }
}

function segmentAnswer(s: SettingsById['segment-addition']): ExampleDetails['answer'] {
  const r = solveSegments(s)
  if (r.problem) throw new Error(`The segment addition example doesn’t work out as written: ${r.problem}`)
  // What the figure says, then the letter and every length that can be worked out.
  const lengths = [
    ...s.parts.map((_, k) => [segment.partName(s, k), r.parts[k]] as const),
    ...s.spans.map((sp, k) => [segment.spanName(s, sp), r.spans[k]] as const),
  ].flatMap(([name, v]) => (v === null ? [] : [`${name} = ${showLength(v)}`]))
  const lines = [...r.equations, ...(r.letter && r.value !== null ? [`${r.letter} = ${showLength(r.value)}`] : []), ...lengths]
  return lines.length ? { heading: 'Answer key', lines } : null
}

function doubleLineAnswer(s: SettingsById['double-number-line']): ExampleDetails['answer'] {
  const problem = doubleLine.readLines(s).lines.flatMap((l) => Object.values(l.problems)).find(Boolean)
  if (problem) throw new Error(`The double number line example can’t be drawn as written: ${problem}`)
  const lines = doubleLine.answerLines(s)
  return lines.length ? { heading: 'Answer key', lines } : null
}

function barGraphAnswer(s: SettingsById['bar-graph']): ExampleDetails['answer'] {
  const read = barGraph.readGraph(s)
  const problem = read.problems.table ?? read.problems.from ?? read.problems.to ?? read.problems.step
  if (problem) throw new Error(`The bar graph example can’t be drawn as written: ${problem}`)
  // The figure shows every value it has; a bar left for students has none to give.
  return null
}

function stemAndLeafAnswer(s: SettingsById['stem-and-leaf']): ExampleDetails['answer'] {
  const read = stemAndLeaf.readPlot(s)
  const problem = Object.values(read.problems).find(Boolean)
  if (problem) throw new Error(`The stem-and-leaf example can’t be drawn as written: ${problem}`)
  // Each data set's numbers, as the generator's readout gives them; a blank plot has none.
  const lines = read.sets.flatMap((set) => (set.summary ? [`${read.back && set.name ? `${set.name}: ` : ''}${stemAndLeaf.readoutOf(set)}`] : []))
  return lines.length ? { heading: 'Answer key', lines } : null
}

function cumulativeAnswer(s: SettingsById['cumulative-frequency']): ExampleDetails['answer'] {
  const built = buildCumulative(s)
  const problem = Object.values(built.read.problems).find(Boolean) ?? built.problems.readings.find(Boolean) ?? built.problems.join
  if (problem) throw new Error(`The cumulative frequency example can’t be drawn as written: ${problem}`)
  // Each reading drawn without its value, read off the drawn join as students would.
  const { quartiles } = built
  const unwritten = [
    ...cumulative.QUARTILES.filter((q) => s[q] === 'lines' || s[q] === 'blank').map((q) => quartiles[q]),
    ...built.readings.filter((r) => r && r.show !== 'value'),
  ].filter((r) => r !== null)
  const lines = unwritten.map((r) => `${r!.name}: ${r!.text}`)
  if (s.lower !== 'off' && s.upper !== 'off' && (s.lower !== 'value' || s.upper !== 'value') && quartiles.lower && quartiles.upper) {
    lines.push(`Interquartile range: ${cumulative.fmt(Number((quartiles.upper.value - quartiles.lower.value).toPrecision(12)))}`)
  }
  return lines.length ? { heading: 'Answer key', lines } : null
}

function twoWayAnswer(s: SettingsById['two-way-table']): ExampleDetails['answer'] {
  const read = twoWay.readTwoWay(s)
  const problem = read.problems.sums ?? read.problems.relative ?? read.problems.fractions
  if (problem) throw new Error(`The two-way table example can’t be drawn as written: ${problem}`)
  // Each cell left blank (or written as a letter), as the generator's panel
  // works it out. A blank table, filled in from a description, has none.
  const found = read.missing.filter((m) => m.value !== null)
  if (!found.length) return null
  if (found.length < read.missing.length) throw new Error('The two-way table example has a missing value that can’t be worked out')
  return { heading: 'Answer key', lines: found.map((m) => `${m.name}: ${m.typed ? `${m.typed} = ` : ''}${m.value}`) }
}

function histogramAnswer(s: SettingsById['histogram']): ExampleDetails['answer'] {
  const read = histogram.readHistogram(s)
  const problem = Object.values(read.problems).find(Boolean)
  if (problem) throw new Error(`The histogram example can’t be drawn as written: ${problem}`)
  if (!read.bins.length) throw new Error('The histogram example has no bins')
  // A data set's frequency table, which students work out; a typed table gives its own.
  if (s.source !== 'data') return null
  return { heading: 'Answer key', lines: [...read.bins.map((b) => `${b.name}: ${histogram.fmt(b.frequency ?? 0)}`), `n = ${histogram.fmt(read.n)}`] }
}

function normalAnswer(s: SettingsById['normal-curve']): ExampleDetails['answer'] {
  const { read } = buildCurve(s)
  const problem = [read.problems.mean, read.problems.sd, read.problems.ticks, ...read.problems.regions, ...read.problems.marks].find(Boolean)
  if (problem) throw new Error(`The normal curve example can’t be drawn as written: ${problem}`)
  // Whatever is left blank on the figure, worked out as students would.
  const lines: string[] = []
  for (const r of read.regions) {
    const blankBounds = r.settings.bounds === 'blank' || r.settings.bounds === 'none'
    const blankArea = r.settings.area === 'blank' || r.settings.area === 'none'
    if (blankBounds && r.settings.by === 'area') lines.push(r.sentence)
    else if (blankArea) lines.push(r.sentence)
  }
  for (const m of read.marks) {
    if (m.settings.label === 'blank') lines.push(`Marked value: ${normal.rounded(read.xOf(m.z))} (z = ${normal.rounded(m.z)}, ${normal.percentileText(m.z)} percentile)`)
  }
  // A standard normal curve's blank ticks are left to the teacher's own mean and SD.
  if ((s.numbers === 'blank' || s.second === 'blank') && (read.mu !== 0 || read.sigma !== 1)) {
    const ks = Array.from({ length: 2 * s.reach + 1 }, (_, i) => i - s.reach)
    lines.push(`Ticks: ${ks.map((k) => normal.rounded(read.xOf(k))).join(', ')}`)
  }
  return lines.length ? { heading: 'Answer key', lines } : null
}

function vennAnswer(s: SettingsById['venn-diagram']): ExampleDetails['answer'] {
  const read = venn.readVenn(s)
  const problem = read.problems.elements
  if (problem) throw new Error(`The Venn diagram example can’t be drawn as written: ${problem}`)
  // The counts the diagram gives, and in elements mode each region's members.
  const lines = [...read.readout.counts, ...read.readout.members].map((l) => `${l.label}${read.readout.members.includes(l) ? ':' : ' ='} ${l.value}`)
  return lines.length ? { heading: 'Answer key', lines } : null
}

function treeAnswer(s: SettingsById['tree-diagram']): ExampleDetails['answer'] {
  const read = tree.readTree(s)
  const problem = read.problems.sums ?? read.problems.overOne
  if (problem) throw new Error(`The tree diagram example can’t be drawn as written: ${problem}`)
  // Each branch probability left blank on the figure, then every path's probability.
  const blank = (key: string, show: tree.Show) => show === 'blank' || s.blanks.includes(key)
  const branches = read.nodes.flat().flatMap((n) => {
    if (!n.prob || !blank(`p${n.id}`, s.showProbs)) return []
    const before = n.t.slice(0, -1).map((j, k) => s.stages[k].outcomes[j].trim())
    return [`P(${n.outcome}${before.length ? ` after ${tree.pathName(before, 'comma')}` : ''}) = ${n.prob}`]
  })
  const paths = read.paths.flatMap((p) => (p.prob ? [`P(${tree.pathName(p.outcomes, 'comma')}) = ${p.prob.text}`] : []))
  const lines = [...branches, ...paths]
  return lines.length ? { heading: 'Answer key', lines } : null
}

function pieChartAnswer(s: SettingsById['pie-chart']): ExampleDetails['answer'] {
  const pie = buildPieChart(s)
  const problem = pie.read.problems.table ?? pie.read.problems.total ?? pie.read.problems.sum
  if (problem) throw new Error(`The pie chart example can’t be drawn as written: ${problem}`)
  // Only what's left for students has an answer: each letter, each blank, and the empty sector.
  const lines = pie.sectors.flatMap((t) => {
    if (t.letter) return [`${t.letter} = ${hiddenText(t.part, s.labels, s.values)}`]
    if (t.part.label === 'blank') return [`${t.part.name || 'Blank'}: ${hiddenText(t.part, s.labels, s.values)}`]
    return []
  })
  if (pie.empty && pie.sectors.length) lines.push(`Left empty: ${pieChart.nice(pie.read.gap)}° (${pieChart.nice((pie.read.gap / 360) * 100)}%)`)
  return lines.length ? { heading: 'Answer key', lines } : null
}

function mappingAnswer(s: SettingsById['mapping-diagram']): ExampleDetails['answer'] {
  const map = mapping.readMapping(s)
  if (!map.inputs.length || !map.outputs.length) throw new Error('The mapping diagram example has no inputs or outputs')
  // No arrows: a diagram for students to draw on, with nothing to check.
  if (!map.verdict) return null
  const pairs = map.arrows.map((a) => `(${map.inputs[a.from]}, ${map.outputs[a.to]})`)
  return { heading: 'Answer key', lines: [map.verdict.text, `Ordered pairs: ${pairs.join(', ')}`] }
}

function tableOfValuesAnswer(s: SettingsById['table-of-values']): ExampleDetails['answer'] {
  const read = tableOfValues.readTable(s)
  const problem = read.problems.rule ?? read.problems.x ?? read.problems.typed
  if (problem) throw new Error(`The table of values example can’t be drawn as written: ${problem}`)
  if (read.missing.some((m) => m.value === null)) throw new Error('The table of values example has a blank that can’t be worked out')
  // Each blank and its value, then the rule when it was left for students, and the pattern.
  const lines = read.missing.map((m) => `${m.name}: ${m.value}`)
  if (s.showRule === 'blank' && read.ruleText) lines.push(`The rule: ${mathText(tableOfValues.ruleAsY(read.ruleText))}`)
  if (read.pattern) lines.push(read.pattern)
  return lines.length ? { heading: 'Answer key', lines } : null
}

const GENERATORS: { [G in ExampleGeneratorId]: { definition: Definition<SettingsById[G]>; answer: Answer<SettingsById[G]> } } = {
  'coordinate-grid': { definition: definitionOf(grid), answer: gridAnswer },
  'polar-graph': { definition: definitionOf(polar), answer: polarAnswer },
  'number-line': { definition: definitionOf(numberLine), answer: numberLineAnswer },
  'double-number-line': { definition: definitionOf(doubleLine), answer: doubleLineAnswer },
  'triangle': { definition: definitionOf(triangle), answer: triangleAnswer },
  'congruent-triangles': { definition: definitionOf(congruent), answer: (s) => ({ heading: 'Answer key', lines: pairAnswer(s) }) },
  'triangle-centers': { definition: definitionOf(centers), answer: triangleCentersAnswer },
  'rectangle': { definition: definitionOf(rectangleFamily), answer: quadrilateralAnswer },
  'parallelogram': { definition: definitionOf(parallelogramFamily), answer: quadrilateralAnswer },
  'trapezoid': { definition: definitionOf(trapezoidFamily), answer: quadrilateralAnswer },
  'kite': { definition: definitionOf(kiteFamily), answer: quadrilateralAnswer },
  'regular-polygon': { definition: definitionOf(polygon), answer: polygonAnswer },
  'similar-figures': { definition: definitionOf(similar), answer: (s) => ({ heading: 'Answer key', lines: similarLines(s) }) },
  'prism': { definition: definitionOf(solidSettings('prism')), answer: solidAnswer },
  'unit-cubes': { definition: definitionOf(unitCubes), answer: (s) => ({ heading: 'Answer key', lines: unitCubesAnswer(s) }) },
  'cylinder': { definition: definitionOf(solidSettings('cylinder')), answer: solidAnswer },
  'pyramid': { definition: definitionOf(solidSettings('pyramid')), answer: solidAnswer },
  'cone': { definition: definitionOf(solidSettings('cone')), answer: solidAnswer },
  'sphere': { definition: definitionOf(solidSettings('sphere')), answer: solidAnswer },
  'net': { definition: definitionOf(net), answer: netAnswer },
  'box-plot': { definition: definitionOf(boxPlot), answer: boxPlotAnswer },
  'dot-plot': { definition: definitionOf(dotPlot), answer: dotPlotAnswer },
  'scatter-plot': { definition: definitionOf(scatter), answer: scatterAnswer },
  'segment-addition': { definition: definitionOf(segment), answer: segmentAnswer },
  'bar-graph': { definition: definitionOf(barGraph), answer: barGraphAnswer },
  'stem-and-leaf': { definition: definitionOf(stemAndLeaf), answer: stemAndLeafAnswer },
  'cumulative-frequency': { definition: definitionOf(cumulative), answer: cumulativeAnswer },
  'two-way-table': { definition: definitionOf(twoWay), answer: twoWayAnswer },
  'histogram': { definition: definitionOf(histogram), answer: histogramAnswer },
  'normal-curve': { definition: definitionOf(normal), answer: normalAnswer },
  'venn-diagram': { definition: definitionOf(venn), answer: vennAnswer },
  'tree-diagram': { definition: definitionOf(tree), answer: treeAnswer },
  'pie-chart': { definition: definitionOf(pieChart), answer: pieChartAnswer },
  'mapping-diagram': { definition: definitionOf(mapping), answer: mappingAnswer },
  'table-of-values': { definition: definitionOf(tableOfValues), answer: tableOfValuesAnswer },
  'tape-diagram': { definition: definitionOf(tapeDiagram), answer: () => null },
  'length-reading': { definition: lengthSettings, answer: (s) => ({ heading: 'Answer key', lines: lengthAnswer(s).split(' · ') }) },
  'protractor': { definition: protractorSettings, answer: (s) => ({ heading: 'Answer key', lines: protractorAnswer(s).split(' · ') }) },
  'circle': { definition: definitionOf(circle), answer: circleAnswer },
  'unit-circle': { definition: definitionOf(unitCircle), answer: unitCircleAnswer },
}

/** Whether a kept value has everything the example gives: a list's rows,
 *  given in part, have those fields as written. */
function keeps(kept: unknown, given: unknown): boolean {
  if (Array.isArray(given)) return Array.isArray(kept) && kept.length === given.length && given.every((g, i) => keeps(kept[i], g))
  if (given && typeof given === 'object') {
    return !!kept && typeof kept === 'object' && Object.entries(given).every(([k, g]) => keeps((kept as Record<string, unknown>)[k], g))
  }
  return kept === given
}

function detailsOf<G extends ExampleGeneratorId>(generator: G, example: Example): ExampleDetails {
  const { definition, answer } = GENERATORS[generator]
  // An example gives only what differs, so what it leaves out must stay the default.
  if (definition.toQuery(definition.tidy({}))) throw new Error(`${generator} doesn’t keep its defaults for settings left out`)
  // Tidied from the example's settings alone, as "Start from an example" loads them.
  const s = definition.tidy(example.settings)
  // Every setting as written, or the figure isn't the one described.
  for (const [name, value] of Object.entries(example.settings)) {
    const kept = (s as Record<string, unknown>)[name]
    if (!keeps(kept, value)) throw new Error(`Example ${example.path}: ${name} is ${JSON.stringify(kept)}, not ${JSON.stringify(value)}`)
  }
  const query = definition.toQuery(s)
  if (definition.toQuery(definition.fromParams(new URLSearchParams(query))) !== query) {
    throw new Error(`Example ${example.path}: its address doesn't draw the same figure`)
  }
  return { editPath: `/${generator}${query ? `?${query}` : ''}`, answer: answer(s) }
}

export const exampleDetails = (example: Example) => detailsOf(example.generator, example)
