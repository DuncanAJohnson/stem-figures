// Every generator's figure, laid out from a page address, pinned as a
// snapshot: any change to what a link draws shows up here. Run
// `npx vitest run -u` after a change that is meant to move the drawing.

import { describe, expect, test } from 'vitest'
import { buildShape } from './3d-shape/layout.js'
import * as shape from './3d-shape/settings.js'
import { readShape } from './3d-shape/solve.js'
import { buildBarGraph } from './bar-graph/layout.js'
import { buildNet } from './net/layout.js'
import * as netSettings from './net/settings.js'
import { readNet } from './net/solve.js'
import * as bar from './bar-graph/settings.js'
import { buildPlot } from './box-plot/boxplot.js'
import * as box from './box-plot/settings.js'
import { buildPlot as buildDotPlot } from './dot-plot/dotplot.js'
import * as dot from './dot-plot/settings.js'
import { buildDouble } from './double-number-line/layout.js'
import * as dnl from './double-number-line/settings.js'
import { buildScatter } from './scatter-plot/scatter.js'
import { buildSegments } from './segment-addition/layout.js'
import * as segment from './segment-addition/settings.js'
import * as scatter from './scatter-plot/settings.js'
import { buildTapes } from './tape-diagram/layout.js'
import * as tape from './tape-diagram/settings.js'
import { buildCumulative } from './cumulative-frequency/layout.js'
import * as cumulative from './cumulative-frequency/settings.js'
import { buildGraph } from './coordinate-grid/graph.js'
import * as grid from './coordinate-grid/settings.js'
import { buildHistogram } from './histogram/layout.js'
import * as histogram from './histogram/settings.js'
import { buildLine } from './number-line/numberline.js'
import * as line from './number-line/settings.js'
import { buildDiagram } from './mapping-diagram/layout.js'
import * as mapping from './mapping-diagram/settings.js'
import { buildTable } from './two-way-table/layout.js'
import * as twoWay from './two-way-table/settings.js'
import { buildUnitCircle } from './unit-circle/layout.js'
import { readAngle } from './unit-circle/read.js'
import * as unitCircle from './unit-circle/settings.js'
import { buildTable as buildValues } from './table-of-values/layout.js'
import * as values from './table-of-values/settings.js'
import { buildPieChart } from './pie-chart/layout.js'
import { buildProtractor } from './protractor/layout.js'
import { answerLine as protractorAnswer, protractorSettings } from './protractor/settings.js'
import * as pie from './pie-chart/settings.js'
import { buildPolar } from './polar-graph/layout.js'
import * as polar from './polar-graph/settings.js'
import { buildQuadrilateral } from '$lib/shapes/quadrilateral/layout.js'
import { readQuadrilateral } from '$lib/shapes/quadrilateral/settings.js'
import { family as kite } from './kite/family.js'
import { drawNetwork } from '$lib/editors/network-diagram/figure.js'
import { EXAMPLES as NETWORKS } from '$lib/editors/network-diagram/network.js'
import { family as parallelogram } from './parallelogram/family.js'
import { family as rectangle } from './rectangle/family.js'
import { buildAngles } from './angles/layout.js'
import * as angles from './angles/settings.js'
import { buildLines, readLines } from './parallel-lines/layout.js'
import * as parallel from './parallel-lines/settings.js'
import { buildPolygon } from './regular-polygon/layout.js'
import * as polygon from './regular-polygon/settings.js'
import { family as trapezoid } from './trapezoid/family.js'
import { buildSimilar } from './similar-figures/layout.js'
import * as similar from './similar-figures/settings.js'
import { buildTriangle } from './triangle/layout.js'
import { buildCenters } from './triangle-centers/layout.js'
import * as centers from './triangle-centers/settings.js'
import * as triangle from './triangle/settings.js'
import { buildPairFigure } from './congruent-triangles/layout.js'
import * as congruent from './congruent-triangles/settings.js'
import { buildStemAndLeaf } from './stem-and-leaf/layout.js'
import * as stem from './stem-and-leaf/settings.js'
import { buildTree } from './tree-diagram/layout.js'
import * as tree from './tree-diagram/settings.js'
import { buildCurve } from './normal-curve/layout.js'
import * as normal from './normal-curve/settings.js'
import { buildCubes } from './unit-cubes/layout.js'
import * as cubes from './unit-cubes/settings.js'
import { buildVenn } from './venn-diagram/layout.js'
import * as venn from './venn-diagram/settings.js'

const eq = (...rows: string[]) => rows.map((r) => `eq=${encodeURIComponent(r)}`).join('&')

const GRID = [
  '',
  'xFrom=-6&xTo=6&yFrom=-6&yTo=6&xEvery=2&yEvery=2',
  `xFrom=-10&xTo=10&yFrom=-10&yTo=10&${eq('y=2x+1', '2x+3y=6|color=red|line=dashed', 'x=4|arrows=none', 'y=-3|arrows=left|line=dotted')}`,
  `xFrom=-5&xTo=5&yFrom=-5&yTo=5&${eq('y=x^2-4|color=blue', 'y=2^x|arrows=right', 'y=sqrt(x)|color=green', 'y=1/x|color=purple')}`,
  `xFrom=-5&xTo=5&yFrom=-5&yTo=5&${eq('(1, 2), (3, 4)', '(-2, -3)|point=cross|color=orange', '(9, 9)')}`,
  `xFrom=0&xTo=2pi&xStep=pi%2F4&yFrom=-2&yTo=2&yStep=1%2F2&${eq('y=sin(x)')}`,
  `xFrom=-6&xTo=6&yFrom=-6&yTo=6&${eq('y>x-2|color=blue|fill=hatch', 'y<=-x+3|color=red|fill=hatch|barrows=both', '-1<x<=1|color=green', 'y>1/x|color=purple')}`,
  // Thickness: thin and thick lines, a thick dashed one with arrows, thick circles at a domain; gridlines light, bold and none.
  `xFrom=-5&xTo=5&yFrom=-5&yTo=5&gridlines=bold&minor=2&${eq('y=x|width=thin', 'y=-x+1|width=thick|color=red|line=dashed', 'y=2, -3<=x<1|width=thick|color=blue', 'y<x-2|width=thick')}`,
  `xFrom=-5&xTo=5&yFrom=-5&yTo=5&gridlines=light&minor=4&${eq('y=x^2-3|width=thick')}`,
  `xFrom=-5&xTo=5&yFrom=-5&yTo=5&gridlines=none&minor=4`,
  `gridlines=dark`,
  'xFrom=0&xTo=1&xStep=1%2F4&yFrom=-1&yTo=1&yStep=0.25',
  'title=Distance%20over%20time&titleMode=text&xTitle=Time%20(hours)&xTitleMode=text&yTitle=Distance%20(km)&yTitleMode=text',
  'titleMode=blank&xTitleMode=blank&yTitleMode=blank&xLabelMode=none&yLabel=distance',
  'xStartCap=circle&xEndCap=line&yStartCap=none&yEndCap=triangle&xEvery=5&yEvery=0',
  'xFrom=-3&xTo=4.5&yFrom=2&yTo=7&yStep=0.5&xEvery=10',
  'xStart=-2&xBlocks=7&yStart=-1&yBlocks=14&yStep=0.5&arrows=0',
  'xFrom=abc&xTo=1&xStep=0&yFrom=5&yTo=1',
  'xFrom=0&xTo=100&xStep=1',
  `${eq('y<2x', 'y=z+1', 'x^2+y^2=4', '0=0', '1=2', 'x^2=4', 'hello')}`,
  `xFrom=-2pi&xTo=2pi&xStep=pi%2F2&yFrom=-3&yTo=3&${eq('y=tan(x)', 'y=2sin(x)|color=red', 'y=sin(x)/x|color=blue')}`,
  `xFrom=0%C2%B0&xTo=360%C2%B0&xStep=90%C2%B0&yFrom=-2&yTo=2&angle=degrees&${eq('y=sin(x)', 'y=cos(2x)|color=blue')}`,
  `xFrom=-2&xTo=8&yFrom=-4&yTo=6&${eq('y=ln(x)', 'y=log_2(x)|color=blue', 'y=e^x|color=red', 'y=|x-3|-2|color=green', 'y=sin')}`,
  `xFrom=-5&xTo=5&yFrom=-5&yTo=5&${eq('y=-x-1, x<0', 'y=x^2, 0≤x≤2|color=blue', 'y=4, x>2|color=red|arrows=right', 'x=-3, -4≤y<-1|color=green', 'y=x, -4≤x≤-2|ends=hidden|line=dashed')}`,
  `xFrom=-6&xTo=6&yFrom=-6&yTo=6&${eq('y=(x^2+1)/(x-1)|asym=shown', 'y=2^x-3|asym=shown|color=blue', 'y=ln(x+4)|asym=shown|color=green', 'y=1/x|color=red')}`,
  'xFrom=0&xTo=4&yFrom=0&yTo=3&minor=5',
  'minor=10',
  `xFrom=-5&xTo=5&yFrom=-5&yTo=5&labelSize=large&titleMode=text&title=Big&${eq('A(1, 2)')}`,
  'labelSize=small',
  'labelSize=huge',
  'xFrom=-2&xTo=2&yFrom=-2&yTo=2&minor=4',
  'minor=3',
  `xFrom=-5&xTo=5&yFrom=-5&yTo=5&${eq("A(1, 2), B'(-3, 4), (0, -1)", 'P(1/2, -2)|names=coords|color=blue')}`,
  `xFrom=0&xTo=2pi&xStep=pi%2F2&yFrom=-2&yTo=2&${eq('Q(pi/2, 1)|names=coords')}`,
  `xFrom=-5&xTo=5&yFrom=-5&yTo=5&${eq('y=(2x+1)/(3x^2-1)', 'y=(x^2-1)/(x-1)|color=blue', 'y=x^(1/3)|color=green', 'y=1/(x+3)^2|color=red')}`,
]

