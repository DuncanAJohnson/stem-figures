# Math Figures

Math Figures (mathfigures.com) is a directory of generators that make clean,
printable math figures for teachers to paste into tests, worksheets and
slides. It is a teacher.dev project.

## Language

### The directory

**Figure**:
A finished math picture a teacher puts in front of students, such as a coordinate grid or a number line.
_Avoid_: Graphic, image, visual, resource

**Generator**:
A page that makes one kind of figure from a teacher's settings, named "<Figure> Generator".
_Avoid_: Maker, tool, builder, app

**Editor**:
A page where the teacher builds a figure by hand on a canvas, rather than from settings, named "<Figure> Editor". It's listed in the directory like a generator, tagged Editor. Its figure is kept in the teacher's browser, never in the page address, so it has no links to share. Most fill the window with a way home of their own; the Transformations Editor, with as many settings as a generator, is laid out like one.
_Avoid_: Builder, drawing tool, generator (for this kind of page)

**Directory**:
The home page, which lists every generator with a live preview of its figure.
_Avoid_: Catalog, gallery, index

**Label size**:
How big a figure's text is compared to its lines: small, medium or large, one setting on every generator, set beside the export buttons. Medium is how figures have always looked; large keeps labels readable once a figure is shrunk to fit a worksheet.
_Avoid_: Font size, text size, zoom, scale

**Generator request**:
A teacher asking for a kind of figure that no generator makes yet.
_Avoid_: Feature request, suggestion

### Coordinate grids

**Coordinate Grid**:
A figure of square blocks with an x-axis and a y-axis, for plotting points and lines. Its generator is the Coordinate Grid Generator.
_Avoid_: Graph, graph paper, coordinate plane (fine as search words, not as the name)

**Chart title**:
The title across the top of a figure.
_Avoid_: Title (alone), heading

**Axis title**:
Text that runs along an axis to say what it measures, such as "Time (hours)". It can be written text or a blank line for students.
_Avoid_: Axis label, axis name

**Axis label**:
The short name at an axis's arrow tip, such as x or y.
_Avoid_: Axis title, variable

**End cap**:
How one end of an axis finishes: a triangle arrow, a line arrow, a circle or nothing. Each end of a line in a Parallel Lines and Transversal has one too, where the circle is a dot marking where a ray or segment stops.
_Avoid_: Arrow (alone), arrowhead, tip

**Preset**:
A named set of settings for one generator, saved by the teacher in their browser. None are built in.
_Avoid_: Template, favorite

**Range**:
The stretch of numbers an axis covers, set as From, To and Step (such as −2 to 5 by 1). Both the Coordinate Grid and the Number Line use it.
_Avoid_: Domain, interval, window, start and blocks

**Numbering**:
How the numbers under the ticks are written: decimals, fractions, multiples of π or degrees. It isn't a setting; it follows how the teacher typed the range, so a range typed with π is numbered in π and one typed with ° is numbered in degrees.
_Avoid_: Format, label style

**Minor gridline**:
A thin, faint, unnumbered line that splits each block of a coordinate grid into 2, 4 or 5 parts. A grid has none unless the teacher picks a number.
_Avoid_: Subdivision, fine grid, minor tick

**Gridlines**:
How a coordinate grid's lines are drawn, one choice for the whole grid: light (gray, so the axes and graphed lines stand out), standard, bold (darker and thicker, with thicker axes, to survive a photocopier) or none (just the axes, with a tick at each block). Every grid starts standard.
_Avoid_: Grid weight, grid color, contrast

**Angle unit**:
Whether a coordinate grid's trig functions read x in radians or degrees. It's one setting for the whole figure, set with the x-axis: radians, until the teacher types ° in the x-axis range (which switches it to degrees) or picks degrees.
_Avoid_: Angle mode, trig mode

### Polar graphs

**Polar Graph**:
A figure of rings around a pole, crossed by spokes, for plotting points (r, θ) and curves r = f(θ). Its generator is the Polar Graph Generator. It can be a full circle, the top half or the first quadrant.
_Avoid_: Polar plot, polar paper, polar plane (fine as search words, not as the name)

**Pole**:
The point at the middle of a polar graph, where r is 0. The **polar axis** is the ray from it at θ = 0.
_Avoid_: Origin, center

**Ring**:
One of the circles around the pole, each a step farther out (1 unless the teacher counts by something else, like 0.5 or 2). Ring numbers are written along one axis, 0, π/2, π or 3π/2, so they can sit where the curve isn't.
_Avoid_: Circle (alone), radius line, gridline

**Spoke**:
One of the lines out from the pole at an equal angle apart, from every 5° to every 90°. The angle is written at the outer end of some or all of them, in radians, degrees or both. Spokes between the main ones start at the first ring, so the middle doesn't fill in.
_Avoid_: Ray, radial line, angle line

**Polar row**:
What the teacher types on a polar graph, one per row like the coordinate grid's equations (`eq` in the address): a curve r = … or r² = …, with a θ range after a comma if it has one (r = θ, 0 ≤ θ ≤ 4π), a line through the pole like θ = π/4, or points (r, θ), labeled like A(3, π/3). θ is typed as theta. A curve with no θ range is drawn from 0 to 2π, or 0 to π when the second half would only draw over the first again (a circle through the pole, a rose with an odd number of petals). An r² curve skips where r² < 0, and a negative r is plotted the opposite way, at θ + π.
_Avoid_: Function, polar function, equation (fine in teaching)

**Angle unit** (on a polar graph):
Whether plain numbers in its rows (an angle in a point or a θ range) and θ in sin θ are degrees or radians: degrees when the angles are written in degrees alone, otherwise radians. An angle typed with ° is always degrees and one with π always radians.
_Avoid_: Angle mode

