# Math Figures

Generators for clean, printable math figures that teachers paste into tests,
worksheets and slides. Live at **https://mathfigures.com**, a teacher.dev
project. See `CONTEXT.md` for the vocabulary (figure, generator, directory…)
and `docs/adr/` for decisions.

## Pages

- `/` **Directory**: every generator as a card with a live preview, plus a
  card to request one we don't make yet.
- `/coordinate-grid` **Coordinate Grid Generator**: equations to graph (straight
  lines and points, one per row), range and numbering,
  chart and axis titles (text or a blank line for students), axis labels, and
  a Figma-style end cap for each end of each axis. Presets, undo/redo, copy
  image, PNG/SVG download and copy link.
- `/double-number-line` **Double Number Line Generator**: two or three lines
  one above the other, split into the same number of equal parts (1 to 20)
  so their ticks line up, each with a label on the left, its own start and
  count-by (whole numbers, decimals or fractions) and its numbers written
  plain, as percents or as money. Each tick on each line shows its number, a
  blank box, a ? or nothing, set by clicking it on the figure; an answer key
  fills the blanks in, and a dashed line or ring links the pairs at chosen
  ticks.
- `/polar-graph` **Polar Graph Generator**: a polar grid (full circle, top
  half or first quadrant) of 1 to 12 rings counted by any number, spokes every
  5° to 90°, angles written in radians, degrees or both. Rows like the
  coordinate grid's: curves r = … or r² = … with an optional θ range and
  direction arrows, lines through the pole, and labeled (r, θ) points with r
  and θ or the right triangle to x and y drawn in. The graph of r against θ
  can go beside it.
- `/triangle` **Triangle Generator**: a triangle drawn to scale from any three
  of its sides and angles (typed with fractions or √), solved for the rest.
  Each side and angle is labeled with its measure, typed math like x, or
  nothing, with congruence marks; heights, right-angle squares, a unit,
  rounding, base side, flip and turn. Labels can be dragged on the figure.
- `/congruent-triangles` **Congruent Triangles Generator**: two congruent
  triangles in one figure, separate (the copy slid, flipped or turned),
  sharing a side, at vertical angles, between parallel segments, as a
  parallelogram and its diagonal, overlapping with a shared angle, or right
  triangles for HL. A shortcut (SSS, SAS, ASA, AAS, HL) marks both triangles,
  or marks are set by hand on matching parts and kept the same on both; each
  part labeled with its measure, typed math or nothing by clicking it on the
  figure; marks off for a blank copy, and a "Not drawn accurately" note.
- `/triangle-centers` **Triangle Centers Generator**: a triangle set the
  Triangle Generator's way with one construction on it: perpendicular
  bisectors to the circumcenter, angle bisectors to the incenter, medians to
  the centroid, altitudes to the orthocenter (sides and altitudes run on in
  dashes outside an obtuse triangle), or one or all three midsegments. Lines
  across the triangle or to the center, an inscribed or circumscribed circle,
  segments from the center, and ticks, arcs, parallel arrows and right-angle
  squares that turn off together. Every corner, angle, side, segment, point
  and label on the figure can be clicked to rename it, label it (a measure,
  typed math or nothing) or give it ticks or arcs, as on Parallel Lines.
- `/rectangle`, `/parallelogram`, `/trapezoid`, `/kite` **Rectangle,
  Parallelogram, Trapezoid and Kite Generators**: one page each, drawing its
  own kinds (rectangles and squares; parallelograms and rhombi; trapezoids,
  isosceles and right trapezoids; kites) to scale from the measures the kind
  asks for. The same labels and markings as the triangle, plus parallel arrows,
  heights to AB and diagonals with a named crossing point.
- `/similar-figures` **Similar Figures Generator**: two similar figures at a
  typed scale factor (1 for congruent ones): two triangles or quadrilaterals side
  by side, the copy reflected, turned or on the left; nested triangles with a
  line parallel to one side; a bowtie; a right triangle with the altitude to its
  hypotenuse; and shadow and mirror problems drawn as plain lines. Every side,
  angle and piece of a side, on either figure, is clicked on the figure to label
  it with its measure, a question mark, typed math or nothing, and to set its
  ticks, arcs and parallel arrows; a whole side is labeled past a dimension line. Drawn to scale, or not, with a
  note. Both figures keep the same line weight and label size.
- `/regular-polygon` **Regular Polygon Generator**: a regular polygon of 3 to
  20 sides, sized by its side, radius or apothem, with the apothem, a radius or
  all the radii drawn from its center, and marks on every side and angle.