const LINE = [
  '',
  'from=-5&to=5&eq=-2%20%3C%20x%20%3C%3D%203',
  `${eq('x<-1 or x>=3', 'x!=2', 'x=4', 'all real numbers', 'no solution')}`,
  `from=0&to=2pi&step=pi%2F4&${eq('pi/2<x<=3pi/2')}`,
  `from=0&to=2&step=1%2F4&every=2&${eq('x>3/4')}`,
  `from=-3&to=3&points=cross&${eq('-1, 2.5', '0', '1/3')}`,
  `${eq('3', '-1, 2.5, pi/2')}`,
  'every=5&from=-20&to=20',
  'every=0',
  'from=x&to=-20&step=-1',
  'from=0&to=1000&step=1',
  `${eq('x<20', 'y>2 and x<3', '(1, 2)', 'x<y', 'x+')}`,
  'inequality=x%3E%3D2',
  `${eq('x<2|color=red', 'x>=2|color=blue', 'x>6|color=red', '-5, 0|color=green|point=cross')}`,
  `from=0&to=1&step=1%2F10&${eq('a_n=1/n|last=6')}`,
  `from=0&to=10&${eq('u_n=2n+1|first=0|last=8|color=purple|values=hidden')}`,
  `from=-3&to=3&${eq('A(-2.5), 1, C(1.25)', 'P(0.5)|point=cross|labels=coords|color=red', '-1.5|values=hidden')}`,
  `${eq('a_n=a_{n-1}+3', 'a_n=2k', '1/n|first=4|last=2')}`,
  'points=cross&eq=3&eq=x%3C1',
  `from=0&to=10&${eq('1/3, 1/2, 2/3, Q_1(4.5)')}`,
  `labelSize=large&from=0&to=2&step=1%2F4&${eq('x>3/4')}`,
]

const TRIANGLE = [
  '',
  'A=60&B=60&C=60&AB=5&ALabel=measure&BLabel=measure&CLabel=measure&ABTicks=1&BCTicks=1&CATicks=1',
  'AB=3&BC=4&CA=5&unit=cm&round=2',
  'A=30&BC=4&CA=6&other=1',
  'A=30&BC=4&CA=6',
  'A=110&AB=7&CA=5&hB=1&hBLabel=measure&hBFoot=D&hC=1&hCStyle=dotted',
  'A=40&B=70&C=&AB=&BCLabel=text&BCText=2y%2B1&hA=1&hAStyle=solid&hALabel=text&hAText=h',
  'nameA=P&nameB=Q&nameC=R&base=BC&flip=1&rotate=45&AArcs=2&BArcs=3&square=0',
  'moved=AB%3A4%2C-6%3BvC%3A0%2C3&rotate=-90',
  'AB=3sqrt(2)&BC=5%2F2&CA=3&ABLabel=measure&BCLabel=measure&round=0',
  'A=100&B=100',
  'labelSize=large',
  'labelSize=small&hB=1&hBLabel=measure&hBFoot=D',
  'AB=1&BC=1&CA=5',
  'A=abc',
  'A=20',
]

const CONGRUENT = [
  '',
  'copyFlip=0&copyTurn=180&S12Label1=text&S12Text1=2x%2B4&S12Label2=text&S12Text2=3x-1&S31Label1=measure&A1Label2=measure&note=1',
  'layout=shared&a1=&s12=5&s23=6&s31=9&shortcut=SSS&copyFlip=0&free=1',
  'layout=vertical&a1=&s12=&a3=55&s23=5&s31=6&copyFlip=0&free=1&A3Label1=measure',
  'layout=parallel&a1=30&a2=100&s12=6&s31=&shortcut=ASA&S12Arrows=1&copyFlip=0&rotate=20',
  'layout=parallelogram&a1=65&s12=8&s31=5&S12Arrows=1&S31Arrows=2&copyFlip=0&free=1&S23Label1=text&S23Text1=d',
  'layout=overlap&a1=40&s12=9&s31=5&copyFlip=0&free=1&PLabel1=measure&PLabel2=measure&unit=cm',
  'layout=right&a1=&a3=90&s12=10&s31=6&shortcut=HL&copyFlip=0&copyTurn=90&name4=P&name5=Q&name6=R',
  'shortcut=custom&S23Marks=3&A2Marks=2&A3Marks=1&marks=0&labelSize=large&flip=1',
  'a1=50&a2=60&a3=70&s12=&s31=&S12Label1=measure',
  'layout=overlap&s12=4',
  'a1=abc',
]

const CENTERS = [
  '',
  'spokes=1&circle=1&cALabel=text&cAText=4x-8&cBLabel=text&cBText=3x%2B2&ABaLabel=measure',
  'A=25&B=30&reach=center&circle=1&circumName=O&pointAB=',
  'A=&B=90&AB=6&BC=8&circle=1&reach=center',
  'center=incenter&circle=1&spokes=1&oABLabel=text&oABText=5x-1&cALabel=measure&unit=cm',
  'center=incenter&reach=center&marks=0&flip=1&rotate=30',
  'center=centroid&cALabel=text&cAText=3x%2B8&oBCLabel=text&oBCText=x%2B6&labelSize=large',
  'center=orthocenter&A=30&B=35&hALabel=measure',
  'center=orthocenter&A=&B=90&AB=3&BC=4',
  'center=midsegment&mABLabel=text&mABText=x%2B6&ABLabel=text&ABText=3x-2',
  'center=midsegment&midsegment=all&base=BC&moved=mAB%3A4%2C-6%3Bo%3A0%2C3',
  'A=60&B=60&C=60&AB=',
]

