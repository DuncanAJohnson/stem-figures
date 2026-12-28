// Example figures: real figures from each generator, each with its own page
// (/<generator>/examples/<slug>) and a PNG in static/examples/, so search
// engines can index them as images. Each is the generator's own settings, so
// "Edit this figure" opens exactly the figure shown.
//
// After adding or changing one, redo the pictures with
// scripts/snapshot-examples.mjs (see the app's README). The first example of
// each generator is also its social card (static/og/<generator>.png).
//
// Captions say only what the figure shows; solved measures and answer keys
// come from the generators' own logic (./details.server.ts), never typed here.

import { CATALOG } from '$shared/catalog/index'
import { SITE_ID } from '$lib/site/config'
import sizes from './sizes.json'
import type { Example, ExampleGeneratorId, ExampleSpec } from './types'

const SIZES = sizes as Record<string, number[]>

/** A generator's examples, or none while it is turned off (see $shared/catalog). */
function examplesOf<G extends ExampleGeneratorId>(generator: G, specs: ExampleSpec<G>[]): Example[] {
  if (!CATALOG.some((g) => g.site === SITE_ID && g.id === generator)) return []
  return specs.map((spec) => {
    const image = `/examples/${generator}/${spec.slug}.png`
    const [width, height] = SIZES[image] ?? [0, 0]
    return { ...spec, generator, settings: spec.settings as Record<string, unknown>, path: `/${generator}/examples/${spec.slug}`, image, width, height }
  })
}