- `/segment-addition` **Segment Addition Generator**: two to seven points in
  order on a segment, ray or line, each part between neighbours labeled above
  the line with a length, an expression in one letter, a blank line or
  nothing, with congruence ticks; up to three braces under the line for spans
  like AC, and a named line crossing at any point (a bisector). Labels in one
  letter are solved as a check, and the parts are drawn to the solved lengths
  unless typed.
- `/unit-cubes` **Unit Cubes Generator**: a rectangular prism built of unit
  cubes, 1 to 10 each way, in the Prism Generator's view: every cube drawn, the
  box's outline with its bottom layers and a column showing the height, or the
  outline with one row of cubes along each edge. Each edge is labeled with its
  cube count, a length with a unit, a blank line or nothing, and the counted
  rows can be tinted.
- `/net` **Net Generator**: a 3D shape unfolded flat and drawn to scale from
  the 3D shape generators' measures: a cube in any of its 11 nets, a prism
  (rectangle, right or isosceles triangle, or regular polygon base), a pyramid
  (rectangle or regular polygon base), a cylinder or a cone. Fold lines dashed
  or solid, cut edges solid; one edge of each measure labeled (measure, text or
  nothing), with slant heights, a triangle's height, an apothem, a radius, a
  cylinder's circumference and a cone's sector angle; face names and areas,
  matching faces tinted, glue tabs, and the 3D shape beside the net.
- `/mapping-diagram` **Mapping Diagram Generator**: inputs and outputs typed or
  pasted as lists (or as ordered pairs), and arrows chosen per input, so it can
  show a function or a relation that isn't one; the panel says which, and why.
  Each side is titled (Input and Output, or text, a blank line or nothing) and
  drawn in an oval, a box or nothing.
- `/table-of-values` **Table of Values Generator**: x-values (a range or a
  list) and the y-value a rule gives for each, or pairs typed or pasted,
  running across or down. Any value can be clicked into a blank; the panel
  gives each blank's value and whether the pairs are linear. Values are
  written as fractions or decimals, and the rule above the table, written or
  as a blank line.
- `/bar-graph` **Bar Graph Generator**: a table typed or pasted (a category on
  each row, a series in each column), drawn as upright columns or sideways
  bars, side by side or stacked, with values on the bars, ± error bars, a key,
  color or black-and-white fills. A value left empty draws no bar.
- `/dot-plot` **Dot Plot Generator**: one data set typed or pasted as a list
  of values or as a table of values and counts (switching fills the other in),
  drawn as dots or X's stacked over a number line that fits the data's own
  step (whole numbers by 1, eighths by 1/8) unless typed, with fractions and
  mixed numbers numbering it in fractions. Marks shrink as a column grows.