const QUADRILATERALS = {
  rectangle: [
    '',
    'unit=cm&BCLabel=measure&dAC=1&dACLabel=measure',
    'kind=square&ABTicks=1&BCTicks=1&CDTicks=1&DATicks=1',
    'kind=square&AB=x',
    'ABTicks=1&CDTicks=1&labelSize=large&moved=AB%3A4%2C-6%3BvC%3A0%2C3',
  ],
  parallelogram: [
    '',
    'AArcs=1&CArcs=1&hD=1&hDFoot=E',
    'kind=rhombus&dAC=1&dBD=1&cross=E&ABTicks=1&BCTicks=1&CDTicks=1&DATicks=1',
    'nameA=P&nameB=Q&nameC=R&nameD=S&unit=cm&ALabel=measure&BLabel=text&BText=2x%2B1&hD=1&hDLabel=measure&base=CD&flip=1&rotate=20',
  ],
  trapezoid: [
    '',
    'kind=trapezoid',
    'kind=trapezoid&AB=4&CD=9&h=3&A=30&hD=1&hC=1&hDLabel=text&hDText=h&hDFoot=E&hCFoot=F',
    'kind=trapezoid&ALabel=measure&ABArrows=2&CDArrows=2&dAC=1&dBD=1&cross=E&hDFoot=F',
    'kind=isosceles-trapezoid&DATicks=1&BCTicks=1&AArcs=1&BArcs=1&round=2',
    'base=BC&flip=1&rotate=45&hC=1&hCStyle=dotted',
    'ABTicks=1&ABArrows=2&CDTicks=1&labelSize=large',
    'kind=trapezoid&AB=7&CD=7',
  ],
  kite: [
    '',
    'dAC=1&dBD=1&cross=E&BLabel=measure',
    'base=AB&square=0&dAC=1&dBD=1',
    'DA=2',
  ],
}

const POLYGON = [
  '',
  'n=3&sideLabel=measure&angleLabel=measure&angleArcs=1&sideTicks=1',
  'n=4&apothem=0&radii=1&centerName=O',
  'n=5&radius=1&radiusLabel=text&radiusText=r&apothemLabel=measure&centerName=O&letters=1',
  'n=8&sizeBy=apothem&size=6&radius=1&radiusLabel=measure&apothemLabel=measure&sideLabel=measure&unit=cm',
  'n=12&sizeBy=radius&size=4sqrt(2)&dot=0&apothem=0&sideTicks=2&rotate=15',
  'n=20&letters=1&labelSize=large&moved=apothem%3A4%2C-6',
  'size=x',
]

const lines = (...rows: [string, string][]) => new URLSearchParams(rows).toString()

const PARALLEL = [
  '',
  lines(['t', 't1|name=t|angle=90|pos=0']),
  lines(['a', 'p1+~t1+|label=measure'], ['a', 'p1-~t1+|label=text|text=3x+5|mark=2'], ['a', 'p2+~t1+|label=text|text=x|shade=1']),
  lines(['p', 'p1|name=m'], ['t', 't1|name=n|angle=12|pos=0'], ['t', 't2|name=t|angle=65|pos=1'], ['a', 'p1+~t2+|label=measure']),
  lines(['p', 'p1|name=m|arrows=2'], ['p', 'p2|name=n|arrows=2'], ['p', 'p3|name=o|arrows=2'], ['t', 't1|name=t|angle=70|pos=0'], ['t', 't2|name=s|angle=110|pos=2']),
  lines(['t', 't1|name=t|angle=60|pos=0'], ['t', 't2|name=s|angle=120|pos=0'], ['pt', 'p1.t1.t2|name=A'], ['pt', 'p2.t1|name=B'], ['pt', 'p2.t2|name=C']),
  lines(['turn', '30'], ['labelSize', 'large'], ['p', 'p1|name=m|startCap=none|endCap=none'], ['p', 'p2|name=n|style=dashed|endCap=line'], ['t', 't1|name=t|angle=65|pos=0|startCap=circle'], ['pt', 'p1:start|name=A'], ['pt', 'p1:end|name=B']),
  lines(['t', 't1|name=t|angle=5|pos=0']),
]

const ANGLES = [
  '',
  lines(['r', 'r1|dir=0|twoSided=1'], ['r', 'r2|dir=90'], ['r', 'r3|dir=32'], ['r', 'r4|dir=148'], ['a', 'r1+~r3+|label=text|text=y°'], ['a', 'r3+~r2+|label=measure'], ['a', 'r2+~r4+|label=text|text=x°'], ['a', 'r4+~r1-|mark=1'], ['pt', 'v|name=G']),
  lines(['r', 'r1|dir=0|twoSided=1'], ['r', 'r2|dir=90'], ['a', 'r1+~r2+|label=measure|mark=right'], ['a', 'r2+~r1-|label=text|text=x°|mark=right']),
  lines(['r', 'r1|dir=0|twoSided=1'], ['r', 'r2|dir=50|twoSided=1'], ['a', 'r1+~r2+|label=text|text=2x+10|mark=2'], ['a', 'r1-~r2-|label=measure|mark=2'], ['a', 'r2+~r1-|shade=1']),
  lines(['r', 'r1|dir=0|endCap=circle'], ['r', 'r2|dir=45|endCap=circle'], ['a', 'r2+~r1+|label=measure|shade=4'], ['pt', 'v|name=G'], ['pt', 'r1:end|name=F'], ['pt', 'r2:end|name=H']),
  lines(['turn', '30'], ['labelSize', 'large'], ['r', 'r1|dir=0'], ['r', 'r2|dir=40'], ['r', 'r3|dir=80|style=dashed'], ['a', 'r1+~r2+|mark=1'], ['a', 'r2+~r3+|mark=1']),
  lines(['r', 'r1|dir=0'], ['r', 'r2|dir=180'], ['a', 'r1+~r2+|label=measure']),
  lines(['r', 'r1|dir=0|twoSided=1'], ['r', 'r2|dir=180']),
]

const UNIT_CIRCLE = [
  '',
  'family=fifteen&tan=show&labelSize=large',
  'family=fourths&quadrant=2&radians=hide&spokes=0&triangles=1',
  'degrees=blank&radians=blank&coords=blank&switch=d0|r0|c0|d90',
  'quadrant=4&family=sixths&coords=hide&axisLabels=0',
  'view=angle&refLabel=measure&triangle=shaded&otherAngle=1',
  'view=angle&from=point&angleLabel=text&pointLabel=both&triangle=outline&ticks=1&sides=letters',
  'view=angle&theta=13pi%2F6&circle=0&sideNames=1&pointLabel=none',
  'view=angle&theta=-120&quadrantNames=1&refLabel=text&pointLabel=blank&radius=2',
  'view=angle&theta=90&refLabel=measure&triangle=shaded',
  'view=angle&theta=abc',
]

/** A unit circle drawing with numbers to a tenth and each label as its text, so its snapshot stays readable. */
function briefCircle(q: string) {
  const s = unitCircle.settingsFromParams(params(q))
  const d = buildUnitCircle(s)
  const round = (v: unknown): unknown => (typeof v === 'number' ? Math.round(v * 10) / 10 : Array.isArray(v) ? v.map(round) : v)
  const text = (items: { kind: string; text?: string }[]) => items.map((i) => (i.kind === 'text' ? i.text : i.kind === 'line' ? '_' : '√')).join('')
  return {
    query: unitCircle.settingsToQuery(s),
    problems: s.view === 'angle' ? readAngle(s).problems : {},
    frame: d.frame,
    circle: d.circle,
    lines: { axes: round(d.axes), spokes: round(d.spokes), strong: round(d.strong), dashed: round(d.dashed), ticks: d.ticks.length },
    marks: { arcs: d.arcs, squares: round(d.squares), shades: d.shades, turn: d.turn && round(d.turn.points.at(-1)) },
    dots: round(d.dots),
    labels: d.labels.map((l) => [l.part, text(l.box.items), round(l.cx), round(l.cy)]),
    picks: d.picks.map((p) => p.key),
    alt: d.alt,
  }
}