export const EXAMPLES: Example[] = [
  ...examplesOf('coordinate-grid', [
    {
      slug: 'graph-of-y-2x-plus-1-coordinate-plane',
      title: 'Graph of y = 2x + 1 on a coordinate plane',
      alt: 'A four-quadrant coordinate grid from −10 to 10 on both axes with the straight line y = 2x + 1 drawn across it',
      caption:
        'A four-quadrant coordinate grid numbered from −10 to 10 on both axes, with arrows at every end and x and y at the arrow tips. The line y = 2x + 1 is drawn across it in black, crossing the y-axis at 1 and rising 2 for every 1 across, with an arrowhead where it leaves the grid at each end. The equation isn’t written on the figure, so students can find it from the graph.',
      settings: { xFrom: '-10', xTo: '10', yFrom: '-10', yTo: '10', equations: [{ text: 'y=2x+1' }] },
    },
    {
      slug: 'plotting-points-in-four-quadrants',
      title: 'Plotting points in all four quadrants',
      alt: 'A coordinate grid from −6 to 6 with four labeled points, A(2, 4), B(−3, 1), C(−4, −2) and D(5, −3), one in each quadrant',
      caption:
        'A coordinate grid numbered from −6 to 6 on both axes, with four points drawn as dots and labeled with their letters only: A in the first quadrant, B in the second, C in the third and D in the fourth. Students read each point’s coordinates, or name the quadrant it’s in.',
      settings: { xFrom: '-6', xTo: '6', yFrom: '-6', yTo: '6', equations: [{ text: 'A(2,4),B(-3,1),C(-4,-2),D(5,-3)' }] },
    },
    {
      slug: 'first-quadrant-graph-paper-with-axis-titles',
      title: 'First-quadrant graph with axis titles: distance over time',
      alt: 'A blank first-quadrant grid titled Distance over time, with Time (hours) along the x-axis from 0 to 10 and Distance (miles) up the y-axis from 0 to 100 by 10',
      caption:
        'A blank first-quadrant grid with the chart title Distance over time. The x-axis is titled Time (hours) and numbered from 0 to 10 by 1; the y-axis is titled Distance (miles) and numbered from 0 to 100 by 10. Nothing is graphed, so students can plot a table of values or draw a line of best fit.',
      settings: {
        xTo: '10', yTo: '100', yStep: '10', titleMode: 'text', title: 'Distance over time',
        xTitleMode: 'text', xTitle: 'Time (hours)', yTitleMode: 'text', yTitle: 'Distance (miles)',
      },
    },
    {
      slug: 'graph-of-a-parabola-y-x2-minus-2x-minus-3',
      title: 'Graph of the parabola y = x² − 2x − 3',
      alt: 'A coordinate grid from −6 to 6 with the upward parabola y = x² − 2x − 3 drawn in blue',
      caption:
        'A coordinate grid numbered from −6 to 6 on both axes with the parabola y = x² − 2x − 3 drawn in blue. It opens upward, crosses the x-axis at −1 and 3, and has its vertex at (1, −4); both arms run off the top of the grid with arrowheads. Use it for questions on zeros, the vertex and the axis of symmetry.',
      settings: { xFrom: '-6', xTo: '6', yFrom: '-6', yTo: '6', equations: [{ text: 'y=x^2-2x-3', color: 'blue' }] },
    },
    {
      slug: 'piecewise-function-graph-with-open-and-closed-circles',
      title: 'Piecewise function graph with open and closed circles',
      alt: 'A coordinate grid from −6 to 6 with a two-piece piecewise function: y = x + 2 for x < 1, ending in an open circle at (1, 3), and y = −2x + 4 for x ≥ 1, starting from a closed circle at (1, 2)',
      caption:
        'A coordinate grid numbered from −6 to 6 on both axes with a piecewise function drawn in black. For x < 1 it’s the line y = x + 2, which ends in an open circle at (1, 3); for x ≥ 1 it’s the line y = −2x + 4, which starts from a closed circle at (1, 2). Use it for evaluating f(1), domain and range, or the jump at x = 1.',
      settings: {
        xFrom: '-6', xTo: '6', yFrom: '-6', yTo: '6',
        equations: [{ text: 'y=x+2, x<1' }, { text: 'y=-2x+4, x>=1' }],
      },
    },
    {
      slug: 'sine-graph-from-minus-2pi-to-2pi',
      title: 'Graph of y = sin x from −2π to 2π',
      alt: 'The sine curve y = sin x on a grid whose x-axis runs from −2π to 2π, numbered −2π, −π, 0, π and 2π, and whose y-axis runs from −2 to 2',
      caption:
        'The curve y = sin x on a coordinate grid whose x-axis runs from −2π to 2π, with a gridline every π/2 and numbers at −2π, −π, 0, π and 2π, and whose y-axis runs from −2 to 2. The curve rises and falls between 1 and −1, crossing the x-axis at every multiple of π. The equation isn’t written on the figure.',
      settings: { xFrom: '-2pi', xTo: '2pi', xStep: 'pi/2', xEvery: 2, yFrom: '-2', yTo: '2', equations: [{ text: 'y=sin(x)' }] },
    },
    {
      slug: 'trig-graph-y-3-sin-2x-in-degrees',
      title: 'Graph of y = 3 sin 2x in degrees, from 0° to 360°',
      alt: 'The curve y = 3 sin 2x on a grid whose x-axis runs from 0° to 360°, with a gridline every 45° and numbers every 90°, and whose y-axis runs from −4 to 4',
      caption:
        'The curve y = 3 sin 2x drawn in blue on a coordinate grid whose x-axis runs from 0° to 360°, with a gridline every 45° and numbers at 0°, 90°, 180°, 270° and 360°, and whose y-axis runs from −4 to 4. It goes through two full cycles, reaching 3 at 45° and 225° and −3 at 135° and 315°, so students can read its amplitude of 3 and period of 180°. The equation isn’t written on the figure.',
      settings: {
        xFrom: '0°', xTo: '360°', xStep: '45°', xEvery: 2, yFrom: '-4', yTo: '4', angle: 'degrees', equations: [{ text: 'y=3sin(2x)', color: 'blue' }],
      },
    },
    {
      slug: 'exponential-and-logarithm-graphs-y-2x-and-log2-x',
      title: 'Graphs of y = 2ˣ and y = log₂ x, reflected in y = x',
      alt: 'A coordinate grid from −6 to 6 with the exponential curve y = 2^x in blue, the logarithm curve y = log₂ x in red, and the dashed line y = x between them',
      caption:
        'A coordinate grid numbered from −6 to 6 on both axes. The exponential curve y = 2ˣ is drawn in blue, passing through (0, 1) and (1, 2) and flattening toward the x-axis on the left; the logarithm y = log₂ x is drawn in red, passing through (1, 0) and (2, 1) and dropping toward the y-axis. The dashed line y = x between them shows that each is the other reflected, as inverse functions. Use it for inverses, domain and range, and asymptotes.',
      settings: {
        xFrom: '-6', xTo: '6', yFrom: '-6', yTo: '6',
        equations: [{ text: 'y=2^x', color: 'blue' }, { text: 'y=log_2(x)', color: 'red' }, { text: 'y=x', line: 'dashed' }],
      },
    },
    {
      slug: 'rational-function-with-a-hole-and-asymptotes',
      title: 'Rational function with a hole and dotted asymptotes',
      alt: 'A coordinate grid from −6 to 6 with the rational function y = (2x² + 3x − 2)/(x² + x − 2) in green, an open circle for its hole at (−2, 5/3), and dotted asymptotes at x = 1 and y = 2',
      caption:
        'A coordinate grid numbered from −6 to 6 on both axes with the rational function y = (2x² + 3x − 2)/(x² + x − 2) drawn in green. It factors as (2x − 1)(x + 2)/((x − 1)(x + 2)), so it has a hole at (−2, 5/3), drawn as an open circle, where x + 2 cancels; a vertical asymptote at x = 1 and a horizontal asymptote at y = 2, drawn as dotted lines, with the curve in two branches on either side. Use it for holes versus vertical asymptotes, limits and end behavior.',
      settings: {
        xFrom: '-6', xTo: '6', yFrom: '-6', yTo: '6', equations: [{ text: 'y=(2x^2+3x-2)/(x^2+x-2)', color: 'green', asym: 'shown' }],
      },
    },
    {
      slug: 'system-of-linear-inequalities-graph',
      title: 'System of linear inequalities: y > x − 2 and y ≤ −x + 3',
      alt: 'A coordinate grid from −6 to 6 with the region above the dashed line y = x − 2 shaded blue and the region below the solid line y = −x + 3 shaded red, overlapping on the left',
      caption:
        'A coordinate grid numbered from −6 to 6 on both axes with two inequalities shaded. Above the dashed line y = x − 2 is shaded blue, dashed because points on it don’t make y > x − 2 true; below the solid line y = −x + 3 is shaded red, solid because points on it make y ≤ −x + 3 true. The lines cross at (2.5, 0.5), and the solutions to the system are where the shading overlaps, to the left of that point.',
      settings: {
        xFrom: '-6', xTo: '6', yFrom: '-6', yTo: '6',
        equations: [{ text: 'y>x-2', color: 'blue' }, { text: 'y<=-x+3', color: 'red' }],
      },
    },
  ]),
  ...examplesOf('polar-graph', [
    {
      slug: 'limacon-r-1-plus-2cos-theta-with-graph-of-r-against-theta',
      title: 'Limaçon r = 1 + 2cos θ with its graph of r against θ',
      alt: 'A polar grid with rings 1 to 3 and the limaçon r = 1 + 2cos θ with its inner loop, beside a graph of r against θ from 0 to 2π',
      caption:
        'A polar grid with three rings and spokes every π/12, angles written every π/6, and the limaçon r = 1 + 2cos θ drawn in blue: a big loop reaching 3 along the polar axis and a small inner loop inside it. Beside it, the same curve is graphed with θ across from 0 to 2π and r up from −3 to 3, so students can see the inner loop is where r is negative, between 2π/3 and 4π/3.',
      settings: { rings: 3, rGraph: 'beside', equations: [{ text: 'r=1+2cos(theta)', color: 'blue' }] },
    },
    {
      slug: 'blank-polar-graph-paper-radians-and-degrees',
      title: 'Blank polar graph paper in radians and degrees',
      alt: 'A blank polar grid with five numbered rings and spokes every 15°, labeled every 30° in both radians and degrees',
      caption:
        'A blank polar grid with five rings numbered 1 to 5 along the polar axis and spokes every π/12. Every second spoke is labeled twice, in radians and in degrees, from 0 and 0° round to 11π/6 and 330°. Students can plot points or sketch curves on it.',
      settings: { unit: 'both' },
    },
    {
      slug: 'plotting-polar-points-in-degrees-with-negative-r',
      title: 'Plotting polar points in degrees, with a negative r',
      alt: 'A polar grid in degrees with rings 1 to 4 and four labeled points, A(3, 60°), B(−2, 30°), C(4, 225°) and D(1, 300°); B has a dashed line toward 30° and a solid line back through the pole to where it is plotted',
      caption:
        'A polar grid with four rings and spokes every 15°, labeled every 30° in degrees, with points A(3, 60°), C(4, 225°) and D(1, 300°) in black. Point B(−2, 30°) is drawn in blue with a dashed line out toward 30° and a solid line from the pole the other way, to where a negative r puts it, at 210°. An arc marks its angle of 30°.',
      settings: {
        unit: 'degrees', rings: 4,
        equations: [{ text: 'A(3,60),C(4,225),D(1,300)' }, { text: 'B(-2,30)', color: 'blue', guide: 'polar' }],
      },
    },
    {
      slug: 'rose-curve-r-4cos-3theta-three-petals',
      title: 'Rose curve r = 4cos 3θ with three petals',
      alt: 'A polar grid with rings 1 to 4 and the three-petal rose r = 4cos 3θ, each petal reaching ring 4',
      caption:
        'A polar grid with four rings and angles written at 0, π/2, π and 3π/2 only, with the rose r = 4cos 3θ drawn in red. Its three petals each reach ring 4, one along the polar axis and the others at 2π/3 and 4π/3. The curve is traced once, from θ = 0 to π, since from π to 2π it would go over the same petals again.',
      settings: { rings: 4, angleLabels: 'axes', equations: [{ text: 'r=4cos(3theta)', color: 'red' }] },
    },
    {
      slug: 'lemniscate-r-squared-9cos-2theta',
      title: 'Lemniscate r² = 9cos 2θ',
      alt: 'A polar grid with rings 1 to 3 numbered up the π/2 axis and the figure-eight lemniscate r² = 9cos 2θ, its two loops meeting at the pole',
      caption:
        'A polar grid with three rings, numbered up the π/2 axis so the numbers stay clear of the curve, and the lemniscate r² = 9cos 2θ in black. Its two loops reach ring 3 along the polar axis and meet at the pole. There is no curve between π/4 and 3π/4, or between 5π/4 and 7π/4, where 9cos 2θ is negative.',
      settings: { rings: 3, ringSide: 'up', equations: [{ text: 'r^2=9cos(2theta)' }] },
    },
    {
      slug: 'converting-polar-to-rectangular-coordinates-right-triangle',
      title: 'Converting polar to rectangular coordinates: the right triangle',
      alt: 'A polar grid with the point P(4, π/6), a line r from the pole to it, an arc for θ, and the right triangle down to the polar axis with legs x and y',
      caption:
        'A polar grid with six rings and spokes every π/12, with the point P(4, π/6) labeled with its coordinates. A line r runs from the pole to P, an arc marks θ, and a right triangle drops from P to the polar axis, its legs marked x along the axis and y straight up, with a right-angle mark. Students use it to see why x = r cos θ and y = r sin θ.',
      settings: { rings: 6, equations: [{ text: 'P(4,pi/6)', names: 'coords', guide: 'triangle' }] },
    },
  ]),

  ...examplesOf('number-line', [
    {
      slug: 'graph-inequality-x-greater-than-or-equal-to-minus-2',
      title: 'Graphing the inequality x ≥ −2 on a number line',
      alt: 'A number line from −5 to 5 with a closed circle at −2 and a thick line with an arrow running right from it',
      caption:
        'A number line from −5 to 5, numbered at every tick. The inequality x ≥ −2 is graphed on it: a closed circle at −2, because −2 is included, and a thick line from it running off the right end with its own arrow. The inequality itself isn’t written on the figure.',
      settings: { from: '-5', to: '5', equations: [{ text: 'x>=-2' }] },
    },
    {
      slug: 'compound-inequality-minus-3-less-than-x-less-than-or-equal-to-4',
      title: 'Compound inequality −3 < x ≤ 4 on a number line',
      alt: 'A number line from −6 to 6 with an open circle at −3, a closed circle at 4 and a thick line between them',
      caption:
        'A number line from −6 to 6 with the compound inequality −3 < x ≤ 4 graphed on it: an open circle at −3, which isn’t included, a closed circle at 4, which is, and a thick line joining them. Every number between −3 and 4 makes it true.',
      settings: { from: '-6', to: '6', equations: [{ text: '-3<x<=4' }] },
    },
    {
      slug: 'or-inequality-x-less-than-minus-1-or-x-greater-than-or-equal-to-3',
      title: 'Graph of x < −1 or x ≥ 3 on a number line',
      alt: 'A number line from −5 to 5 with an open circle at −1 and a thick line running left, and a closed circle at 3 with a thick line running right',
      caption:
        'A number line from −5 to 5 with the “or” inequality x < −1 or x ≥ 3 graphed on it. An open circle at −1 has a thick line running off the left end, and a closed circle at 3 has one running off the right end, each with its own arrow. The numbers between −1 and 3 are left out.',
      settings: { from: '-5', to: '5', equations: [{ text: 'x<-1 or x>=3' }] },
    },
    {
      slug: 'fraction-number-line-0-to-2-with-lettered-points',
      title: 'Fraction number line from 0 to 2 with lettered points',
      alt: 'A number line from 0 to 2 with a tick every quarter, numbered only at 0, 1 and 2, with points P, Q and R drawn as dots',
      caption:
        'A number line from 0 to 2 with a tick every quarter, numbered only at the whole numbers 0, 1 and 2. Three points sit on ticks, drawn as dots and labeled only with their letters, P, Q and R, so students count the quarters and write the fraction each one stands for.',
      settings: { from: '0', to: '2', step: '1/4', every: 4, equations: [{ text: 'P(3/4),Q(3/2),R(7/4)' }] },
    },
    {
      slug: 'sequence-1-over-n-on-a-number-line',
      title: 'The sequence aₙ = 1/n on a number line',
      alt: 'A number line from 0 to 1 by tenths with the first five terms of 1/n drawn as dots at 1, 1/2, 1/3, 1/4 and 1/5',
      caption:
        'A number line from 0 to 1, marked every tenth, with the first five terms of the sequence aₙ = 1/n drawn as dots: 1, 1/2, 1/3, 1/4 and 1/5. The terms bunch up as they near 0, which shows the sequence converging. Terms that don’t sit on a numbered tick have their value written above them.',
      settings: { from: '0', to: '1', step: '0.1', equations: [{ text: 'a_n=1/n' }] },
    },
  ]),

  ...examplesOf('double-number-line', [
    {
      slug: 'double-number-line-for-a-recipe-ratio',
      title: 'Double number line for a recipe ratio',
      alt: 'A double number line with flour (cups) numbered 0, 2, 4, 6, 8 above milk (cups) numbered 0, 3, 6, 9, 12, with a dashed blue line linking 8 and 12',
      caption:
        'A double number line for a recipe that uses 2 cups of flour for every 3 cups of milk. The flour line counts 0, 2, 4, 6, 8 and the milk line under it counts 0, 3, 6, 9, 12, with the ticks lined up, and a dashed line links 8 cups of flour to 12 cups of milk. Each pair lined up is an equivalent ratio.',
      settings: {
        lines: [{ label: 'flour (cups)', start: '0', step: '2' }, { label: 'milk (cups)', start: '0', step: '3' }],
        marked: [4],
      },
    },
    {
      slug: 'double-number-line-with-blanks-for-equivalent-ratios',
      title: 'Double number line with blanks for equivalent ratios',
      alt: 'A double number line of blue paint (cups) over yellow paint (cups) in 5 equal parts, with 0, 3 and 6 cups of blue and 0, 5 and 15 cups of yellow given and four blank boxes to fill in',
      caption:
        'A double number line for a paint mixture of 3 cups of blue to 5 cups of yellow, split into 5 equal parts. Some numbers are given (0, 3 and 6 on the blue line; 0, 5 and 15 on the yellow line) and four are blank boxes for students to fill in, with one tick left bare. Students use the given pairs to find the missing equivalent ratios.',
      settings: {
        lines: [
          { label: 'blue paint (cups)', start: '0', step: '3', shows: 'nnnbxb' },
          { label: 'yellow paint (cups)', start: '0', step: '5', shows: 'nnbnbx' },
        ],
        intervals: 5,
      },
    },
    {
      slug: 'double-number-line-for-a-unit-rate',
      title: 'Double number line for a unit rate: the cost of one ticket',
      alt: 'A double number line of cost ($) over tickets from 0 to 5, with 4 tickets costing $28, and a blank box over 1 ticket circled in blue',
      caption:
        'A double number line for finding a unit price: 4 tickets cost $28. The tickets line counts 0 to 5, and the cost line shows only $0 and $28, with a blank box over 1 ticket. A blue ring marks the pair for 1 ticket, the unit rate students find.',
      settings: {
        lines: [
          { label: 'cost ($)', start: '0', step: '7', format: 'money', shows: 'nbxxnx' },
          { label: 'tickets', start: '0', step: '1' },
        ],
        intervals: 5,
        marked: [1],
        markStyle: 'ring',
      },
    },
    {
      slug: 'percent-double-number-line-find-20-percent',
      title: 'Percent double number line: find 20% of 20',
      alt: 'A double number line with percent from 0% to 100% in 5 equal parts over pages, with 0% and 0, 20% and a blank box, and 100% and 20 given, and a dashed line linking 20% to the blank',
      caption:
        'A percent double number line split into 5 equal parts, with percent on top and pages underneath. Only 0% = 0 and 100% = 20 pages are given; under 20% is a blank box, linked to it by a dashed line, and the ticks between are left bare. Students find 20% of 20.',
      settings: {
        lines: [
          { label: 'percent', start: '0', step: '20', format: 'percent', shows: 'nnxxxn' },
          { label: 'pages', start: '0', step: '4', shows: 'nbxxxn' },
        ],
        intervals: 5,
        marked: [1],
      },
    },
    {
      slug: 'percent-double-number-line-past-100-percent-find-the-whole',
      title: 'Percent past 100%: find the whole',
      alt: 'A double number line with percent counting by 10% to 140% over cost ($), with only 0%, 100% and 140% written on top and $0, a question mark and $28 underneath, and the 100% pair circled in blue',
      caption:
        'A double number line for finding the whole when a part is more than 100%: 140% is $28. The percent line has 14 equal parts counting by 10%, but only 0%, 100% and 140% are written. Under 100% is a ?, ringed in blue, for students to find the whole ($20).',
      settings: {
        lines: [
          { label: 'percent', start: '0', step: '10', format: 'percent', shows: 'nxxxxxxxxxnxxxn' },
          { label: 'cost ($)', start: '0', step: '2', format: 'money', shows: 'nxxxxxxxxxqxxxn' },
        ],
        intervals: 14,
        marked: [10],
        markStyle: 'ring',
      },
    },
    {
      slug: 'fraction-decimal-and-percent-number-lines',
      title: 'Fraction, decimal and percent number lines',
      alt: 'Three number lines from 0 to 1 in quarters, labeled fraction, decimal and percent, with some numbers left as blank boxes and the column under 3/4 circled',
      caption:
        'Three lined-up number lines from 0 to 1 in quarters: fractions on top, decimals in the middle and percents at the bottom. A few numbers are blank boxes for students to fill in, and a ring marks the column under 3/4, where they write 0.75 and 75%.',
      settings: {
        lines: [
          { label: 'fraction', start: '0', step: '1/4', shows: 'nnbnn' },
          { label: 'decimal', start: '0', step: '0.25', shows: 'nbnbn' },
          { label: 'percent', start: '0', step: '25', format: 'percent', shows: 'nnnbn' },
        ],
        marked: [3],
        markStyle: 'ring',
      },
    },
  ]),

  ...examplesOf('triangle', [
    {
      slug: 'right-triangle-legs-3-and-4-hypotenuse-x',
      title: 'Right triangle with legs 3 and 4: find the hypotenuse',
      alt: 'Right triangle ABC with the right angle at B, leg AB labeled 3, leg BC labeled 4 and the hypotenuse CA labeled x',
      caption:
        'A right triangle ABC drawn to scale, with a right-angle square at B. The legs are labeled with their lengths, 3 along the bottom (AB) and 4 up the side (BC), and the hypotenuse CA is labeled x. Use it for the Pythagorean theorem.',
      settings: { A: '', AB: '3', BC: '4', BLabel: 'none', BCLabel: 'auto', CALabel: 'text', CAText: 'x' },
    },
    {
      slug: '30-60-90-triangle-hypotenuse-10',
      title: '30-60-90 triangle with hypotenuse 10',
      alt: 'Right triangle ABC with a 30° angle at A, a right angle at B, the hypotenuse labeled 10 and the legs labeled x and y',
      caption:
        'A 30-60-90 right triangle ABC drawn to scale, with the 30° angle at A marked and labeled and a right-angle square at B. The hypotenuse is labeled 10, the short leg BC, across from the 30° angle, is labeled x, and the long leg AB is labeled y.',
      settings: { A: '30', AB: '', CA: '10', BLabel: 'none', ABLabel: 'text', ABText: 'y' },
    },
    {
      slug: 'sohcahtoa-find-the-opposite-side',
      title: 'SOHCAHTOA: find the side opposite a 35° angle',
      alt: 'Right triangle ABC with a 35° angle at A, a right angle at B, the hypotenuse labeled 12 cm and the side opposite A labeled x',
      caption:
        'A right triangle ABC with a 35° angle at A and a right-angle square at B. The hypotenuse CA is labeled 12 cm and the side BC, opposite the 35° angle, is labeled x; the side AB next to it has no label. Students pick sine to find x.',
      settings: { A: '35', AB: '', CA: '12', BLabel: 'none', unit: 'cm' },
    },
    {
      slug: 'law-of-cosines-two-sides-and-included-angle',
      title: 'Law of cosines: two sides and the angle between them',
      alt: 'Triangle ABC with AB labeled 8 m, CA labeled 11 m, the 40° angle between them at A, and the third side BC labeled x',
      caption:
        'A triangle ABC drawn to scale with two sides and the angle between them given: AB is 8 m, CA is 11 m and ∠A is 40°, marked with an arc. The third side, BC, is labeled x. There is no right angle, so students use the law of cosines.',
      settings: { A: '40', B: '', AB: '8', CA: '11', unit: 'm' },
    },
    {
      slug: 'isosceles-triangle-with-height-for-area',
      title: 'Isosceles triangle with its height drawn, for area',
      alt: 'Isosceles triangle ABC with base AB labeled 10, equal sides CA and BC labeled 13 with one tick mark each, and a dashed height from C labeled h',
      caption:
        'An isosceles triangle ABC with base AB labeled 10 and its two equal sides, CA and BC, each labeled 13 and marked with a congruence tick. A dashed height runs from C down to the middle of AB, labeled h, with a right-angle square where it meets the base. Students find h, then the area.',
      settings: { A: '', B: '', AB: '10', BC: '13', CA: '13', BCLabel: 'auto', BCTicks: 1, CATicks: 1, hC: true, hCLabel: 'text', hCText: 'h' },
    },
  ]),

  ...examplesOf('congruent-triangles', [
    {
      slug: 'sas-congruent-triangles-one-flipped',
      title: 'SAS congruent triangles, one a mirror image',
      alt: 'Two separate triangles, ABC and DEF, the second a mirror image of the first, with one tick on AB and DE, two ticks on CA and FD, and one arc at angles A and D',
      caption:
        'Two separate congruent triangles, ABC and DEF, where DEF is a mirror image of ABC. Sides AB and DE have one tick, sides CA and FD have two ticks, and the angles between them, ∠A and ∠D, have one arc each. Students name the shortcut (SAS) and write the congruence statement, matching parts by their marks rather than by where they sit.',
      settings: {},
    },
    {
      slug: 'kite-with-a-shared-side-sss',
      title: 'Kite split by a shared side, for SSS and the reflexive property',
      alt: 'A kite ABCD with diagonal AC drawn, making triangles ABC and ADC; AB and AD have one tick, CB and CD have two ticks, and AC is unmarked',
      caption:
        'A kite ABCD cut by its diagonal AC into triangles ABC and ADC. AB and AD are marked with one tick, BC and DC with two ticks, and the shared side AC is left unmarked so students give it by the reflexive property and prove the triangles congruent by SSS.',
      settings: { layout: 'shared', a1: '', s12: '5', s23: '6', s31: '9', shortcut: 'SSS', copyFlip: false },
    },
    {
      slug: 'vertical-angles-bowtie-sas',
      title: 'Bowtie triangles at vertical angles, for SAS',
      alt: 'Triangles ABC and EDC meeting at C, where segments AE and BD cross; AC and EC have two ticks, BC and DC one tick, and the vertical angles at C one arc each',
      caption:
        'Two triangles, ABC and EDC, meeting at C where segments AE and BD cross, so C is the midpoint of both: AC and EC have two ticks and BC and DC one tick. The vertical angles at C are marked with one arc each. Students prove the triangles congruent by SAS.',
      settings: { layout: 'vertical', a1: '', s12: '', a3: '55', s23: '5', s31: '6', copyFlip: false, free: true },
    },
    {
      slug: 'overlapping-triangles-sharing-an-angle',
      title: 'Overlapping triangles sharing an angle',
      alt: 'Triangles ABD and ACE overlapping, with E on AB and D on AC; AE and AD have two ticks, EB and DC one tick, and the shared angle A one arc',
      caption:
        'Two overlapping triangles, ABD and ACE, sharing the angle at A, with E on AB and D on AC, and BD and CE crossing. AE and AD have two ticks and EB and DC one tick, so AB and AC are equal too, and the shared angle A has an arc. Students prove the triangles congruent by SAS.',
      settings: { layout: 'overlap', a1: '40', s12: '9', s31: '5', copyFlip: false, free: true },
    },
    {
      slug: 'hl-right-triangles-one-turned',
      title: 'Right triangles for HL (hypotenuse-leg), one turned',
      alt: 'Right triangles ABC and DEF with right-angle squares at C and F, the second turned a quarter turn; legs BC and EF have one tick and hypotenuses AB and DE two ticks',
      caption:
        'Two right triangles, ABC and DEF, with right-angle squares at C and F, the second turned a quarter turn so the right angles sit in different corners. The legs BC and EF have one tick and the hypotenuses AB and DE two ticks. Students prove the triangles congruent by HL.',
      settings: { layout: 'right', a1: '', a3: '90', s12: '10', s31: '6', shortcut: 'HL', copyFlip: false, copyTurn: 90 },
    },
    {
      slug: 'cpctc-solve-for-x-with-matching-sides',
      title: 'CPCTC: solve for x from matching sides',
      alt: 'Triangles ABC and DEF, the second turned upside down, marked for SAS, with AB labeled 2x + 4, DE labeled 3x − 1, CA and FD labeled 10 and angles A and D labeled 50°',
      caption:
        'Two congruent triangles, ABC and DEF, the second turned upside down, marked for SAS. The matching sides AB and DE are labeled 2x + 4 and 3x − 1; CA and FD are both 10 and ∠A and ∠D are both 50°. Students set the matching sides equal to find x.',
      settings: {
        s12: '14', s31: '10', copyFlip: false, copyTurn: 180,
        S12Label1: 'text', S12Text1: '2x+4', S12Label2: 'text', S12Text2: '3x-1',
        S31Label1: 'measure', S31Label2: 'measure', A1Label1: 'measure', A1Label2: 'measure',
      },
    },
  ]),

  ...examplesOf('triangle-centers', [
    {
      slug: 'circumcenter-perpendicular-bisectors-circumscribed-circle-solve-for-x',
      title: 'Circumcenter with perpendicular bisectors: solve for x',
      alt: 'Triangle ABC with its perpendicular bisectors meeting at P inside it, right-angle squares and tick marks at the midpoints D, E and F, a circle through A, B and C, and dashed segments PA labeled 4x − 8 and PB labeled 3x + 2',
      caption:
        'An acute triangle ABC with the perpendicular bisector of each side drawn through its midpoint, D on BC, E on CA and F on AB, with a right-angle square and one, two or three ticks on the halves of each side. They meet at the circumcenter P, inside the triangle, with the circle through all three corners around it. Dashed segments run from P to each corner; PA is labeled 4x − 8 and PB 3x + 2, so students set them equal.',
      settings: { spokes: true, circle: true, cALabel: 'text', cAText: '4x-8', cBLabel: 'text', cBText: '3x+2' },
    },
    {
      slug: 'incenter-angle-bisectors-distance-to-the-sides',
      title: 'Incenter: equal distances to the sides',
      alt: 'Triangle ABC with its angle bisectors meeting at I, matching arcs on the halves of each angle, and dashed segments from I meeting the sides at right angles at D, E and F; IF is labeled 5x − 1 and IE 2x + 11',
      caption:
        'A triangle ABC with the bisector of each angle drawn from its corner to the incenter I, and matching arcs on the two halves of each angle: one at A, two at B and three at C. Dashed segments run from I to each side, meeting it at right angles at D, E and F. IF is labeled 5x − 1 and IE 2x + 11; the incenter is the same distance from every side, so they are equal.',
      settings: { center: 'incenter', reach: 'center', spokes: true, oABLabel: 'text', oABText: '5x-1', oCALabel: 'text', oCAText: '2x+11' },
    },
    {
      slug: 'centroid-medians-2-to-1-ratio',
      title: 'Centroid and medians: the 2 to 1 ratio',
      alt: 'Triangle ABC with its three medians meeting at G, tick marks at the midpoints D, E and F, and the median from A split into AG labeled 3x + 8 and GD labeled x + 6',
      caption:
        'A triangle ABC with each median drawn from a corner to the midpoint of the side across, D on BC, E on CA and F on AB, with matching ticks on the halves of each side. The medians meet at the centroid G. On the median from A, AG is labeled 3x + 8 and GD x + 6; AG is twice GD, so 3x + 8 = 2(x + 6).',
      settings: { center: 'centroid', cALabel: 'text', cAText: '3x+8', oBCLabel: 'text', oBCText: 'x+6' },
    },
    {
      slug: 'orthocenter-outside-an-obtuse-triangle',
      title: 'Orthocenter outside an obtuse triangle',
      alt: 'Obtuse triangle ABC with its obtuse angle at C; the altitudes from A and B land on the sides run on in dashes at D and E, the altitude from C lands on AB at F, and all three run on in dashes to meet at H above C',
      caption:
        'An obtuse triangle ABC with ∠A = 30° and ∠B = 35°, so ∠C is 115°. The altitudes from A and B land outside the triangle, on BC and CA run on in dashes, at D and E; the altitude from C lands on AB at F. Each has a right-angle square at its foot, and all three run on in dashes to meet at the orthocenter H, outside the triangle beyond C.',
      settings: { center: 'orthocenter', A: '30', B: '35' },
    },
    {
      slug: 'midsegment-theorem-solve-for-x',
      title: 'Midsegment theorem: solve for x',
      alt: 'Triangle ABC with midsegment ED joining the midpoints of CA and BC, tick marks on the halves of those sides, parallel arrows on ED and AB, ED labeled x + 6 and AB labeled 3x − 2',
      caption:
        'A triangle ABC with the midsegment from E, the midpoint of CA, to D, the midpoint of BC, with ticks on the halves of both sides. Parallel arrows on ED and AB show they are parallel. ED is labeled x + 6 and AB 3x − 2; the midsegment is half the side, so 2(x + 6) = 3x − 2.',
      settings: { center: 'midsegment', mABLabel: 'text', mABText: 'x+6', ABLabel: 'text', ABText: '3x-2' },
    },
    {
      slug: 'circumcenter-of-a-right-triangle-on-the-hypotenuse',
      title: 'Circumcenter of a right triangle, on the hypotenuse',
      alt: 'Right triangle ABC with the right angle at B, the perpendicular bisectors of AB and BC running from their midpoints F and D to P, the middle of the hypotenuse CA, and the circle through A, B and C centered at P',
      caption:
        'A right triangle ABC with legs AB = 6 and BC = 8 and the right angle at B. The perpendicular bisectors of the legs run from their midpoints, F and D, to the circumcenter P, which sits at the middle of the hypotenuse CA. The circle through all three corners has CA as its diameter.',
      settings: { center: 'circumcenter', A: '', B: '90', AB: '6', BC: '8', reach: 'center', circle: true },
    },
  ]),

  ...examplesOf('similar-figures', [
    {
      slug: 'similar-triangles-scale-factor-3-2-find-x',
      title: 'Similar triangles at scale factor 3/2: find x',
      alt: 'Triangle ABC with sides 6, 4 and 5 beside a reflected copy DEF with sides 9, 6 and x, matching angles marked with one and two arcs',
      caption:
        'Two similar triangles drawn to scale, ABC with sides AB = 6, BC = 4 and CA = 5, and a copy DEF one and a half times its size, reflected so it faces the other way. The copy’s sides DE and EF are labeled 9 and 6, and FD is labeled x. Angles A and D have one arc and angles B and E two, so students can match the corresponding parts.',
      settings: { copyFlip: true },
    },
    {
      slug: 'nested-triangles-parallel-line-find-x',
      title: 'Nested triangles with a line parallel to one side',
      alt: 'Triangle ADE with B on AD and C on AE, BC parallel to DE with arrows, AB labeled 6, BD labeled 3, BC labeled 7 and DE labeled x',
      caption:
        'A triangle ADE cut by segment BC, parallel to DE, with a parallel arrow on each. Side AD is split at B into AB = 6 and BD = 3, BC is 7 and DE is labeled x. Students use the triangle proportionality theorem, or similar triangles ABC and ADE, to find x, and have to take care that DE goes with the whole side AD, not with BD.',
      settings: { layout: 'nested' },
    },
    {
      slug: 'bowtie-similar-triangles-vertical-angles',
      title: 'Bowtie triangles between parallel sides',
      alt: 'Two triangles meeting at A, BC at the bottom labeled 4 and DE at the top labeled x, both with parallel arrows, AB labeled 6 and AD labeled 9, vertical angles at A marked with arcs',
      caption:
        'An hourglass of two triangles that meet at point A, with BC at the bottom and DE at the top marked parallel. AB is 6 and AD, on the same line through A, is 9; BC is 4 and DE is labeled x. The vertical angles at A each have one arc, so students can argue AA similarity before solving for x.',
      settings: { layout: 'bowtie' },
    },
    {
      slug: 'altitude-to-the-hypotenuse-geometric-mean',
      title: 'Altitude to the hypotenuse: the geometric mean',
      alt: 'Right triangle ABC with the right angle at C and altitude CD to the hypotenuse AB, AD labeled 4, DB labeled 9 and CD labeled x, with right-angle squares at C and D',
      caption:
        'A right triangle ABC with its hypotenuse AB along the bottom and the altitude from C meeting it at D, with right-angle squares at C and at D. The hypotenuse is split into AD = 4 and DB = 9, and the altitude CD is labeled x. The three triangles are similar, so x is the geometric mean of 4 and 9.',
      settings: { layout: 'altitude' },
    },
    {
      slug: 'shadow-problem-indirect-measurement',
      title: 'Shadow problem: how tall is the second object?',
      alt: 'Two upright segments on a ground line, the first 6 ft tall with a 4 ft shadow and the second labeled x with a 20 ft shadow, dashed parallel sun rays and equal angle arcs at the shadow tips',
      caption:
        'Indirect measurement drawn as plain geometry: a ground line with two upright segments, each with a right-angle square at its foot. The first is 6 ft tall and casts a 4 ft shadow; the second casts a 20 ft shadow and its height is labeled x. Dashed sun rays from each top to the end of its shadow are parallel, and the equal angles they make with the ground are marked with arcs.',
      settings: { layout: 'shadow' },
    },
    {
      slug: 'similar-rectangles-not-drawn-to-scale-expression',
      title: 'Similar rectangles not drawn to scale, with 2x + 3',
      alt: 'Rectangle ABCD 10 by 6 beside a larger rectangle EFGH with EF labeled 30 and FG labeled 2x + 3, and the note Not drawn to scale',
      caption:
        'Two similar rectangles side by side: ABCD with AB = 10 and BC = 6, and a copy EFGH three times its size with EF = 30 and FG labeled 2x + 3. The copy is drawn only twice as big, with Not drawn to scale written under the figure. Students set up a proportion and solve for x.',
      settings: { shape: 'rectangle', k: '3', toScale: false, QRText: '2x+3' },
    },
  ]),

  ...examplesOf('rectangle', [
    {
      slug: 'rectangle-12-cm-by-5-cm-area-and-perimeter',
      title: 'Rectangle 12 cm by 5 cm for area and perimeter',
      alt: 'A rectangle ABCD drawn to scale, its bottom side labeled 12 cm and its right side 5 cm, with right-angle squares at the corners',
      caption:
        'A rectangle ABCD drawn to scale, 12 cm long and 5 cm wide, with its length labeled along the bottom side AB and its width along the right side BC. Each corner has a right-angle square. The other two sides are left unlabeled for students to work out.',
      settings: { AB: '12', BC: '5', unit: 'cm' },
    },
    {
      slug: 'rectangle-diagonal-labeled-x-pythagorean-theorem',
      title: 'Rectangle with a diagonal labeled x',
      alt: 'A rectangle 8 by 6 with diagonal AC drawn and labeled x',
      caption:
        'A rectangle ABCD drawn to scale, with its sides labeled 8 and 6 and a right-angle square at each corner. Diagonal AC is drawn from the bottom left corner to the top right and labeled x, for a Pythagorean theorem question.',
      settings: { AB: '8', dAC: true, dACLabel: 'text', dACText: 'x' },
    },
    {
      slug: 'rectangle-with-sides-as-algebraic-expressions',
      title: 'Rectangle with sides labeled 2x + 3 and x',
      alt: 'A rectangle with its length labeled 2x + 3 and its width labeled x',
      caption:
        'A rectangle ABCD whose length AB is labeled 2x + 3 and whose width BC is labeled x, with right-angle squares at its corners. Use it for writing expressions for perimeter and area, or for solving for x given one of them.',
      settings: { AB: '13', BC: '5', ABLabel: 'text', ABText: '2x+3', BCLabel: 'text', BCText: 'x' },
    },
    {
      slug: 'square-with-diagonals-crossing-at-e',
      title: 'Square with its diagonals drawn',
      alt: 'A square ABCD with every side marked with one tick, its diagonals AC and BD crossing at E with a right-angle square',
      caption:
        'A square ABCD with a side of 7, each side marked with one congruence tick. Both diagonals are drawn and cross at a point named E, with a right-angle square there and at every corner, showing that a square’s diagonals are perpendicular.',
      settings: { kind: 'square', AB: '7', ABTicks: 1, BCTicks: 1, CDTicks: 1, DATicks: 1, dAC: true, dBD: true, cross: 'E' },
    },
  ]),

  ...examplesOf('parallelogram', [
    {
      slug: 'parallelogram-with-base-and-height-for-area',
      title: 'Parallelogram with base and height for area',
      alt: 'A parallelogram with base AB labeled 12 cm and a dashed height from D labeled 5 cm, with parallel arrows on opposite sides',
      caption:
        'A parallelogram ABCD drawn to scale, its base AB labeled 12 cm. A dashed height drops from D to the base, labeled 5 cm, with a right-angle square where it lands. Parallel arrows mark AB and CD with one arrow, and BC and DA with two.',
      settings: { AB: '12', DA: '10', A: '30', unit: 'cm', DALabel: 'none', ALabel: 'none', hD: true, hDLabel: 'measure' },
    },
    {
      slug: 'parallelogram-find-the-missing-angles',
      title: 'Parallelogram: find the missing angles',
      alt: 'A parallelogram with sides 9 and 5, angle A labeled 65 degrees and angles B, C and D labeled x, y and z',
      caption:
        'A parallelogram ABCD with sides labeled 9 and 5 and ∠A labeled 65°. The other three angles are labeled x, y and z, with parallel arrows on both pairs of opposite sides, so students use what they know about a parallelogram’s angles to find each one.',
      settings: { AB: '9', DA: '5', A: '65', BLabel: 'text', BText: 'x', CLabel: 'text', CText: 'y', DLabel: 'text', DText: 'z' },
    },
    {
      slug: 'rhombus-with-diagonals-crossing-at-e',
      title: 'Rhombus with its diagonals drawn',
      alt: 'A rhombus ABCD with side 6 and angle A 70 degrees, each side marked with one tick, its diagonals crossing at E with a right-angle square',
      caption:
        'A rhombus ABCD with side AB labeled 6 and ∠A labeled 70°, all four sides marked with one congruence tick. Both diagonals are drawn and cross at E, with a right-angle square showing that they are perpendicular.',
      settings: { kind: 'rhombus', AB: '6', A: '70', ABTicks: 1, BCTicks: 1, CDTicks: 1, DATicks: 1, dAC: true, dBD: true, cross: 'E' },
    },
  ]),

  ...examplesOf('trapezoid', [
    {
      slug: 'isosceles-trapezoid-with-bases-and-height-for-area',
      title: 'Isosceles trapezoid with bases and height for area',
      alt: 'An isosceles trapezoid with bases 14 cm and 8 cm, a dashed height of 4 cm, parallel arrows on the bases and a tick on each leg',
      caption:
        'An isosceles trapezoid ABCD drawn to scale, with its bases labeled 14 cm along the bottom and 8 cm along the top, each marked with a parallel arrow. A dashed height from D to the bottom base is labeled 4 cm, and the two equal legs are each marked with one congruence tick.',
      settings: { kind: 'isosceles-trapezoid', AB: '14', CD: '8', h: '4', unit: 'cm', ABArrows: 1, CDArrows: 1, BCTicks: 1, DATicks: 1 },
    },
    {
      slug: 'right-trapezoid-find-the-slanted-side',
      title: 'Right trapezoid: find the slanted side',
      alt: 'A right trapezoid with bases 15 and 9, a vertical leg of 8 and the slanted leg labeled x',
      caption:
        'A right trapezoid ABCD with its bases labeled 15 along the bottom and 9 along the top, marked parallel with one arrow each. The left leg DA is labeled 8 and meets both bases at right angles; the slanted leg BC is labeled x.',
      settings: { AB: '15', CD: '9', DA: '8' },
    },
    {
      slug: 'trapezoid-with-angle-a-and-height',
      title: 'Trapezoid with an angle and its height',
      alt: 'A trapezoid with bases 12 and 6, a dashed height of 5, angle A labeled 60 degrees and angle D labeled x',
      caption:
        'A trapezoid ABCD with its bases labeled 12 and 6, marked parallel with one arrow each, and a dashed height of 5 dropped from D. ∠A is labeled 60° and ∠D is labeled x, for a question on the angles along a leg between parallel lines.',
      settings: { kind: 'trapezoid', CD: '6', A: '60', ABArrows: 1, CDArrows: 1, DLabel: 'text', DText: 'x' },
    },
    {
      slug: 'isosceles-trapezoid-with-diagonals',
      title: 'Isosceles trapezoid with its diagonals drawn',
      alt: 'An isosceles trapezoid with bases 12 and 6, both diagonals drawn and crossing at E, with a tick on each leg',
      caption:
        'An isosceles trapezoid ABCD with its bases labeled 12 and 6 and marked parallel, each leg marked with one congruence tick. Both diagonals are drawn and cross at a point named E. There is no height or other label, so students can show the diagonals are the same length.',
      settings: { kind: 'isosceles-trapezoid', hD: false, ABArrows: 1, CDArrows: 1, BCTicks: 1, DATicks: 1, dAC: true, dBD: true, cross: 'E' },
    },
  ]),

  ...examplesOf('kite', [
    {
      slug: 'kite-with-diagonals-6-and-12-for-area',
      title: 'Kite with diagonals 6 and 12 for area',
      alt: 'A kite ABCD standing upright, its diagonals drawn and labeled 6 and 12, crossing at a right angle, with its equal sides marked',
      caption:
        'A kite ABCD standing upright on its line of symmetry, its short sides marked with one tick and its long sides with two. Both diagonals are drawn: AC across is labeled 6 and BD down the middle 12, with a right-angle square where they cross and another at the top corner B. No side lengths are shown, so students find the area from the diagonals.',
      settings: {
        AB: '3sqrt(2)', DA: '3sqrt(10)', B: '90', ABLabel: 'none', DALabel: 'none', BLabel: 'none',
        dAC: true, dACLabel: 'measure', dBD: true, dBDLabel: 'measure', moved: 'dBD:110,0',
      },
    },
    {
      slug: 'kite-find-the-missing-angle',
      title: 'Kite: find the missing angle',
      alt: 'A kite with short sides 6 and long sides 10, angle B labeled 110 degrees, equal angles A and C marked with arcs and angle D labeled x',
      caption:
        'A kite ABCD with its short sides labeled 6 and marked with one tick, and its long sides labeled 10 and marked with two. ∠B at the top is labeled 110°, the two equal angles A and C are marked with one arc each, and ∠D at the bottom is labeled x.',
      settings: { AB: '6', DA: '10', B: '110', AArcs: 1, CArcs: 1, DLabel: 'text', DText: 'x' },
    },
    {
      slug: 'kite-with-its-line-of-symmetry',
      title: 'Kite with its line of symmetry',
      alt: 'A kite with sides 7 in and 12 in and angle B 80 degrees, with the diagonal BD drawn dashed as its line of symmetry',
      caption:
        'A kite ABCD with its short sides labeled 7 in and its long sides 12 in, each pair of equal sides marked with ticks, and ∠B labeled 80°. The diagonal BD from top to bottom is drawn dashed: the kite’s line of symmetry.',
      settings: { AB: '7', DA: '12', B: '80', unit: 'in', dBD: true, dBDStyle: 'dashed' },
    },
  ]),

  ...examplesOf('regular-polygon', [
    {
      slug: 'regular-hexagon-with-apothem-for-area',
      title: 'Regular hexagon with its apothem, for area',
      alt: 'A regular hexagon with its bottom side labeled 10 cm and a dashed apothem from the center dot to that side labeled 8.7 cm',
      caption:
        'A regular hexagon with its center marked by a dot. The bottom side is labeled 10 cm, and a dashed apothem runs from the center to the middle of that side, labeled 8.7 cm, with a right-angle square where it meets the side. Students use the apothem and perimeter to find the area.',
      settings: { size: '10', unit: 'cm', apothemLabel: 'measure' },
    },
    {
      slug: 'regular-pentagon-find-the-interior-angle',
      title: 'Regular pentagon: find the interior angle',
      alt: 'A regular pentagon with its bottom side labeled 6 and the angle in its bottom left corner marked with an arc and labeled x',
      caption:
        'A regular pentagon with its bottom side labeled 6. The interior angle in its bottom left corner is marked with an arc and labeled x, for students to find from the number of sides. No center or other lines are drawn.',
      settings: { n: 5, size: '6', angleLabel: 'text', angleText: 'x', apothem: false, dot: false },
    },
    {
      slug: 'regular-octagon-with-all-its-radii',
      title: 'Regular octagon split into triangles by its radii',
      alt: 'A regular octagon with a dashed radius from its center dot to each of its eight corners, one of them labeled 5',
      caption:
        'A regular octagon with a dot at its center and a dashed radius to each of its eight corners, splitting it into eight matching triangles. The radius to the bottom right corner is labeled 5. Use it for central angles, or to find the area from the triangles.',
      settings: { n: 8, sizeBy: 'radius', size: '5', sideLabel: 'none', apothem: false, radius: true, radiusLabel: 'measure', radii: true },
    },
    {
      slug: 'regular-decagon-with-congruence-marks',
      title: 'Regular decagon with congruence marks',
      alt: 'A regular decagon with one tick mark on every side and an arc in every corner, and no numbers',
      caption:
        'A regular decagon, 10 sides, with a congruence tick on every side and a congruence arc in every corner, showing that all its sides and all its angles are equal. Nothing is labeled with a number, so students can name the polygon or work out its angle sum.',
      settings: { n: 10, sideLabel: 'none', sideTicks: 1, angleArcs: 1, apothem: false, dot: false },
    },
  ]),

  ...examplesOf('prism', [
    {
      slug: 'rectangular-prism-8-cm-by-3-cm-by-5-cm',
      title: 'Rectangular prism 8 cm by 3 cm by 5 cm',
      alt: 'A rectangular prism drawn to scale with its length labeled 8 cm, its width 3 cm and its height 5 cm, hidden edges dashed',
      caption:
        'A rectangular prism (a box) drawn to scale, seen from a little above, with its length labeled 8 cm along the front, its width 3 cm along the side going back, and its height 5 cm up the left. The three edges round the back are dashed. Use it for volume or surface area.',
      settings: { length: '8', height: '5' },
    },
    {
      slug: 'cube-with-6-inch-edges',
      title: 'Cube with 6-inch edges',
      alt: 'A cube with one edge labeled 6 in and its hidden edges dashed',
      caption:
        'A cube with only its front bottom edge labeled, 6 in, since every edge of a cube is the same length. The edges round the back are dashed. Use it for volume or surface area.',
      settings: { length: '6', width: '6', height: '6', unit: 'in', widthLabel: 'none', heightLabel: 'none' },
    },
    {
      slug: 'triangular-prism-with-a-right-triangle-base',
      title: 'Triangular prism with a right triangle base',
      alt: 'A triangular prism lying on its side, its right triangle end labeled 6 cm, 8 cm and 10 cm, and its length 12 cm',
      caption:
        'A triangular prism lying on its side, with a right triangle at its front end: the legs are labeled 6 cm and 8 cm, with a right-angle square between them, and the hypotenuse 10 cm. The prism’s length going back is labeled 12 cm, and its hidden edges are dashed.',
      settings: { base: 'right', triHeight: '8', height: '12', hypLabel: 'measure' },
    },
    {
      slug: 'hexagonal-prism-with-its-apothem',
      title: 'Hexagonal prism with its apothem',
      alt: 'A hexagonal prism with a side labeled 4 cm, its height 10 cm, and an apothem of 3.5 cm drawn on its top face',
      caption:
        'A prism with a regular hexagon for its base, standing up, with the front bottom side labeled 4 cm and the height 10 cm. On the top face, the apothem runs from the center, drawn as a dot, to the middle of a side, with a right-angle square, and is labeled 3.5 cm. The hidden edges are dashed.',
      settings: { base: 'regular', height: '10', apothemLabel: 'measure', moved: 'apothem:15,0' },
    },
    {
      slug: 'rectangular-prism-with-a-missing-height-x',
      title: 'Rectangular prism with a missing height x',
      alt: 'A rectangular prism with its length labeled 12 ft, its width 4 ft and its height x',
      caption:
        'A rectangular prism with its length labeled 12 ft and its width 4 ft, and its height labeled x. Give students the volume and ask for x.',
      settings: { length: '12', width: '4', height: '5', heightLabel: 'text', heightText: 'x', unit: 'ft' },
    },
  ]),

  ...examplesOf('unit-cubes', [
    {
      slug: 'rectangular-prism-of-unit-cubes-5-by-3-by-4',
      title: 'Rectangular prism of unit cubes, 5 by 3 by 4',
      alt: 'A rectangular prism built of unit cubes, 5 cubes long, 3 wide and 4 high, with the rows along each edge tinted blue and labeled 5 cubes, 3 cubes and 4 cubes',
      caption:
        'A box built of unit cubes, 5 cubes along the front, 3 going back and 4 high. The row along the front, the row going back on the right and the column up the front left are tinted blue and labeled 5 cubes, 3 cubes and 4 cubes, so students can count them and multiply to find the volume.',
      settings: { length: 5, height: 4, highlight: true },
    },
    {
      slug: 'box-with-a-bottom-layer-and-a-column-of-unit-cubes',
      title: 'Box with a bottom layer and a column of unit cubes',
      alt: 'An open box 4 cubes long, 3 wide and 5 high, with its bottom layer of 12 cubes filled and a blue column of cubes up the front left corner, labeled 4 cubes, 3 cubes and 5 cubes',
      caption:
        'The outline of a box, its back edges dashed, with only the bottom layer of unit cubes filled in and one column of cubes up the front left corner to show the height. The edges are labeled 4 cubes, 3 cubes and 5 cubes. Ask how many cubes fill the box, or how many more are needed.',
      settings: { height: 5, fill: 'layers', highlight: true },
    },
    {
      slug: 'box-with-unit-cubes-along-its-length-width-and-height',
      title: 'Box with unit cubes along its length, width and height',
      alt: 'The outline of a box with one row of cubes along its length, 6 cubes, its width, 3 cubes, and its height, 4 cubes, tinted blue',
      caption:
        'The outline of a box, its back edges dashed, with a single row of unit cubes along the front bottom edge, the bottom edge going back on the right and up the front left corner: 6, 3 and 4 cubes. Students picture the rest of the cubes and work out how many fill the box.',
      settings: { length: 6, height: 4, fill: 'edges', highlight: true },
    },
    {
      slug: 'rectangular-prism-of-centimeter-cubes-labeled-in-cm',
      title: 'Rectangular prism of centimeter cubes labeled in cm',
      alt: 'A rectangular prism built of 1 cm cubes, labeled 4 cm, 2 cm and 3 cm',
      caption:
        'A box built of unit cubes with its edges labeled as lengths instead of counts: 4 cm along the front, 2 cm going back and 3 cm high. Use it to connect counting cubes to multiplying length, width and height, with the volume in cubic centimeters.',
      settings: { width: 2, labels: 'length' },
    },
    {
      slug: 'box-with-two-layers-of-cubes-and-a-missing-height',
      title: 'Box with two layers of cubes and a missing height',
      alt: 'An open box 5 cubes long and 4 wide with two layers of cubes filled, its height labeled with a blank line',
      caption:
        'The outline of a box, 5 cubes long and 4 wide, with its bottom two layers of unit cubes filled and no column, and a blank line for its height. Tell students how many cubes fill the box and ask for the height.',
      settings: { length: 5, width: 4, fill: 'layers', layers: 2, column: false, blank: 'height' },
    },
  ]),

  ...examplesOf('cylinder', [
    {
      slug: 'cylinder-with-radius-4-cm-and-height-10-cm',
      title: 'Cylinder with radius 4 cm and height 10 cm',
      alt: 'A cylinder with its radius drawn on the top circle and labeled 4 cm, and its height labeled 10 cm',
      caption:
        'A right cylinder drawn to scale, with a radius drawn from the center of its top circle to the edge and labeled 4 cm, and its height labeled 10 cm up the side. The back half of the bottom circle is dashed. Use it for volume or surface area.',
      settings: { radius: '4', height: '10' },
    },
    {
      slug: 'cylinder-with-diameter-12-inches-and-height-9-inches',
      title: 'Cylinder with diameter 12 inches and height 9 inches',
      alt: 'A cylinder with a diameter drawn across its top circle labeled 12 in, and its height labeled 9 in',
      caption:
        'A right cylinder with a diameter drawn right across its top circle and labeled 12 in, and its height labeled 9 in. Students halve the diameter to find the radius.',
      settings: { diameter: true, radius: '12', height: '9', unit: 'in' },
    },
    {
      slug: 'oblique-cylinder-with-its-height-and-lean',
      title: 'Oblique cylinder with its height and lean',
      alt: 'An oblique cylinder leaning to the right with its radius labeled 3 cm, its dashed height 8 cm and its lean 4 cm',
      caption:
        'An oblique cylinder leaning to the right, its top circle slid sideways past its base. Its radius is labeled 3 cm. The height is drawn dashed straight down from the top’s center to the base’s extended line, with a right-angle square, and labeled 8 cm, and the lean along that line is labeled 4 cm.',
      settings: { oblique: true, height: '8', lean: '4', moved: 'lean:-30,0' },
    },
    {
      slug: 'cylinder-with-radius-r-and-height-h',
      title: 'Cylinder with radius r and height h',
      alt: 'A cylinder with its radius labeled r and its height labeled h, with no numbers',
      caption:
        'A right cylinder labeled only with letters: its radius r, drawn from the center of the top circle, and its height h. Use it beside the volume formula V = πr²h, or on a formula sheet.',
      settings: { radius: '5', height: '6', unit: '', radiusLabel: 'text', radiusText: 'r', heightLabel: 'text', heightText: 'h' },
    },
  ]),

  ...examplesOf('pyramid', [
    {
      slug: 'square-pyramid-with-slant-height-10-cm',
      title: 'Square pyramid with slant height 10 cm',
      alt: 'A square pyramid with base edges labeled 12 cm and a dashed slant height of 10 cm down the front face',
      caption:
        'A square pyramid with two base edges labeled 12 cm. The slant height is drawn dashed from the tip down the middle of the front face to the base edge, with a right-angle square, and labeled 10 cm; the height isn’t drawn. Hidden edges are dashed. Use it for surface area.',
      settings: { length: '12', width: '12', height: '', slant: '10', showHeight: false },
    },
    {
      slug: 'rectangular-pyramid-8-cm-by-6-cm-height-9-cm',
      title: 'Rectangular pyramid 8 cm by 6 cm with height 9 cm',
      alt: 'A rectangular pyramid with base edges labeled 8 cm and 6 cm and its dashed height labeled 9 cm',
      caption:
        'A rectangular pyramid with its base edges labeled 8 cm and 6 cm. Its height is drawn dashed from the tip straight down to the middle of the base, with a right-angle square, and labeled 9 cm. Hidden edges are dashed. Use it for volume.',
      settings: { length: '8', height: '9', depth: 'left' },
    },
    {
      slug: 'hexagonal-pyramid-with-its-apothem-and-height',
      title: 'Hexagonal pyramid with its apothem and height',
      alt: 'A hexagonal pyramid with a base side labeled 4 cm, its dashed height 9 cm and the base’s apothem 3.5 cm',
      caption:
        'A pyramid on a regular hexagon, with a base side labeled 4 cm and its height drawn dashed from the tip to the center of the base and labeled 9 cm. The base’s apothem runs from the center to the middle of the front side, with a right-angle square, and is labeled 3.5 cm. Hidden edges are left off.',
      settings: { base: 'regular', height: '9', apothemLabel: 'measure', depth: 'left', hidden: false },
    },
  ]),

  ...examplesOf('cone', [
    {
      slug: 'cone-with-radius-4-cm-and-height-9-cm',
      title: 'Cone with radius 4 cm and height 9 cm',
      alt: 'A cone with its dashed height labeled 9 cm and a dashed radius labeled 4 cm on its base',
      caption:
        'A right cone drawn to scale, with its height drawn dashed from the tip down to the center of the base and labeled 9 cm, and a radius drawn dashed from the center to the edge and labeled 4 cm, with a right-angle square between them. The back of the base circle is dashed. Use it for volume.',
      settings: { radius: '4', height: '9' },
    },
    {
      slug: 'cone-with-the-slant-height-labeled-x',
      title: 'Cone with the slant height labeled x',
      alt: 'A cone with its height labeled 8 cm, its radius 6 cm and its slant height x',
      caption:
        'A right cone with its dashed height labeled 8 cm and its radius 6 cm, with a right-angle square between them, and its sloping side labeled x. Students use the Pythagorean theorem to find the slant height.',
      settings: { radius: '6', height: '8', slantLabel: 'text', slantText: 'x' },
    },
    {
      slug: 'cone-with-diameter-10-cm-and-slant-height-13-cm',
      title: 'Cone with diameter 10 cm and slant height 13 cm',
      alt: 'A cone with a dashed diameter across its base labeled 10 cm and its slant height labeled 13 cm',
      caption:
        'A right cone with a diameter drawn dashed across its base and labeled 10 cm, and its sloping side labeled 13 cm. Its height is drawn dashed from the tip to the base with a right-angle square but isn’t labeled, for students to find.',
      settings: { diameter: true, radius: '10', height: '', slant: '13' },
    },
    {
      slug: 'cone-with-radius-r-and-height-h',
      title: 'Cone with radius r and height h',
      alt: 'A cone with its dashed height labeled h and its radius labeled r, with no numbers',
      caption:
        'A right cone labeled only with letters: its dashed height h and its radius r, with a right-angle square between them. Use it beside the volume formula V = ⅓πr²h, or on a formula sheet.',
      settings: { height: '5', unit: '', radiusLabel: 'text', radiusText: 'r', heightLabel: 'text', heightText: 'h' },
    },
  ]),

  ...examplesOf('net', [
    {
      slug: 'net-of-a-rectangular-prism-8-cm-by-3-cm-by-5-cm',
      title: 'Net of a rectangular prism 8 cm by 3 cm by 5 cm',
      alt: 'The net of a rectangular prism: four rectangles in a row with a rectangle above and below the second, fold lines dashed, labeled 8 cm, 3 cm and 5 cm',
      caption:
        'The net of a rectangular prism (a box) drawn to scale: its four sides in a row, 3 cm, 8 cm, 3 cm and 8 cm wide and 5 cm tall, with its top and bottom on the second. The fold lines between faces are dashed and the cut edges round the outside are solid. Only one edge of each length is labeled, so students match edges to find the rest. Use it for surface area.',
      settings: { length: '8', height: '5' },
    },
    {
      slug: 'net-of-a-cube-with-faces-named',
      title: 'Net of a cube with its faces named',
      alt: 'The cross-shaped net of a cube, six squares with dashed fold lines, the faces named A to F and one edge labeled 4 cm',
      caption:
        'The cross-shaped net of a cube: a row of four squares with one square above and one below the second. The faces are named A to F in reading order and one edge is labeled 4 cm. Ask which face is opposite A when it’s folded, or for its surface area.',
      settings: { shape: 'cube', faceText: 'names' },
    },
    {
      slug: 'cube-net-with-glue-tabs-to-cut-out',
      title: 'Cube net with glue tabs to cut out',
      alt: 'A net of a cube, two squares then a row of three then one, with gray glue tabs on seven of its edges and dashed fold lines',
      caption:
        'One of the 11 nets of a cube, two squares on top, a row of three below them and one square under that, with a gray glue tab on one of each pair of edges that meet when it’s folded. The fold lines, tabs’ included, are dashed. Print it for students to cut out, fold and glue into a cube.',
      settings: { shape: 'cube', cubeNet: 7, tabs: true, sideLabel: 'none' },
    },
    {
      slug: 'net-of-a-triangular-prism-with-a-right-triangle-base',
      title: 'Net of a triangular prism with a right triangle base',
      alt: 'The net of a triangular prism: three rectangles 8 cm, 6 cm and 10 cm wide and 12 cm long, with a right triangle above and below the middle one',
      caption:
        'The net of a triangular prism whose ends are right triangles with legs 6 cm and 8 cm and a 10 cm hypotenuse. Its three rectangular sides are in a row, all 12 cm long, with a triangle above and below the middle one and a right-angle square at each right angle. The 6 cm is written inside the middle rectangle, since that edge is a fold on both sides.',
      settings: { base: 'right', triHeight: '8', height: '12' },
    },
    {
      slug: 'net-of-a-square-pyramid-with-slant-height',
      title: 'Net of a square pyramid with its slant height',
      alt: 'The net of a square pyramid: a square with sides 6 cm and a triangle on each side, the bottom triangle’s slant height dashed and labeled 5 cm',
      caption:
        'The net of a square pyramid: a 6 cm square base with a triangle on each of its sides. The slant height is drawn dashed down the middle of the bottom triangle, with a right-angle square where it meets the base, and labeled 5 cm. Use it to find the lateral area or the surface area.',
      settings: { shape: 'pyramid', length: '6', width: '6' },
    },
    {
      slug: 'net-of-a-rectangular-pyramid-with-face-areas',
      title: 'Net of a rectangular pyramid with face areas',
      alt: 'The net of a rectangular pyramid, a 10 cm by 6 cm base with a triangle on each side, each face named and its area written in it, matching faces tinted alike',
      caption:
        'The net of a rectangular pyramid with a 10 cm by 6 cm base, whose two pairs of triangles have different slant heights, 5 cm and about 6.4 cm, each dashed and labeled. Each face is named A to E with its area written under its name, and faces that match are tinted alike. Use it as an answer key for surface area.',
      settings: { shape: 'pyramid', length: '10', width: '6', faceText: 'both', shade: true },
    },
    {
      slug: 'net-of-a-cylinder-with-radius-3-cm-and-height-10-cm',
      title: 'Net of a cylinder with radius 3 cm and height 10 cm',
      alt: 'The net of a cylinder: a rectangle 10 cm tall and 18.8 cm long with a circle of radius 3 cm touching its top and bottom',
      caption:
        'The net of a cylinder: a rectangle with a circle touching the middle of its top and of its bottom. The top circle’s radius is drawn and labeled 3 cm, the rectangle’s height 10 cm, and its length, the circles’ circumference, 18.8 cm. Use it to show why a cylinder’s lateral area is its circumference times its height.',
      settings: { shape: 'cylinder', height: '10', circLabel: 'measure' },
    },
    {
      slug: 'net-of-a-cone-with-its-sector-angle',
      title: 'Net of a cone with its sector angle',
      alt: 'The net of a cone: a sector of a circle with straight sides 5 cm and a 216° angle at its tip, and a circle of radius 3 cm touching its arc',
      caption:
        'The net of a cone with radius 3 cm and slant height 5 cm: its curved side unrolled into a sector of a circle of radius 5 cm, its angle of 216° marked at its tip, and its base, a circle of radius 3 cm, touching the middle of the arc. Use it to find a cone’s lateral area.',
      settings: { shape: 'cone', angleLabel: 'measure' },
    },
  ]),

  ...examplesOf('sphere', [
    {
      slug: 'sphere-with-radius-6-cm',
      title: 'Sphere with radius 6 cm',
      alt: 'A sphere with a radius drawn from its center to its edge and labeled 6 cm',
      caption:
        'A sphere with a circle round its middle, the back half dashed, and a radius drawn from the center, shown as a dot, to the edge and labeled 6 cm. Use it for volume or surface area.',
      settings: { radius: '6' },
    },
    {
      slug: 'sphere-with-diameter-14-inches',
      title: 'Sphere with diameter 14 inches',
      alt: 'A sphere with a diameter drawn right across its middle and labeled 14 in',
      caption:
        'A sphere with a circle round its middle, the back half dashed, and a diameter drawn right across it through the center, labeled 14 in. Students halve it to find the radius.',
      settings: { diameter: true, radius: '14', unit: 'in' },
    },
    {
      slug: 'hemisphere-with-radius-5-m',
      title: 'Hemisphere with radius 5 m',
      alt: 'A hemisphere with its flat face down, like a dome, and a radius on its flat face labeled 5 m',
      caption:
        'A hemisphere with its flat face down, like a dome. The back of the flat face’s circle is dashed, and a radius is drawn from its center to the edge and labeled 5 m.',
      settings: { shape: 'hemisphere', radius: '5', unit: 'm' },
    },
    {
      slug: 'hemisphere-bowl-with-radius-8-cm',
      title: 'Hemisphere bowl with radius 8 cm',
      alt: 'A hemisphere with its flat face up, like a bowl, and a radius across its top labeled 8 cm',
      caption:
        'A hemisphere with its flat face up, like a bowl, and a radius drawn from the center of the top circle to its edge, labeled 8 cm. Use it for how much a bowl holds.',
      settings: { shape: 'hemisphere', bowl: true, radius: '8' },
    },
  ]),

  ...examplesOf('box-plot', [
    {
      slug: 'box-plot-of-test-scores',
      title: 'Box plot of test scores',
      alt: 'A box plot of 15 test scores titled Test scores, over a number line from 60 to 100 labeled Score (points)',
      caption:
        'A box plot of 15 test scores from 62 to 98, titled Test scores, over a number line from 60 to 100 numbered every 5 and titled Score (points). None of the five-number summary is written on it, so students read the minimum, quartiles, median and maximum from the line.',
      settings: {
        rows: [{ text: '62, 68, 71, 74, 75, 78, 80, 82, 84, 85, 88, 90, 91, 94, 98' }],
        title: 'Test scores',
        titleMode: 'text',
        axisTitle: 'Score (points)',
        axisTitleMode: 'text',
      },
    },
    {
      slug: 'comparing-two-box-plots-class-a-and-class-b',
      title: 'Comparing two box plots: Class A and Class B',
      alt: 'Two box plots, Class A above Class B, over one number line from 50 to 100 labeled Score',
      caption:
        'Two box plots of ten test scores each, named Class A and Class B, drawn one above the other over the same number line from 50 to 100, with a tick every 5 and a number every 10. Sharing one line lets students compare the two classes’ medians, spreads and ranges straight down.',
      settings: {
        rows: [
          { text: '55, 60, 64, 70, 72, 75, 78, 81, 85, 90', name: 'Class A' },
          { text: '68, 72, 75, 77, 80, 82, 84, 86, 88, 95', name: 'Class B' },
        ],
        from: '50',
        to: '100',
        step: '5',
        every: 2,
        axisTitle: 'Score',
        axisTitleMode: 'text',
      },
    },
    {
      slug: 'box-plot-from-five-number-summary-quartiles-labeled',
      title: 'Box plot from a five-number summary, with Q1, the median and Q3 labeled',
      alt: 'A box plot over a number line from 10 to 40 with 18, 25 and 31 written above Q1, the median and Q3',
      caption:
        'A box plot drawn from the five-number summary 12, 18, 25, 31, 40, over a number line from 10 to 40 numbered every 5. The values of Q1, the median and Q3, 18, 25 and 31, are written above the box; the whisker ends are left for students to read.',
      settings: {
        rows: [{ text: '12, 18, 25, 31, 40' }],
        q1Label: 'measure',
        medianLabel: 'measure',
        q3Label: 'measure',
      },
    },
    {
      slug: 'box-plot-with-outliers',
      title: 'Box plot with outliers',
      alt: 'A box plot of minutes spent on homework, with a dot for an outlier at each end beyond the whiskers',
      caption:
        'A box plot of 13 students’ minutes spent on homework, titled Minutes spent on homework, over a number line from 0 to 80 numbered every 10. The two values more than 1.5 box widths past the box, 2 and 75, are drawn as dots of their own, and the whiskers stop at the last values that aren’t outliers.',
      settings: {
        rows: [{ text: '2, 20, 22, 25, 25, 28, 30, 30, 32, 35, 38, 40, 75' }],
        outliers: true,
        title: 'Minutes spent on homework',
        titleMode: 'text',
        axisTitle: 'Minutes',
        axisTitleMode: 'text',
      },
    },
    {
      slug: 'parts-of-a-box-plot-labeled-a-to-e',
      title: 'Parts of a box plot: label the five-number summary',
      alt: 'A box plot with the letters A, B, C, D and E above its minimum, Q1, median, Q3 and maximum',
      caption:
        'A box plot over a number line from 0 to 50 numbered every 5, with the letters A to E written above its minimum, Q1, median, Q3 and maximum. Students name the part each letter marks, or read its value from the line.',
      settings: {
        rows: [{ text: '4, 15, 22, 36, 48' }],
        minLabel: 'text',
        minText: 'A',
        q1Label: 'text',
        q1Text: 'B',
        medianLabel: 'text',
        medianText: 'C',
        q3Label: 'text',
        q3Text: 'D',
        maxLabel: 'text',
        maxText: 'E',
      },
    },
  ]),

  ...examplesOf('dot-plot', [
    {
      slug: 'dot-plot-of-hours-of-sleep',
      title: 'Dot plot of hours of sleep',
      alt: 'A dot plot of 20 students’ hours of sleep, titled Hours of sleep last night, with dots stacked over a number line from 5 to 11',
      caption:
        'A dot plot of 20 students’ hours of sleep last night, with one dot per student stacked over a number line from 5 to 11 numbered every hour and titled Hours. The tallest column, over 8, has six dots. Students read the mode, median and range, or describe the shape of the data.',
      settings: {
        data: '5, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 9, 9, 9, 9, 10, 10, 11',
        title: 'Hours of sleep last night',
        titleMode: 'text',
        axisTitle: 'Hours',
        axisTitleMode: 'text',
      },
    },
    {
      slug: 'line-plot-of-number-of-pets-from-a-frequency-table',
      title: 'Line plot of number of pets, from a frequency table',
      alt: 'A line plot with X’s stacked over 0 to 5 on a number line titled Number of pets: four over 0, six over 1, five over 2, two over 3, none over 4 and one over 5',
      caption:
        'A line plot of how many pets 18 students have, made from a frequency table, with an X for each student stacked over a number line from 0 to 5 titled Number of pets. There are four X’s over 0, six over 1, five over 2, two over 3, none over 4 and one over 5.',
      settings: {
        input: 'table',
        rows: [
          { name: '0', cells: [{ value: '4' }] },
          { name: '1', cells: [{ value: '6' }] },
          { name: '2', cells: [{ value: '5' }] },
          { name: '3', cells: [{ value: '2' }] },
          { name: '4', cells: [{ value: '0' }] },
          { name: '5', cells: [{ value: '1' }] },
        ],
        mark: 'x',
        axisTitle: 'Number of pets',
        axisTitleMode: 'text',
      },
    },
    {
      slug: 'line-plot-with-fractions-rainfall-in-eighths-of-an-inch',
      title: 'Line plot with fractions: rainfall in eighths of an inch',
      alt: 'A line plot of daily rainfall with X’s over a number line from 0 to 1 inch marked in eighths, titled Rainfall (inches)',
      caption:
        'A line plot of 12 days’ rainfall measured to the nearest eighth of an inch, with an X for each day over a number line from 0 to 1 with a numbered tick every eighth of an inch, titled Rainfall (inches). Use it for 4th and 5th grade line plots of fractional measurements.',
      settings: {
        data: '1/8, 1/4, 1/4, 3/8, 1/2, 1/2, 1/2, 5/8, 3/4, 3/4, 7/8, 1',
        from: '0',
        mark: 'x',
        axisTitle: 'Rainfall (inches)',
        axisTitleMode: 'text',
      },
    },
  ]),

  ...examplesOf('scatter-plot', [
    {
      slug: 'scatter-plot-of-hours-studied-and-test-scores-with-line-of-best-fit',
      title: 'Scatter plot of hours studied and test scores, with a line of best fit',
      alt: 'A scatter plot of 12 students’ hours studied against their test scores, with the least-squares line y = 5.07x + 48.33 drawn, the equation and r = 0.99 written below the graph, and a zig-zag break at the bottom of the score axis',
      caption:
        'A scatter plot of hours studied (0 to 10) against test score for 12 students, with the score axis running from 45 to 100 after a zig-zag break. The least-squares line of best fit, y = 5.07x + 48.33, runs through the points, and r = 0.99 shows a strong positive correlation. Use it to interpret the slope and intercept or to predict a score.',
      settings: {
        rows: [
          { name: '1', cells: [{ value: '52' }] },
          { name: '2', cells: [{ value: '60' }] },
          { name: '2', cells: [{ value: '58' }] },
          { name: '3', cells: [{ value: '65' }] },
          { name: '4', cells: [{ value: '71' }] },
          { name: '4', cells: [{ value: '68' }] },
          { name: '5', cells: [{ value: '70' }] },
          { name: '6', cells: [{ value: '80' }] },
          { name: '6', cells: [{ value: '77' }] },
          { name: '7', cells: [{ value: '84' }] },
          { name: '8', cells: [{ value: '91' }] },
          { name: '9', cells: [{ value: '93' }] },
        ],
        fit: 'best',
        r: 'r',
        title: 'Study time and test scores',
        titleMode: 'text',
        xTitle: 'Hours studied',
        xTitleMode: 'text',
        yTitle: 'Test score',
        yTitleMode: 'text',
      },
    },
    {
      slug: 'scatter-plot-of-temperature-and-ice-cream-sales',
      title: 'Scatter plot of temperature and ice cream sales',
      alt: 'A scatter plot of 12 days’ high temperature on an axis from 55 to 100 °F against ice cream sales on an axis from 150 to 700 dollars, with zig-zag breaks on both axes and no line drawn',
      caption:
        'A scatter plot of an ice cream stand’s sales against the day’s high temperature over 12 days, with temperature on an axis from 55 to 100 °F and sales from $150 to $700, both axes starting after a zig-zag break. No line is drawn, so students can describe the association and draw a line of best fit by eye.',
      settings: {
        input: 'list',
        data: '61, 215\n65, 325\n68, 332\n72, 406\n74, 418\n77, 422\n80, 445\n83, 512\n85, 544\n88, 614\n91, 621\n94, 650',
        title: 'Ice cream sales',
        titleMode: 'text',
        xTitle: 'High temperature (°F)',
        xTitleMode: 'text',
        yTitle: 'Sales ($)',
        yTitleMode: 'text',
      },
    },
    {
      slug: 'scatter-plot-with-negative-correlation-car-age-and-value',
      title: 'Scatter plot with a negative correlation: car age and value',
      alt: 'A scatter plot of 11 cars’ ages from 0 to 10 years, on an axis to 11, against their values from 0 to 30 thousand dollars, falling from left to right, with the line y = −2.38x + 29.66 and r = −0.99',
      caption:
        'A scatter plot of 11 used cars’ ages in years against their values in thousands of dollars, falling from left to right. The least-squares line y = −2.38x + 29.66 and r = −0.99 show a strong negative correlation: each extra year takes about $2,380 off a car’s value.',
      settings: {
        input: 'list',
        data: '1, 28\n2, 25\n3, 22\n3, 24\n4, 19\n5, 17\n6, 15\n7, 12\n8, 11\n9, 8\n10, 7',
        fit: 'best',
        r: 'r',
        yFrom: '0',
        yStep: '5',
        xTitle: 'Age (years)',
        xTitleMode: 'text',
        yTitle: 'Value ($1,000s)',
        yTitleMode: 'text',
      },
    },
    {
      slug: 'scatter-plot-with-no-correlation-shoe-size-and-quiz-score',
      title: 'Scatter plot with no correlation: shoe size and quiz score',
      alt: 'A scatter plot of 12 students’ shoe sizes from 6 to 12, on an axis from 5 to 13 after a zig-zag break, against quiz scores out of 10, scattered with no pattern, with r = −0.22 written below the graph',
      caption:
        'A scatter plot of 12 students’ shoe sizes against their scores on a 10-point quiz, with the points spread with no clear pattern and r = −0.22, little or no correlation. Use it beside positive and negative examples to compare kinds of association.',
      settings: {
        input: 'list',
        data: '6, 7\n7, 9\n7, 4\n8, 6\n8, 9\n9, 5\n9, 8\n10, 6\n10, 3\n11, 8\n12, 5\n7, 6',
        mark: 'cross',
        r: 'r',
        yFrom: '0',
        yTo: '10',
        xTitle: 'Shoe size',
        xTitleMode: 'text',
        yTitle: 'Quiz score',
        yTitleMode: 'text',
      },
    },
    {
      slug: 'find-the-equation-of-the-line-of-best-fit-arm-span-and-height',
      title: 'Find the equation of the line of best fit: arm span and height',
      alt: 'A scatter plot of 11 students’ arm spans from 150 to 180 cm against their heights from 152 to 181 cm, on axes from 145 cm after zig-zag breaks, with the line of best fit drawn and a blank line after y = below the graph for students to fill in',
      caption:
        'A scatter plot of 11 students’ arm spans against their heights in centimeters, with the least-squares line drawn and a blank line after y = for students to work out its equation. The answer key gives y = x + 0.23 and r = 0.98: height is close to arm span.',
      settings: {
        input: 'list',
        data: '150, 152\n155, 154\n158, 160\n160, 159\n163, 165\n165, 163\n168, 170\n170, 172\n173, 171\n176, 178\n180, 181',
        fit: 'best',
        equation: 'blank',
        xTitle: 'Arm span (cm)',
        xTitleMode: 'text',
        yTitle: 'Height (cm)',
        yTitleMode: 'text',
      },
    },
    {
      slug: 'blank-scatter-plot-axes-for-students-to-plot-data',
      title: 'Blank scatter plot axes for students to plot data',
      alt: 'Empty scatter plot axes titled Plant growth, with Week numbered 0 to 10 across and Height (cm) numbered 0 to 30 by 5 up the side, with a gridline every 2.5 cm',
      caption:
        'Empty axes for a scatter plot, titled Plant growth, with Week numbered 0 to 10 along the bottom and Height (cm) from 0 to 30 by 5 up the side. Give students a table of measurements to plot, then have them draw a line of best fit.',
      settings: {
        xFrom: '0',
        xTo: '10',
        xStep: '1',
        yFrom: '0',
        yTo: '30',
        yStep: '2.5',
        yEvery: 2,
        title: 'Plant growth',
        titleMode: 'text',
        xTitle: 'Week',
        xTitleMode: 'text',
        yTitle: 'Height (cm)',
        yTitleMode: 'text',
      },
    },
  ]),

  ...examplesOf('bar-graph', [
    {
      slug: 'bar-graph-of-favorite-sports',
      title: 'Bar graph of favorite sports',
      alt: 'A bar graph titled Favorite sports with a blue column for each of five sports over an axis from 0 to 10 titled Number of students',
      caption:
        'A bar graph titled Favorite sports, with one blue column each for Soccer, Basketball, Swimming, Tennis and Running. The value axis is titled Number of students and numbered from 0 to 10 by 1, with light gridlines across it, and the sports are named under their columns above the title Sport. No values are written on the bars, so students read them from the axis.',
      settings: {
        columns: ['Students'],
        rows: [
          { name: 'Soccer', cells: [{ value: '8' }] },
          { name: 'Basketball', cells: [{ value: '6' }] },
          { name: 'Swimming', cells: [{ value: '5' }] },
          { name: 'Tennis', cells: [{ value: '3' }] },
          { name: 'Running', cells: [{ value: '4' }] },
        ],
        to: '10',
        title: 'Favorite sports',
        titleMode: 'text',
        categoryTitle: 'Sport',
        categoryTitleMode: 'text',
        valueTitle: 'Number of students',
        valueTitleMode: 'text',
      },
    },
    {
      slug: 'double-bar-graph-boys-and-girls',
      title: 'Double bar graph: favorite pets of boys and girls',
      alt: 'A double bar graph of favorite pets with a blue bar for boys and a red bar for girls beside each pet, and a key naming them',
      caption:
        'A double bar graph of favorite pets, with two bars side by side for each of Dog, Cat, Fish and Rabbit: blue for Boys and red for Girls, named in a key on the right. The value axis is titled Number of students and numbered from 0 to 9. Students compare the two groups pet by pet.',
      settings: {
        columns: ['Boys', 'Girls'],
        rows: [
          { name: 'Dog', cells: [{ value: '9' }, { value: '7' }] },
          { name: 'Cat', cells: [{ value: '5' }, { value: '8' }] },
          { name: 'Fish', cells: [{ value: '3' }, { value: '2' }] },
          { name: 'Rabbit', cells: [{ value: '2' }, { value: '4' }] },
        ],
        title: 'Favorite pets',
        titleMode: 'text',
        valueTitle: 'Number of students',
        valueTitleMode: 'text',
      },
    },
    {
      slug: 'horizontal-bar-chart-books-read',
      title: 'Horizontal bar chart of books read, with values',
      alt: 'A horizontal bar chart of books read by five students, each bar with its number written at its end',
      caption:
        'A horizontal bar chart titled Books read this term, with a sideways bar for each of five students, Amara, Ben, Chen, Dana and Eli, named down the left. Each bar has its number of books written at its end, over an axis titled Books numbered from 0 to 12.',
      settings: {
        rows: [
          { name: 'Amara', cells: [{ value: '12' }] },
          { name: 'Ben', cells: [{ value: '7' }] },
          { name: 'Chen', cells: [{ value: '9' }] },
          { name: 'Dana', cells: [{ value: '4' }] },
          { name: 'Eli', cells: [{ value: '10' }] },
        ],
        direction: 'bars',
        values: 'end',
        title: 'Books read this term',
        titleMode: 'text',
        valueTitle: 'Books',
        valueTitleMode: 'text',
      },
    },
    {
      slug: 'stacked-composite-bar-chart-travel-to-school',
      title: 'Stacked (composite) bar chart: how students travel to school',
      alt: 'A stacked bar chart in black and white with a column for each of three year groups split into Walk, Bus and Car, and a key below',
      caption:
        'A stacked bar chart, also called a composite bar chart, of how students in Years 7, 8 and 9 travel to school. Each year’s column is split into Walk, Bus and Car in gray, white and hatching, named in a key below the graph, with the number in each part written inside it. Black-and-white fills keep the parts apart on a photocopy.',
      settings: {
        columns: ['Walk', 'Bus', 'Car'],
        rows: [
          { name: 'Year 7', cells: [{ value: '12' }, { value: '10' }, { value: '8' }] },
          { name: 'Year 8', cells: [{ value: '15' }, { value: '8' }, { value: '6' }] },
          { name: 'Year 9', cells: [{ value: '9' }, { value: '14' }, { value: '5' }] },
        ],
        stacking: 'stacked',
        barWidth: 'wide',
        values: 'inside',
        look: 'bw',
        keyAt: 'below',
        valueTitle: 'Number of students',
        valueTitleMode: 'text',
      },
    },
    {
      slug: 'bar-graph-with-error-bars-mean-plant-height',
      title: 'Bar graph with error bars: mean plant height',
      alt: 'A gray bar graph of mean plant height under three fertilizers, each bar with an error bar, and the note Error bars show ±1 SEM',
      caption:
        'A bar graph of the mean height of plants given no fertilizer, fertilizer A and fertilizer B, in gray for printing, over an axis titled Mean height (cm). Each bar has an error bar with crossbars reaching one standard error of the mean above and below it, and the note under the graph says Error bars show ±1 SEM. Students judge whether the differences between the means are likely to be real.',
      settings: {
        rows: [
          { name: 'None', cells: [{ value: '12.4', error: '1.1' }] },
          { name: 'Fertilizer A', cells: [{ value: '18.9', error: '1.6' }] },
          { name: 'Fertilizer B', cells: [{ value: '15.2', error: '2.3' }] },
        ],
        look: 'bw',
        errorBars: true,
        errorNote: 'Error bars show ±1 SEM',
        categoryTitle: 'Treatment',
        categoryTitleMode: 'text',
        valueTitle: 'Mean height (cm)',
        valueTitleMode: 'text',
      },
    },
    {
      slug: 'bar-graph-with-a-bar-left-for-students-to-draw',
      title: 'Bar graph with a bar left for students to draw',
      alt: 'A bar graph of rainfall from Monday to Friday with Thursday’s bar missing, over bold gridlines with minor lines for drawing it',
      caption:
        'A bar graph of rainfall in millimeters from Monday to Friday with Thursday’s bar left off, so students draw it from a table or a description. Bold gridlines split into halves make the bar easy to draw to the nearest half millimeter, and the axis is titled Rainfall (mm).',
      settings: {
        rows: [
          { name: 'Monday', cells: [{ value: '4' }] },
          { name: 'Tuesday', cells: [{ value: '7.5' }] },
          { name: 'Wednesday', cells: [{ value: '2' }] },
          { name: 'Thursday' },
          { name: 'Friday', cells: [{ value: '1' }] },
        ],
        gridlines: 'bold',
        minor: 2,
        valueTitle: 'Rainfall (mm)',
        valueTitleMode: 'text',
      },
    },
  ]),

  ...examplesOf('stem-and-leaf', [
    {
      slug: 'stem-and-leaf-plot-of-test-scores',
      title: 'Stem-and-leaf plot of test scores',
      alt: 'A stem-and-leaf plot titled Test scores with stems 5 to 9, the leaves in order, and the key 5 | 8 = 58',
      caption:
        'A stem-and-leaf plot titled Test scores, with the headings Stem and Leaf. The stems 5, 6, 7, 8 and 9 run down the left of a line, and each score’s last digit is written in order across its stem’s row, from 5 | 8 for 58 up to 9 | 0 2 7. The key under the plot reads 5 | 8 = 58. Students find the median, mode and range from it.',
      settings: {
        data: '58, 62, 65, 67, 71, 72, 74, 74, 78, 79, 81, 83, 85, 86, 88, 90, 92, 97',
        title: 'Test scores',
        titleMode: 'text',
      },
    },
    {
      slug: 'back-to-back-stem-and-leaf-plot-class-a-and-class-b',
      title: 'Back-to-back stem-and-leaf plot: Class A and Class B',
      alt: 'A back-to-back stem-and-leaf plot titled Push-ups in one minute, with Class A’s leaves running left and Class B’s running right from shared stems 2 to 5',
      caption:
        'A back-to-back stem-and-leaf plot titled Push-ups in one minute, comparing Class A and Class B. The stems 2, 3, 4 and 5 run down the middle between two lines, with Class A’s leaves running left from them and Class B’s running right, each in order outward from the stem and headed with its class’s name. The key reads 4 | 2 | 1 means 24 for Class A and 21 for Class B. Students compare the two classes’ medians and ranges.',
      settings: {
        layout: 'back',
        data: '24, 27, 29, 31, 33, 33, 36, 38, 40, 42, 45, 51',
        name: 'Class A',
        data2: '21, 23, 30, 34, 37, 41, 44, 46, 47, 49, 52, 55, 58',
        name2: 'Class B',
        keyWords: 'means',
        title: 'Push-ups in one minute',
        titleMode: 'text',
      },
    },
    {
      slug: 'stem-and-leaf-plot-with-decimals',
      title: 'Stem-and-leaf plot with decimals: plant heights in cm',
      alt: 'A stem-and-leaf plot titled Plant heights with whole-number stems 1 to 4, tenths as leaves, and the key 1 | 4 means 1.4 cm',
      caption:
        'A stem-and-leaf plot titled Plant heights, of heights in centimeters measured to the nearest tenth. The whole numbers 1, 2, 3 and 4 are the stems and the tenths are the leaves, so 2 | 6 stands for 2.6 cm. The key reads 1 | 4 means 1.4 cm.',
      settings: {
        data: '1.4, 1.8, 2.1, 2.6, 2.6, 2.9, 3.0, 3.3, 3.5, 3.7, 4.2, 4.8',
        keyWords: 'means',
        keyUnit: 'cm',
        title: 'Plant heights',
        titleMode: 'text',
      },
    },
    {
      slug: 'stem-and-leaf-plot-with-split-stems',
      title: 'Stem-and-leaf plot with split stems',
      alt: 'A stem-and-leaf plot titled Ages of club members with each of the stems 3, 4 and 5 on two rows, leaves 0 to 4 on the first and 5 to 9 on the second, and the key 3 | 1 = 31',
      caption:
        'A stem-and-leaf plot titled Ages of club members, with split stems: each of the stems 3, 4 and 5 takes two rows, the first for leaves 0 to 4 and the second for leaves 5 to 9, which spreads out data crowded onto a few stems. The key reads 3 | 1 = 31.',
      settings: {
        data: '31, 33, 36, 38, 39, 40, 41, 41, 42, 44, 45, 46, 47, 47, 49, 52, 53, 58',
        split: 2,
        title: 'Ages of club members',
        titleMode: 'text',
      },
    },
    {
      slug: 'stem-and-leaf-plot-with-negative-stems-temperatures',
      title: 'Stem-and-leaf plot with negative stems: temperatures',
      alt: 'A stem-and-leaf plot titled Daily low temperatures with the stems −1, −0, 0 and 1, and the key −0 | 5 = −5 °C',
      caption:
        'A stem-and-leaf plot titled Daily low temperatures, of temperatures in degrees Celsius from −12 °C to 15 °C. The stems run −1, −0, 0 and 1 from the coldest to the warmest, with −0 holding −1 to −9 and 0 holding 0 to 9, and a negative stem’s leaves written so the values rise across its row. The key reads −0 | 5 = −5 °C.',
      settings: {
        data: '-12, -10, -8, -5, -3, -1, 0, 2, 2, 4, 7, 9, 11, 15',
        keyValue: '-5',
        keyUnit: '°C',
        title: 'Daily low temperatures',
        titleMode: 'text',
      },
    },
    {
      slug: 'blank-stem-and-leaf-diagram-with-boxes',
      title: 'Blank stem-and-leaf diagram with boxes to fill in',
      alt: 'A blank stem-and-leaf diagram with the stems 1 to 5, a row of eight empty boxes for leaves beside each, and the key 2 | 3 means 23 minutes',
      caption:
        'A blank stem-and-leaf diagram for students to fill in from a list of data, with the stems 1, 2, 3, 4 and 5 down the left and a row of eight empty boxes beside each for the leaves. The key reads 2 | 3 means 23 minutes, and the title is Time to finish a puzzle.',
      settings: {
        from: '1',
        to: '5',
        boxes: true,
        boxCount: '8',
        keyValue: '23',
        keyWords: 'means',
        keyUnit: 'minutes',
        title: 'Time to finish a puzzle',
        titleMode: 'text',
      },
    },
  ]),

  ...examplesOf('cumulative-frequency', [
    {
      slug: 'cumulative-frequency-curve-median-and-quartiles',
      title: 'Cumulative frequency curve with the median and quartiles',
      alt: 'A cumulative frequency curve titled Heights of 80 students, with dashed red lines reading off the median, 169, and the quartiles, 162 and 177, written under the height axis',
      caption:
        'A cumulative frequency curve titled Heights of 80 students, over a height axis from 140 to 200 cm by 5 and a cumulative frequency axis from 0 to 80 by 10. Crosses mark the running totals at each upper bound, starting from 0 at 140, joined by a smooth blue curve. Dashed red lines go across from 20, 40 and 60 to the curve and down, with the lower quartile 162, the median 169 and the upper quartile 177 written under the axis.',
      settings: {
        rows: [
          { name: '150', cells: [{ value: '4' }] },
          { name: '160', cells: [{ value: '12' }] },
          { name: '170', cells: [{ value: '26' }] },
          { name: '180', cells: [{ value: '24' }] },
          { name: '190', cells: [{ value: '10' }] },
          { name: '200', cells: [{ value: '4' }] },
        ],
        lowest: '140',
        median: 'value',
        lower: 'value',
        upper: 'value',
        title: 'Heights of 80 students',
        titleMode: 'text',
        xTitle: 'Height (cm)',
        xTitleMode: 'text',
      },
    },
    {
      slug: 'cumulative-frequency-points-for-students-to-draw-the-curve',
      title: 'Cumulative frequency points for students to draw the curve',
      alt: 'Crosses plotted for a cumulative frequency graph of time in minutes, from 0 to 60 on both axes, with no curve drawn through them',
      caption:
        'Six crosses on a grid with dark gridlines split into halves: one at 0 minutes with a cumulative frequency of 0, then 5 at 10 minutes, 19 at 20, 40 at 30, 52 at 40 and 60 at 60. The time axis runs from 0 to 60 minutes and the cumulative frequency axis from 0 to 60, both by 5. No curve is drawn, so students join the points with a smooth curve.',
      settings: {
        rows: [
          { name: '10', cells: [{ value: '5' }] },
          { name: '20', cells: [{ value: '14' }] },
          { name: '30', cells: [{ value: '21' }] },
          { name: '40', cells: [{ value: '12' }] },
          { name: '60', cells: [{ value: '8' }] },
        ],
        lowest: '0',
        join: 'none',
        gridlines: 'standard',
        minor: 2,
        xTitle: 'Time (minutes)',
        xTitleMode: 'text',
      },
    },
    {
      slug: 'ogive-cumulative-percent-test-scores',
      title: 'Ogive of test scores with a cumulative percent axis',
      alt: 'An ogive of test scores with dots joined by straight blue lines, a cumulative percent axis from 0 to 100, and dashed red lines across from 60 and down',
      caption:
        'An ogive titled Test scores, with scores from 40 to 100 by 5 along the bottom and a cumulative percent axis from 0 to 100 by 10. Dots at 0% for 40, then 5%, 17.5%, 40%, 70%, 90% and 100% at each upper bound from 50 to 100, are joined by straight blue lines. Dashed red lines go across from 60% to the line and down to the score axis, with no value written, so students read the 60th percentile.',
      settings: {
        rows: [
          { name: '50', cells: [{ value: '2' }] },
          { name: '60', cells: [{ value: '5' }] },
          { name: '70', cells: [{ value: '9' }] },
          { name: '80', cells: [{ value: '12' }] },
          { name: '90', cells: [{ value: '8' }] },
          { name: '100', cells: [{ value: '4' }] },
        ],
        lowest: '40',
        mark: 'dot',
        join: 'straight',
        scale: 'percent',
        readings: [{ kind: 'percentile', at: '60', show: 'lines' }],
        title: 'Test scores',
        titleMode: 'text',
        xTitle: 'Score',
        xTitleMode: 'text',
        yTitle: 'Cumulative percent',
      },
    },
    {
      slug: 'cumulative-frequency-from-a-cumulative-table-estimate-how-many',
      title: 'Cumulative frequency graph: estimate how many from the curve',
      alt: 'A black-and-white cumulative frequency curve titled Weights of 120 parcels, with dashed lines for the median and up from 5 kg, and blank lines at the axes for the answers',
      caption:
        'A cumulative frequency curve in black and white titled Weights of 120 parcels, over a weight axis from 0 to 12 kg by 1 and a cumulative frequency axis from 0 to 120 by 10, with crosses at 0 parcels for 0 kg, then 8, 30, 64, 96, 112 and 120 parcels every 2 kg up to 12. Dashed lines go across from 60 to the curve and down for the median, and up from 5 kg and across for how many parcels weigh 5 kg or less. A blank line under the weight axis and another left of the frequency axis are for students’ answers.',
      settings: {
        mode: 'cumulative',
        totals: [
          { name: '2', cells: [{ value: '8' }] },
          { name: '4', cells: [{ value: '30' }] },
          { name: '6', cells: [{ value: '64' }] },
          { name: '8', cells: [{ value: '96' }] },
          { name: '10', cells: [{ value: '112' }] },
          { name: '12', cells: [{ value: '120' }] },
        ],
        lowest: '0',
        median: 'blank',
        readings: [{ kind: 'up', at: '5', show: 'blank' }],
        look: 'bw',
        title: 'Weights of 120 parcels',
        titleMode: 'text',
        xTitle: 'Weight (kg)',
        xTitleMode: 'text',
      },
    },
    {
      slug: 'cumulative-frequency-curve-from-a-data-set-of-test-marks',
      title: 'Cumulative frequency curve from a data set of test marks',
      alt: 'A cumulative frequency curve of 30 test marks with dashed red lines for the quartiles and median and three blank lines under the mark axis',
      caption:
        'A cumulative frequency curve of 30 test marks, sorted into bins of 10 from 10 to 90, with crosses at each upper bound joined by a smooth blue curve. The mark axis runs from 10 to 90 by 10 and the cumulative frequency axis from 0 to 30 by 5. Dashed red lines go across from 7.5, 15 and 22.5 to the curve and down, each to a blank line under the axis for students to write the lower quartile, median and upper quartile.',
      settings: {
        mode: 'data',
        data: '12, 18, 23, 25, 27, 31, 33, 34, 36, 38, 39, 41, 42, 44, 45, 45, 47, 48, 51, 53, 54, 56, 58, 61, 63, 66, 68, 72, 75, 83',
        binStart: '10',
        binWidth: '10',
        edges: 'right',
        lower: 'blank',
        median: 'blank',
        upper: 'blank',
        xTitle: 'Mark',
        xTitleMode: 'text',
      },
    },
    {
      slug: 'blank-cumulative-frequency-graph-axes',
      title: 'Blank cumulative frequency graph axes',
      alt: 'Blank cumulative frequency graph axes on graph paper, time from 0 to 60 minutes by 5 and cumulative frequency from 0 to 80 by 10',
      caption:
        'A blank grid for a cumulative frequency graph, with dark gridlines each split into five smaller squares like graph paper. The horizontal axis is titled Time (minutes) and numbered from 0 to 60 by 5, and the vertical axis is titled Cumulative frequency and numbered from 0 to 80 by 10. Nothing is plotted, so students plot the points from a table and draw the curve.',
      settings: {
        xTo: '60',
        xStep: '5',
        yTo: '80',
        yStep: '10',
        gridlines: 'standard',
        minor: 5,
        xTitle: 'Time (minutes)',
        xTitleMode: 'text',
      },
    },
  ]),

  ...examplesOf('two-way-table', [
    {
      slug: 'two-way-table-how-students-travel-to-school',
      title: 'Two-way table: how students travel to school, with gaps to fill',
      alt: 'A two-way table of how students in Years 7, 8 and 9 travel to school by walking, bus or car, with totals and three cells left blank',
      caption:
        'A two-way table titled How students travel to school, with Year down the side (Years 7, 8 and 9) and Transport across the top (Walk, Bus and Car), and a Total column and Total row. Every total is given, grand total 87, and one count in each row is left blank: Year 7 by bus, Year 8 by car and Year 9 walking. Students work each one out from its row or column.',
      settings: {
        columns: ['Walk', 'Bus', 'Car'],
        rows: [
          { name: 'Year 7', cells: [{ value: '12' }, { value: '' }, { value: '8' }] },
          { name: 'Year 8', cells: [{ value: '15' }, { value: '8' }, { value: '' }] },
          { name: 'Year 9', cells: [{ value: '' }, { value: '14' }, { value: '5' }] },
        ],
        rowTotals: ['30', '29', '28'],
        columnTotals: ['36', '32', '19'],
        grand: '87',
        title: 'How students travel to school',
        titleMode: 'text',
        columnTitle: 'Transport',
        rowTitle: 'Year',
      },
    },
    {
      slug: 'two-way-table-gap-fill-language-choices',
      title: 'Two-way table gap-fill: boys’ and girls’ language choices',
      alt: 'A two-way table of the language 100 boys and girls chose, French, German or Spanish, with five cells left blank, totals included',
      caption:
        'A two-way table of the language chosen by boys and girls, French, German or Spanish, with a Total column and Total row and a grand total of 100. Five cells are blank, two of them totals: the boys’ German and total, the girls’ French and Spanish, and the Spanish total. Students fill them in from the rows and columns that have only one gap, then the ones those open up.',
      settings: {
        columns: ['French', 'German', 'Spanish'],
        rows: [
          { name: 'Boys', cells: [{ value: '18' }, { value: '' }, { value: '15' }] },
          { name: 'Girls', cells: [{ value: '' }, { value: '17' }, { value: '' }] },
        ],
        rowTotals: ['', '55'],
        columnTotals: ['40', '29', ''],
        grand: '100',
      },
    },
    {
      slug: 'two-way-table-with-an-unknown-x',
      title: 'Two-way table with an unknown, x',
      alt: 'A two-way table of school lunches and packed lunches in Years 10 and 11, with one count written as x and the Year 11 total left blank',
      caption:
        'A two-way table of how many students in Years 10 and 11 have a school lunch or a packed lunch, with totals. The Year 10 packed lunches are written as x, in italics, and the Year 11 total is left blank. Students find x from the Packed lunch column, then the missing total.',
      settings: {
        columns: ['School lunch', 'Packed lunch'],
        rows: [
          { name: 'Year 10', cells: [{ value: '46' }, { value: 'x' }] },
          { name: 'Year 11', cells: [{ value: '38' }, { value: '41' }] },
        ],
        rowTotals: ['80', ''],
        columnTotals: ['84', '75'],
        grand: '159',
      },
    },
    {
      slug: 'joint-relative-frequency-table-pets-by-grade',
      title: 'Joint relative frequency table: pets by grade',
      alt: 'A two-way relative frequency table of grade 7 and grade 8 students with and without a pet, each cell a decimal of the grand total',
      caption:
        'A joint relative frequency table of grade 7 and grade 8 students who have a pet or don’t. Each cell is its count divided by the grand total of 80, written as a decimal to two places: 0.35, 0.15, 0.30 and 0.20. The totals are the marginal relative frequencies, 0.50 for each grade, 0.65 with a pet and 0.35 without, and the grand total is 1.00.',
      settings: {
        columns: ['Pet', 'No pet'],
        rows: [
          { name: 'Grade 7', cells: [{ value: '28' }, { value: '12' }] },
          { name: 'Grade 8', cells: [{ value: '24' }, { value: '16' }] },
        ],
        rowTotals: ['40', '40'],
        columnTotals: ['52', '28'],
        grand: '80',
        show: 'relative',
        title: 'Joint relative frequencies',
        titleMode: 'text',
      },
    },
    {
      slug: 'conditional-relative-frequency-table-row-percents-favorite-sport',
      title: 'Conditional relative frequency table: favorite sport by grade, in row percents',
      alt: 'A relative frequency table of favorite sport in grades 6, 7 and 8 as percents of each row, with lines only under the headings and before the totals',
      caption:
        'A two-way table of the favorite sport of students in grades 6, 7 and 8, soccer, basketball or swimming, written as percents of each row: grade 6 is 50%, 30% and 20%, so each row’s total is 100%. The Total row gives each sport’s share of all students, 40%, 40% and 20%. Plain headings and lines only under the headings and before the totals give it a textbook look.',
      settings: {
        columns: ['Soccer', 'Basketball', 'Swimming'],
        rows: [
          { name: 'Grade 6', cells: [{ value: '10' }, { value: '6' }, { value: '4' }] },
          { name: 'Grade 7', cells: [{ value: '12' }, { value: '12' }, { value: '6' }] },
          { name: 'Grade 8', cells: [{ value: '18' }, { value: '22' }, { value: '10' }] },
        ],
        rowTotals: ['20', '30', '50'],
        columnTotals: ['40', '40', '20'],
        grand: '100',
        show: 'relative',
        relativeTo: 'row',
        form: 'percent',
        places: 0,
        headers: 'plain',
        rules: 'some',
      },
    },
    {
      slug: 'relative-frequency-table-as-fractions-left-and-right-handed',
      title: 'Relative frequency table as fractions: left- and right-handed students',
      alt: 'A two-way table of left- and right-handed boys and girls as fractions of each column, with the corner split by a diagonal into Hand and Student',
      caption:
        'A two-way table of left- and right-handed boys and girls, each cell written as a fraction of its column’s total in lowest terms: 4/7 of the left-handed students are boys and 3/7 girls, 26/53 of the right-handed students are boys and 27/53 girls. The Total column shows each group is 1/2 of all 60 students. The corner is split by a diagonal, with Hand across the top and Student down the side.',
      settings: {
        columns: ['Left-handed', 'Right-handed'],
        rows: [
          { name: 'Boys', cells: [{ value: '4' }, { value: '26' }] },
          { name: 'Girls', cells: [{ value: '3' }, { value: '27' }] },
        ],
        rowTotals: ['30', '30'],
        columnTotals: ['7', '53'],
        grand: '60',
        show: 'relative',
        relativeTo: 'column',
        form: 'fraction',
        columnTitle: 'Hand',
        rowTitle: 'Student',
        corner: 'diagonal',
      },
    },
    {
      slug: 'blank-two-way-table-to-complete-from-a-description',
      title: 'Blank two-way table to complete from a description',
      alt: 'A blank two-way table of adults and children choosing vanilla, chocolate or strawberry ice cream, with only the grand total of 60 given',
      caption:
        'A two-way table with rows for adults and children and columns for vanilla, chocolate and strawberry ice cream, plus a Total column and Total row. Every cell is blank except the grand total, 60, and a blank line above the table is left for its title. Students fill it in from a description, such as “25 of the 60 people are adults”.',
      settings: {
        columns: ['Vanilla', 'Chocolate', 'Strawberry'],
        rows: [
          { name: 'Adults', cells: [{ value: '' }, { value: '' }, { value: '' }] },
          { name: 'Children', cells: [{ value: '' }, { value: '' }, { value: '' }] },
        ],
        grand: '60',
        titleMode: 'blank',
      },
    },
  ]),

  ...examplesOf('histogram', [
    {
      slug: 'histogram-of-student-heights',
      title: 'Histogram of student heights',
      alt: 'A histogram titled Heights of students with six touching blue bars over bins from 150 to 180 cm, with a zig-zag break on the horizontal axis before 150',
      caption:
        'A histogram titled Heights of students, with six touching blue bars for the bins 150 ≤ h < 155 up to 175 ≤ h < 180. The horizontal axis is titled Height (cm) and numbered at the bin edges from 150 to 180, with a zig-zag break between the corner and 150. The vertical axis is titled Frequency and numbered from 0 to 11, and the tallest bar, 165 to 170, reaches 11.',
      settings: {
        source: 'table',
        rows: [
          { name: '155', cells: [{ value: '2' }] },
          { name: '160', cells: [{ value: '5' }] },
          { name: '165', cells: [{ value: '9' }] },
          { name: '170', cells: [{ value: '11' }] },
          { name: '175', cells: [{ value: '7' }] },
          { name: '180', cells: [{ value: '4' }] },
        ],
        lowest: '150',
        title: 'Heights of students',
        titleMode: 'text',
        xTitle: 'Height (cm)',
        xTitleMode: 'text',
      },
    },
    {
      slug: 'histogram-from-a-data-set-of-test-scores',
      title: 'Histogram from a data set of test scores',
      alt: 'A histogram of 30 test scores in bins of 10 from 40 to 100, with each bar’s frequency written above it',
      caption:
        'A histogram titled Test scores, drawn from a data set of 30 scores sorted into bins of 10 from 40 to 100. Each bar’s frequency is written above it: 2, 4, 6, 9, 6 and 3. The horizontal axis is titled Score, with a zig-zag break before 40, and the vertical axis is titled Number of students and numbered from 0 to 10.',
      settings: {
        data: '42, 48, 51, 55, 58, 59, 61, 63, 64, 66, 67, 68, 70, 71, 72, 73, 74, 75, 77, 78, 79, 81, 82, 84, 85, 87, 88, 91, 93, 96',
        binStart: '40',
        binWidth: '10',
        values: true,
        title: 'Test scores',
        titleMode: 'text',
        xTitle: 'Score',
        xTitleMode: 'text',
        yTitle: 'Number of students',
      },
    },
    {
      slug: 'frequency-density-histogram-with-unequal-class-widths',
      title: 'Frequency density histogram with unequal class widths',
      alt: 'A gray histogram on graph paper with five bars of different widths for times from 0 to 50 minutes, over a frequency density axis from 0 to 3',
      caption:
        'A GCSE-style histogram with unequal class widths: five gray bars for 0 < t ≤ 10, 10 < t ≤ 15, 15 < t ≤ 20, 20 < t ≤ 30 and 30 < t ≤ 50, so each bar’s area stands for its frequency. The vertical axis is titled Frequency density and numbered from 0 to 3 by 0.5, with each block split into fifths by minor gridlines, and the horizontal axis is titled Time (t minutes) and numbered at the bin edges 0, 10, 15, 20, 30 and 50.',
      settings: {
        source: 'table',
        rows: [
          { name: '10', cells: [{ value: '8' }] },
          { name: '15', cells: [{ value: '12' }] },
          { name: '20', cells: [{ value: '15' }] },
          { name: '30', cells: [{ value: '10' }] },
          { name: '50', cells: [{ value: '6' }] },
        ],
        lowest: '0',
        fill: 'gray',
        gridlines: 'standard',
        minor: 5,
        xTitle: 'Time (t minutes)',
        xTitleMode: 'text',
      },
    },
    {
      slug: 'histogram-with-a-frequency-polygon',
      title: 'Histogram with a frequency polygon',
      alt: 'A histogram of the masses of apples with white bars from 100 to 200 g and a frequency polygon joining the middle of each bar’s top, closed down to the axis at each end',
      caption:
        'A histogram titled Masses of apples, with five white bars for bins of 20 g from 100 to 200 g, and a frequency polygon drawn over them through the middle of the top of each bar. The polygon is closed down to the horizontal axis half a bin past each end, at 90 and 210 g. The vertical axis is titled Frequency and numbered from 0 to 16 by 2, and the horizontal axis, titled Mass (g), has a zig-zag break before 100.',
      settings: {
        source: 'table',
        rows: [
          { name: '120', cells: [{ value: '4' }] },
          { name: '140', cells: [{ value: '9' }] },
          { name: '160', cells: [{ value: '15' }] },
          { name: '180', cells: [{ value: '10' }] },
          { name: '200', cells: [{ value: '2' }] },
        ],
        lowest: '100',
        polygon: 'over',
        fill: 'white',
        title: 'Masses of apples',
        titleMode: 'text',
        xTitle: 'Mass (g)',
        xTitleMode: 'text',
      },
    },
    {
      slug: 'histogram-with-a-bar-left-for-students-to-draw',
      title: 'Histogram with a bar left for students to draw',
      alt: 'A histogram of distances from school with the bar for 10 to 15 km left off, on bold gridlines with minor lines',
      caption:
        'A histogram of how far students live from school, with bars for the bins 0–5, 5–10, 15–20 and 20–25 km and no bar for 10–15 km, so students draw it from a frequency table. The vertical axis is titled Frequency and numbered from 0 to 12, on bold gridlines split into halves, and the horizontal axis is titled Distance from school (km).',
      settings: {
        source: 'table',
        rows: [
          { name: '5', cells: [{ value: '3' }] },
          { name: '10', cells: [{ value: '7' }] },
          { name: '15', cells: [{ value: '' }] },
          { name: '20', cells: [{ value: '6' }] },
          { name: '25', cells: [{ value: '2' }] },
        ],
        lowest: '0',
        yTo: '12',
        gridlines: 'bold',
        minor: 2,
        xTitle: 'Distance from school (km)',
        xTitleMode: 'text',
      },
    },
    {
      slug: 'histogram-with-no-numbers-on-the-frequency-density-axis',
      title: 'Histogram with no numbers on the frequency density axis',
      alt: 'A histogram of masses from 20 to 70 kg with unequal bins and a frequency density axis with gridlines but no numbers',
      caption:
        'A histogram of masses with five white bars of unequal width for 20 < m ≤ 30, 30 < m ≤ 35, 35 < m ≤ 40, 40 < m ≤ 50 and 50 < m ≤ 70 kg. The vertical axis is titled Frequency density but has no numbers, only gridlines, with each block split into fifths by minor ones, so students work out its scale from one bar’s frequency. The horizontal axis is titled Mass (m kg), with a zig-zag break before 20.',
      settings: {
        source: 'table',
        rows: [
          { name: '30', cells: [{ value: '15' }] },
          { name: '35', cells: [{ value: '20' }] },
          { name: '40', cells: [{ value: '30' }] },
          { name: '50', cells: [{ value: '25' }] },
          { name: '70', cells: [{ value: '10' }] },
        ],
        lowest: '20',
        fill: 'white',
        every: 0,
        gridlines: 'standard',
        minor: 5,
        xTitle: 'Mass (m kg)',
        xTitleMode: 'text',
      },
    },
  ]),

  ...examplesOf('normal-curve', [
    {
      slug: 'normal-curve-iq-scores-area-above-130',
      title: 'Normal curve of IQ scores with the area above 130 shaded',
      alt: 'A normal curve titled IQ scores with a mean of 100 and standard deviation of 15, the area right of 130 shaded blue and labeled 0.0228',
      caption:
        'A bell-shaped normal curve titled IQ scores, with ticks at 55, 70, 85, 100, 115, 130 and 145 and their z-scores, −3 to 3, written under them. Dashed lines rise from each tick to the curve. The area under the curve right of 130 is shaded blue and labeled 0.0228, the probability of an IQ score above 130.',
      settings: {
        mean: '100',
        sd: '15',
        second: 'z',
        regions: [{ kind: 'right', by: 'value', a: '130', b: '', area: 'probability', bounds: 'value', fill: '' }],
        title: 'IQ scores',
        titleMode: 'text',
      },
    },
    {
      slug: 'empirical-rule-68-95-99-7-normal-curve',
      title: 'Empirical rule (68–95–99.7) on a normal curve',
      alt: 'A normal curve with dashed lines at each standard deviation, labeled μ − 3σ to μ + 3σ, and the percent in each section: 34%, 13.5%, 2.35% and 0.15%',
      caption:
        'A normal curve with ticks at each standard deviation from the mean, labeled μ − 3σ, μ − 2σ, μ − σ, μ, μ + σ, μ + 2σ and μ + 3σ, with their z-scores from −3 to 3 under them. Dashed lines rise from each tick to the curve, and each section is labeled with its share of the area by the empirical rule: 34% either side of the mean, then 13.5%, 2.35%, and 0.15% in each tail.',
      settings: {
        numbers: 'symbols',
        second: 'z',
        percents: 'rule',
      },
    },
    {
      slug: 'normal-distribution-probability-between-two-values',
      title: 'Normal distribution: probability between two values',
      alt: 'A normal curve of test scores with a mean of 500 and standard deviation of 100, the area between 400 and 650 shaded with a blank line on it for the probability',
      caption:
        'A normal curve titled Test scores, with a mean of 500 and standard deviation of 100, and ticks at 200, 300, 400, 500, 600, 700 and 800. The area between 400 and 650 is shaded blue and both bounds are written under the axis. A blank line on the shaded area is for students to write the probability that a score is between 400 and 650.',
      settings: {
        mean: '500',
        sd: '100',
        regions: [{ kind: 'between', by: 'value', a: '400', b: '650', area: 'blank', bounds: 'value', fill: '' }],
        title: 'Test scores',
        titleMode: 'text',
      },
    },
    {
      slug: 'inverse-normal-top-10-percent-cut-off',
      title: 'Inverse normal: the cut-off for the top 10%',
      alt: 'A normal curve with a mean of 70 and standard deviation of 8, the top 10% shaded and labeled 10%, with a blank line under the axis for the cut-off score',
      caption:
        'A normal curve of exam marks with a mean of 70 and standard deviation of 8, with ticks at 46, 54, 62, 70, 78, 86 and 94. The area in the right tail is shaded blue and labeled 10%, and a blank line under the axis where it starts is for students to find the mark that cuts off the top 10%.',
      settings: {
        mean: '70',
        sd: '8',
        regions: [{ kind: 'right', by: 'area', a: '0.1', b: '', area: 'percent', bounds: 'blank', fill: '' }],
        xTitle: 'Exam mark',
        xTitleMode: 'text',
      },
    },
    {
      slug: 'two-tailed-95-percent-critical-values-z-1-96',
      title: 'Two-tailed test: critical values z = ±1.96',
      alt: 'A black-and-white standard normal curve with both tails beyond z = −1.96 and z = 1.96 shaded gray, each labeled 0.025',
      caption:
        'A standard normal curve in black and white with its axis numbered in z-scores from −3 to 3. Both tails are shaded with gray, left of z = −1.96 and right of z = 1.96, with the critical values written under the axis and each tail labeled 0.025, the 5% significance level split between the two tails of a two-tailed test.',
      settings: {
        numbers: 'z',
        regions: [{ kind: 'outside', by: 'area', a: '0.05', b: '', area: 'probability', bounds: 'z', fill: '' }],
        look: 'bw',
      },
    },
    {
      slug: 'percentile-ranks-on-a-bell-curve-standard-scores',
      title: 'Percentile ranks on a bell curve of standard scores',
      alt: 'A bell curve of standard scores with a mean of 100 and standard deviation of 15, with dotted lines at 70, 85, 115 and 130 labeled with their percentile ranks: 2nd, 16th, 84th and 98th',
      caption:
        'A bell curve of standard scores with a mean of 100 and standard deviation of 15, numbered 55 to 145 under the axis with z-scores from −3 to 3 below them. Dotted lines rise to the curve at scores of 70, 85, 115 and 130, labeled with their percentile ranks: 2nd, 16th, 84th and 98th. The axis is titled Standard score.',
      settings: {
        mean: '100',
        sd: '15',
        second: 'z',
        sdLines: 'off',
        marks: [
          { at: '70', label: 'percentile', text: '' },
          { at: '85', label: 'percentile', text: '' },
          { at: '115', label: 'percentile', text: '' },
          { at: '130', label: 'percentile', text: '' },
        ],
        xTitle: 'Standard score',
        xTitleMode: 'text',
      },
    },
    {
      slug: 'blank-normal-curve-for-students-to-label',
      title: 'Blank normal curve for students to label',
      alt: 'A normal curve with dashed lines at each standard deviation and a blank line under each tick for students to write the values',
      caption:
        'A normal curve with seven ticks, at the mean and at one, two and three standard deviations either side, with dashed lines rising from each to the curve. A blank line under each tick is for students to write the values from a given mean and standard deviation, and a blank line under the axis is for its title.',
      settings: {
        numbers: 'blank',
        xTitleMode: 'blank',
      },
    },
  ]),

  ...examplesOf('venn-diagram', [
    {
      slug: 'venn-diagram-football-and-tennis',
      title: 'Venn diagram with numbers: football and tennis',
      alt: 'A Venn diagram of two overlapping circles, Football and Tennis, in a box marked U, with 12 in Football only, 5 in both, 8 in Tennis only and 15 outside',
      caption:
        'Two overlapping circles named Football and Tennis inside a box marked U for the universal set, with the number of students in each region: 12 play football only, 5 play both, 8 play tennis only, and 15, written outside the circles in the lower left corner, play neither. Students read off totals, such as how many play football, or probabilities.',
      settings: { nameA: 'Football', nameB: 'Tennis', values: { a: '12', ab: '5', b: '8', out: '15' } },
    },
    {
      slug: 'three-set-venn-diagram-with-numbers',
      title: 'Three-set Venn diagram with numbers: pets',
      alt: 'A three-set Venn diagram of Cat, Dog and Fish in a box marked U, with a number in each of its eight regions',
      caption:
        'Three overlapping circles named Cat, Dog and Fish inside a box marked U, with the number of students owning each mix of pets in every region: 9 cat only, 7 dog only, 3 fish only, 4 cat and dog only, 2 cat and fish only, 1 dog and fish only, 2 all three, and 5, in the lower right corner, none of them.',
      settings: {
        sets: 3,
        nameA: 'Cat',
        nameB: 'Dog',
        nameC: 'Fish',
        values: { a: '9', b: '7', ab: '4', c: '3', ac: '2', bc: '1', abc: '2', out: '5' },
      },
    },
    {
      slug: 'venn-diagram-sorting-numbers-1-to-20',
      title: 'Venn diagram sorting the numbers 1 to 20: even numbers and multiples of 3',
      alt: 'A Venn diagram sorting the numbers 1 to 20 into two overlapping circles, Even and Multiples of 3, with the numbers in neither outside the circles',
      caption:
        'The numbers 1 to 20 sorted into two overlapping circles named Even and Multiples of 3, inside a box marked U. 2, 4, 8, 10, 14, 16 and 20 are in Even only; 6, 12 and 18 are in both; 3, 9 and 15 are in Multiples of 3 only; and 1, 5, 7, 11, 13, 17 and 19 are outside both circles, in the lower right corner.',
      settings: {
        mode: 'sets',
        nameA: 'Even',
        nameB: 'Multiples of 3',
        universeList: '1-20',
        listA: '2, 4, 6, 8, 10, 12, 14, 16, 18, 20',
        listB: '3, 6, 9, 12, 15, 18',
      },
    },
    {
      slug: 'prime-factor-venn-diagram-hcf-lcm-36-and-60',
      title: 'Prime factor Venn diagram for the HCF and LCM of 36 and 60',
      alt: 'A Venn diagram of the prime factors of 36 and 60, with 2, 2 and 3 in the overlap, 3 in the 36 circle only and 5 in the 60 circle only',
      caption:
        'Two overlapping circles named 36 and 60, in a box with no universal set symbol, holding the prime factors of each number: 36 = 2 × 2 × 3 × 3 and 60 = 2 × 2 × 3 × 5. The factors they share, 2, 2 and 3, are in the overlap, the other 3 is in 36 only, and 5 is in 60 only. Students find the HCF and LCM of 36 and 60 from it.',
      settings: { mode: 'sets', nameA: '36', nameB: '60', universe: 'none', listA: '2, 2, 3, 3', listB: '2, 2, 3, 5' },
    },
    {
      slug: 'venn-diagram-shade-a-intersect-b-complement',
      title: 'Venn diagram with A ∩ B′ shaded',
      alt: 'A Venn diagram of two overlapping circles, A and B, in a box marked U, with the part of A outside B hatched and nothing written in the regions',
      caption:
        'Two overlapping circles named A and B inside a box marked U, with the region in A but not in B, A ∩ B′, shaded with diagonal hatching that photocopies well. Nothing is written in the regions, so students write the set notation for the shaded region.',
      settings: { shaded: ['a'], shade: 'hatch' },
    },
    {
      slug: 'three-set-venn-diagram-shade-a-intersect-b-union-c',
      title: 'Three-set Venn diagram with A ∩ (B ∪ C) shaded',
      alt: 'A Venn diagram of three overlapping circles, A, B and C, in a box marked U, with the parts of A that are also in B or C shaded blue',
      caption:
        'Three overlapping circles named A, B and C inside a box marked U, with A ∩ (B ∪ C) shaded blue: the three regions of A that are also in B, in C or in both. Students write the set notation for the shading, or check that (A ∩ B) ∪ (A ∩ C) shades the same regions.',
      settings: { sets: 3, shaded: ['ab', 'ac', 'abc'], shadeText: 'A ∩ (B ∪ C)' },
    },
    {
      slug: 'venn-diagram-shade-complement-of-a',
      title: 'Venn diagram with A′ shaded, the complement of A',
      alt: 'A Venn diagram of two overlapping circles, A and B, in a box marked U, with everything outside A hatched, including the part of B outside A',
      caption:
        'Two overlapping circles named A and B inside a box marked U, with A′, the complement of A, shaded with diagonal hatching: everything outside A, which is the part of B that isn’t in A and the region outside both circles.',
      settings: { shaded: ['b', 'out'], shadeText: 'A′', shade: 'hatch' },
    },
    {
      slug: 'venn-diagram-probability-find-x',
      title: 'Venn diagram of probabilities: find x',
      alt: 'A Venn diagram of probabilities with 0.3 in A only, x in the overlap of A and B, 0.25 in B only and 0.15 outside both circles',
      caption:
        'Two overlapping circles named A and B inside a box marked U, with a probability in each region: 0.3 in A only, the unknown x in the overlap, 0.25 in B only, and 0.15 outside both circles in the lower right corner. Students find x, then probabilities such as P(A ∪ B).',
      settings: { mode: 'text', values: { a: '0.3', ab: 'x', b: '0.25', out: '0.15' } },
    },
  ]),

  ...examplesOf('tree-diagram', [
    {
      slug: 'tree-diagram-two-marbles-without-replacement',
      title: 'Tree diagram for drawing two marbles without replacement',
      alt: 'A probability tree of two draws from a bag of 3 red and 2 blue marbles without replacement, with 3/5 and 2/5 on the first branches, 2/4 and 2/4 after red, 3/4 and 1/4 after blue, and each outcome’s probability listed at the right',
      caption:
        'A probability tree for drawing two marbles, one after the other without replacement, from a bag of 3 red (R) and 2 blue (B). The first draw branches into R with probability 3/5 and B with 2/5; after R the second draw is R or B with 2/4 each, and after B it’s R with 3/4 and B with 1/4. The outcome column lists R, R = 3/10, R, B = 3/10, B, R = 3/10 and B, B = 1/10.',
      settings: {
        stages: [
          { title: '1st draw', outcomes: ['R', 'B'], probs: [['3/5', '2/5']] },
          { title: '2nd draw', outcomes: ['R', 'B'], same: false, probs: [['2/4', '2/4'], ['3/4', '1/4']] },
        ],
        stageTitles: true,
      },
    },
    {
      slug: 'tree-diagram-coin-flipped-twice',
      title: 'Tree diagram of a coin flipped twice',
      alt: 'A probability tree of a coin flipped twice, with H and T and 0.5 on every branch, and the four outcomes HH, HT, TH and TT each listed with probability 0.25',
      caption:
        'A probability tree for flipping a coin twice. Each flip branches into H and T with probability 0.5 on every branch, and the outcome column lists the four paths, H, H, H, T, T, H and T, T, each with probability 0.25. Use it to introduce sample spaces and independent events.',
      settings: {},
    },
    {
      slug: 'tree-diagram-coin-and-a-die',
      title: 'Tree diagram of flipping a coin and rolling a die',
      alt: 'A probability tree of flipping a coin, then rolling a six-sided die, with 1/2 on the coin’s branches, 1/6 on each of the die’s, and the 12 outcomes from H, 1 to T, 6 each with probability 1/12',
      caption:
        'A probability tree for flipping a coin and then rolling a six-sided die. The coin branches into H and T with probability 1/2 each, and each of those into the numbers 1 to 6 with probability 1/6 each. The outcome column lists all 12 paths, H, 1 to T, 6, each with probability 1/12.',
      settings: {
        stages: [
          { outcomes: ['H', 'T'], probs: [['1/2', '1/2']] },
          { outcomes: ['1', '2', '3', '4', '5', '6'], probs: [['1/6', '1/6', '1/6', '1/6', '1/6', '1/6']] },
        ],
      },
    },
    {
      slug: 'complete-the-tree-diagram-without-replacement',
      title: 'Complete the tree diagram: two marbles without replacement',
      alt: 'A probability tree of two draws from a bag of 3 red and 2 blue marbles without replacement, with 3/5 and 2/5 on the first branches and blank lines on the second draw’s branches and for every outcome’s probability',
      caption:
        'A probability tree for drawing two marbles without replacement from a bag of 3 red (R) and 2 blue (B), for students to complete. The first draw’s branches are labeled R, 3/5 and B, 2/5; the four branches of the second draw have blank lines for their probabilities, and so does each of the four outcomes R, R, R, B, B, R and B, B in the outcome column.',
      settings: {
        stages: [
          { outcomes: ['R', 'B'], probs: [['3/5', '2/5']] },
          { outcomes: ['R', 'B'], same: false, probs: [['2/4', '2/4'], ['3/4', '1/4']] },
        ],
        blanks: ['p0-0', 'p0-1', 'p1-0', 'p1-1'],
        showPathProbs: 'blank',
      },
    },
  ]),

  ...examplesOf('pie-chart', [
    {
      slug: 'pie-chart-of-favorite-fruit',
      title: 'Pie chart of favorite fruit with percents',
      alt: 'A pie chart titled Favorite fruit with a colored sector for each of four fruits, each labeled with its name and percent',
      caption:
        'A pie chart titled Favorite fruit, with its sectors running clockwise from 12 o’clock: Apples in blue, Bananas in red, Cherries in green and Grapes in orange. Each sector is labeled inside with its name and percent: 40%, 26.7%, 20% and 13.3%.',
      settings: {
        rows: [
          { name: 'Apples', cells: [{ value: '12' }] },
          { name: 'Bananas', cells: [{ value: '8' }] },
          { name: 'Cherries', cells: [{ value: '6' }] },
          { name: 'Grapes', cells: [{ value: '4' }] },
        ],
        labels: 'name-percent',
        title: 'Favorite fruit',
        titleMode: 'text',
      },
    },
    {
      slug: 'circle-graph-of-how-students-travel-to-school-with-a-key',
      title: 'Circle graph of how students travel to school, with a key',
      alt: 'A circle graph of how students travel to school, each sector labeled with its percent, and a key on the right naming them',
      caption:
        'A circle graph titled How we get to school, with sectors for Walk, Car, Bus and Bike in blue, red, green and orange, clockwise from 12 o’clock. Each sector is labeled with its percent only, 35%, 30%, 25% and 10%, and a key on the right names the colors.',
      settings: {
        rows: [
          { name: 'Walk', cells: [{ value: '35' }] },
          { name: 'Car', cells: [{ value: '30' }] },
          { name: 'Bus', cells: [{ value: '25' }] },
          { name: 'Bike', cells: [{ value: '10' }] },
        ],
        values: 'percent',
        labels: 'percent',
        keyAt: 'right',
        title: 'How we get to school',
        titleMode: 'text',
      },
    },
    {
      slug: 'pie-chart-with-fractions-how-sam-spends-a-day',
      title: 'Pie chart with fractions: how Sam spends a day',
      alt: 'A black-and-white pie chart of how Sam spends 24 hours, each sector labeled with its activity and its fraction of the day',
      caption:
        'A black-and-white pie chart titled How Sam spends a day, with sectors in gray, white, hatching, dots, cross-hatching and back hatching for Sleep 3/8, School 1/4, Play 1/8, Homework 1/12, Meals 1/12 and Other 1/12. Each is labeled with its name and fraction of the day, inside its sector except Homework, which is labeled outside with a short leader line.',
      settings: {
        rows: [
          { name: 'Sleep', cells: [{ value: '9' }] },
          { name: 'School', cells: [{ value: '6' }] },
          { name: 'Play', cells: [{ value: '3' }] },
          { name: 'Homework', cells: [{ value: '2' }] },
          { name: 'Meals', cells: [{ value: '2' }] },
          { name: 'Other', cells: [{ value: '2' }] },
        ],
        labels: 'name-fraction',
        look: 'bw',
        title: 'How Sam spends a day',
        titleMode: 'text',
      },
    },
    {
      slug: 'pie-chart-find-the-missing-angle-x',
      title: 'Pie chart: find the missing angle x',
      alt: 'A black-and-white pie chart of Red, 110°, Blue, 80°, Green, 100°, and Yellow, x°',
      caption:
        'A black-and-white pie chart of four sectors, each labeled with its name and angle: Red 110°, Blue 80°, Green 100° and Yellow x°, with a dot at the center. Students find x from the angles around a point adding up to 360°.',
      settings: {
        rows: [
          { name: 'Red', cells: [{ value: '110' }] },
          { name: 'Blue', cells: [{ value: '80' }] },
          { name: 'Green', cells: [{ value: '100' }] },
          { name: 'Yellow', cells: [{ value: '70' }] },
        ],
        values: 'degrees',
        labels: 'name-angle',
        sectorLabels: ['', '', '', 'letter'],
        look: 'bw',
      },
    },
    {
      slug: 'complete-the-pie-chart-favorite-sports',
      title: 'Complete the pie chart: favorite sports',
      alt: 'A pie chart of the favorite sports of 60 students with only Soccer, 120°, and Basketball, 90°, drawn and the rest of the circle left empty',
      caption:
        'A pie chart titled Favorite sports of 60 students with only two sectors drawn, clockwise from 12 o’clock: Soccer in blue, labeled 120°, and Basketball in red, labeled 90°. The other 150° of the circle is left as one empty sector, with a dot at the center, for students to complete.',
      settings: {
        rows: [
          { name: 'Soccer', cells: [{ value: '20' }] },
          { name: 'Basketball', cells: [{ value: '15' }] },
          { name: 'Tennis' },
          { name: 'Swimming' },
        ],
        total: '60',
        labels: 'name-angle',
        title: 'Favorite sports of 60 students',
        titleMode: 'text',
      },
    },
    {
      slug: 'blank-circle-for-drawing-a-pie-chart',
      title: 'Blank circle for drawing a pie chart',
      alt: 'A blank circle with its center marked and a radius drawn up to 12 o’clock, and a key of four pets with black-and-white fills',
      caption:
        'A blank circle with a dot at its center and one radius drawn up to 12 o’clock, under a blank line for the title. A key on the right gives Dog gray, Cat white, Fish hatching and Rabbit dots, for students to draw and shade a pie chart from a table.',
      settings: {
        rows: [{ name: 'Dog' }, { name: 'Cat' }, { name: 'Fish' }, { name: 'Rabbit' }],
        look: 'bw',
        keyAt: 'right',
        titleMode: 'blank',
      },
    },
  ]),

  ...examplesOf('mapping-diagram', [
    {
      slug: 'mapping-diagram-of-a-function',
      title: 'Mapping diagram of a function',
      alt: 'A mapping diagram with inputs 1, 2, 3 and 4 in an oval on the left, outputs 3, 5, 7 and 9 on the right, and one arrow from each input',
      caption:
        'A mapping diagram with the inputs 1, 2, 3 and 4 in an oval under the title Input and the outputs 3, 5, 7 and 9 in an oval under Output. One arrow goes from each input to one output: 1 to 3, 2 to 5, 3 to 7 and 4 to 9.',
      settings: {
        inputs: '1, 2, 3, 4',
        outputs: '3, 5, 7, 9',
        arrows: [
          { from: '1', to: '3' },
          { from: '2', to: '5' },
          { from: '3', to: '7' },
          { from: '4', to: '9' },
        ],
      },
    },
    {
      slug: 'mapping-diagram-relation-that-is-not-a-function',
      title: 'Mapping diagram of a relation that is not a function',
      alt: 'A mapping diagram from x to y with inputs −2, 0 and 3, where 0 has arrows to both 4 and 6',
      caption:
        'A mapping diagram of the ordered pairs (−2, 1), (0, 4), (0, 6) and (3, 8), with the inputs titled x and the outputs titled y. The input 0 has two arrows, one to 4 and one to 6.',
      settings: {
        inputs: '−2, 0, 3',
        outputs: '1, 4, 6, 8',
        arrows: [
          { from: '−2', to: '1' },
          { from: '0', to: '4' },
          { from: '0', to: '6' },
          { from: '3', to: '8' },
        ],
        inputTitle: 'x',
        outputTitle: 'y',
      },
    },
    {
      slug: 'mapping-diagram-many-to-one-function-x-squared',
      title: 'Mapping diagram of y = x², a function that isn’t one-to-one',
      alt: 'A mapping diagram titled y = x² with inputs −2, −1, 1 and 2 and outputs 1 and 4, two arrows ending at each output',
      caption:
        'A mapping diagram titled y = x², with the inputs −2, −1, 1 and 2 on the left, titled x, and the outputs 1 and 4 on the right, titled y. −2 and 2 both have arrows to 4, and −1 and 1 both have arrows to 1.',
      settings: {
        inputs: '−2, −1, 1, 2',
        outputs: '1, 4',
        arrows: [
          { from: '−2', to: '4' },
          { from: '−1', to: '1' },
          { from: '1', to: '1' },
          { from: '2', to: '4' },
        ],
        inputTitle: 'x',
        outputTitle: 'y',
        title: 'y = x²',
        titleMode: 'text',
      },
    },
    {
      slug: 'mapping-diagram-with-words-students-and-sports',
      title: 'Mapping diagram with words: students and their sports',
      alt: 'A mapping diagram in boxes from four students, Ana, Ben, Cara and Dev, to three sports, with one arrow from each student',
      caption:
        'A mapping diagram drawn in boxes, with four students, Ana, Ben, Cara and Dev, under the title Student and three sports, Soccer, Tennis and Swimming, under Sport. Ana and Cara both have arrows to Soccer, Ben to Tennis and Dev to Swimming.',
      settings: {
        inputs: 'Ana, Ben, Cara, Dev',
        outputs: 'Soccer, Tennis, Swimming',
        arrows: [
          { from: 'Ana', to: 'Soccer' },
          { from: 'Ben', to: 'Tennis' },
          { from: 'Cara', to: 'Soccer' },
          { from: 'Dev', to: 'Swimming' },
        ],
        inputTitle: 'Student',
        outputTitle: 'Sport',
        shape: 'box',
      },
    },
    {
      slug: 'blank-mapping-diagram-draw-the-arrows',
      title: 'Mapping diagram without arrows, for students to draw',
      alt: 'A mapping diagram with inputs 1 to 5 titled x and outputs 2, 4, 6, 8 and 10 titled y, and no arrows',
      caption:
        'A mapping diagram with the inputs 1, 2, 3, 4 and 5 under the title x and the outputs 2, 4, 6, 8 and 10 under y, and no arrows between them. Students draw the arrows from a rule or a list of ordered pairs.',
      settings: {
        inputs: '1, 2, 3, 4, 5',
        outputs: '2, 4, 6, 8, 10',
        inputTitle: 'x',
        outputTitle: 'y',
      },
    },
  ]),

  ...examplesOf('table-of-values', [
    {
      slug: 'complete-the-table-of-values-for-y-equals-2x-plus-1',
      title: 'Complete the table of values for y = 2x + 1',
      alt: 'A table of values for y = 2x + 1 with x from −2 to 3 across the top and the y-values for x = 1 and x = 3 left blank',
      caption:
        'The rule y = 2x + 1 written above a table of values that runs across in two rows. The x row reads −2, −1, 0, 1, 2 and 3, and the y row reads −3, −1, 1, blank, 5 and blank, for students to fill in 3 and 7.',
      settings: { rule: 'y=2x+1', to: '3', blanks: ['y3', 'y5'], showRule: 'text' },
    },
    {
      slug: 'table-of-values-for-a-parabola-y-equals-x-squared-minus-3',
      title: 'Table of values for the parabola y = x² − 3',
      alt: 'A table of values for y = x² − 3 with x from −3 to 3 and y-values 6, 1, −2, −3, −2, 1 and 6',
      caption:
        'A table of values for the quadratic y = x² − 3, written above it, with x from −3 to 3 across the top and the y-values 6, 1, −2, −3, −2, 1 and 6 under them, ready to plot the parabola on a coordinate grid.',
      settings: { rule: 'y=x^2-3', from: '-3', to: '3', showRule: 'text' },
    },
    {
      slug: 'input-output-table-find-the-rule',
      title: 'Input-output table: find the rule',
      alt: 'An input-output table running down, with inputs 1, 2, 3, 5 and 10, outputs 1, 4 and 7 given and two left blank, under a blank line for the rule',
      caption:
        'An input-output table in two columns headed Input and Output, under a blank line after y = for the rule. The inputs are 1, 2, 3, 5 and 10; the outputs for 1, 2 and 3 are 1, 4 and 7, and the outputs for 5 and 10 are blank. The rule is y = 3x − 2.',
      settings: {
        rule: 'y=3x-2', xFrom: 'list', list: '1, 2, 3, 5, 10', xHeading: 'Input', yHeading: 'Output', direction: 'down',
        showRule: 'blank', blanks: ['y3', 'y4'],
      },
    },
    {
      slug: 'table-of-values-with-fractions-y-equals-half-x-plus-1',
      title: 'Table of values with fractions for y = x/2 + 1',
      alt: 'A table of values for y = x/2 + 1 with x from 0 to 2 by halves and every y-value left blank',
      caption:
        'A table of values for y = x/2 + 1, written above it, with x counting from 0 to 2 by halves (0, 1/2, 1, 3/2 and 2) as stacked fractions, and every y-value left blank for students to work out: 1, 5/4, 3/2, 7/4 and 2.',
      settings: { rule: 'y=x/2+1', from: '0', to: '2', step: '1/2', showRule: 'text', blanks: ['y0', 'y1', 'y2', 'y3', 'y4'] },
    },
    {
      slug: 'pattern-table-figure-number-and-number-of-tiles',
      title: 'Pattern table: figure number and number of tiles',
      alt: 'A table with Figure number 1, 2, 3, 4 and 10 across the top and Number of tiles 5, 8 and 11, with the tiles for figures 4 and 10 left blank',
      caption:
        'A table for a growing pattern titled Tile pattern, with the headings Figure number and Number of tiles. Figures 1, 2 and 3 have 5, 8 and 11 tiles; the numbers of tiles for figures 4 and 10 are blank, for students to find 14 and 32 from the pattern of adding 3.',
      settings: {
        source: 'typed',
        rows: [
          { name: '1', cells: [{ value: '5' }] },
          { name: '2', cells: [{ value: '8' }] },
          { name: '3', cells: [{ value: '11' }] },
          { name: '4', cells: [{ value: '' }] },
          { name: '10', cells: [{ value: '' }] },
        ],
        xHeading: 'Figure number',
        yHeading: 'Number of tiles',
        title: 'Tile pattern',
        titleMode: 'text',
      },
    },
    {
      slug: 'table-of-values-for-an-exponential-function-y-equals-2-to-the-x',
      title: 'Table of values for the exponential function y = 2ˣ',
      alt: 'A table of values for y = 2 to the x with x from −2 to 3 and y-values 1/4, 1/2, 1, 2, 4 and 8',
      caption:
        'A table of values for the exponential function y = 2ˣ, written above it, with x from −2 to 3 and the y-values 1/4, 1/2, 1, 2, 4 and 8, written as fractions where they are, so students see the values double each time.',
      settings: { rule: 'y=2^x', to: '3', showRule: 'text' },
    },
  ]),

  ...examplesOf('length-reading', [
    {
      slug: 'inch-ruler-measuring-to-the-nearest-quarter-inch',
      title: 'Measuring to the nearest quarter inch',
      alt: 'A 6 inch ruler marked in quarter inches with a metal cylinder lying along it from 0 to 3 1/4 inches, with a magnified view of its right end',
      caption:
        'A 6 inch ruler marked every quarter inch, with longer marks at the half inches, and a metal cylinder lying along it with its left end on 0. Its right end is on the 3 1/4 inch mark. A magnified view shows the right end against the marks.',
      settings: { system: 'imperial', imperialMarks: '4', length: 3.25 },
    },
    {
      slug: 'inch-ruler-measuring-to-the-nearest-eighth-inch',
      title: 'Measuring to the nearest eighth inch',
      alt: 'A 6 inch ruler marked in eighths of an inch with a rock lying along it from 0 to 2 5/8 inches, with dashed lines down from its ends',
      caption:
        'A 6 inch ruler marked every eighth of an inch, with marks shortening from halves to quarters to eighths, and a rock lying along it from 0. Dashed lines drop from the rock’s ends to the ruler, and its right end is on the 2 5/8 inch mark. A magnified view shows the right end against the marks.',
      settings: { system: 'imperial', object: 'rock', guides: true, length: 2.625 },
    },
    {
      slug: 'centimeter-ruler-measuring-to-the-nearest-centimeter',
      title: 'Measuring to the nearest centimeter',
      alt: 'A 15 cm ruler marked only every centimeter with a row of four marbles lying along it from 0 to 6 cm',
      caption:
        'A 15 cm ruler marked and numbered every centimeter, with no millimeter marks, and a row of four marbles lying along it from 0. Dashed lines drop from the row’s ends to the ruler, and its right end is on the 6 cm mark. There is no magnifier, so students read it from the whole ruler.',
      settings: { metricMarks: 'cm', read: 'mark', object: 'marbles', marbles: 4, guides: true, length: 6, view: 'whole' },
    },
    {
      slug: 'millimeter-ruler-measuring-in-centimeters-and-millimeters',
      title: 'Measuring in centimeters and millimeters: 8.4 cm',
      alt: 'A 15 cm ruler marked in millimeters with a metal cylinder lying along it from 0 to 8.4 cm, with a magnified view of its right end',
      caption:
        'A 15 cm ruler marked every millimeter, with a longer mark at each half centimeter, and a metal cylinder lying along it from 0. Its right end is on the fourth millimeter mark past 8 cm, so it is 8.4 cm, or 84 mm, long. A magnified view shows the right end against the marks.',
      settings: { read: 'mark', length: 8.4 },
    },
    {
      slug: 'ruler-measuring-not-from-zero-inches',
      title: 'Measuring with a ruler not starting at zero, in inches',
      alt: 'A 6 inch ruler marked in quarter inches with a metal cylinder lying along it from 1 inch to 3 1/2 inches, with magnified views of both ends',
      caption:
        'A 6 inch ruler marked every quarter inch, with a metal cylinder lying along it from the 1 inch mark rather than 0. Magnified views show its left end on 1 inch and its right end on 3 1/2 inches, so students subtract to find its length.',
      settings: { system: 'imperial', imperialMarks: '4', start: 1, length: 2.5 },
    },
  ]),
  ...examplesOf('protractor', [
    {
      slug: 'measuring-an-angle-with-a-protractor',
      title: 'Measuring an angle with a protractor from the right-hand 0',
      alt: 'A 180° protractor with two scales laid over an angle, its center on the vertex and its first ray on the right-hand 0, with an arc in the angle',
      caption:
        'A 180° protractor marked every degree and numbered every 10° on two scales, with its center on the vertex of an angle. The first ray lies along the right-hand 0 and the second crosses the inner scale at 65°, with both rays running past the edge. An arc marks the angle to measure.',
      settings: { angle: 65 },
    },
    {
      slug: 'protractor-inner-or-outer-scale-angle-opening-left',
      title: 'Inner or outer scale? An angle opening to the left',
      alt: 'A two-scale protractor over an angle x whose first ray lies on the left-hand 0, so it reads 130° on the outer scale and 50° on the inner scale',
      caption:
        'An angle x with its first ray on the protractor’s left-hand 0, so it opens to the left. Read on the outer scale, which counts from that 0, it is 130°; the inner scale shows 50° where the second ray crosses it, the classic wrong reading. Ask whether x is acute or obtuse before measuring.',
      settings: { angle: 130, start: 'left', label: 'text' },
    },
    {
      slug: 'measuring-an-angle-when-neither-ray-is-on-zero',
      title: 'Measuring an angle when neither ray is on 0',
      alt: 'A protractor over an angle y whose rays cross the inner scale at 30° and 105°',
      caption:
        'An angle y with neither ray on 0: one crosses the inner scale at 30° and the other at 105°. Students read both and subtract, 105° − 30° = 75°, the same way as measuring with a ruler that doesn’t start at 0.',
      settings: { angle: 75, start: 'any', from: 30, label: 'text', text1: 'y' },
    },
    {
      slug: 'beginner-protractor-with-one-scale-and-5-degree-marks',
      title: 'Beginner protractor: one scale with 5° marks',
      alt: 'A protractor with one row of numbers every 10° and marks every 5°, over a 120° angle from the right-hand 0',
      caption:
        'An easier protractor for a first lesson: one row of numbers, counting from 0 on the right every 10°, and marks every 5° with no 1° marks. The angle opens from the right-hand 0 and its second ray lands on 120°, a mark students can read exactly.',
      settings: { angle: 120, scales: 'one', marks: '5' },
    },
    {
      slug: 'adjacent-angles-on-a-protractor-fgd-and-dgk',
      title: 'Adjacent angles on a protractor: ∠FGD and ∠DGK',
      alt: 'A protractor centered on point G with rays through points F, D and K, making adjacent angles FGD and DGK with an arc in each',
      caption:
        'Three rays from G with the protractor centered on it: GF along the right-hand 0, GD and GK further round, each through a lettered point past the edge. An arc marks each of the adjacent angles ∠FGD and ∠DGK. Students measure both, then ∠FGK, and check that the two parts add up to the whole.',
      settings: { angle: 48, next: 77, points: true, p1: 'F', vertex: 'G', p2: 'D', p3: 'K' },
    },
    {
      slug: 'draw-an-angle-of-65-degrees-with-a-protractor',
      title: 'Draw an angle of 65° with the protractor in place',
      alt: 'A protractor turned 20° with its center on point Q at the end of ray QR, with no second ray, titled Draw ∠RQP = 65°',
      caption:
        'A construction question: ray QR with the protractor already on it, center on Q and baseline along the ray, all turned 20° so the ray isn’t level. There is no second ray. Students mark 65° on the inner scale, which counts from QR, and draw ray QP through it.',
      settings: {
        mode: 'draw', angle: 65, turn: 20, points: true, p1: 'R', vertex: 'Q', titleMode: 'text', title: 'Draw ∠RQP = 65°',
      },
    },
  ]),
  ...examplesOf('segment-addition', [
    {
      slug: 'segment-addition-postulate-solve-for-x',
      title: 'Segment addition postulate: solve for x',
      alt: 'Points A, B and C on a segment, with AB labeled 3x − 2, BC labeled 2x + 7 and a brace under AC labeled 45',
      caption:
        'A segment addition problem: B lies between A and C, AB is 3x − 2, BC is 2x + 7, and a brace under the whole segment gives AC = 45. Students write AB + BC = AC, solve 5x + 5 = 45 for x = 8, and find AB = 22 and BC = 23. The parts are drawn to those lengths.',
      settings: { parts: [{ label: '3x-2' }, { label: '2x+7' }], spans: [{ from: 0, to: 2, label: '45' }] },
    },
    {
      slug: 'midpoint-of-a-segment-with-expressions',
      title: 'Midpoint of a segment with expressions',
      alt: 'Points A, M and B on a segment, with AM labeled 5x − 8 and MB labeled 3x + 6, each with one congruence tick, and a blank line under a brace for AB',
      caption:
        'M is the midpoint of AB: the single tick on each half marks AM and MB congruent, with AM = 5x − 8 and MB = 3x + 6. Students set them equal to get x = 7, so AM = MB = 27, and write the length of AB, 54, on the blank line under the brace.',
      settings: {
        points: [{ name: 'A' }, { name: 'M' }, { name: 'B' }],
        parts: [{ label: '5x-8', ticks: 1 }, { label: '3x+6', ticks: 1 }],
        spans: [{ from: 0, to: 2, label: '', mode: 'blank' }],
      },
    },
    {
      slug: 'perpendicular-bisector-of-a-segment',
      title: 'Perpendicular bisector of a segment',
      alt: 'Segment AB with midpoint M, AM labeled 2x + 5 and MB labeled 4x − 7 with one tick each, and line ℓ crossing at M with a right-angle mark',
      caption:
        'Line ℓ is the perpendicular bisector of AB: it crosses at the midpoint M at a right angle, and the ticks mark AM and MB congruent. With AM = 2x + 5 and MB = 4x − 7, x = 6 and each half is 17, so AB is 34.',
      settings: {
        points: [{ name: 'A' }, { name: 'M' }, { name: 'B' }],
        parts: [{ label: '2x+5', ticks: 1 }, { label: '4x-7', ticks: 1 }],
        spans: [],
        cross: 1,
        crossName: 'ℓ',
      },
    },
    {
      slug: 'segment-addition-with-four-points-and-overlapping-segments',
      title: 'Segment addition with four points and overlapping segments',
      alt: 'Points P, Q, R and S on a segment, with PQ labeled 5, RS labeled 9, a blank line over QR, and braces for PR = 12, QS = 16 and PS left unlabeled',
      caption:
        'Four collinear points with overlapping segments: PQ = 5 and RS = 9 are given, and braces show PR = 12 and QS = 16. Students find QR = 7 from PR, check it against QS, and find the whole segment PS = 21.',
      settings: {
        points: [{ name: 'P' }, { name: 'Q' }, { name: 'R' }, { name: 'S' }],
        parts: [{ label: '5' }, { label: '', mode: 'blank' }, { label: '9' }],
        spans: [{ from: 0, to: 2, label: '12' }, { from: 1, to: 3, label: '16' }, { from: 0, to: 3, label: '' }],
      },
    },
    {
      slug: 'line-with-four-collinear-points',
      title: 'Line with four collinear points',
      alt: 'A line with arrows at both ends through four points A, B, C and D, with no lengths',
      caption:
        'A line through four collinear points A, B, C and D, with an arrow at each end. Use it to name the line, segments and rays (such as ray BD and ray BA, which are opposite rays), or to ask which point is between two others.',
      settings: {
        points: [{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }],
        parts: [{ label: '' }, { label: '' }, { label: '' }],
        spans: [],
        start: 'triangle',
        end: 'triangle',
      },
    },
  ]),

  ...examplesOf('tape-diagram', [
    {
      slug: 'ratio-tape-diagram-boys-to-girls-2-to-3',
      title: 'Ratio tape diagram: boys to girls 2 : 3 with a total of 40',
      alt: 'Two tapes lined up on the left, Boys split into 2 equal units and Girls into 3 of the same units, with a brace down the right side across both tapes labeled 40',
      caption:
        'A ratio tape diagram for boys to girls in the ratio 2 : 3. The Boys tape has 2 units and the Girls tape has 3, every unit the same length, and a brace across both tapes gives the total, 40 students. Students find one unit, then how many boys and girls there are.',
      settings: {
        tapes: [
          { name: 'Boys', parts: [{ label: '' }, { label: '' }] },
          { name: 'Girls', parts: [{ label: '' }, { label: '' }, { label: '' }] },
        ],
        braces: [{ side: 'right', from: 0, to: 1, label: '40' }],
        scale: 'equal',
      },
    },
    {
      slug: 'fraction-division-tape-diagram-3-1-2-divided-by-3-4',
      title: 'Fraction division tape diagram: 3 1/2 ÷ 3/4',
      alt: 'A tape of 4 wholes, each split into fourths by thin lines with thick lines between wholes; the first 14 fourths are shaded with a brace over them labeled 3 1/2, and braces under groups of 3 fourths are labeled 1, 2, 3 and 4, with a last brace under 2 fourths labeled 2/3',
      caption:
        'How many 3/4 are in 3 1/2? The tape is 4 wholes split into fourths, thick lines between the wholes and thin lines between the fourths, with 3 1/2 shaded and braced above. Braces below count the groups of 3/4: four whole groups, and 2/3 of a group left over.',
      settings: {
        tapes: [{ parts: Array.from({ length: 16 }, (_, i) => (i < 14 ? { shade: 'gray' as const } : {})), group: 4 }],
        braces: [
          { side: 'above', from: 0, to: 13, label: '3 1/2' },
          { side: 'below', from: 0, to: 2, label: '1' },
          { side: 'below', from: 3, to: 5, label: '2' },
          { side: 'below', from: 6, to: 8, label: '3' },
          { side: 'below', from: 9, to: 11, label: '4' },
          { side: 'below', from: 12, to: 13, label: '2/3' },
        ],
      },
    },
    {
      slug: 'comparison-tape-diagram-how-many-more',
      title: 'Comparison tape diagram: how many more?',
      alt: 'Two tapes lined up on the left, Ava labeled 75 and Ben labeled 45, with a gray part labeled ? on the end of Ben’s tape reaching to the end of Ava’s',
      caption:
        'A comparison model for a “how many more” problem: Ava has 75 and Ben has 45, drawn to scale on the same unit. The gray part on the end of Ben’s tape is the difference, marked ?, so students can write 45 + ? = 75 or 75 − 45 = ?.',
      settings: {
        tapes: [
          { name: 'Ava', parts: [{ label: '75' }] },
          { name: 'Ben', parts: [{ label: '45' }, { label: '?', shade: 'gray' as const }] },
        ],
        sizes: [{ label: '?', size: '30' }],
      },
    },
    {
      slug: 'strip-diagram-whole-above-parts-36-8-4w',
      title: 'Strip diagram with the whole above the parts: 36 = 8 + 4w',
      alt: 'Two strips of the same length: the top strip labeled 36, and the bottom strip split into a part labeled 8 and four equal parts labeled w, with the equation 36 = 8 + 4w underneath',
      caption:
        'A two-row strip diagram, with the whole as its own strip above the parts rather than a brace. The bottom strip is a known part, 8, and four equal parts w, and the equation 36 = 8 + 4w is written underneath for students to solve.',
      settings: {
        tapes: [
          { parts: [{ label: '36' }] },
          { parts: [{ label: '8' }, { label: 'w' }, { label: 'w' }, { label: 'w' }, { label: 'w' }] },
        ],
        align: 'width',
        caption: '36=8+4w',
      },
    },
    {
      slug: 'double-tape-diagram-3x-plus-4-equals-x-plus-12',
      title: 'Double tape diagram: 3x + 4 = x + 12',
      alt: 'Two tapes of the same length, the top split into x, x, x and 4, the bottom into x and 12, with the equation 3x + 4 = x + 12 underneath',
      caption:
        'An equation with the variable on both sides, as two tapes of the same length: 3x + 4 on top and x + 12 below. Taking one x off each tape leaves 2x + 4 the same length as 12, which students can see before they solve.',
      settings: {
        tapes: [
          { parts: [{ label: 'x' }, { label: 'x' }, { label: 'x' }, { label: '4' }] },
          { parts: [{ label: 'x' }, { label: '12' }] },
        ],
        sizes: [{ label: 'x', size: '4' }],
        caption: '3x+4=x+12',
      },
    },
    {
      slug: 'percent-tape-diagram-30-percent-of-50',
      title: 'Percent tape diagram: 30% of 50',
      alt: 'A tape split into 10 equal parts each labeled 10%, the first 3 hatched, with a box the full width of the tape on top of it labeled 100% = 50 and a brace under the hatched parts labeled 30% = ?',
      caption:
        'A percent tape in tenths for finding 30% of 50. Each of the 10 equal parts is 10%, the box across the top says the whole is 100% = 50, and the 3 hatched parts are braced below as 30% = ?. The hatching still shows on a black-and-white copy.',
      settings: {
        tapes: [{ parts: Array.from({ length: 10 }, (_, i) => ({ label: '10%', ...(i < 3 ? { shade: 'hatch' as const } : {}) })) }],
        braces: [
          { side: 'above', from: 0, to: 9, label: '100%=50', style: 'box' as const },
          { side: 'below', from: 0, to: 2, label: '30%=?' },
        ],
      },
    },
  ]),

  ...examplesOf('circle', [
    {
      slug: 'central-angle-and-inscribed-angle-on-the-same-arc',
      title: 'Central angle and inscribed angle on the same arc',
      alt: 'A circle with center O and points A, B and C on it; radii OA and OB make a central angle labeled 120°, and chords CA and CB make an inscribed angle at C labeled x',
      caption:
        'A circle with its center O and three points A, B and C on it. The radii OA and OB meet at O in a central angle marked with an arc and labeled 120°, and the chords CA and CB meet at C in an inscribed angle on the same arc AB, marked and labeled x, for the angle at the center is twice the angle at the circumference.',
      settings: {},
    },
    {
      slug: 'parts-of-a-circle-radius-diameter-chord-tangent-secant',
      title: 'Parts of a circle: radius, diameter, chord, tangent and secant',
      alt: 'A circle with center O, a diameter AB, a radius OC, a chord DE, a tangent touching the circle at F and a secant through G and H that runs on past both',
      caption:
        'A circle with its center O and eight named points on it. A diameter runs from A through O to B, a radius from O to C, and a chord from D to E along the bottom. A tangent touches the circle at F, and a secant cuts through G and H and runs on past both, for naming the parts of a circle.',
      settings: {
        points: [
          { id: 'p1', name: 'A', dir: '200' }, { id: 'p2', name: 'B', dir: '20' }, { id: 'p3', name: 'C', dir: '125' }, { id: 'p4', name: 'D', dir: '240' },
          { id: 'p5', name: 'E', dir: '300' }, { id: 'p6', name: 'F', dir: '155' }, { id: 'p7', name: 'G', dir: '45' }, { id: 'p8', name: 'H', dir: '75' },
        ],
        lines: [
          { id: 'l1', a: 'p1', b: 'p2' }, { id: 'l2', a: 'o', b: 'p3' }, { id: 'l3', a: 'p4', b: 'p5' },
          { id: 'l4', kind: 'tangent', a: 'p6' }, { id: 'l5', a: 'p7', b: 'p8', runA: true, runB: true },
        ],
        angles: {},
      },
    },
    {
      slug: 'shaded-sector-with-radius-central-angle-and-arc-length',
      title: 'Shaded sector with its radius, central angle and arc length',
      alt: 'A circle with center O and a shaded sector between radii OA and OB; OA is labeled 6 cm, the central angle 100° and the arc AB 10.5 cm',
      caption:
        'A circle with its center O and a sector shaded blue between the radii OA and OB. The radius OA is labeled 6 cm, the central angle at O is marked with an arc and labeled 100°, and the arc from A to B is labeled with its length, 10.5 cm, for finding the sector’s area.',
      settings: {
        points: [{ id: 'p1', name: 'A', dir: '30' }, { id: 'p2', name: 'B', dir: '130' }],
        lines: [{ id: 'l1', a: 'o', b: 'p1', label: 'measure' }, { id: 'l2', a: 'o', b: 'p2' }],
        angles: { 'o@l1+~l2+': { label: 'measure', mark: '1' } },
        arcs: { 'p1~p2': { label: 'length' } },
        faces: { 'l1+l2+p1~p2': 1 },
      },
    },
    {
      slug: 'shaded-segment-of-a-circle-cut-off-by-a-chord',
      title: 'Shaded segment of a circle cut off by a chord',
      alt: 'A circle with center O and a chord AB; the segment below the chord is shaded, dashed radii OA and OB meet at O at 140°, and OA is labeled 6 cm',
      caption:
        'A circle with its center O and a chord AB across its lower part, with the segment between the chord and the circle shaded blue. Dashed radii run from O to A and B, OA labeled 6 cm, and the central angle between them is marked and labeled 140°, for finding the area of the segment.',
      settings: {
        points: [{ id: 'p1', name: 'A', dir: '200' }, { id: 'p2', name: 'B', dir: '340' }],
        lines: [{ id: 'l1', a: 'p1', b: 'p2' }, { id: 'l2', a: 'o', b: 'p1', style: 'dashed', label: 'measure' }, { id: 'l3', a: 'o', b: 'p2', style: 'dashed' }],
        angles: { 'o@l2+~l3+': { label: 'measure', mark: '1' } },
        faces: { 'l1+p1~p2': 1 },
      },
    },
    {
      slug: 'angles-in-the-same-segment-circle-theorem',
      title: 'Angles in the same segment',
      alt: 'A circle with points A and B at the bottom and C and D at the top; chords from C and from D to A and B make two angles on the same arc, the one at D labeled 70° and the one at C labeled x',
      caption:
        'A circle with A and B on its lower part and C and D on its upper part. Chords run from C to A and B and from D to A and B, crossing in the middle, so the angles at C and D both stand on the arc AB. The angle at D is marked and labeled 70°, and the angle at C is marked and labeled x.',
      settings: {
        points: [{ id: 'p1', name: 'A', dir: '200' }, { id: 'p2', name: 'B', dir: '340' }, { id: 'p3', name: 'C', dir: '60' }, { id: 'p4', name: 'D', dir: '120' }],
        lines: [{ id: 'l1', a: 'p3', b: 'p1' }, { id: 'l2', a: 'p3', b: 'p2' }, { id: 'l3', a: 'p4', b: 'p1' }, { id: 'l4', a: 'p4', b: 'p2' }],
        angles: { 'p3@l1+~l2+': { label: 'text', text: 'x', mark: '1' }, 'p4@l3+~l4+': { label: 'measure', mark: '1' } },
      },
    },
    {
      slug: 'angle-in-a-semicircle-triangle-on-a-diameter',
      title: 'Angle in a semicircle: a triangle on a diameter',
      alt: 'A circle with diameter AB through its center O and a point C on the circle; triangle ABC has a right-angle square at C, the angle at B labeled 55° and the angle at A labeled x',
      caption:
        'A circle with a diameter AB through its center O and a point C on the upper half. The chords CA and CB make a triangle on the diameter, with a right-angle square at C. The angle at B is marked and labeled 55° and the angle at A is marked and labeled x.',
      settings: {
        points: [{ id: 'p1', name: 'A', dir: '180' }, { id: 'p2', name: 'B', dir: '0' }, { id: 'p3', name: 'C', dir: '70' }],
        lines: [{ id: 'l1', a: 'p1', b: 'p2' }, { id: 'l2', a: 'p3', b: 'p1' }, { id: 'l3', a: 'p3', b: 'p2' }],
        angles: { 'p1@l1+~l2-': { label: 'text', text: 'x', mark: '1' }, 'p2@l3-~l1-': { label: 'measure', mark: '1' } },
      },
    },
    {
      slug: 'cyclic-quadrilateral-opposite-angles',
      title: 'Cyclic quadrilateral: opposite angles',
      alt: 'A quadrilateral ABCD with all four corners on a circle; the angle at C is labeled 95° and the opposite angle at A is labeled x',
      caption:
        'A quadrilateral ABCD drawn inside a circle with all four corners on it, the circle’s center not shown. The angle at C is marked and labeled 95°, and the opposite angle at A is marked and labeled x, for the opposite angles of a cyclic quadrilateral.',
      settings: {
        points: [{ id: 'p1', name: 'A', dir: '225' }, { id: 'p2', name: 'B', dir: '320' }, { id: 'p3', name: 'C', dir: '30' }, { id: 'p4', name: 'D', dir: '130' }],
        lines: [{ id: 'l1', a: 'p1', b: 'p2' }, { id: 'l2', a: 'p2', b: 'p3' }, { id: 'l3', a: 'p3', b: 'p4' }, { id: 'l4', a: 'p4', b: 'p1' }],
        angles: { 'p1@l1+~l4-': { label: 'text', text: 'x', mark: '1' }, 'p3@l3+~l2-': { label: 'measure', mark: '1' } },
        centerDot: false,
        centerName: '',
      },
    },
    {
      slug: 'tangent-and-radius-angle-x',
      title: 'Tangent and radius: find the angle',
      alt: 'A circle with center O, a radius OA labeled 6 cm and a tangent touching the circle at A; the angle between the radius and the tangent is labeled x',
      caption:
        'A circle with its center O and a radius from O to a point A on the circle, labeled 6 cm. A tangent touches the circle at A and runs on both ways, and the angle between it and the radius is labeled x with no right-angle mark, for the angle between a tangent and a radius.',
      settings: {
        points: [{ id: 'p1', name: 'A', dir: '300' }],
        lines: [{ id: 'l1', a: 'o', b: 'p1', label: 'measure' }, { id: 'l2', kind: 'tangent', a: 'p1' }],
        angles: { 'p1@l2+~l1-': { label: 'text', text: 'x' } },
      },
    },
    {
      slug: 'two-tangents-from-an-external-point',
      title: 'Two tangents from a point outside a circle',
      alt: 'A circle with center O and a point P outside it; tangents from P touch the circle at A and B, each marked with a tick, radii OA and OB meet them at right angles, angle AOB is labeled 120° and angle APB is labeled x',
      caption:
        'A circle with its center O and a point P outside it, two radii away from O. Two tangents run from P to the circle, touching it at A and B, each marked with one tick to show they are equal. The radii OA and OB meet the tangents at right angles, marked with squares; the angle AOB is labeled 120° and the angle APB is labeled x.',
      settings: {
        points: [{ id: 'p1', name: 'P', dir: '0', dist: '2' }],
        lines: [
          { id: 'l1', kind: 'from', a: 'p1', side: 'left', ticks: 1 }, { id: 'l2', kind: 'from', a: 'p1', side: 'right', ticks: 1 },
          { id: 'l3', a: 'o', b: 'l1:t' }, { id: 'l4', a: 'o', b: 'l2:t' },
        ],
        angles: { 'p1@l2+~l1+': { label: 'text', text: 'x', mark: '1' }, 'o@l3+~l4+': { label: 'measure', mark: '1' } },
        marks: { 'l1:t': 'A', 'l2:t': 'B' },
      },
    },
    {
      slug: 'alternate-segment-theorem-tangent-and-chord',
      title: 'Alternate segment theorem: tangent and chord',
      alt: 'A circle with a tangent at A and a triangle ABC inside it; the angle between the tangent and the chord AB is labeled 60° and the angle at C is labeled x',
      caption:
        'A circle with a tangent touching it at A, at the bottom, and a triangle ABC with all three corners on the circle. The angle between the tangent and the chord AB is marked and labeled 60°, and the angle at C, in the alternate segment, is marked and labeled x.',
      settings: {
        points: [{ id: 'p1', name: 'A', dir: '270' }, { id: 'p2', name: 'B', dir: '30' }, { id: 'p3', name: 'C', dir: '140' }],
        lines: [{ id: 'l1', kind: 'tangent', a: 'p1' }, { id: 'l2', a: 'p1', b: 'p2' }, { id: 'l3', a: 'p1', b: 'p3' }, { id: 'l4', a: 'p2', b: 'p3' }],
        angles: { 'p1@l1+~l2+': { label: 'measure', mark: '1' }, 'p3@l3-~l4-': { label: 'text', text: 'x', mark: '1' } },
        centerDot: false,
        centerName: '',
      },
    },
    {
      slug: 'intersecting-chords-angle-and-intercepted-arcs',
      title: 'Intersecting chords: the angle and its intercepted arcs',
      alt: 'A circle with chords AB and CD crossing at E; arc AC is labeled 90°, arc BD is labeled 110°, and the angle AEC between them is labeled x',
      caption:
        'A circle with two chords, AB and CD, crossing inside it at a point named E. The arc from C to A is labeled 90° and the opposite arc from D to B is labeled 110°, and the angle at E facing arc AC is labeled x, for the angle formed by two chords.',
      settings: {
        points: [{ id: 'p1', name: 'A', dir: '150' }, { id: 'p2', name: 'B', dir: '340' }, { id: 'p3', name: 'C', dir: '60' }, { id: 'p4', name: 'D', dir: '230' }],
        lines: [{ id: 'l1', a: 'p1', b: 'p2' }, { id: 'l2', a: 'p3', b: 'p4' }],
        angles: { 'l1.l2@l2-~l1-': { label: 'text', text: 'x', mark: '1' } },
        arcs: { 'p3~p1': { label: 'degrees' }, 'p4~p2': { label: 'degrees' } },
        marks: { 'l1.l2': 'E' },
        centerDot: false,
        centerName: '',
      },
    },
    {
      slug: 'two-secants-from-an-external-point',
      title: 'Two secants from a point outside a circle',
      alt: 'A circle and a point P outside it; two secants from P cut the circle at A and B and at C and D, the near arc AC is labeled 60°, the far arc BD 180°, and the angle at P x',
      caption:
        'A circle and a point P outside it to the left. Two secants run from P through the circle, the upper one cutting it at A and then B, the lower one at C and then D. The near arc between A and C is labeled 60°, the far arc between B and D is labeled 180°, and the angle at P is marked and labeled x.',
      settings: {
        points: [{ id: 'p1', name: 'P', dir: '180', dist: 'sqrt(3)' }, { id: 'p2', name: 'A', dir: '150' }, { id: 'p3', name: 'C', dir: '210' }],
        lines: [{ id: 'l1', a: 'p1', b: 'p2', runB: true }, { id: 'l2', a: 'p1', b: 'p3', runB: true }],
        angles: { 'p1@l2+~l1+': { label: 'text', text: 'x', mark: '1' } },
        arcs: { 'p2~p3': { label: 'degrees' }, 'l2:b1~l1:b1': { label: 'degrees' } },
        marks: { 'l1:b1': 'B', 'l2:b1': 'D' },
        centerDot: false,
        centerName: '',
      },
    },
    {
      slug: 'regular-hexagon-inscribed-in-a-circle',
      title: 'Regular hexagon inscribed in a circle',
      alt: 'A regular hexagon ABCDEF inscribed in a circle with center O; every side has a tick, the radius OA is labeled 6 cm and the side AB is labeled x',
      caption:
        'A regular hexagon ABCDEF with all six corners on a circle, its center O dotted. Every side is marked with one tick to show they are equal. The radius from O to A is labeled 6 cm and the side AB along the bottom is labeled x.',
      settings: {
        points: [
          { id: 'p1', name: 'A', dir: '240' }, { id: 'p2', name: 'B', dir: '300' }, { id: 'p3', name: 'C', dir: '0' },
          { id: 'p4', name: 'D', dir: '60' }, { id: 'p5', name: 'E', dir: '120' }, { id: 'p6', name: 'F', dir: '180' },
        ],
        lines: [
          { id: 'l1', a: 'p1', b: 'p2', ticks: 1, label: 'text', text: 'x' }, { id: 'l2', a: 'p2', b: 'p3', ticks: 1 }, { id: 'l3', a: 'p3', b: 'p4', ticks: 1 },
          { id: 'l4', a: 'p4', b: 'p5', ticks: 1 }, { id: 'l5', a: 'p5', b: 'p6', ticks: 1 }, { id: 'l6', a: 'p6', b: 'p1', ticks: 1 },
          { id: 'l7', a: 'o', b: 'p1', label: 'measure' },
        ],
        angles: {},
      },
    },
  ]),

  ...examplesOf('unit-circle', [
    {
      slug: 'unit-circle-chart-with-degrees-radians-and-coordinates',
      title: 'Unit circle chart with degrees, radians and coordinates',
      alt: 'A unit circle with points at the 16 special angles, each labeled inside the circle with its degrees and radians and outside it with its coordinates (cos θ, sin θ)',
      caption:
        'The full unit circle, with a point and a spoke at every multiple of 30° and 45°. Each angle is written in degrees and radians just inside the circle, like 150° and 5π/6, and its coordinates are written just outside it, like (−√3/2, 1/2). Use it as a reference sheet for exact trig values.',
      settings: {},
    },
    {
      slug: 'blank-unit-circle-to-fill-in',
      title: 'Blank unit circle to fill in',
      alt: 'A unit circle with blank lines for the degrees, radians and coordinates of 12 special angles, with only the four angles on the axes filled in: 0°, 90°, 180° and 270°',
      caption:
        'A fill-in unit circle with a point at each of the 16 special angles. The four angles on the axes are given, with their degrees, radians and coordinates; at the other 12 points, the degrees and radians are blank lines inside the circle and the coordinates are ( ___ , ___ ) outside it. Students fill in the rest.',
      settings: {
        degrees: 'blank',
        radians: 'blank',
        coords: 'blank',
        switched: ['d0', 'r0', 'c0', 'd90', 'r90', 'c90', 'd180', 'r180', 'c180', 'd270', 'r270', 'c270'],
      },
    },
    {
      slug: 'first-quadrant-of-the-unit-circle-with-special-right-triangles',
      title: 'First quadrant of the unit circle with special right triangles',
      alt: 'The first quadrant of the unit circle with points at 0°, 30°, 45°, 60° and 90°, each with its degrees, radians and coordinates, and a dashed leg from each of 30°, 45° and 60° down to the x-axis with a right angle',
      caption:
        'A quarter of the unit circle, from 0° to 90°, with points at 30°, 45° and 60° labeled with their degrees, radians and coordinates. A dashed leg drops from each point to the x-axis, making the 30-60-90 and 45-45-90 triangles with a hypotenuse of 1 that the coordinates come from.',
      settings: { quadrant: '1', triangles: true },
    },
    {
      slug: '150-degrees-in-standard-position-with-reference-angle-and-triangle',
      title: '150° in standard position with its reference angle and triangle',
      alt: 'An angle of 150° in standard position on a unit circle, with a turn arrow from the positive x-axis, its 30° reference angle, a shaded reference triangle with sides √3/2, 1/2 and 1, and the point (−√3/2, 1/2)',
      caption:
        'An angle of 150° drawn in standard position on the unit circle, with an arrow turning counterclockwise from the positive x-axis to the terminal side in quadrant II. The reference angle of 30° is marked against the negative x-axis, and the shaded reference triangle has legs √3/2 and 1/2 and hypotenuse 1. The point where the terminal side meets the circle is labeled (−√3/2, 1/2).',
      settings: { view: 'angle', theta: '150', refLabel: 'measure', triangle: 'shaded' },
    },
    {
      slug: 'point-p-minus-3-4-on-a-circle-of-radius-5',
      title: 'Point P(−3, 4) on a circle of radius 5',
      alt: 'A circle of radius 5 centered at the origin with ticks at every whole number, the point P(−3, 4) on it, the angle θ from the positive x-axis, and a reference triangle with sides 3, 4 and 5',
      caption:
        'A circle of radius 5 on axes with a tick at every whole number, and the point P(−3, 4) where the terminal side of the angle θ meets it. The reference triangle drops from P to the x-axis, with legs 3 and 4 and hypotenuse 5. Students find all six trig values of θ from the point.',
      settings: { view: 'angle', from: 'point', x: '-3', y: '4', angleLabel: 'text', pointLabel: 'both', triangle: 'outline', ticks: true },
    },
    {
      slug: 'coterminal-angle-405-degrees-with-a-spiral-arrow',
      title: 'Coterminal angle of 405° with a spiral arrow',
      alt: 'An angle of 405° on axes with no circle, its spiral arrow making one full turn and 45° more, with the initial side and terminal side named',
      caption:
        'An angle of 405° in standard position on axes, with a spiral arrow that makes one full counterclockwise turn and then 45° more, ending at the terminal side in quadrant I. The initial side and terminal side are named. Use it to show that 405° is coterminal with 45°.',
      settings: { view: 'angle', theta: '405', circle: false, pointLabel: 'none', sideNames: true },
    },
  ]),
]

/** A generator's examples, in order; the first is its best. */
export const examplesFor = (generator: string) => EXAMPLES.filter((e) => e.generator === generator)

export const findExample = (generator: string, slug: string) => EXAMPLES.find((e) => e.generator === generator && e.slug === slug)

/** Generators with examples. */
export const EXAMPLE_GENERATORS = [...new Set(EXAMPLES.map((e) => e.generator))]

/** The generator's social card image (static/og/<generator>.png), made from its first example. */
export const ogImage = (generator: string) => `/og/${generator}.png`