**Direction arrows**:
Arrowheads on a polar curve showing which way it is traced as θ grows: one at the end of its θ range, or three along it. Part of the curve's row style.
_Avoid_: Arrows (alone; a coordinate grid's arrows are where a line leaves the grid), orientation

**Point guide**:
What's drawn with a polar point to show its coordinates, part of its row's style: r and θ (a line from the pole and an arc for θ; for a negative r, a dashed line out the way θ points too), or the triangle to x and y (also the right triangle down to the polar axis, its legs marked x and y, for converting to rectangular coordinates).
_Avoid_: Construction, helper lines

**Graph of r against θ**:
The same curves on a coordinate grid beside the polar graph, θ across and r up, to read where r is positive, negative or 0.
_Avoid_: Rectangular graph, companion graph, Cartesian graph

### Number lines

**Number Line**:
A figure of one horizontal axis with evenly spaced ticks, for placing numbers and graphing equations and inequalities in one variable. Its generator is the Number Line Generator.
_Avoid_: Line graph, ruler

**Equation**:
What the teacher types to graph, one per row. On a number line it's an inequality or equation in one letter, such as −2 < x ≤ 5, x < −1 or x ≥ 3, or x = 2, or a list of points, each one number, such as 3 or −1, 2.5, π/2, or a sequence; every row is drawn over the same line, and a number line with no equation is blank. On a coordinate grid it's a line or curve that can be written as y = …, such as y = 2x + 1, 2x + 3y = 6, x = 4 or y = x² − 4, an inequality of one, such as y > 2x + 1, or a list of points, such as (1, 2), (3, 4). Points aren't equations, but they're typed in the same rows and called the same thing. (Both generators' rows are `eq` in the page address; the number line's reading code still calls an equation `inequality`, and older number line links with `inequality=` still open.)
_Avoid_: Solution set, interval, expression

**Tick**:
A short mark across a number line at every step of its range. Numbered ticks are drawn longer than the ticks between them.
_Avoid_: Notch, hash mark, gridline

**Equation graph**:
The thick line, arrows and endpoints drawn over a number line to show which numbers make its equation true. Where it runs off an end it has its own arrow, just inside the number line's arrow.
_Avoid_: Shading, solution, plot

**Graphed line**:
A straight line or curve drawn across a coordinate grid from an equation, with an arrowhead where it leaves the grid. A curve is anything that can be solved for y, such as a parabola or 2^x; sideways curves and circles aren't drawn yet. An inequality row's graphed line is the boundary of its shaded region.
_Avoid_: Plot, function, curve

**Row style**:
How one equation is drawn, set from the button before it, which shows a miniature of how the row is drawn: a color, a line style (solid, dashed or dotted), a thickness (thin, medium or thick; its arrowheads and circles grow with it) and which ends have arrows (both, neither, left or right; for an up-and-down line, left means the bottom), whether endpoints show, and whether asymptotes show. An inequality row's style also picks how its shaded region is filled, a tint or hatching, but not its line style, which its sign decides. Points take the color and a point mark: a dot, or a cross as French classrooms use. On a number line a row's style is its color, whether values are written, and for points and sequences a point mark and how point labels show; a number line's thick line, arrows and circles carry meaning, so they can't be changed. Every row starts black. Values are written above the line for endpoints and unlabeled points that don't sit on a numbered tick, the way their own row was typed (0.35 as 0.35, 3/8 as a fraction), unless the row style turns them off (for an estimate-this-point question). The color goes on the row's thick line, arrows, circles and points, never on the line, ticks or numbers. Rows of the same color join into one equation graph, as they always have; rows of different colors are drawn separately, each color over the colors that came before it in the list.
_Avoid_: Format, appearance, theme

**Point mark**:
How points are drawn: a dot or a cross. It's part of each points row's row style, on both the coordinate grid and the number line. It never changes an endpoint, whose open or closed circle has a meaning.
_Avoid_: Marker, symbol, dot style

**Sequence**:
A number line row typed as a rule in n, such as aₙ = 1/n, uₙ = 1/n or just 1/n, shown for n from one whole number to another (1 to 5 unless the teacher changes it). Its terms are drawn as points, so 1/n from 1 to 5 marks 1, 1/2, 1/3, 1/4 and 1/5. Terms past the end of the line are left off with a note, not treated as a mistake. Rules built from earlier terms, such as aₙ = aₙ₋₁ + 3, aren't read yet.
_Avoid_: Series, pattern, list

**Term**:
One number a sequence makes, drawn as a point on the line.
_Avoid_: Element, value

**Endpoint**:
Where an equation's graph or a graphed line stops at a number, drawn as an open circle (not included) or a closed circle (included). On a coordinate grid, a graphed line's endpoints are at the ends of its domain, and a row style can hide them so the line simply stops.
_Avoid_: Dot, point, boundary

**Domain**:
The stretch of x-values a graphed line is drawn over (y-values, for an up-and-down line), typed after its equation as an inequality, such as y = 3x, −5 ≤ x < 7. Using ≤ or < picks a closed or open endpoint. A piecewise function is several rows, each with its own domain. A graphed line with no domain runs across the whole grid. An end cut off by its domain inside the grid never has an arrowhead; an end whose domain runs past the grid's edge follows the row style's arrows.
_Avoid_: Restriction, bounds, interval, range (an axis's range is different)

**Hole**:
A single x-value where a graphed line is undefined but the curve continues on both sides, such as x = 1 in y = (x² − 1)/(x − 1). It's found automatically and drawn as an open circle.
_Avoid_: Gap, removable discontinuity (fine in teaching, not as the name), missing point

**Asymptote**:
A line that a graphed line approaches but never reaches: vertical, horizontal or slant. Where a graphed line meets a vertical asymptote, the curve breaks and each side runs to the grid's edge with an arrowhead. Asymptotes are found for the whole row and, when its row style shows them, drawn as dotted lines in the row's color, without their equations; they're hidden unless the teacher shows them.
_Avoid_: Discontinuity, break, limit line

**Shaded region**:
The part of a coordinate grid filled in to show the points that make an inequality row true, such as y > 2x + 1, y ≥ x² − 4, x < 3 or −2 < x ≤ 3. It's filled in the row's color, as a see-through tint or as hatching, and runs to the grid's edges, under the gridlines, axes and every other row so points can be read through it. Hatching runs a different way for each hatched row, in list order (/, \, |, —), so overlaps show even in black and white. Several inequality rows are a system: each shades its own side, and where they overlap shows the points that make every one true. An inequality row has no domain; each inequality is its own row.
_Avoid_: Shading (that's an angle's), solution set, half-plane (fine in teaching), area

**Boundary**:
The graphed line along the edge of a shaded region, where the inequality's sides are equal. It's dashed for < and > (its points aren't included) and solid for ≤ and ≥ (they are), and the row style can't change that, since it carries meaning. It starts without arrows, since the shading shows it goes on. A boundary breaks at an asymptote and keeps its holes just as a graphed line does, and each piece shades its own side. To have students do the shading, a teacher graphs the equation instead, dashed or solid.
_Avoid_: Edge, border, endpoint (that's a circle where a line stops)

**Point label**:
The letter written at a point, typed before it in textbook notation: A(1, 2) on a coordinate grid, P(0.35) on a number line. It's one letter, with primes or a subscript allowed (A′, A₁), and it belongs to its point, so it stays when the point's numbers change and goes when the point is deleted. A points row's style shows just the labels or the labels with their coordinates or values, A or A(0.35). On a number line a labeled point's value is never written, since it would give the answer away; endpoints and sequence terms aren't labeled.
_Avoid_: Point name, vertex name (that's a triangle's), letter, tag

### Double number lines

**Double Number Line**:
A figure of two or three horizontal number lines one above the other, split into the same number of equal parts so their ticks line up, for ratios, rates and percents: the numbers lined up at any tick make an equivalent ratio. Each line has a label on its left (a unit, like cups, miles, cost ($) or percent), its own start and count-by, and its numbers written plain, as percents or as money, with thousands commas. When a line's numbers are too wide to sit side by side, they are staggered on two rows so they keep their size. Its generator is the Double Number Line Generator.
_Avoid_: Ratio line, number line diagram (fine as search words); ratio table, tape diagram, percent bar (other figures)

**Equal parts** (on a double number line):
How many equal intervals every line is split into, 1 to 20, typed as a number; each line has one more tick than that, and the panel says how many ticks next to it. The count is of parts, not ticks, as teachers say "split the line into 4 equal parts". Each line's numbers are its start plus a count-by for every part, so a line can't be drawn out of step with the others.
_Avoid_: Intervals (in the code), divisions, segments

**Tick show** (on a double number line):
What one tick shows on one line: its number, a blank box, a ? or nothing. The teacher clicks a number on the figure to move it on to the next, or sets a whole line at once (numbers, boxes, ?s or nothing). A blank box and a ? are both blanks with an answer; a tick left with nothing is just bare.
_Avoid_: Hidden value, label mode

**Answer key** (on a double number line):
The same figure with every blank box and ? filled in with its number, in red. The panel lists each blank's answer whichever copy is shown.
_Avoid_: Solutions, teacher copy

**Marked pair**:
The numbers at one tick on every line, linked by a dashed line between the lines or a ring around the column, to point out the unit rate or the pair a question asks for. A figure can mark any number of ticks, all in the same style.
_Avoid_: Highlight, guide line, column

### Transformations

**Transformations** (the figure):
A coordinate grid showing a preimage and the images transformations make of it, built in the Transformations Editor.
_Avoid_: Transformation generator, transformation graph

**Preimage**:
What the teacher draws on the grid to be transformed: a polygon, a path of segments, or a single point. One per figure.
_Avoid_: Shape (that's a measured triangle, quadrilateral or regular polygon), original, figure (that's the whole picture)

**Image**:
What one transformation makes of the preimage or of the image before it, always worked out, never placed by hand. Its point labels carry one more prime than the one it came from (A to A′ to A″).
_Avoid_: Copy, result, transformed shape

**Transformation**:
One step that moves the preimage or an image: a translation, reflection, rotation or dilation.
_Avoid_: Move, operation, motion

**Composition**:
Transformations done one after another, each acting on the image the step before it made.
_Avoid_: Sequence (that's a number line's), chain, combo

**Translation**:
A transformation that slides every point by the same amount, ⟨a, b⟩, which can be shown as an arrow.
_Avoid_: Slide, shift

**Reflection**:
A transformation that flips over a line of reflection.
_Avoid_: Flip, mirror

**Line of reflection**:
The line a reflection flips over: the x-axis, the y-axis, y = x, y = −x, or a line x = c or y = c.
_Avoid_: Mirror line, axis of symmetry, line of symmetry

**Rotation**:
A transformation that turns by 90°, 180° or 270°, clockwise or counterclockwise, about a center of rotation.
_Avoid_: Turn

**Center of rotation**:
The point a rotation turns about.
_Avoid_: Origin (that's always (0, 0)), pivot, center (alone)

**Dilation**:
A transformation that stretches or shrinks by a positive scale factor from a center of dilation.
_Avoid_: Enlargement, scaling, resize

**Center of dilation**:
The point a dilation stretches from or shrinks toward.
_Avoid_: Origin, center (alone)

**Scale factor**:
How many times as far from the center of dilation each point ends up: above 1 enlarges, below 1 shrinks.
_Avoid_: Ratio, scale, zoom

**Glide reflection**:
A composition of a translation and then a reflection over a line parallel to it, made as those two steps.
_Avoid_: Glide, walk

### Shapes

**Shape**:
A figure of straight sides meeting at named vertices, drawn to scale from its measures and labeled for students: a triangle, a quadrilateral or a regular polygon. Each has its own generator.
_Avoid_: Polygon (alone; say regular polygon for that figure), diagram, drawing

**Part**:
Any vertex, side, angle or extra line of a shape, or any of a box plot's five-number summary: something that can carry a label or a marking.
_Avoid_: Element, component, piece

**Vertex name**:
The letter at a corner, such as A, B or C. Each can be renamed or left blank, and the shape's measures are named after them (∠B, AB).
_Avoid_: Point, corner label

**Measure**:
A side's length or an angle's size, in degrees. A **given** measure is one the teacher types; a **solved** measure is worked out from the givens. Drawing to scale means proportional, not true size on paper.
_Avoid_: Value, dimension, size

**Part label**:
What's written at a part: nothing, its measure (such as 12 or 24°, with the figure's unit on lengths, or a box plot's Q1 value), or text the teacher types, such as x or 2y + 1. It replaces the text boxes teachers otherwise lay over a drawing.
_Avoid_: Text box, caption, annotation, label (alone; axes have their own labels)

**Unit**:
One optional unit for the whole shape, such as cm or ft, added to every length shown as its measure.
_Avoid_: Scale

**Extra line**:
A line drawn onto a shape that isn't one of its sides, shaped as a segment, a ray past one end, or a line past both: a height, dropped from a vertex to a side, which is extended when the height lands outside the shape, a quadrilateral's diagonal, joining opposite vertices, or a regular polygon's apothem or radius. The point where a height lands, or where the diagonals cross, can be given a name, such as E. It can be solid, dashed or dotted, like a graphed line; on a composite shape it can also be thin or thick, or hidden (as can the shape's own sides and curves), when it still splits sides and makes angles that can be labeled but isn't drawn. On a composite shape, the teacher draws one across the inside in lines mode, between two anchor points or from one onto a height's foot, or shows a seam as one; where it meets a side partway along, that spot becomes a corner, splitting the side in two. Each end keeps what it was drawn to, not where it was, so when the shape changes in edit mode a line to a corner still ends at that corner, one to the middle of a side still ends halfway along it, and a height stays square to its side, with a right-angle mark at its foot and the side run on in dots when its foot leaves the side.
_Avoid_: Auxiliary line, segment, construction, internal line

**Marking**:
A standard geometry symbol on a part: congruence ticks on sides, parallel arrows on sides, congruence arcs on angles, or a right-angle square. The teacher sets congruence marks and parallel arrows by hand, never from the measures or the kind of shape, so they don't give answers away. An angle gets an arc only when it has a label or congruence arcs. A right-angle square appears on its own at every 90° angle, including where a height meets a side and where diagonals cross at right angles, and can be turned off.
_Avoid_: Symbol, annotation, tick (a number line's tick is different)

**Parallel arrows**:
One, two or three arrowheads in the middle of a side; sides with the same number are parallel.
_Avoid_: Parallel marks, chevrons

**Base side**:
The side that sits flat along the bottom before any flip or rotation.
_Avoid_: Bottom, base (alone; a height's base is the side it meets)

### Triangles

**Triangle**:
A shape with three vertices, drawn from any three measures that make one. Its generator is the Triangle Generator.
_Avoid_: Shape (alone), polygon

**Other triangle**:
The second triangle two sides and a non-included angle can make (the ambiguous case). The generator draws the one whose unknown angle is acute unless the teacher switches to the other.
_Avoid_: Second solution, alternate

### Congruent triangles

**Congruent pair**:
A figure of two congruent triangles for congruence proofs and CPCTC, the second always an exact copy of the first, moved by a slide, flip or turn. Its generator is the Congruent Triangles Generator. Similar triangles, with a scale factor, are a different figure.
_Avoid_: Triangle pair, two triangles, congruence diagram (fine as search words)

**Layout** (of a congruent pair):
How the two triangles sit together: separate (side by side, the copy slid, flipped or turned), sharing a side (a kite), meeting at vertical angles (a bowtie), between parallel segments (a Z), a parallelogram cut by a diagonal, overlapping with a shared angle, or two right triangles for HL. Each layout names its own points, A to F in order, and the congruence statement follows from them, such as △ABC ≅ △EDC for a bowtie.
_Avoid_: Arrangement, configuration, type

**Matching parts**:
A side or angle of one triangle and the side or angle of the other that the congruence pairs it with: corresponding parts. Their congruence marks are set once and drawn on both, so they can't disagree; each part keeps its own label. One part can match itself when both triangles share it, like a kite's diagonal (the reflexive property) or overlapping triangles' shared angle. Overlapping triangles' long sides run through the other triangle's corner, so they're marked by their outer pieces instead. Each part is labeled and marked by clicking it on the figure, which also lights up the part it matches; its popup also sets its measure, which is the first triangle's measure, so editing either of two matching parts changes both.
_Avoid_: Corresponding parts (fine in teaching), pair (alone)

**Shortcut**:
SSS, SAS, ASA, AAS or HL: the way of proving the triangles congruent that the marks show. Picking one puts ticks on the matching sides it uses and arcs on the matching angles, numbered one, two, three so each reads as its own; HL needs a right angle. Setting a mark by hand makes it Custom. SSA and AAA, which don't prove congruence, aren't offered.
_Avoid_: Postulate, theorem, criterion, case (all fine in teaching)

**Free part**:
A part the figure gives without being told: a shared side or angle, vertical angles, or alternate interior angles between parallel segments. A shortcut uses free parts where it can, but they're left unmarked, for students to spot, unless the teacher asks to mark them.
_Avoid_: Given (that's what the marks show), reflexive part

**Blank copy**:
The same pair with every congruence mark, square and arrow hidden, for students to mark the given information themselves. Letters and labels stay.
_Avoid_: Unmarked version, student version

### Triangle centers

**Triangle centers figure**:
A **Triangle** with one **Construction** drawn on it, marked and labeled for students. Its generator is the Triangle Centers Generator, which sets the triangle the Triangle Generator's way and draws one construction at a time, never several centers at once.
_Avoid_: Points of concurrency diagram (fine as a search word)

**Construction**:
The special segments drawn on the triangle: the perpendicular bisectors of its sides, meeting at the **circumcenter**; its angle bisectors, meeting at the **incenter**; its medians, meeting at the **centroid**; its altitudes, meeting at the **orthocenter**; or a **midsegment**. Each is an **Extra line** in the shape sense.
_Avoid_: Center type, mode

**Triangle center**:
The point a construction's three lines meet at, shown as a dot and named with its own letter: P for the circumcenter, I for the incenter, G for the centroid and H for the orthocenter by default. Each center keeps its own letter, so switching back brings it back. When the orthocenter is a right triangle's corner, that corner is named for both, as in C = H.
_Avoid_: Center (alone; a regular polygon's center is different), point of concurrency

**Midsegment**:
The segment joining the middles of two sides, parallel to the third side and half as long. It's named by the side it's parallel to; one or all three can be drawn.
_Avoid_: Midline, mid-segment

**Point on a side**:
Where a construction meets a side and that can be named, D on BC, E on CA and F on AB by default: the midpoints (circumcenter, centroid, midsegment), the feet of the altitudes (orthocenter), or where the inscribed circle touches (incenter).
_Avoid_: Foot (alone; that's only the orthocenter's)

**Reach**:
How far a construction's lines run: across the triangle to the side opposite where they start, or only as far as the center. Lines always reach the center, wherever it is; an orthocenter's altitudes always reach their feet, and run on in dashes to an orthocenter outside the triangle.
_Avoid_: Length, extent

**Spokes**:
The circumcenter's segments to the corners, or the incenter's segments to the sides at right angles: the equal distances its theorem is about. Drawn dashed unless the teacher picks another line.
_Avoid_: Radii (they are, but the circle is optional)

**Segment label**:
A **Part label** on one piece of the construction: half a side, a corner to the center, the center to a point on a side, an altitude or a midsegment. Like an extra line's label, it's a length, typed math such as 3x + 8, or nothing. The teacher sets it by clicking the segment, or its label, on the figure, where its congruence ticks are set too: the construction's own (on the halves of a side split at its midpoint) until the teacher picks others. The triangle's corners, angles, sides and points are named, labeled and marked the same way, by clicking them. A right-angle square where a line meets a side is hidden, or brought back, by clicking it; a right triangle's own square by clicking its angle. Marks off hides them all.
_Avoid_: Side label (the triangle's own sides keep theirs)

### Quadrilaterals

**Quadrilateral**:
A shape with four vertices, A, B, C and D in order around it. Each family of quadrilaterals has its own generator: the Rectangle, Parallelogram, Trapezoid and Kite Generators.
_Avoid_: Quad, four-sided polygon

**Kind**:
Which quadrilateral a generator draws, which decides the measures the teacher gives. The Rectangle Generator draws rectangles and squares, the Parallelogram Generator parallelograms and rhombi, the Trapezoid Generator trapezoids, isosceles trapezoids and right trapezoids, and the Kite Generator kites.
_Avoid_: Type, shape (alone), category

**Trapezoid**:
A quadrilateral with exactly one pair of parallel sides, its **bases**; the other two are its **legs**. A right trapezoid has a leg at right angles to both bases.
_Avoid_: Trapezium (what UK teachers call it; fine as a search word)

### Similar figures

**Similar figures**:
Two figures of the same shape at different sizes, drawn together from the first figure's measures and a scale factor in the Similar Figures Generator. A scale factor of 1 makes them congruent.
_Avoid_: Scaled shapes, matching figures

**Scale factor**:
How many times the size of the first figure the copy is, typed as a number or fraction: 2 doubles it, 1/2 halves it. It always runs from the first figure to the copy.
_Avoid_: Ratio, multiplier, dilation factor (fine as a search word)

**Copy**:
The second of two similar figures, worked out from the first and the scale factor. Each of its parts matches the first figure's part in the same place (A with D), and a part's popup on the figure names the part it matches. A part whose points have no names is called by what it is (the hypotenuse, the second object's shadow) or by its place on its figure (side 2 of the copy), never by letters the teacher can't see. A measure typed in a copy's part's popup changes the part it matches: an angle as typed, a side divided by the scale factor, which stays as the teacher typed it.
_Avoid_: Image (that's a transformation's), second figure, duplicate

**Layout**:
How a pair of similar figures is arranged: side by side; nested triangles, where a line parallel to one side cuts off the copy at a shared corner; a bowtie, where the copy meets the first triangle at a point between parallel sides; the altitude to the hypotenuse of a right triangle; shadows; or a mirror. Shadows and a mirror are drawn as plain geometry: upright segments on a ground line, with the sun's rays or the path of the light.
_Avoid_: Arrangement, type, template

**Whole side**:
A side that other points split into pieces, such as AD with B on it in nested triangles, labeled past a dimension line (a thin line with a bar at each end) so its label can't be mistaken for a piece's.
_Avoid_: Full length, total

**Not drawn to scale**:
A figure whose copy is drawn only somewhat bigger or smaller than the first figure (1.25 to 2 times, or 0.5 to 0.8), whatever the scale factor, with a note under it, typed or left off. Its labels still come from the measures, or are typed.
_Avoid_: Sketch, approximate

### Regular polygons

**Regular polygon**:
A shape with 3 to 20 equal sides and equal angles around a center, sized by its side, radius or apothem. Its generator is the Regular Polygon Generator. Past 12 sides it's named by its count, such as a 15-gon.
_Avoid_: Polygon (alone), n-sided shape

**Center**:
The point a regular polygon is drawn around, the same distance from every vertex. It can be shown as a dot and named, such as O.
_Avoid_: Centre, midpoint, origin

**Apothem**:
The line from a regular polygon's center to the middle of a side, at right angles to it, and its length. The generator draws it to the bottom side.
_Avoid_: Inradius, height

**Radius**:
The line from a regular polygon's center to a vertex, and its length; together, the **radii**. The generator draws one to the bottom right vertex, so with the apothem it makes the right triangle used for area.
_Avoid_: Circumradius

### Composite shapes

**Composite Shape**:
A flat figure made of simpler shapes joined side to side, such as an L-shape, a rectangle with a semicircle on top, or a circle (two semicircles sharing their diameter), drawn to scale for area and perimeter questions. Unlike a **Shape**, it can have a curved side. Its editor is the Composite Shape Editor.
_Avoid_: Compound shape, composite figure, irregular shape, L-shape (all fine as search words, not as the name)

**Piece**:
One of the simpler shapes a composite shape is built from (a rectangle, triangle, semicircle or quarter circle): the first one placed, or one added onto a straight outer side. Pieces are only ever added, never cut out. A piece added onto a side starts by covering all of it, and can then be stretched past either end of it. An inside corner, such as an L-shape's, can be filled with a right triangle or a quarter circle, offered under "Add in this corner" on either side meeting it. A composite shape is always one connected shape: a resize stops before any piece would come apart from the rest (they may meet at just a corner), and deleting a piece also deletes any piece that would be left floating, with everything that would go tinted red first. Pieces that sat on a deleted piece but still touch the rest stay where they are.
_Avoid_: Part (a part is what carries a label), component, sub-shape

**Seam**:
Where two pieces of a composite shape meet. It isn't printed, so the outline reads as one shape and students find the split themselves, unless the teacher draws an extra line along it in lines mode. Resizing a piece never moves or resizes another, except across a shared edge.
_Avoid_: Join, shared side, boundary

**Shared edge**:
A seam where a triangle, semicircle or quarter circle covers the whole of the side it was added on (or the whole of several lined-up sides it was added across): changing that side's length changes the piece with it, and the other way round. A quarter circle shares only that one side, never the corner's other side, and can't be bigger than it: shrinking the side shrinks it. Two rectangles never share an edge; each resizes on its own.
_Avoid_: Linked side, parent side

**Selection**:
The pieces picked in edit mode: a click picks one, Shift-click adds or removes one. Several picked can be deleted together, resized together by dragging a side they line up along (which also moves any other piece's side lying along that line, so nothing comes apart or overlaps), merged when together they make one rectangle, or have a triangle, semicircle or rectangle added across a side they line up along.
_Avoid_: Group (they don't stay together once unpicked)

**Edit mode**:
The Composite Shape Editor's mode for building the shape: adding, resizing and deleting pieces. Extra lines, labels and marks are hidden while it's on, leaving just the pieces; copying or downloading still gives the whole figure. It's the first of three modes, picked at the bottom of the canvas: edit, lines, label. Seams show faintly dashed and pieces are tinted on hover, neither of which prints.

**Lines mode**:
The Composite Shape Editor's mode for drawing extra lines and nothing else: the outline goes pale and labels are hidden, every anchor point is shown, and a line is drawn by dragging from one to another, or onto the small square where a height would meet a side. Clicking a line opens its card, to make it a ray or delete it. A ray runs on to the edge of the canvas here and in edit mode.
_Avoid_: Draw mode

**Anchor point**:
A spot an extra line can start or end at: a corner, the middle of a side or of an extra line, where two extra lines cross, or anywhere on a curve (a semicircle's or quarter circle's), where it's pulled onto the curve's ends, middle and quarter points when dropped near one. A straight side offers only its corners and middle, never a spot partway along. Only spots on the outside of the shape or on an extra line count, never a seam inside it, except a semicircle's center, so its radius can be drawn; a line whose end ends up inside the shape (its side became a seam when a piece went on it) is dropped on leaving edit mode. A height's foot, on a side or on another extra line, is one too, offered only while a line is being drawn, since it depends on where the line starts.
_Avoid_: Snap point, handle, vertex (a corner is only one kind)

**Ray** (on a composite shape):
An extra line that runs on past one of its ends, or past both, making it a line. While the shape is being built it runs on to the edge of the canvas; in label mode and in print it stops the same distance past the shape's outside edge as every other ray, finished with an end cap (a triangle arrow to start). The run-on part makes no anchor points, corners or labelable points; only the angle where it leaves the shape can be labeled.
_Avoid_: Extension, run-on line, infinite line

**Label mode**:
The Composite Shape Editor's mode for labeling and marking sides, angles, points and extra lines (and choosing an extra line's style, or deleting it), including the angles extra lines make with sides and each other, the points inside the shape where they end or cross, and each corner's exterior angle (drawn with the side before it run on dashed past the corner), and each ray's end cap and the angle it makes where it leaves the shape, the same way as in Parallel Lines and Angles. The whole figure can be turned here, up to half a turn either way, with its labels staying upright; edit and lines mode show it unturned, so it's built square to the snap dots. The figure looks exactly as it will print.

**Snap dots**:
Faint dots one unit apart, shown only in edit mode, that corners and sides snap to while being dragged: a side running straight across or up and down snaps only to lines of dots (the ones shown, five units apart when zoomed far out), whatever lengths the pieces around it have, and a slanted side, which can't line up with them, snaps to whole lengths. Holding Cmd (Ctrl on Windows) while dragging stops the snapping.
_Avoid_: Grid (a composite shape has no grid)

**Locked part**:
An angle or side of a triangle piece that the teacher has locked in its popup, so it stays as everything else changes: when another of its measures is typed, when its tip is dragged (which then slides only where the lock allows, along a line or round a circle, shown while dragging), and when a piece it shares a seam with is resized. Two locks that between them fix the tip stop it being dragged. In edit mode each locked part shows its size with a lock beside it.
_Avoid_: Fixed, pinned, constraint

### Parallel lines and transversals

**Parallel Lines and Transversal**:
A figure of parallel lines cut by transversals, with the angles where they cross labeled for students. Its generator is the Parallel Lines and Transversal Generator. It isn't a **Shape**: its lines run on past the figure, with no corners.
_Avoid_: Transversal diagram, angle pairs diagram (fine as search words)

**Parallel line**:
One of the figure's lines that all run the same way, evenly spaced; a figure has one or more, named m, n… They have no angle of their own: the figure is turned as a whole.
_Avoid_: Base line, horizontal line

**Transversal**:
Any line in the figure that isn't one of the parallel lines, set by its angle with them: the angle above the top parallel line, to the right of the transversal. A figure has any number, named t, s…, placed apart along the lines. Two lines that aren't parallel, cut by a third, are drawn as one parallel line and two transversals.
_Avoid_: Cutting line, secant, non-parallel line

**Crossing**:
Where any two of the figure's lines meet: a transversal and a parallel line, or two transversals. The rays out from it split the space around it into angles, four where two lines cross.
_Avoid_: Intersection (fine in teaching), vertex, corner

**Angle** (in this figure):
The space between two neighboring rays at a crossing, named by the two lines and its side, so it keeps its label while the lines move and gets it back if its crossing comes back. Its label is nothing, its measure or text the teacher types, and starts as nothing. Its mark is nothing, one to three congruence arcs, or, at a 90° angle, a right-angle square; giving it a label gives it one arc (or the square) unless the teacher takes it off. It can also be shaded. It's edited by clicking it on the figure.

**Point** (in this figure):
A dot with an optional name, such as A, that lets angles and lines be named by points (∠ABC, line AB). It goes where lines cross, or near either end of a line, between its last crossing and its end; none shows until the teacher clicks the place on the figure and turns it on.
_Avoid_: Vertex name (that's a shape's corner), point label (that's a coordinate grid's), dot
_Avoid_: Angle number (angles aren't numbered unless the teacher types the numbers)

**Shading**:
A light color filling one angle near its crossing, so the teacher can point at an angle pair ("what is the relationship between the shaded angles?"). It's set per angle and never follows from the measures.
_Avoid_: Highlight, fill, color (alone)

### Angles

**Angles**:
A figure of rays out from one vertex, with the angles between them labeled for students: a single angle, adjacent angles, angles on a line or around a point, or vertical angles. Its generator is the Angles Generator. A figure needing a second crossing is a **Parallel Lines and Transversal**.
_Avoid_: Angle (alone; that's one angle in the figure), angle diagram, angle relationships (fine as search words)

**Ray** (in this figure):
One of the 2 to 6 lines out from the vertex, all the same length, set by its direction. A **two-sided** ray also runs straight back through the vertex, making a line, and still counts as one ray. No two rays point the same way. A point can go at the vertex or near the end of a ray (a two-sided ray has two ends), as on a Parallel Lines and Transversal.
_Avoid_: Line (alone), arm, side

**Baseline**:
The first ray, pointing right before the figure is turned, which every other ray's direction is measured from.
_Avoid_: Base ray, initial side (fine in teaching), x-axis

**Direction**:
A ray's angle from the baseline, 0° to 360° counterclockwise, as a protractor reads it. It only places the ray: an angle's measure is the gap between neighboring rays, never a direction.
_Avoid_: Heading, bearing, rotation

**Reflex angle**:
The angle over 180° that wraps around the outside, such as the 300° beside a 60° angle. It's an angle like any other, so it can be labeled, marked and shaded.
_Avoid_: Exterior angle (a shape's is different), outside angle

### Protractors

**Protractor** (the figure):
An angle with a 180° protractor laid over it, its center on the vertex and its baseline along the right-hand 0, for students to read the angle, or, in draw mode, just the first ray with the protractor already on it, for them to draw the angle. Its generator is the Protractor Generator, Length Reading's partner for angles. It has no full-circle protractor, reflex angles or bearings.
_Avoid_: Angle reading, angle measurer, protractor diagram

**Scale** (on a protractor):
A row of numbers from 0 to 180 around the protractor. With two scales, the **inner scale** counts from 0 on the right and the **outer scale** from 0 on the left, so a ray's two readings add up to 180°; with one, its single row counts from the 0 the first ray is on.
_Avoid_: Row, ring, inner and outer numbers

**Reading** (on a protractor):
The number on a scale where a ray crosses it. An angle is the difference of its two rays' readings on one scale, which is one reading when the first ray is on 0.
_Avoid_: Value, measurement

**First ray**:
The ray the angle is measured from, lying on the right-hand 0, the left-hand 0 or any reading; the angle opens from it away from its 0 (counterclockwise from any reading). A second angle beside the first shares its second ray and opens on the same way.
_Avoid_: Base ray, initial side (fine in teaching)

### Segment addition

**Segment Addition**:
A figure of points in order on one straight line, with the parts between them labeled, for segment addition, midpoint and bisector problems: AB + BC = AC. The line is a segment, a ray or a line, by how its two ends finish. Its generator is the Segment Addition Generator. Unlike a **Number Line**, it has no numbers along it; its lengths are what's written on its parts.
_Avoid_: Segment diagram, collinear points figure (fine as search words), number line

**Part** (in this figure):
The piece of the line between two neighbouring points, named by them (AB), labeled above the line with a length, an expression in one letter like 2x + 3, a blank line or nothing, and marked with none to three congruence ticks. Parts with the same ticks are congruent, as the two halves at a midpoint are.
_Avoid_: Segment (any two points make one; a part is between neighbours), piece, section

**Span**:
A stretch of the line from one point to a later one, over one or more parts, drawn as a brace under the point names with its own label: the AC in AB + BC = AC. Up to three; spans that overlap go in separate rows, the shorter nearer the line.
_Avoid_: Whole, total, bracket, segment (alone)

**Crossing line**:
A line through one of the points at any angle, named like ℓ, with a right-angle mark at 90°: a segment bisector where it crosses at a midpoint. The braces go below its arrow.
_Avoid_: Bisector (only when it crosses at a midpoint), transversal, perpendicular

**Solving** (in this figure):
Working out the letter and every length from the labels, as a check shown under the parts: each span equals the sum of its parts, and parts with the same ticks are equal. Only numbers and expressions linear in one letter are read; a blank part follows from a span around it. Each part is drawn as long as its length, worked out this way, unless the teacher types the drawn lengths; none is drawn shorter than a fifth of the longest.
_Avoid_: Answer (fine in an example's answer key), check

### Tape diagrams

**Tape Diagram**:
A figure of one or more tapes stacked and lined up on the left, each a row of parts, with braces for totals, groups and differences: for word problems, ratios, fractions, percents and equations. Its generator is the Tape Diagram Generator.
_Avoid_: Bar model, strip diagram, fraction bar (all fine as search words, not as the name); bar graph (bars standing on a value axis)

**Tape**:
One long rectangle of a tape diagram, split into parts, with its name (Ava, Boys, Before) to its left. A diagram has one to five; a tape that is a single part is a whole, as the top strip of a two-row strip diagram is.
_Avoid_: Bar, strip, row

**Part** (on a tape):
One box of a tape, labeled with a number, typed math like x, 3/4 or 10%, a question mark, a blank line or nothing. It can be shaded light gray, blue or yellow, or with hatching, dots or cross-hatching that still show on a black-and-white copy.
_Avoid_: Segment, section, box, unit (a unit is any one of a tape's equal parts)

**Group** (on a tape):
A run of parts closed off by a thick line, with thin lines between the parts inside it: wholes split into fourths for fraction division, or groups of x and 9 for 4(x + 9). Set as a thick line every so many parts.
_Avoid_: Partition, subdivision, chunk

**Brace** (on a tape diagram):
A mark over or under a run of parts on one tape, or down the right side across tapes, with its own label: the total, a group of the divisor, the difference. It's drawn as a curly brace, or as a **box**: a bar right against the tape, exactly as wide as the parts it covers and as tall as a tape, sharing its edge with the tape, with its label inside and a shade like a part's (the whole bar of a bar model). Boxes go nearest the tape, curly braces beyond them; braces on the same side of a tape that overlap go in separate rows, the shorter nearer the tape. Down the right side, a brace or box sits just past the tapes it covers (the longest of them), not past every tape on the figure.
_Avoid_: Bracket, span (that's a segment addition figure's), total

**Drawn length** (on a tape diagram):
How long a part is drawn: its number when to scale, or the same for every part. A part with a letter, ? or nothing in it is drawn as long as the size typed for its label; or else at its real length when the figure settles it (each brace labeled with a number is the sum of its parts, and tapes stretched to the same length have equal totals, so 45 and ? under 120 draws ? as 75); or else as the average numbered part on a tape of two or more parts. Every part with the same label is the same length. Tapes share one unit length, or are each stretched to the same length.
_Avoid_: Width, scale (that's the to-scale choice), size

### Circles

**Circle** (the figure):
One circle with its center, points on it and lines between them, with the angles and arcs labeled for students: parts of a circle, central and inscribed angles, the circle theorems. Its generator is the Circle Generator. The circle is always drawn the same size; its **radius** (a length and unit, such as 6 cm) only sets the lengths the figure measures.
_Avoid_: Circle diagram, circle theorems (fine as search words), unit circle (that's a different figure)

**Center**:
The circle's center, named O unless the teacher changes it, with a dot that can be hidden. It can be joined like any point, but not moved.
_Avoid_: Origin, middle

**Point** (in this figure):
A place with an optional name, such as A, set by its **direction** from the center (0° to the right, counting counterclockwise, as the Angles Generator measures) and its distance from the center in radii. At a distance of 1 it's on the circle, anywhere else off it, inside or outside. Every point is added on the circle; dragged, a point on the circle slides round it (in 5° steps, 1° with Ctrl or Cmd held) until it's pulled a third of a radius away, and a point off it moves anywhere (its distance in quarter radii) and snaps back on within a tenth of a radius. An arc's popup can add a point in its middle.
_Avoid_: Vertex, dot (that's how it's drawn)

**Line** (in this figure):
A straight line joining two places (the center, points, touch points or midpoints), or a **tangent**. It's named by what it is: a **radius** (from the center to the circle), a **diameter** (circle to circle through the center), a **chord** (circle to circle), a **secant** (a chord run on past both ends, or any line crossing the circle twice as drawn), or just a line (from a point off the circle, not crossing it twice). Each end stops at its point or runs on past it, ending in a cap; an end running into the circle goes all the way through it first. A run-on end can instead run until it meets another line (two tangents to where they cross, say), and that line runs on to meet it too; where they meet is a crossing, which can be named. Lines are drawn from a point's popup ("Join to") or the left card. A line's label goes beside it by itself, and can be dragged across the line to the other side.
_Avoid_: Segment (alone), side, edge

**Tangent**:
A line touching the circle at one point. A tangent at a point on the circle is square to the radius there and runs on the same set length each way; either end can be cut back to where it touches. A tangent from a point outside the circle runs from that point to its **touch point**; a point has two, named on the page by where they touch (left and right, or top and bottom), and the popup draws none, either or both.
_Avoid_: Tangent line (fine), touching line

**Touch point**:
Where a tangent from a point outside the circle touches it. It can be named and joined like a point (a radius to it, say), but it moves with its point and tangent, and goes when the tangent does.
_Avoid_: Point of tangency (fine in teaching), contact point

**Midpoint**:
The middle of a line joining two places, such as a chord's. Clicking the middle of the line names it or draws a line from it to the center or a point (the line from the center square to a chord); midpoints aren't offered anywhere else, and a line from one is added with Add midpoint line, or from the midpoint's popup, and has its own row in the left card, "Midpoint of [AB] to [O]"; once joined or named it's a place on the figure, and the line's congruence ticks go on each half.
_Avoid_: Apothem (that's a regular polygon's), bisector

**Crossing** (in this figure):
Where two lines cross away from a point, or a line meets the circle away from a point (a run-on end through the circle, say). Nothing shows there until the teacher clicks it and names a point there.
_Avoid_: Intersection (fine in teaching)

**Angle** (in this figure):
The space between two neighboring lines at the center, a point or a crossing, labeled and marked as on a Parallel Lines and Transversal. It isn't shaded: enclosed areas are. A right angle's square comes on its own, at the first right angle in each place (where a triangle stands on a diameter, or a radius meets its tangent), until the teacher takes it off. Only the center has reflex angles (a reflex central angle); everywhere else, only angles up to 180° count.
_Avoid_: Central angle and inscribed angle as names in the figure (they're fine in teaching; every angle is edited the same way)

**Arc**:
The piece of the circle between two neighboring places on it (points, and where lines meet it). Its label is nothing, its measure in degrees, its length (from the radius) or text; it can carry congruence ticks and be drawn bold or in a color, to show an intercepted arc, or hidden, leaving the rest of the circle drawn (it shows faintly dashed while the figure is edited). An arc split by a point in the middle is labeled piece by piece.
_Avoid_: Curve, minor arc and major arc (an arc is always between neighboring places)

**Enclosed area**:
Any region the circle and the lines close off: a **sector** (between two radii and an arc), a **segment** (between a chord and an arc), a triangle of chords, or a piece where chords cross. Clicking inside one shades it in one of the shading colors. It keeps its shading while its points move, until a line is drawn across it. Lines' loose ends, and a tangent, close nothing off.
_Avoid_: Region, face, shape (that's a different figure)

**Measures** (in this figure):
The circle's circumference and area, and each shaded enclosed area's size (with its arc's angle and length when it runs along one arc, as a sector or segment does), worked out from the radius and shown on the page in terms of π and as a decimal. They're for the teacher and never printed in the figure.
_Avoid_: Answers, results, solutions

### Unit circles

**Unit Circle** (the figure):
A circle of radius 1 centered on the origin of a pair of axes, drawn one of two ways: as a chart, with a point at each angle of an angle family labeled with its degrees, radians, coordinates (cos θ, sin θ) and tan θ, or as one angle in standard position. Its generator is the Unit Circle Generator. A circle with chords, tangents and inscribed angles is a **Circle**.
_Avoid_: Trig circle, unit circle chart (fine as a search word, not as the name)

**Angle family**:
Which angles a chart has points at: the multiples of π/6 (30°), the multiples of π/4 (45°), both (the 16 special angles), or every 15°. A chart writes coordinates and tan θ only at the special angles, multiples of 30° and 45°, so in every 15° the angles between them have their degrees and radians only.
_Avoid_: Angle set, increments, special angles (that's the multiples of 30° and 45° alone)

**Label kind** (on a unit circle chart):
Degrees, radians, coordinates or tan θ. Each is shown, blank or hidden for the whole chart. Degrees and radians sit inside the circle along each point's spoke; coordinates and tan θ outside it.
_Avoid_: Label set, layer

**Switched label**:
A chart label clicked on the figure to the other of written and blank: a blank one in a kind that's shown, or a written one in a kind that's blank, so a fill-in chart can give a few values (the four on the axes, say) and leave the rest. It's kept by its kind's letter and its angle, like c45.
_Avoid_: Blank (alone; a whole kind can be blank), override, given

**Standard position**:
An angle drawn from the positive x-axis (its **initial side**) round to its **terminal side**, counterclockwise when it's positive and clockwise when it's negative, with a turn arrow from one to the other. Past 360° the arrow is a spiral that opens out by a step each turn, so every turn shows.
_Avoid_: Rotation (that's a transformation), direction (that's a ray's, on an Angles figure)

**Reference angle**:
The acute angle between the terminal side and the x-axis, never the y-axis, marked with an arc at the origin. An angle on an axis has none; under 90° it's the angle itself, so it isn't marked twice.
_Avoid_: Related angle, related acute angle (fine as search words)

**Reference triangle**:
The right triangle from the origin to the point on the terminal side and straight down (or up) to the x-axis, with its right angle on the x-axis. Its sides are labeled with their lengths, x, y and r, or blanks. On a chart, each special point's reference triangle is its spoke and a dashed leg.
_Avoid_: Special triangle (the 30-60-90 and 45-45-90 are reference triangles at 30°, 45° and 60°)

**Point** (on a unit circle):
Where the terminal side meets the circle, at (r cos θ, r sin θ), written exactly when it can be (5√3/2), as a rounded decimal when it can't. An angle can also be given by a point instead, like (−3, 4); its circle then goes through the point, with a radius of its distance from the origin.
_Avoid_: Terminal point (fine in teaching), coordinate pair

### Data displays

**Data set**:
The numbers a teacher types in one row to be displayed, such as 12, 15, 15, 18, 22, 30, with an optional name like "Class A". Several rows are drawn over the same axis to compare them.
_Avoid_: Data, list, values, series

**Box Plot**:
A figure of one or more data sets, each drawn as a box from Q1 to Q3 split at the median, with whiskers out to the ends, over one shared number line. Its generator is the Box Plot Generator.
_Avoid_: Box and whisker plot, box chart (fine as search words, not as the name)

**Five-number summary**:
The minimum, Q1, median, Q3 and maximum of a data set. Quartiles are the medians of the lower and upper halves, leaving out the median when the count is odd, as the TI-84 works them out. A teacher can type the five numbers instead of a data set. None is written on the figure unless the teacher gives it a part label, so the figure doesn't give answers away.
_Avoid_: Summary statistics, five statistics

**Outlier**:
A value more than 1.5 times the box's width beyond either end of the box, drawn as its own point with the whisker stopping at the last value that isn't one. Outliers are only drawn when the teacher turns them on; otherwise whiskers reach the minimum and maximum.
_Avoid_: Extreme value, anomaly

**Dot Plot**:
A figure of one data set as marks stacked over a number line, one mark for each value, so equal values make a column. The teacher types the values as a list or as a table of values and counts; both give the same figure. Its generator is the Dot Plot Generator.
_Avoid_: Line plot, dot diagram (fine as search words, not as the name; many US curricula call it a line plot); line graph (that joins points with lines)

**Mark** (on a dot plot):
What stands for one value on a dot plot: a dot, or an X as many line plots draw them. Marks over the same value stack upward from the line, and get smaller as the tallest column grows so the figure stays a printable size.
_Avoid_: Point, symbol, dot (when it may be an X)

**Count** (on a dot plot):
How many times a value appears, typed beside it in the table of values and counts, and the number of marks drawn over it. A value typed on two rows has its counts added together; a count of 0 draws no marks but still widens the line.
_Avoid_: Frequency (fine in teaching and as a search word), tally

**Scatter Plot**:
A figure of paired data as points on a graph, one for each pair, its x value across and its y value up, to show how two quantities go together. The teacher types the pairs as a table of x and y or pastes them as a list of pairs; both give the same figure. Its axes fit the data, with a step of room past it at each end, unless typed, and one that starts past 0 begins with a zig-zag break. Its generator is the Scatter Plot Generator.
_Avoid_: Scatter graph, scatter diagram, scattergram (fine as search words, not as the name); coordinate grid (that graphs equations and points typed one by one, on axes the teacher sets)

**Line of best fit**:
The straight line drawn through a scatter plot's points: the least-squares line through every point (as LinReg on a calculator works it out), or the teacher's own typed as y = mx + b. Its equation can be written below the graph, left as a blank line for students, or hidden; it runs across the graph past any breaks.
_Avoid_: Trend line, regression line, LSRL (fine as search words and in teaching), fit

**Correlation coefficient**:
r, how closely a scatter plot's points follow a straight line, from −1 to 1, written below the graph as r or r². It is worked out from every point typed, whether or not a line is drawn.
_Avoid_: Correlation (alone, for the number), R, r value

**Bar Graph**:
A figure of separate bars, one for each category (or one for each series in each category), whose lengths show values read off a numbered value axis. The bars stand up as columns or run sideways; a column graph is a bar graph with upright bars. Its generator is the Bar Graph Generator.
_Avoid_: Bar chart, column graph, column chart (fine as search words, not as the name); histogram (its bars touch, over a numbered axis)

**Category**:
One row of a bar graph's table, and the place along its category axis where that row's bars stand, named under them (or beside them, for sideways bars), such as Soccer. Categories are named, not numbered, and keep the order they were typed in.
_Avoid_: Group, label, x value

**Series**:
One column of a bar graph's table, named by its heading, such as Boys: a bar in every category, all filled alike and named in the key. With two or more series a category's bars stand side by side (a double bar graph) or stacked end to end.
_Avoid_: Data set (that's a row of numbers for a box plot), group, column (fine in speech)

**Error bar**:
A line through the end of a bar from its value minus a ± amount to its value plus it, with a short crossbar at each end unless the teacher takes them off. The teacher types each bar's ± amount (a standard error, a standard deviation, a range); the generator never works one out. Only side-by-side bars have them.
_Avoid_: Whisker (that's a box plot's), uncertainty bar, confidence interval (fine in teaching)

**Key**:
The list beside or under a figure pairing each fill with what it stands for, such as each series of a bar graph; on a stem-and-leaf plot, the example under it that says what a stem and leaf stand for, such as 3 | 4 = 34 cm.
_Avoid_: Legend (fine as a search word)

**Fill**:
How a bar is colored in: one of the graph inks, or a black-and-white fill (gray, white, hatching, dots, cross-hatching) that still tells the series apart once photocopied. A figure's look gives the series fills in turn, and the teacher can pick one for any series.
_Avoid_: Pattern, shading (that's an angle's or a region's), color (for the black-and-white ones)

**Stem-and-Leaf Plot**:
A figure of a data set written as numbers: a column of stems down the left, a line, and each value's leaf written across its stem's row in even columns, so the rows' lengths compare like bars, with a key under it such as 3 | 4 = 34. Back-to-back, two data sets share the stems, one set's leaves running left and the other's right. Its generator is the Stem-and-Leaf Plot Generator.
_Avoid_: Stem and leaf diagram, stemplot (fine as search words, not as the name)

**Stem**:
Every digit of a value before its leaf, written once for its row, such as 3 for 34, 2 for 2.3, or −0 for −4. Every stem from the lowest to the highest has a row, even an empty one. Split stems take two rows each (leaves 0–4, then 5–9) or five; a negative stem's rows run the other way, so the plot always reads from the smallest value to the largest.
_Avoid_: Row (a split stem has several), category

**Leaf**:
A value's digit at the leaf unit, written on its stem's row. The leaf unit is the last digit typed unless the teacher picks one, and digits past it are cut off, not rounded. Leaves go in order outward from the stem (so a negative stem's biggest digit comes first), or as typed.
_Avoid_: Last digit (fine in speech), unit digit

**Pie Chart**:
A circle cut into sectors, one for each category, each sector's angle the category's share of the whole times 360°. The sectors run clockwise from 12 o'clock in the order typed, or largest first. Values are counts, percents or degrees. Whatever isn't drawn (values left empty, or values that fall short of the whole) is one empty sector at the end. Its generator is the Pie Chart Generator.
_Avoid_: Circle graph, pie graph (fine as search words, not as the name)

**Sector (of a pie chart)**:
The slice of a pie chart for one category, between two radii. Its label is inside it where it fits, or outside with a short leader line, and says its name, value, percent, angle or fraction, or two of them; a sector's own label can be a blank line or a letter (x°) for students to work out.
_Avoid_: Slice, wedge, segment (a segment is cut off by a chord)

**Histogram**:
A figure of touching bars over a numbered axis, one bar per bin, whose heights show how many values fall in each bin (with unequal bins, their areas, over a frequency density axis). Its generator is the Histogram Generator.
_Avoid_: Bar graph (bars there are separate categories), column chart

**Bin**:
One stretch of the histogram's axis, such as 10 to 20, numbered at its edges. A value on an edge belongs to the bin that starts there (10 ≤ x < 20), unless the teacher picks the bin that ends there (10 < x ≤ 20). Bins come from a data set with a start and bin width, or are typed with their counts as a frequency table, where a bin typed as an inequality says which end it holds. Whole-number bins like 10–19 are read as their edges, so 10–19, 20–29 leave a gap; the generator offers 9.5–19.5, 19.5–29.5 instead. On the page they're bins; class, class interval and class width are the same words in UK textbooks.
_Avoid_: Interval, class, bucket, range (a range is an axis's From, To and Step)

**Frequency**:
How many values fall in a bin: the height of its bar, read off the histogram's vertical axis.
_Avoid_: Count (fine in speech), tally

**Cumulative Frequency Graph**:
A figure of running totals over a numbered axis: a point at each bin's upper bound for the number of values up to it, starting from 0 at the lowest bound, joined by a smooth curve or straight lines. The vertical axis is cumulative frequency, or cumulative percent of n. Its generator is the Cumulative Frequency Graph Generator.
_Avoid_: Ogive, cumulative frequency curve, cumulative frequency polygon (fine as search words, not as the name)

**Cumulative table**:
A table of upper bounds, each with its cumulative frequency (the running total of values up to it), as many questions give the data for a cumulative frequency graph. Typed instead of a frequency table, its totals never go down.
_Avoid_: Running total table, cumulative frequency table (fine in speech)

**Reading**:
A value read off a cumulative frequency graph with dashed lines: across from a cumulative frequency to the join and down to the horizontal axis (the median from n/2, the quartiles from n/4 and 3n/4, a percentile), or up from a value and across. It's read where the lines meet the join as drawn, to a tenth of a block, and its value is written at the axis, left as a blank line for students, or left off.
_Avoid_: Estimate (fine in teaching), interpolation, guide line

**Frequency density**:
A bin's frequency divided by its width, the height of its bar on a histogram with unequal bins, so each bar's area stands for its frequency. The Histogram Generator chooses it for unequal bins; a frequency axis can still be picked, with a warning.
_Avoid_: Density (alone, fine in speech), frequency per unit

**Frequency polygon**:
A line through the middle of the top of each histogram bar, drawn over the bars or alone, and closed down to the axis half a bin past each end unless the teacher leaves it open.
_Avoid_: Line graph (points joined across a coordinate grid), frequency curve

**Axis break**:
A zig-zag on the horizontal axis between the corner and the first bin, when the axis starts past 0, so data like heights from 150 to 190 cm don't need an empty stretch from 0.
_Avoid_: Broken axis, squiggle, axis jump

**Line plot**:
A number line with a mark stacked above each value of a data set, as grades 3–6 use the name. No generator makes one yet.
_Avoid_: Dot plot is the same figure; line graph (points joined across a coordinate grid) is a different one

**Two-Way Table**:
A table of counts for two ways of sorting the same people or things: the categories of one down the side (Year 7, Year 8), the categories of the other across the top (Walk, Bus, Car), and in each cell how many are in both. Each variable can have a title, written above the headings and beside the row names, or both in a corner split by a diagonal. Its generator is the Two-Way Table Generator.
_Avoid_: Contingency table, two-way frequency table (fine as search words, not as the name); frequency table (one variable)

**Total**:
A cell of a two-way table that adds up others: each row's total in the Total column, each column's total in the Total row, and the grand total where they meet. Totals are typed like any other cell, or filled in by Work out totals.
_Avoid_: Sum, marginal (fine in teaching), subtotal

**Missing value**:
A cell of a two-way table left for students: left empty, so it's blank on the figure, or typed as a letter like x, written as typed. A missing value can be worked out when its row or column has no other gap, repeated until nothing changes; the generator says which can and what each one is.
_Avoid_: Hidden value (nothing is typed and then hidden), gap (fine in speech), unknown

**Relative frequency**:
A count divided by a total. On a histogram it's a bin's frequency as a share of n, the total of all the frequencies, as a decimal or a percent. In a two-way table it's a cell divided by the grand total (a joint relative frequency), by its row's total, or by its column's total (a conditional relative frequency), written as a decimal, a percent or a fraction in lowest terms; the totals then show the matching shares, and a row's (or column's) total is 1, or 100%.
_Avoid_: Proportion, percentage frequency, probability (fine in teaching), percentage table

**Venn Diagram**:
A figure of one, two or three equal circles, each a set, inside a box for the universal set, with something written in each region and any regions shaded. Two sets overlap, sit apart (mutually exclusive) or one sits inside the other (a subset); three always overlap. Its generator is the Venn Diagram Generator.
_Avoid_: Set diagram, circle diagram

**Set**:
One circle of a Venn diagram, named outside it by a letter (A, B, C) or a word (Football). In sets mode it's a list of members typed by the teacher; a repeated member is another copy, so prime factors (2, 2, 3) sort as they should.
_Avoid_: Group, category (that's a bar graph's), circle (fine in speech)

**Universal Set**:
Everything a Venn diagram is about, drawn as the box round the circles and named in its top left corner: U (the default), ξ (as GCSE writes it), S, ε, a word or nothing. In sets mode its members are typed as a list or a range like 1-20; left empty, it's just the sets' own members.
_Avoid_: Universe, sample space (fine in teaching), rectangle

**Region**:
The part of a Venn diagram inside exactly some of the sets and outside the rest, such as A only (A ∩ B′) or neither: four for two overlapping sets, eight for three, outside included. In text mode each holds what's typed for it, numbers, letters or words, split at its commas one piece to a line (as in red flesh, mushy, savory); in sets mode, the elements that belong there, written in rows round its middle; one left empty is drawn empty, or with a blank line when the teacher asks for one. Clicking a region on the figure fills it in or shades it. A shaded region is filled with a tint, gray or a black-and-white pattern, under the circles' outlines.
_Avoid_: Section, area (that's a shape's measure), zone, part

### Normal curves

**Normal Curve**:
A figure of the bell-shaped curve of a normal distribution over one horizontal axis, from a mean and standard deviation, with a tick at each standard deviation from the mean (to 3 or 4 either side). Its generator is the Normal Curve Generator.
_Avoid_: Bell curve, normal distribution, Gaussian (fine as search words, not as the name)

**SD line**:
A dashed or solid line from an SD tick up to the curve, at the mean and at each standard deviation either side. The numbers under the ticks are in one or two rows: values, z-scores, μ ± σ, or blank lines for students.
_Avoid_: Standard deviation marker, gridline

**Shaded region**:
The area under a normal curve left of a bound, right of one, between two, or outside two (both tails), filled down to the axis along the curve as drawn. Its bounds are typed as values or z-scores, or worked out from its area as invNorm does (a middle or outer area split evenly either side of the mean). Its area is written on it as a probability (to 4 decimal places) or a percent, as a blank line, or not at all, and its bounds are written under the axis, where they take the place of any SD number in their way. Not a Venn diagram's region.
_Avoid_: Probability area, tail (fine for one outside the mean), region (alone, that's a Venn diagram's)

**Section percent**:
The share of a normal curve's area between two neighboring SD lines, written in its section (or over it when it's too thin): rounded as the empirical rule gives it (34%, 13.5%, 2.35%, and 0.15% past 3 standard deviations) or exact to two decimal places.
_Avoid_: Empirical rule label, 68–95–99.7 (that's the rule, the sum of sections)

**Marked value**:
A dotted line from the axis up to a normal curve at a value the teacher types, with its value, its z-score, its percentile rank (2nd, 84th, <1st, >99th), the teacher's own text or a blank line over the curve.
_Avoid_: Marker, point (a normal curve has no plotted points)

### Tree diagrams

**Tree diagram**:
A probability tree: a figure showing every way a sequence of events can turn out, each event's outcomes branching from every outcome before it, with probabilities on the branches. Every node in a stage branches into the same outcomes. Its generator is the Tree Diagram Generator.
_Avoid_: Probability tree (fine as a search word, not as the name), decision tree, factor tree

**Stage**:
One event in a tree diagram's sequence, such as a coin flip, a spin or a draw from a bag, drawn as one column of branches (one row when the tree grows downward). It may have a stage title over it, like 1st draw.
_Avoid_: Level, round, trial, event column

**Outcome**:
One result a stage can have, such as H or Red, written at the end of its branch. Each stage's outcomes are typed once and repeat under every node.
_Avoid_: Choice, option, result

**Branch**:
The line from a node to one of its outcomes, with that outcome's probability given the path before it, written as typed (3/7 stacked, 0.4 as a decimal). In a stage marked the same on every branch, each outcome has one probability wherever it appears; otherwise each branch has its own, as for drawing without replacement.
_Avoid_: Edge, arm, line

**Path**:
One route from the start to a leaf: one way the whole sequence turns out, named by its outcomes (H, Red, or HR). Its probability is the product of its branches', written as a fraction in lowest terms when every branch's is a fraction.
_Avoid_: Leaf outcome, final outcome, combination

**Outcome column**:
The list beside the leaves giving each path's name and probability, one line per leaf (an outcome row under the leaves when the tree grows downward).
_Avoid_: Outcome list, results table, sample space list

**Blank** (on a tree diagram):
A label drawn as a blank line for students to fill in. A probability left empty is a blank, and clicking any label on the figure makes it one; a whole kind of label (outcomes, probabilities, path names, path probabilities) can be shown, blanked or hidden. A hidden label isn't drawn at all.
_Avoid_: Missing value, gap, hidden label

### 3D shapes

**3D Shape**:
Any of the three-dimensional figures below — a prism, cylinder, pyramid, cone or sphere — drawn to scale from the measures the teacher gives and labeled for students. Each has its own generator; the words in this section belong to all of them. A 3D shape isn’t a **Shape**, which is flat.
_Avoid_: Solid (fine as a search word), 3D figure, volume diagram, shape (alone)

**Prism**:
A 3D shape with two matching bases joined by flat sides: a rectangle (a box), a right or isosceles triangle, or a regular polygon of 3 to 8 sides. It stands on its base or lies on its side; a triangular prism lies down unless the teacher stands it up. Its generator is the Prism Generator.
_Avoid_: Box (fine as a search word), cuboid

**Cylinder**:
A 3D shape with two matching circles joined by a curved side. Its generator is the Cylinder Generator.
_Avoid_: Can, tube

**Pyramid**:
A 3D shape with a base, a rectangle or a regular polygon, whose sides meet at a tip. Its generator is the Pyramid Generator.
_Avoid_: Tetrahedron (fine as a search word)

**Cone**:
A 3D shape with a circle for its base and a curved side that meets at a tip. Its generator is the Cone Generator.

**Sphere**:
A 3D shape that is round all over, every point on it the same distance from its middle. Its generator, the Sphere Generator, also draws a **hemisphere**: half a sphere, its flat face down like a dome or up like a bowl.
_Avoid_: Ball, half sphere

**Oblique**:
A 3D shape that leans: its top slides sideways from above its base, so its side edges slant and its height is shorter than them. The opposite, standing straight up, is **right**, as in right prism.
_Avoid_: Slanted, tilted, leaning, skewed

**Hidden edge**:
An edge a viewer couldn't see through the front of a 3D shape, drawn dashed. Hidden edges can be turned off to leave only the outline.
_Avoid_: Back edge, dotted edge, invisible line

**Height** (of a 3D shape):
The straight-up distance from a 3D shape's base to its top or tip, drawn dashed with a right-angle square where it meets the base. On an oblique shape it lands outside the shape, so the base's line is extended out to meet it. It can be shown or hidden.
_Avoid_: Altitude, perpendicular height (fine in a label), vertical

**Slant height**:
On a right pyramid or cone, the distance from the tip down the middle of a sloping face (on a cone, down its side) to the base's edge.
_Avoid_: Slant, lateral height, side length

**Lean**:
How far an oblique shape's top slides sideways past its base, measured along the base's extended line. Any two of the height, the lean and the slanted side edge are enough; the third is worked out.
_Avoid_: Offset, shift, overhang

### Unit cubes

**Unit cube**:
A cube one unit long on every edge, the thing students count to find a volume. The Unit Cubes Generator draws a box built of them, from 1 to 10 cubes each way, in the Prism Generator's view, every face solid so it hides what's behind it.
_Avoid_: Block, cubie, cube (alone, which is a 3D shape)

**Fill** (of a box of unit cubes):
Which cubes are drawn: full (every cube), partly filled (the box's outline with its bottom layers filled and a column up the front left corner showing the height) or along the edges (the outline with one row of cubes along the length, width and height). A box that isn't full has its hidden edges dashed.
_Avoid_: Mode, style, packing

**Layer**:
One level of cubes across the whole bottom of a box, length × width cubes. A partly filled box fills one or more layers from the bottom.
_Avoid_: Floor, level, slice

**Counted rows**:
The row of cubes along the front bottom edge (the length), the row going back along the bottom right edge (the width) and the column up the front left edge (the height), beside the three labeled edges. They can be tinted blue so students see which cubes were counted.
_Avoid_: Highlighted edges, edge cubes

**Edge labels** (of a box of unit cubes):
One choice for all three edges: each edge's cube count (4 cubes), its length in a unit (4 cm, each cube one unit long), or nothing. Any edges can instead be left for students to find, shown as a blank line or a question mark; the answer key gives them.
_Avoid_: Per-edge labels, dimension labels

### Composite 3D shapes

**Composite 3D Shape**:
A 3D figure made of simpler 3D shapes joined face to face, such as an L-shaped block of two boxes, a house (a triangular prism on a box) or an ice cream cone (a hemisphere on a cone), drawn to scale and labeled for volume and surface area questions. Its editor is the Composite 3D Shape Editor. It's the three-dimensional cousin of a **Composite Shape**, which is flat.
_Avoid_: Composite solid, compound shape, 3D composite, composite figure (all fine as search words, not as the name)

**Piece** (of a composite 3D shape):
One of the 3D shapes a composite 3D shape is built from (a box, triangular prism, cylinder, half cylinder, cone, square pyramid, sphere or hemisphere): the first piece, or one dragged onto a flat face of a piece already there, where it lines up with that face's middle, sits flush with one of its edges, or steps a half unit at a time along it. It's turned a quarter at a time, and can be dragged onto another face later. Pieces never float free or sink into one another.
_Avoid_: Part (a part is what carries a label), component, object, solid, shape (alone)

**Half cylinder**:
A cylinder cut in half along its length, lying on its flat side like a treasure chest's lid, or stood on one of its half circles. It can be a piece or a hole (an arch).
_Avoid_: Half-pipe, semicylinder (fine as a search word)

**First piece**:
The piece a composite 3D shape starts from, which every other piece is attached onto, directly or through other pieces.
_Avoid_: Base (a 3D shape's base is one of its faces), root, main shape

**Hole** (in a composite 3D shape):
A piece taken away from a composite 3D shape instead of added to it, such as a cylinder drilled through a box or a cone carved out of a cylinder. It goes straight in from a face, all the way through or to a depth the teacher types. Not the hole on a graph or number line, which is a point left out.
_Avoid_: Cut-out, void, subtraction, negative piece

**Seam** (on a composite 3D shape):
Where two pieces meet. Where the surface bends there, as where a cone sits on a cylinder, it's an edge like any other and is drawn. Where the two pieces' faces are flush, as along the join of an L-shaped block, it isn't drawn, so students find the split themselves, unless the teacher turns seams on.
_Avoid_: Join, shared face, boundary

### Nets

**Net**:
A 3D shape unfolded flat, every face joined to another along an edge, so it folds back up into the shape: a cube in one of its 11 nets, a prism, a pyramid, a cylinder or a cone, drawn to scale from the same measures the 3D shape generators take. Its generator is the Net Generator. A net isn’t a **Shape**; each of its faces is.
_Avoid_: Pattern, template (fine as search words), unfolding, flat pattern

**Face** (of a net):
One flat piece of a net: a rectangle, triangle or polygon, a cylinder’s or cone’s circle, or a cone’s **sector**, its curved side unrolled into part of a circle with the slant height for its radius. Faces can be named A, B, C … in reading order, have their areas written in them, and be tinted so faces of the same shape and size share a color.
_Avoid_: Side (that’s a face’s edge on a flat shape), panel, piece

**Fold line**:
An edge two faces share on the net, folded when it’s made up; dashed unless the teacher wants it solid. An edge with a glue tab on it is a fold line too, between its face and the tab.
_Avoid_: Crease, hinge, dotted line

**Cut edge**:
An edge round the outside of a net, solid and thicker. Each of a polyhedron’s cut edges meets one other when the net is folded; a cylinder’s or cone’s circle meets the edge it touches.
_Avoid_: Outline, border, boundary

**Glue tab**:
A gray trapezoid out from one of each pair of cut edges that meet when the net is folded, for students to cut the net out and glue it up; a circle gets teeth round it instead. A tab only goes where it doesn’t lie over a face or another tab. The net prints to fit the page, not to an exact size.
_Avoid_: Flap, tab (alone)

**Cube net**:
One of the 11 ways six squares can be joined so they fold into a cube, numbered 1 to 11: six with a row of four squares (net 1 is the cross), three with a row of three under two, the staircase, and two rows of three.
_Avoid_: Hexomino (fine as a search word)

### Mapping diagrams

**Mapping diagram**:
A figure of two lists side by side, the inputs on the left and the outputs on the right, each in an oval (or a box, or nothing) under its title, with an arrow from each input to each output it maps to. It shows a function, or a relation that isn't one. Its generator is the Mapping Diagram Generator.
_Avoid_: Arrow diagram, mapping (fine as search words, not as the name)

**Input**, **Output**:
One item on a mapping diagram's left side, or its right. Each is a number, math like 2x or 1/2, or a word, typed or pasted as a list, and shown once however often it's typed. The sides are titled Input and Output unless the teacher writes something else, such as x and y.
_Avoid_: Domain and range (a graphed line's domain and an axis's range are different things here), element, value

**Arrow** (on a mapping diagram):
A straight line with an arrowhead from one input to one output, saying that input maps to it. It's kept by what its two ends say, so reordering a list keeps it. An input can have several arrows, or none, for students to draw.
_Avoid_: Line, connection, link

**Function** (on a mapping diagram):
A mapping diagram where every input has exactly one arrow. The generator tells the teacher whether theirs is one, and why not (an input with two outputs, or one with none), but never writes it on the figure.
_Avoid_: Well-defined, valid

### Tables of values

**Table of Values**:
A figure of x-values and the y-value for each, in a table that runs across (an x row over a y row) or down (an x column beside a y column), each headed x and y, Input and Output, or the teacher's own words. Its values come from a rule or are typed as pairs. Its generator is the Table of Values Generator.
_Avoid_: Function table, input-output table, in-out table, T-chart, x-y table (all fine as search words, not as the name); two-way table (counts sorted two ways)

**Rule** (on a table of values):
The equation the y-values come from, typed in x as y = 2x + 1 (y = can be left off, and f(x) = reads as y =), worked out at each x-value. It can be written above the table, left as a blank line after y = for students to find, or left off. Its worked-out values are written as whole numbers and fractions in lowest terms (or multiples of π, when the x-values are), or as decimals; anything else is rounded, and where the rule has no value it's written undefined.
_Avoid_: Function (fine in teaching), formula, equation (that's a coordinate grid's or number line's row)

**x-values**:
The numbers a table of values works its rule out at: a range (From, To and Step, written as the range is typed, in fractions, π or degrees) or a list typed as the teacher wants them written. A table holds up to 20.
_Avoid_: Inputs (that's a mapping diagram's), domain, x column

**Pair** (on a table of values):
One x-value and its y-value, typed when the table is Typed rather than from a rule. Either can be a number, math or words (Figure 1), and either can be left empty.
_Avoid_: Ordered pair (fine in teaching), point, row

**Blank** (on a table of values):
A value left empty for students: clicked on the figure, set by Blank every y, or typed empty. Each one's value is worked out where it can be (what the rule gives, or, in a typed table, the value on the line the other pairs are on) and listed for the teacher, named by the headings: y when x = 3.
_Avoid_: Missing value (that's the list of them), hidden value, gap

**Pattern** (on a table of values):
What the panel says the pairs do: linear, with its rate of change (and, for typed pairs, the line y = mx + b), not linear, or not a function when an x-value has two y-values. It's never written on the figure.
_Avoid_: Trend, relationship, slope (fine in teaching)

### Network diagrams

**Network** (network diagram):
Vertices joined by edges, drawn by hand in the Network Diagram Editor for graph theory and decision math: degree, Euler trails, spanning trees and shortest paths. Two vertices can be joined by several edges (**multiple edges**), and an edge can join a vertex to itself (a **loop**). Where the vertices sit means nothing; the teacher drags them about until the network reads clearly. The editor's sidebar lists each vertex's **degree** (how many edge ends meet it, so a loop counts 2) and which are odd.
_Avoid_: Graph (fine in teaching and as a search word, but on this site a graph is drawn on axes), node diagram

**Vertex** (in a network):
A dot in a network, with a name beside it. A click on the board with the Add vertex tool adds one, named with the first free letter of A, B, C… (then AA, AB…); the name can be changed to any short word, or left empty. Its name is placed round it in the widest gap between its edges and loops, with a little room to spare; at a busy vertex it moves a little further out rather than crowd a line.
_Avoid_: Node, point, dot (a shape has vertices too, named the same way, but they are its corners)

**Edge** (in a network):
A line joining two vertices, made with the Connect tool by clicking one vertex and then the other (or dragging from one to the other). It's straight, except where two vertices are joined by several edges: those bow apart as gentle arcs. It can have a **weight** (a number or a little math, such as 12 or x + 3), placed beside its middle in clear space, run one way, with an arrowhead at its end touching the vertex it points to, and be dashed or **highlighted**.

**Loop** (in a network):
An edge from a vertex back to itself, made with the Connect tool by clicking the vertex twice. It's drawn as a small round loop off the vertex, pointing into the widest gap between its other edges, with its weight just beyond it. Two loops at one vertex take two gaps, or share a wide one side by side, and a loop narrows to fit a tight gap. One way, it runs clockwise or counterclockwise. It adds 2 to the vertex's degree.
_Avoid_: Self-edge, cycle (that's a route)

**Tool** (in the Network Diagram Editor):
What a click on the board does: Select (click a vertex or edge to change it in the sidebar, drag a vertex to move it), Add vertex, or Connect. Picked in the sidebar, or with V, A and C.
_Avoid_: Mode (fine, but the editor says tool)
_Avoid_: Arc, link, branch (that's a tree diagram's), side (that's a shape's)

**Highlighted edge**:
An edge drawn thick, to pick out a spanning tree, a route or a path among the rest. It's thickness, not color, so it survives a photocopier.
_Avoid_: Bold edge, selected edge (selection is only the editor's, never printed)