const data = (...rows: string[]) => rows.map((r) => `data=${encodeURIComponent(r)}`).join('&')

const BOX = [
  '',
  data('11, 14, 15, 18, 20, 21, 24, 27, 30, 35, 42'),
  data('4, 7, 9, 12, 20'),
  data('55, 60, 62, 70, 71, 75, 80|name=Period 1', '40, 58, 66, 69, 72, 90, 95|name=Period 2'),
  `outliers=1&${data('1, 10, 11, 12, 13, 14, 15, 40')}`,
  `minLabel=measure&q1Label=measure&medianLabel=measure&q3Label=text&q3Text=x&maxLabel=measure&${data('10, 11, 12, 13, 30')}`,
  `title=Test%20scores&titleMode=text&axisTitle=Score&axisTitleMode=text&startCap=none&endCap=circle&${data('70, 75, 80, 85, 90')}`,
  'titleMode=blank&axisTitleMode=blank',
  `from=0&to=1&step=1%2F4&${data('0.1, 0.3, 0.5, 0.6, 0.9')}`,
  `from=0&to=100&step=1&every=10&${data('12, 40, 55, 90')}`,
  `from=abc&step=-1&${data('1, 2, x', '3, 400')}`,
]

const arrows = (...pairs: [string, string][]) => pairs.map(([a, b]) => `arrow=${encodeURIComponent(`${a}→${b}`)}`).join('&')

const MAPPING = [
  '',
  `inputs=-2%2C+-1%2C+0%2C+1%2C+2&outputs=0%2C+1%2C+4&${arrows(['-2', '4'], ['-1', '1'], ['0', '0'], ['1', '1'], ['2', '4'])}`,
  `inputs=4%2C+9&outputs=-3%2C+-2%2C+2%2C+3&${arrows(['4', '-2'], ['4', '2'], ['9', '-3'], ['9', '3'])}`,
  'inputs=1%2C+2%2C+3&outputs=a%2C+b',
  `inputs=Ana%0ABo%0ACy&outputs=red%0Ablue&inputTitle=Student&outputTitle=Favorite+color&${arrows(['Ana', 'red'], ['Bo', 'blue'], ['Cy', 'red'])}`,
  `inputs=x%2C+2x%2C+1%2F2&outputs=sqrt(2)%2C+x%5E2&shape=box&title=Relation+R&titleMode=text&${arrows(['x', 'x^2'], ['1/2', 'sqrt(2)'])}`,
  'inputs=1%2C+2&outputs=3&shape=none&inputTitleMode=blank&outputTitleMode=none&titleMode=blank&labelSize=large',
  `inputs=1&outputs=2&${arrows(['1', '2'], ['5', '2'])}`,
]

const NET = [
  '',
  'shape=cube&faceText=names',
  'shape=cube&cubeNet=7&tabs=1&sideLabel=none',
  'shape=cube&cubeNet=11&fold=solid&unit=in&side=2',
  'base=right&triBase=6&triHeight=8&height=12',
  'base=isosceles&triHeight=4&height=10&triHeightLabel=measure&tabs=1',
  'base=regular&sides=6&side=4&height=9&apothemLabel=measure&showShape=1&shade=1',
  'shape=pyramid&length=6&width=6',
  'shape=pyramid&length=10&width=6&faceText=both&shade=1',
  'shape=pyramid&base=regular&sides=3&side=6&height=4&tabs=1&labelSize=large',
  'shape=cylinder&height=10&circLabel=measure&tabs=1',
  'shape=cylinder&diameter=1&radius=8&heightLabel=text&heightText=h',
  'shape=cone&angleLabel=measure&showShape=1',
  'shape=cone&radius=2&height=&slant=9&tabs=1&faceText=areas',
  'length=8&height=5&lengthLabel=text&lengthText=x&moved=length%3A10%2C4',
  'shape=pyramid&length=6&width=6&height=&slant=2',
]

const SHAPE = [
  '',
  'depth=left&names=1',
  'hidden=0&unit=in&labelSize=large',
  'oblique=1&height=4&lean=3&edgeLabel=measure',
  'oblique=1&leanTo=left&height=&lean=3&edge=5',
  'base=right',
  'base=right&pose=stand&oblique=1',
  'base=isosceles&triHeightLabel=text&triHeightText=h&hypLabel=measure&names=1',
  'base=regular&sides=6&side=3&height=6&apothemLabel=measure',
  'base=regular&sides=5&pose=lie&names=1&depth=left&nameList=P+Q',
  'shape=pyramid&slantLabel=measure&names=1',
  'shape=pyramid&base=regular&sides=3&side=4&height=&slant=5&apothemLabel=measure',
  'shape=pyramid&oblique=1&lean=3&square=0',
  'shape=cylinder',
  'shape=cylinder&oblique=1&leanTo=left&edgeLabel=measure',
  'shape=cylinder&diameter=1&radius=6&radiusLabel=text&radiusText=d',
  'shape=cone&slantLabel=measure&showHeight=0',
  'shape=cone&oblique=1&lean=4',
  'shape=cone&radius=10&height=1',
  'shape=sphere',
  'shape=hemisphere&diameter=1&radius=8',
  'shape=hemisphere&bowl=1&hidden=0',
  'length=1&width=1&height=100',
  'moved=length%3A4%2C-6%3BvC%3A0%2C3&names=1',
  'length=abc',
  'oblique=1&height=4&lean=3&edge=9',
]

const params = (q: string) => new URLSearchParams(q)

const rows = (...r: string[]) => r.map((x) => `row=${encodeURIComponent(x)}`).join('&')
const BAR = [
  '',
  rows('Soccer|8', 'Basketball|6', 'Swimming|5', 'Tennis|3', 'Running|4'),
  `cols=Boys%7CGirls&${rows('Dog|9|7', 'Cat|5|8', 'Fish|3|2')}`,
  `cols=Boys%7CGirls&stacking=stacked&values=inside&look=bw&keyAt=below&${rows('Dog|9|7', 'Cat|5|8')}`,
  `direction=bars&values=end&${rows('Strawberry milkshake|12', 'Hot chocolate|7', 'Water|-3')}`,
  `errorBars=1&crossbars=wide&errorNote=Error%20bars%20show%20%C2%B11%20SEM&${rows('None|12.4±1.1', 'A|18.9±1.6', 'B|', '|15.2±2.3')}`,
  `gridlines=bold&minor=2&to=20&step=2&every=2&labelSize=large&${rows('Strawberry milkshake|3', 'Hot chocolate|5', 'Sparkling water|9')}`,
  'titleMode=text&title=Votes&valueTitleMode=blank&categoryTitleMode=text&categoryTitle=Color&from=abc&step=0',
]
const CUMULATIVE = [
  '',
  rows('10|4', '20|10', '30|18', '40|12', '50|6'),
  `median=value&lower=blank&upper=lines&lowest=140&${rows('150|4', '160|12', '170|26', '180|24', '190|10')}`,
  // A worksheet's bins pasted whole are read as their upper ends.
  `${rows('140 < h ≤ 150|4', '150 < h ≤ 160|12', '160 < h ≤ 170|26')}`,
  `join=straight&mark=dot&scale=percent&yTitle=Cumulative%20percent&read=percentile%7C90%7Cvalue&read=up%7C35%7Cblank&${rows('0–10|4', '10–20|10', '20–30|18')}`,
  'mode=cumulative&lowest=0&cum=2%7C8&cum=4%7C30&cum=6%7C64&look=bw&median=blank',
  'mode=data&data=12%2C18%2C23%2C25%2C31%2C33%2C41%2C47&binStart=10&binWidth=10&edges=right&join=none&gridlines=bold&minor=2',
  `xFrom=0&xTo=60&xStep=5&yTo=80&yStep=10&titleMode=text&title=Times&xTitleMode=blank&labelSize=large&start=0&${rows('0–10|x', '10–5|3')}`,
]