- `/scatter-plot` **Scatter Plot Generator**: paired data typed as a table
  of x and y or pasted as a list of pairs (one a line, or in brackets;
  switching fills the other in), drawn as dots or crosses on axes that fit
  the data unless typed, each starting at 0 when the data comes close to it
  and otherwise after a zig-zag break. A line of best fit (least squares, or
  the teacher's own y = mx + b) runs across the graph, with its equation and
  r or r² placed clear of the points, written or as blank lines.
- `/stem-and-leaf` **Stem-and-Leaf Plot Generator**: one data set, or two
  back to back, split into stems and leaves at a leaf unit (digits past it
  cut off), with split stems, negative stems, leaves in order or as typed,
  leaves in boxes and a key. With no data it draws empty rows or boxes.
- `/cumulative-frequency` **Cumulative Frequency Graph Generator**: a frequency
  table, a cumulative table or a data set binned from a start and width, drawn
  as crosses or dots at each upper bound joined by a smooth (monotone) curve or
  straight lines, over a cumulative frequency or percent axis, with dashed
  readings of the median, quartiles, a percentile or a value, each written,
  blank or left off.
- `/two-way-table` **Two-Way Table Generator**: a table of counts typed or
  pasted, totals included (a Total column, a Total row and the grand total,
  each typed or worked out), drawn as an SVG table with counts or relative
  frequencies of the grand total, each row or each column, as decimals,
  percents or fractions. An empty cell is blank on the figure and a letter is
  written as typed; the panel says which missing values can be worked out.
- `/histogram` **Histogram Generator**: a data set sorted into bins (a start
  and a width, or ones that fit the data, with values on an edge going the
  way the teacher picks), or a frequency table of bins typed like 10–20 or
  10 ≤ x < 20, equal or unequal. The vertical axis shows frequency, relative
  frequency or frequency density; a frequency polygon can go over the bars or
  alone; the horizontal axis is numbered at the bin edges or every step, with
  a zig-zag break when it starts past 0. A frequency left empty draws no bar.
- `/normal-curve` **Normal Curve Generator**: a normal curve from a mean and
  standard deviation, with ticks to ±3σ or ±4σ numbered in values, z-scores or
  μ ± σ (one or two rows, or blank lines), dashed SD lines, and the empirical
  rule's section percents or exact ones. Up to four shaded regions, left of,
  right of, between or outside bounds typed as values or z-scores or worked
  out from an area (invNorm), each with its area written as a probability or
  percent or left blank; marked values with their percentile ranks; and an
  optional density axis. Areas come from `$lib/stats/normal.ts`.
- `/venn-diagram` **Venn Diagram Generator**: one, two or three sets in a box for
  the universal set (two overlapping, separate or one inside the other), with a
  number, a letter or expression, or the sorted elements of typed lists in each
  region, and regions shaded by clicking them on the figure.
- `/tree-diagram` **Tree Diagram Generator**: a probability tree of up to four
  stages, each with two to six outcomes that every branch of the stage splits
  into, probabilities on the branches as typed (the same on every branch, or
  typed per branch for dependent events), an outcome column of each path and
  its probability multiplied out, left to right or top to bottom; any label
  can be a blank line, by kind or by clicking it on the figure.
- `/pie-chart` **Pie Chart Generator**: a table of counts, percents or
  degrees typed or pasted, drawn as sectors clockwise from 12 o'clock, labeled
  inside or outside by name, value, percent, angle or fraction (each sector's
  own label can be a blank line or a letter), with a key and color or
  black-and-white fills. A value left empty leaves its share as one empty
  sector; a table with no values draws a blank circle.
- `/network-diagram` **Network Diagram Editor**: a network drawn by hand on a
  board with three tools (Select, Add vertex, Connect): add lettered vertices,
  drag them about, click one vertex then another to join them (the same one
  twice for a loop; joined twice, the edges bow apart), and give each edge a
  weight, one direction (an arrowhead at its end), a dash or a highlight in the
  sidebar, which also lists degrees. Names and weights are placed in clear
  space, a name kept clear of a busy vertex's loops and edges. It starts from
  one of six examples (the seven bridges among them) or a blank board, keeps the
  network in the browser (none of it in the address) and has no example pages.
- `/protractor` **Protractor Generator**: an angle in whole degrees with a 180°
  protractor over it (two scales or one, marked every 1°, 5° or 10°), its first
  ray on the right-hand 0, the left-hand 0 or any reading, a second angle
  beside it, a turn, rays to or past the edge, lettered points, arcs with a
  letter or the measure, and an answer key; or, to draw, just the first ray.
- `/tape-diagram` **Tape Diagram Generator**: one to five tapes lined up on
  the left, each a row of parts labeled with a number, typed math like x or ?,
  a blank line or nothing, shaded in a light color or hatched for copying, or
  dashed for a difference, with a thick line every few parts for groups.
  Braces over or under any parts, or across tapes on the right; parts to
  scale or equal, one unit for every tape or each the same length, with
  letters never drawn to their solved size unless typed. Builds the tapes
  from a sum like 3x + 5 = 26 or 3x + 4 = x + 12.
- `/unit-circle` **Unit Circle Generator**: the unit circle chart, with a point
  at each angle of a family (multiples of π/6, of π/4, both, or every 15°) in
  all four quadrants or one, labeled with degrees and radians inside the circle
  and coordinates and tan θ outside it, each kind shown, blank or hidden, and
  any label clicked to switch it; or one angle in standard position, typed in
  degrees or radians with π (negative turns clockwise, past 360° a spiral) on a
  circle of any radius or no circle, or drawn through a point (x, y), with its
  reference angle, reference triangle and point labeled. The circle grows
  when a chart's labels need room, so they never overlap.
- `/<generator>/examples/<slug>` **Example figures** (see below), and
  `/reuse`, how teachers may reuse them.
- `/about`, `/privacy`, `/sitemap.xml`, `/robots.txt`

Every page has the top bar: the site name, the current generator, and a
"Built by teacher.dev" link, which the footer repeats. The directory's search box filters its cards as
you type, and its last card is **Request a generator**. Generators fill the
window with no footer. The help button in the corner opens the same kind of
email dialog.

Each generator's settings column opens with a card saying what it makes and
a Start from an example button, which loads an example figure's settings
(`src/lib/site/GeneratorLead.svelte`); the top bar's About button opens a
drawer with what its figures are for, what can be set, its examples and
frequently asked questions, from `src/lib/site/generatorCopy.ts`, which also
goes into the page's structured data.

A generator's settings live in the page address, so a link opens the same
figure, and the server renders that figure on first load (see ADR 0001).
Saved presets stay in the browser's localStorage.

## Code layout

```
src/routes/            SvelteKit pages
src/lib/site/          top bar, directory dialogs, Help, footer, SEO, each
                       generator's About drawer and its words (generatorCopy.ts)
src/lib/examples/      example figures, their answer keys and gallery
src/lib/shared/        pieces Math's generators use: math fields and their
                       SVG layout, sections, help tips, end-cap and row-style pickers
$shared/               ../../packages/shared: pieces shared with the other sites,
                       including the generator page, figure card and toolbar,
                       undo history, presets and the generator catalog
src/lib/shapes/        the shape layer the triangle, quadrilaterals and regular
                       polygon share:
                       laying out and drawing a shape's parts, labels and
                       markings, the label popup and extra-line options;
                       quadrilateral/ holds the kinds and the page all four
                       quadrilateral generators use, each generator's folder
                       only naming its family (its kinds and opening figure)
src/lib/generators/    index.ts lists every generator; one folder each
```

A shape generator works out where its corners go and what each part says,
and hands that to `shapes/layout.ts`; every mark and label is placed there.
Every part has an id (a corner "B", a side "AB", an extra line "hB" or
"dAC"), which a future click-to-label canvas can use to pick parts out.

To add a generator: make a folder under `src/lib/generators/` with its
builder and preview, add its entry to `$shared/catalog/math.ts` and its preview
to `generators/index.ts`, add its route under `src/routes/`, and retake the
preview pictures (see `packages/shared/README.md`). The directory, search and
sitemap pick it up from the list.

## Example figures

Each generator has a handful of example figures, so search engines have real
pictures to index. Each one has:

- its settings, title, alt text and caption in `src/lib/examples/examples.ts`
  (the first of each generator is its best);
- a static page at `/<generator>/examples/<slug>`, built by
  `src/routes/[generator=examplegenerator]/examples/[slug]/`, with the picture,
  its answer key (worked out by the generator's own code in
  `src/lib/examples/details.server.ts`), an "Edit this figure" link that opens
  the generator with those settings, and a PNG download;
- its picture at `static/examples/<generator>/<slug>.png`, listed in
  `sitemap.xml` as an image of both its page and its generator's page.

A generator's first example is also its social card, `static/og/<generator>.png`
(1200×630). `src/lib/examples/ExampleGallery.svelte` shows a generator's
examples as a grid of thumbnails. Who may reuse the pictures, and how, is in
`src/lib/examples/license.ts` and the `/reuse` page.

The build fails if an example's settings aren't ones its generator keeps as
written (a misspelled choice, measures that make no triangle), so a picture
can't show a different figure than its page describes.

### Redoing the pictures

After adding or changing an example, or changing how a generator draws, take
the pictures again. With the site running:

```sh
(cd apps/math && bun run dev)                          # from the repo root; Vite prints its address
node scripts/snapshot-examples.mjs --app=math http://localhost:5173/  # from stemfigures/, with that address
node scripts/snapshot-examples.mjs --app=math http://localhost:5173/ triangle   # just the examples whose page matches "triangle"
```

It opens each example's generator, exports the figure as the Download buttons
do (about 1600 pixels on its longest side, on white), saves it and the social
cards under `static/`, and records each picture's size in
`src/lib/examples/sizes.json`. It needs the Chromium Playwright installs
(`npx playwright install chromium`). Look at the pictures before committing
them, and delete the PNG of an example you removed or renamed.

## Development

```bash
npm install   # once, from the stemfigures repo root (npm workspaces)
bun run dev   # Vite dev server; prints its address
npm run check   # svelte-check: strict TypeScript across .ts and .svelte files
npm test        # unit tests and figure snapshots
npm run build
```

Deployed on Vercel with `@sveltejs/adapter-vercel`. The Cloudflare Web
Analytics token is read from `CF_BEACON_TOKEN`, which is set only in
Vercel's production environment.
