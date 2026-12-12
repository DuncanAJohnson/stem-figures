// What an example figure is: one generator's settings, with the words a
// teacher would search for it by. The settings types are imported as types
// only, so the gallery on a generator page doesn't pull in every generator.

import type { Settings as ShapeSettings } from '$lib/generators/3d-shape/settings'
import type { Settings as BarGraphSettings } from '$lib/generators/bar-graph/settings'
import type { Settings as BoxPlotSettings } from '$lib/generators/box-plot/settings'
import type { Settings as CircleSettings } from '$lib/generators/circle/settings'
import type { Settings as GridSettings } from '$lib/generators/coordinate-grid/settings'
import type { Settings as CongruentSettings } from '$lib/generators/congruent-triangles/settings'
import type { Settings as DotPlotSettings } from '$lib/generators/dot-plot/settings'
import type { Settings as DoubleNumberLineSettings } from '$lib/generators/double-number-line/settings'
import type { Settings as CumulativeSettings } from '$lib/generators/cumulative-frequency/settings'
import type { Settings as HistogramSettings } from '$lib/generators/histogram/settings'
import type { LengthSettings } from '$lib/generators/length-reading/settings'
import type { Settings as MappingSettings } from '$lib/generators/mapping-diagram/settings'
import type { Settings as NetSettings } from '$lib/generators/net/settings'
import type { Settings as NormalCurveSettings } from '$lib/generators/normal-curve/settings'
import type { Settings as NumberLineSettings } from '$lib/generators/number-line/settings'
import type { Settings as PieChartSettings } from '$lib/generators/pie-chart/settings'
import type { ProtractorSettings } from '$lib/generators/protractor/settings'
import type { Settings as PolarGraphSettings } from '$lib/generators/polar-graph/settings'
import type { Settings as PolygonSettings } from '$lib/generators/regular-polygon/settings'
import type { Settings as ScatterPlotSettings } from '$lib/generators/scatter-plot/settings'
import type { Settings as SegmentAdditionSettings } from '$lib/generators/segment-addition/settings'
import type { Settings as SimilarFiguresSettings } from '$lib/generators/similar-figures/settings'
import type { Settings as StemAndLeafSettings } from '$lib/generators/stem-and-leaf/settings'
import type { Settings as TableOfValuesSettings } from '$lib/generators/table-of-values/settings'
import type { Settings as TapeDiagramSettings } from '$lib/generators/tape-diagram/settings'
import type { Settings as TreeDiagramSettings } from '$lib/generators/tree-diagram/settings'
import type { Settings as TriangleSettings } from '$lib/generators/triangle/settings'
import type { Settings as TriangleCentersSettings } from '$lib/generators/triangle-centers/settings'
import type { Settings as TwoWayTableSettings } from '$lib/generators/two-way-table/settings'
import type { Settings as UnitCubesSettings } from '$lib/generators/unit-cubes/settings'
import type { Settings as UnitCircleSettings } from '$lib/generators/unit-circle/settings'
import type { Settings as VennSettings } from '$lib/generators/venn-diagram/settings'
import type { Settings as QuadrilateralSettings } from '$lib/shapes/quadrilateral/settings'

/** Each generator's settings, by generator id. */
export interface SettingsById {
  'coordinate-grid': GridSettings
  'polar-graph': PolarGraphSettings
  'number-line': NumberLineSettings
  'double-number-line': DoubleNumberLineSettings
  'triangle': TriangleSettings
  'congruent-triangles': CongruentSettings
  'triangle-centers': TriangleCentersSettings
  'rectangle': QuadrilateralSettings
  'parallelogram': QuadrilateralSettings
  'trapezoid': QuadrilateralSettings
  'kite': QuadrilateralSettings
  'regular-polygon': PolygonSettings
  'similar-figures': SimilarFiguresSettings
  'prism': ShapeSettings
  'unit-cubes': UnitCubesSettings
  'cylinder': ShapeSettings
  'pyramid': ShapeSettings
  'cone': ShapeSettings
  'sphere': ShapeSettings
  'net': NetSettings
  'box-plot': BoxPlotSettings
  'dot-plot': DotPlotSettings
  'scatter-plot': ScatterPlotSettings
  'segment-addition': SegmentAdditionSettings
  'bar-graph': BarGraphSettings
  'stem-and-leaf': StemAndLeafSettings
  'cumulative-frequency': CumulativeSettings
  'two-way-table': TwoWayTableSettings
  'histogram': HistogramSettings
  'normal-curve': NormalCurveSettings
  'venn-diagram': VennSettings
  'tree-diagram': TreeDiagramSettings
  'pie-chart': PieChartSettings
  'mapping-diagram': MappingSettings
  'table-of-values': TableOfValuesSettings
  'tape-diagram': TapeDiagramSettings
  'length-reading': LengthSettings
  'protractor': ProtractorSettings
  'circle': CircleSettings
  'unit-circle': UnitCircleSettings
}

export type ExampleGeneratorId = keyof SettingsById

/** Some of a setting's value: a row of a list can give only the fields that
 *  differ from a new row's, which the generator fills in. */
type Given<T> = T extends (infer R)[] ? Given<R>[] : T extends object ? { [K in keyof T]?: Given<T[K]> } : T

/** One example as written in ./examples.ts. */
export interface ExampleSpec<G extends ExampleGeneratorId = ExampleGeneratorId> {
  /** the page's and the image's name, in keywords: "right-triangle-with-legs-3-and-4" */
  slug: string
  /** the page's heading, as a teacher would search for it */
  title: string
  /** the image's alt text: what it shows, labels included */
  alt: string
  /** two to four sentences saying exactly what the figure shows */
  caption: string
  /** the settings that differ from the generator's defaults */
  settings: Given<Partial<SettingsById[G]>>
}

/** An example with where it lives. */
export interface Example extends Omit<ExampleSpec, 'settings'> {
  generator: ExampleGeneratorId
  settings: Record<string, unknown>
  /** the example's page, e.g. "/triangle/examples/right-triangle-with-legs-3-and-4" */
  path: string
  /** the image, in static/, e.g. "/examples/triangle/right-triangle-with-legs-3-and-4.png" */
  image: string
  /** the image's size in pixels, from scripts/snapshot-examples.mjs (0 until it has run) */
  width: number
  height: number
}