const TRAVEL = `cols=Walk%7CBus%7CCar&${rows('Year 7|12|10|8|30', 'Year 8|15|8|6|29', 'Year 9|9|14|5|28')}&tot=36%7C32%7C19%7C87`
const VALUES = [
  '',
  'rule=y%3D2x%2B1&to=3&blank=y3%2Cy5&showRule=text',
  'rule=y%3Dx%2F4&from=0&to=2&step=1%2F2&direction=down&xHeading=Input&yHeading=Output&title=Halves&titleMode=text&showRule=blank',
  'rule=y%3D1%2Fx&from=-2&to=2&form=decimal&places=1',
  'rule=y%3Dsin(x)&from=0&to=180%C2%B0&step=30%C2%B0&labelSize=large&headers=plain',
  'rule=y%3D2x&from=0&to=pi&step=pi%2F2',
  'rule=y%3D3x&xFrom=list&list=-2%2C+1%2F2%2C+a',
  'source=typed&row=Figure+1%7C4&row=Figure+2%7C7&row=Figure+3%7C&xHeading=Figure&yHeading=&blank=x0',
  'rule=x%3D4',
  'from=0&to=100',
]

const TWO_WAY = [
  '',
  TRAVEL,
  `cols=Walk%7CBus%7CCar&${rows('Year 7||10|8|30', 'Year 8|15|x|6|', 'Year 9|9|14|5|28')}&tot=36%7C%7C19%7C`,
  `${TRAVEL}&show=relative&relativeTo=row&form=fraction&totalsBold=1`,
  `${TRAVEL}&show=relative&relativeTo=column&form=percent&places=1&rules=some&headers=plain`,
  `${TRAVEL}&columnTitle=Transport&rowTitle=Year&titleMode=text&title=Travel%20to%20school`,
  `${TRAVEL}&columnTitle=Transport&rowTitle=Year%20group&corner=diagonal&labelSize=large`,
  `totalColumn=0&cols=Strawberry%20milkshake%7CHot%20chocolate&${rows('A very long row category|3|4', 'B|5|6')}&tot=8%7C10&titleMode=blank`,
]

const HISTOGRAM = [
  '',
  'data=42%2C48%2C51%2C55%2C58%2C59%2C61%2C63%2C64%2C66%2C70%2C71%2C72%2C81%2C93&binStart=40&binWidth=10&values=1',
  'data=10%2C12%2C19%2C20%2C25%2C30&edges=right&polygon=over',
  `source=table&lowest=150&${rows('155|2', '160|5', '165|9', '170|7')}`,
  `source=table&fill=gray&minor=5&gridlines=standard&${rows('0 < t ≤ 10|8', '10 < t ≤ 15|12', '15 < t ≤ 20|15', '20 < t ≤ 30|10', '30 < t ≤ 50|6')}`,
  `source=table&${rows('10|8', '15|12', '20|15', '30|10', '50|6')}`,
  `source=table&measure=frequency&polygon=alone&closePolygon=0&lowest=0&${rows('10|3', '15|4', '30|2')}`,
  `source=table&measure=percent&xNumbers=steps&xFrom=150&xStep=5&lowest=152.5&${rows('157.5|3', '162.5|6', '167.5|')}`,
  `source=table&every=0&labelSize=large&titleMode=text&title=Masses&xTitleMode=blank&yTitleMode=none&${rows('10–19|3', '20–29|5')}`,
  'source=table&yTo=abc&yStep=0&xNumbers=steps&xFrom=x',
]

const VENN = [
  '',
  'nameA=Football&nameB=Tennis&r_a=12&r_ab=5&r_b=8&r_out=15&shaded=ab',
  'sets=3&r_a=9&r_b=7&r_ab=4&r_c=3&r_ac=2&r_bc=1&r_abc=2&r_out=5&shade=hatch&shaded=abc%7Cout',
  'arrangement=separate&universe=U&r_a=6&r_b=4&empty=line',
  'arrangement=subset&nameA=Mammals&nameB=Dogs&mode=text&r_a=x&r_ab=2x%2B1&universe=word&universeWord=Animals',
  'sets=1&labelSize=large&r_a=0.3&r_out=0.7&shade=gray&shaded=a',
  'mode=elements&universeList=1-20&listA=2%2C4%2C6%2C8%2C10%2C12%2C14%2C16%2C18%2C20&listB=3%2C6%2C9%2C12%2C15%2C18',
  'mode=elements&universe=none&nameA=36&nameB=60&listA=2%2C2%2C3%2C3&listB=2%2C2%2C3%2C5',
  'mode=elements&sets=3&universeList=1-30&listA=1-15&listB=10-25&listC=5-12%2C20-26',
]

describe('coordinate grid', () => {
  test.each(GRID)('%s', (q) => {
    const s = grid.settingsFromParams(params(q))
    expect({ query: grid.settingsToQuery(s), problems: grid.readAxes(s).problems, graph: buildGraph(s) }).toMatchSnapshot()
  })
})

const POLAR = [
  '',
  'unit=both&rings=6&ringStep=0.5',
  'unit=degrees&spokes=36&angleLabels=third&sector=quarter&ringSide=up&gridlines=bold',
  `rings=3&rGraph=beside&${eq('r=1+2cos(theta)|color=blue|dir=end')}`,
  `rings=4&angleLabels=axes&sector=half&${eq('r=4cos(3theta)|color=red|dir=along', 'theta=pi/3|line=dashed')}`,
  `rings=3&ringSide=up&rGraph=beside&${eq('r^2=9cos(2theta)')}`,
  `unit=degrees&rings=4&${eq('A(3,60),C(4,225)|point=cross|names=coords', 'B(-2,30)|color=blue|guide=polar', 'D(9,10)')}`,
  `title=Converting&titleMode=text&labelSize=large&${eq('P(4,pi/6)|names=coords|guide=triangle', 'Q(-3,3pi/4)|guide=triangle')}`,
  `ringStep=2&ringEvery=2&spokes=8&angleLabels=all&gridlines=none&${eq('r=theta,0<=theta<=4pi|dir=end', 'r=sec(theta)', 'y=2x')}`,
]

const DOT = [
  '',
  'data=3%2C4%2C4%2C5%2C5%2C5%2C7',
  'data=3%2C4%2C4%2C5&mark=x&title=Pets&titleMode=text&axisTitleMode=blank',
  'input=table&row=0%7C4&row=1%7C6&row=2%7C5&row=3%7C2&row=4%7C0&row=5%7C1&mark=x',
  'data=1%2F8%2C1%2F4%2C1%2F4%2C3%2F8%2C1%2F2%2C1+1%2F4&from=0',
  'data=2.5%2C3%2C7.25&from=0&to=10&step=1&every=2&startCap=none&endCap=circle',
  'data=1%2C2%2C12&from=0&to=10',
  `data=${'4%2C'.repeat(60)}5&labelSize=large`,
  'data=1%2Cx',
  'input=table&row=1%7C2.5&row=%7C3',
]

describe('number line', () => {
  test.each(LINE)('%s', (q) => {
    const s = line.settingsFromParams(params(q))
    const { rows } = line.readLine(s)
    expect({ query: line.settingsToQuery(s), rows, line: buildLine(s) }).toMatchSnapshot()
  })
})

describe('box plot', () => {
  test.each(BOX)('%s', (q) => {
    const s = box.settingsFromParams(params(q))
    const { rows, problems } = box.readPlot(s)
    expect({ query: box.settingsToQuery(s), rows, problems, plot: buildPlot(s) }).toMatchSnapshot()
  })
})

describe('polar graph', () => {
  test.each(POLAR)('%s', (q) => {
    const s = polar.settingsFromParams(params(q))
    expect({ query: polar.settingsToQuery(s), graph: buildPolar(s) }).toMatchSnapshot()
  })
})

describe('double number line', () => {
  test.each(DOUBLE)('%s', (q) => {
    const s = dnl.settingsFromParams(params(q))
    expect({ query: dnl.settingsToQuery(s), read: dnl.readLines(s), figure: buildDouble(s) }).toMatchSnapshot()
  })
})

describe('dot plot', () => {
  test.each(DOT)('%s', (q) => {
    const s = dot.settingsFromParams(params(q))
    const { stacks, problems } = dot.readPlot(s)
    expect({ query: dot.settingsToQuery(s), stacks, problems, plot: buildDotPlot(s) }).toMatchSnapshot()
  })
})

const DOUBLE = [
  '',
  'mark=4',
  'label1=blue+paint+%28cups%29&step1=3&show1=nnnbxb&label2=yellow+paint+%28cups%29&step2=5&show2=nnbnbx&intervals=5',
  'label1=cost+%28%24%29&step1=7&format1=money&show1=nbxxnx&label2=tickets&step2=1&intervals=5&markStyle=ring&mark=1',
  'label1=percent&step1=10&format1=percent&show1=nxxxxxxxxxnxxxn&label2=cost+%28%24%29&step2=2&format2=money&show2=nxxxxxxxxxqxxxn&intervals=14&answers=true&markStyle=ring&mark=10',
  'lines=3&label1=fraction&step1=1%2F4&show1=nnbnn&label2=decimal&step2=0.25&show2=nbnbn&label3=percent&step3=25&format3=percent&show3=nnnbn&markStyle=ring&mark=3',
  'lines=3&step1=1%2F3&show1=bbbb&answers=true&mark=0,2&startCap=triangle&endCap=circle&labelSize=large',
  'label1=&label2=&start1=x&step2=-1&intervals=20&show2=qqqq',
  'label1=cost+%28%24%29&step1=1250&format1=money&label2=hours&step2=0.25&intervals=20&show1=nbnq&answers=true&mark=3',
]

const SCATTER = [
  '',
  'row=1%7C52&row=2%7C60&row=3%7C65&row=4%7C71&row=5%7C70&fit=best&r=r&titleMode=text&title=Study&xTitleMode=text&xTitle=Hours',
  'input=list&data=-5%2C12%0A-3%2C9%0A0%2C5%0A4%2C-1%0A6%2C-4&fit=best&r=r2&labelSize=large',
  'input=list&data=61%2C215%0A80%2C445%0A94%2C650&mark=cross&gridlines=light&minor=2',
  'input=list&data=2%2C20%0A5%2C31%0A8%2C45&fit=own&line=y%3D5x%2B10&equation=blank&r=blank',
  'input=list&data=(1%2C2)%2C(3%2C4)&xFrom=0&xTo=10&xStep=1&yFrom=0&yTo=30&yStep=5&xEvery=2&yEvery=0',
  'input=list&data=1%2C2%0A12%2C4&xFrom=0&xTo=10',
  'input=list&data=1%2C2%0A3%2Cx&fit=own&line=y%3Dx%5E2',
  'row=3%7C1&row=3%7C5&fit=best',
]

describe('scatter plot', () => {
  test.each(SCATTER)('%s', (q) => {
    const s = scatter.settingsFromParams(params(q))
    const { points, problems, line, r } = scatter.readScatter(s)
    expect({ query: scatter.settingsToQuery(s), points, problems, line, r, plot: buildScatter(s) }).toMatchSnapshot()
  })
})

const TAPE = [
  '',
  'tape=Ava&part=75&tape=Ben&part=45%7Ctape%3D1&part=%253F%7Ctape%3D1%7Cdashed%3D1&brace=&size=%253F%7C30',
  'scale=equal&tape=Boys&part=&part=&tape=Girls&part=%7Ctape%3D1&part=%7Ctape%3D1&part=%7Ctape%3D1&brace=0-1%7Cside%3Dright%7Clabel%3D40&size=',
  'tape=%7Cgroup%3D4&part=%7Cshade%3Dgray&part=%7Cshade%3Dgray&part=%7Cshade%3Dgray&part=%7Cshade%3Dgray&part=%7Cshade%3Dgray&part=%7Cshade%3Dgray&part=&part=&brace=0-5%7Clabel%3D1%25201%252F2&brace=0-2%7Cside%3Dbelow%7Clabel%3D1&brace=3-5%7Cside%3Dbelow%7Clabel%3D2&size=',
  'caption=3x%2B4%3Dx%2B12&tape=&part=x&part=x&part=x&part=4&tape=&part=x%7Ctape%3D1&part=12%7Ctape%3D1&brace=&size=x%7C4',
  'scale=equal&align=width&captionMode=blank&labelSize=large&tape=Before&part=&part=&part=&tape=&part=3%25201%252F2%7Ctape%3D1%7Cmode%3Dblank%7Cshade%3Ddots&part=x%7Ctape%3D1%7Cshade%3Dcross%7Cdashed%3D1&brace=0-1%7Cside%3Dbelow%7Ctape%3D1&brace=0-1%7Cside%3Dright%7Clabel%3Da%7Cmode%3Dblank&size=',
  'tape=A&part=x%7Ctape%3D7&brace=5-9&scale=wide&size=x%7Cbig',
  'tape=&part=1%25201%252F2%7Cshade%3Dblue&part=%253F&brace=0-1%7Clabel%3D3%25203%252F4%7Cstyle%3Dbox%7Cshade%3Dblue&brace=0-1%7Cside%3Dbelow%7Clabel%3Dtotal&brace=0-0%7Cside%3Dright%7Clabel%3Dall%7Cstyle%3Dbox&size=',
]

describe('tape diagram', () => {
  test.each(TAPE)('%s', (q) => {
    const s = tape.settingsFromParams(params(q))
    expect({ query: tape.settingsToQuery(s), figure: buildTapes(s) }).toMatchSnapshot()
  })
})

const SEGMENT = [
  '',
  'pt=A&pt=M&pt=B&part=4x-3%7Cticks%3D1&part=2x%252B9%7Cticks%3D1&span=0-2%7Cmode%3Dblank&cross=1&crossName=%E2%84%93&turn=20',
  'pt=P&pt=Q&pt=R&pt=S&part=5&part=x%7Cmode%3Dblank&part=9&span=0-2%7Clabel%3D12&span=1-3%7Clabel%3D16&span=0-3&end=triangle&cross=2&crossAngle=60&crossName=m',
  'pt=A&pt=B%7Cdot%3D0&part=%7Csize%3D2&span=&start=line&end=triangle&labelSize=large',
]

describe('segment addition', () => {
  test.each(SEGMENT)('%s', (q) => {
    const s = segment.settingsFromParams(params(q))
    expect({ query: segment.settingsToQuery(s), figure: buildSegments(s) }).toMatchSnapshot()
  })
})

describe('bar graph', () => {
  test.each(BAR)('%s', (q) => {
    const s = bar.settingsFromParams(params(q))
    const { layout, ...figure } = buildBarGraph(s)
    expect({ query: bar.settingsToQuery(s), figure, layout: { ...layout, px: undefined } }).toMatchSnapshot()
  })
})

describe('cumulative frequency', () => {
  test.each(CUMULATIVE)('%s', (q) => {
    const s = cumulative.settingsFromParams(params(q))
    // The join's points are in its drawn paths already.
    const { layout, join: _, ...figure } = buildCumulative(s)
    expect({ query: cumulative.settingsToQuery(s), figure, layout: { ...layout, px: undefined } }).toMatchSnapshot()
  })
})

const STEM = [
  '',
  'data=58%2C62%2C65%2C67%2C71%2C72%2C74%2C74%2C78%2C79%2C81%2C83%2C85%2C86%2C88%2C90%2C92%2C97&titleMode=text&title=Test%20scores',
  'layout=back&data=24%2C27%2C31%2C33%2C45&name=Class%20A&data2=21%2C30%2C34%2C41%2C49&name2=Class%20B&keyWords=means',
  'data=1.4%2C2.6%2C2.65%2C3.7&unit=0.1&keyUnit=cm&headings=0&order=typed',
  'data=31%2C33%2C36%2C38%2C41%2C47%2C52&split=2&boxes=1&boxCount=5',
  'data=-12%2C-8%2C-1%2C0%2C4%2C15&split=5&keyMode=blank&labelSize=large',
  'from=1&to=5&boxes=1&boxCount=8&keyValue=23&keyWords=means&keyUnit=minutes&titleMode=blank',
  'data=12%2Cx&from=abc&unit=1&keyValue=1%2C99&layout=back',
]

describe('stem-and-leaf plot', () => {
  test.each(STEM)('%s', (q) => {
    const s = stem.settingsFromParams(params(q))
    expect({ query: stem.settingsToQuery(s), figure: buildStemAndLeaf(s) }).toMatchSnapshot()
  })
})

describe('two-way table', () => {
  test.each(TWO_WAY)('%s', (q) => {
    const s = twoWay.settingsFromParams(params(q))
    const { read, ...figure } = buildTable(s)
    expect({ query: twoWay.settingsToQuery(s), missing: read.missing, problems: read.problems, figure }).toMatchSnapshot()
  })
})

describe('table of values', () => {
  test.each(VALUES)('%s', (q) => {
    const s = values.settingsFromParams(params(q))
    const { read, ...figure } = buildValues(s)
    expect({ query: values.settingsToQuery(s), missing: read.missing, problems: read.problems, pattern: read.pattern, notes: read.notes, figure }).toMatchSnapshot()
  })
})

describe('histogram', () => {
  test.each(HISTOGRAM)('%s', (q) => {
    const s = histogram.settingsFromParams(params(q))
    const { layout, ...figure } = buildHistogram(s)
    expect({ query: histogram.settingsToQuery(s), figure, layout: { ...layout, px: undefined } }).toMatchSnapshot()
  })
})

const reg = (...r: string[]) => r.map((x) => `reg=${encodeURIComponent(x)}`).join('&')
const NORMAL = [
  '',
  `mean=100&sd=15&second=z&titleMode=text&title=IQ%20scores&${reg('right|value|130||probability|value|')}`,
  'numbers=symbols&second=z&percents=rule',
  'reach=4&percents=exact&sdLines=solid&density=1&labelSize=large',
  `mean=500&sd=100&${reg('between|value|400|650|blank|value|', 'left|value|300||percent|none|red')}`,
  `numbers=z&look=bw&${reg('outside|area|0.05||probability|z|')}`,
  `mean=70&sd=8&${reg('right|area|10%||percent|blank|')}&xTitleMode=text&xTitle=Exam%20mark`,
  `mean=100&sd=15&sdLines=off&mark=70%7Cpercentile%7C&mark=85%7Cz%7C&mark=130%7Ctext%7CJo&mark=150%7Cblank%7C&ticks=92%2C%20108`,
  `numbers=none&second=none&${reg('left|z|-0.5||probability|z|', 'right|z|0.5||probability|z|')}`,
  `mean=x&sd=-2&${reg('between|value|5|1|probability|value|', 'right|value|99||probability|value|')}`,
]

describe('normal curve', () => {
  test.each(NORMAL)('%s', (q) => {
    const s = normal.settingsFromParams(params(q))
    expect({ query: normal.settingsToQuery(s), figure: buildCurve(s) }).toMatchSnapshot()
  })
})

describe('venn diagram', () => {
  test.each(VENN)('%s', (q) => {
    const s = venn.settingsFromParams(params(q))
    expect({ query: venn.settingsToQuery(s), figure: buildVenn(s) }).toMatchSnapshot()
  })
})

const TREE = [
  '',
  'o1=R%7CB&p1=3%2F5%7C2%2F5&o2=R%7CB&p2=2%2F4%7C2%2F4%3B3%2F4%7C1%2F4&s2=0&stageTitles=1&t1=1st+draw&t2=2nd+draw',
  'o1=H%7CT&p1=1%2F2%7C1%2F2&o2=1%7C2%7C3%7C4%7C5%7C6&p2=1%2F6%7C1%2F6%7C1%2F6%7C1%2F6%7C1%2F6%7C1%2F6',
  'direction=down&start=Start&o1=Win%7CLose&p1=0.3%7C&o2=Win%7CLose&p2=x%7C1-x&pathStyle=joined&blank=p0-0%7Cq1-1',
  'labelSize=large&showProbs=blank&showNames=hide&o1=A%7CB%7CC&p1=20%25%7C30%25%7C50%25',
  'o1=H%7CT&o2=H%7CT&o3=H%7CT&o4=H%7CT&showOutcomes=hide&showPathProbs=hide',
]

describe('tree diagram', () => {
  test.each(TREE)('%s', (q) => {
    const s = tree.settingsFromParams(params(q))
    const { read, ...figure } = buildTree(s)
    expect({ query: tree.settingsToQuery(s), problems: read.problems, figure }).toMatchSnapshot()
  })
})

const PIE = [
  '',
  rows('Apples|12', 'Bananas|8', 'Cherries|6', 'Grapes|4'),
  `labels=name-percent&titleMode=text&title=Fruit&keyAt=right&${rows('Apples|12', 'Bananas|8', 'Cherries|6', 'Grapes|4')}`,
  `values=percent&labels=value-percent&look=bw&keyAt=below&order=largest&${rows('Walk|35', 'Car|30', 'Bus|25', 'Bike|8')}`,
  `values=degrees&labels=name-angle&lab=%7C%7Cletter%7Cblank&look=bw&${rows('Red|110', 'Blue|80', 'Green|100', 'Yellow|70')}`,
  `total=60&labels=name-angle&fills=dots&centerDot=off&${rows('Soccer|20', 'Basketball|15', 'Tennis|', 'Swimming|')}`,
  `labelSize=large&labels=name&${rows('Big|92', 'One|1', 'Two|1', 'Three|1', 'Four|1', 'Five|1', 'Six|1', 'Seven|1', 'Eight|1')}`,
  `look=white&titleMode=blank&${rows('Dog|', 'Cat|')}`,
  `values=percent&${rows('A|60', 'B|lots', 'C|-3')}`,
]

describe('pie chart', () => {
  test.each(PIE)('%s', (q) => {
    const s = pie.settingsFromParams(params(q))
    expect({ query: pie.settingsToQuery(s), figure: buildPieChart(s) }).toMatchSnapshot()
  })
})

describe('mapping diagram', () => {
  test.each(MAPPING)('%s', (q) => {
    const s = mapping.settingsFromParams(params(q))
    const { verdict, repeated } = mapping.readMapping(s)
    expect({ query: mapping.settingsToQuery(s), verdict, repeated, diagram: buildDiagram(s) }).toMatchSnapshot()
  })
})

describe('triangle', () => {
  test.each(TRIANGLE)('%s', (q) => {
    const s = triangle.settingsFromParams(params(q))
    const read = triangle.readTriangle(s)
    const figure = read.triangle ? buildTriangle(s, read.triangle, read.given) : null
    expect({ query: triangle.settingsToQuery(s), read, figure }).toMatchSnapshot()
  })
})

describe('congruent triangles', () => {
  test.each(CONGRUENT)('%s', (q) => {
    const s = congruent.settingsFromParams(params(q))
    const read = congruent.readPair(s)
    const figure = read.pair ? buildPairFigure(s, read as typeof read & { pair: NonNullable<typeof read.pair> }) : null
    expect({ query: congruent.settingsToQuery(s), read, figure }).toMatchSnapshot()
  })
})

describe('triangle centers', () => {
  test.each(CENTERS)('%s', (q) => {
    const s = centers.settingsFromParams(params(q))
    const read = centers.readTriangle(s)
    const figure = read.triangle ? buildCenters(s, read.triangle, read.given) : null
    expect({ query: centers.settingsToQuery(s), read, figure }).toMatchSnapshot()
  })
})

const SIMILAR = [
  '',
  'copyFlip=1&copyTurn=30&swap=1&labelSize=large',
  'shape=trapezoid&k=3&toScale=0',
  'shape=rectangle&k=1&PQTicks=1&ABTicks=1',
  'layout=nested',
  'layout=nested&k=2%2F5&ADLabel=measure&ABLabel=measure&BDLabel=measure&CALabel=text&CAText=2x%2B3&moved=AB%3A4%2C-6',
  'layout=bowtie&rotate=90&aBLabel=text&aBText=y',
  'layout=altitude&toScale=0&AD=1&BD=20&aALabel=measure',
  'layout=shadow&flip=1&rayStyle=solid',
  'layout=shadow&shared=1&SRLabel=measure&SPLabel=measure&aRLabel=measure',
  'layout=mirror&unit=m&round=2',
  'layout=nested&k=1',
  'AB=1&BC=1&CA=5',
]

describe('similar figures', () => {
  test.each(SIMILAR)('%s', (q) => {
    const s = similar.settingsFromParams(params(q))
    const read = similar.readSimilar(s)
    const figure = read.base && read.k ? buildSimilar(s, read.base, read.k) : null
    expect({ query: similar.settingsToQuery(s), read, figure }).toMatchSnapshot()
  })
})

describe('regular polygon', () => {
  test.each(POLYGON)('%s', (q) => {
    const s = polygon.settingsFromParams(params(q))
    const read = polygon.readPolygon(s)
    const figure = read.polygon ? buildPolygon(s, read.polygon) : null
    expect({ query: polygon.settingsToQuery(s), read, figure }).toMatchSnapshot()
  })
})

describe('parallel lines and a transversal', () => {
  test.each(PARALLEL)('%s', (q) => {
    const s = parallel.settingsFromParams(params(q))
    const figure = buildLines(s)
    expect({ query: parallel.settingsToQuery(s), problems: readLines(s).problems, figure }).toMatchSnapshot()
  })
})

describe('angles', () => {
  test.each(ANGLES)('%s', (q) => {
    const s = angles.settingsFromParams(params(q))
    const figure = buildAngles(s)
    expect({ query: angles.settingsToQuery(s), problems: angles.readRays(s).problems, figure }).toMatchSnapshot()
  })
})

const PROTRACTOR = [
  '',
  'angle=130&start=left&label=text',
  'angle=75&start=any&from=30&label=text&text1=y',
  'angle=120&scales=one&marks=5',
  'angle=143&points=1&past=0&cap=line',
  'angle=48&next=77&points=1&p1=F&vertex=G&p2=D&p3=K',
  'mode=draw&angle=65&turn=20&points=1&p1=R&vertex=Q&titleMode=text&title=Draw',
  'angle=40&start=left&scales=one&marks=10&numbers=30&label=measure&labelSize=large&cap=circle',
  'angle=500&start=sideways&from=-4&next=90&turn=999&marks=3',
]

describe('protractor', () => {
  test.each(PROTRACTOR)('%s', (q) => {
    const s = protractorSettings.fromParams(params(q))
    // What can be clicked is left to the protractor's own tests.
    const { pick: _, ...figure } = buildProtractor(s)
    // The marks and numbers by count and text, as their places follow from the protractor's own tests.
    const numbers = figure.numbers.map((n) => `${n.row} ${n.text} ${n.rotate}°`)
    expect({ query: protractorSettings.toQuery(s), answer: protractorAnswer(s), figure: { ...figure, ticks: figure.ticks.length, numbers } }).toMatchSnapshot()
  })
})

describe('unit circle', () => {
  test.each(UNIT_CIRCLE)('%s', (q) => {
    expect(briefCircle(q)).toMatchSnapshot()
  })
})

describe('3D shape', () => {
  test.each(SHAPE)('%s', (q) => {
    const kind = shape.settingsFor(shape.kindOf(params(q).get('shape')))
    const s = kind.settingsFromParams(params(q))
    const read = readShape(s)
    const figure = read.values ? buildShape(s, { ...read, values: read.values }) : null
    expect({ query: kind.settingsToQuery(s), read, figure }).toMatchSnapshot()
  })
})

describe('unit cubes', () => {
  test.each([
    '',
    'length=5&height=4&highlight=1',
    'height=5&fill=layers&highlight=1',
    'length=5&width=4&fill=layers&layers=2&column=0&heightLabel=blank',
    'length=6&height=4&fill=edges&highlight=1&labelSize=large',
    'width=2&lengthLabel=length&widthLabel=length&heightLabel=none&unit=in',
    'length=1&width=1&height=1&fill=edges',
    'length=10&width=2&height=1&highlight=1',
    'labels=length&unit=in&blank=width,height&missing=question',
    'labels=none&blank=height&missing=question',
  ])('%s', (q) => {
    const s = cubes.settingsFromParams(params(q))
    expect({ query: cubes.settingsToQuery(s), figure: buildCubes(s) }).toMatchSnapshot()
  })
})

describe('net', () => {
  test.each(NET)('%s', (q) => {
    const s = netSettings.settingsFromParams(params(q))
    const read = readNet(s)
    const figure = read.values ? buildNet(s, { ...read, values: read.values }) : null
    expect({ query: netSettings.settingsToQuery(s), read, figure }).toMatchSnapshot()
  })
})

// An editor keeps no settings in the address, so its cases are its examples.
describe('network diagram editor', () => {
  test.each(NETWORKS.map((ex) => ex.id))('%s', (id) => {
    expect(drawNetwork(NETWORKS.find((ex) => ex.id === id)!.network, 'medium')).toMatchSnapshot()
  })
})

const FAMILIES = { rectangle, parallelogram, trapezoid, kite }

describe.each(Object.keys(FAMILIES) as (keyof typeof FAMILIES)[])('%s', (name) => {
  const family = FAMILIES[name]
  test.each(QUADRILATERALS[name])('%s', (q) => {
    const s = family.settingsFromParams(params(q))
    const read = readQuadrilateral(s)
    const figure = read.shape ? buildQuadrilateral(s, read.shape, read.given) : null
    expect({ query: family.settingsToQuery(s), read, figure }).toMatchSnapshot()
  })
})
