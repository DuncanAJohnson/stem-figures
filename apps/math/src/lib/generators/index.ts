// Every generator on the site. Their names, addresses and search words are
// in the STEM Figures catalog ($shared/catalog), with every other site's;
// here each gets the component drawing its directory preview. Page titles,
// the sitemap and the top bar read GENERATORS.

import type { Component } from 'svelte'
import { generatorsOn } from '$shared/catalog/index.js'
import { SITE_ID } from '$lib/site/config.js'
import AnglesPreview from './angles/Preview.svelte'
import BarGraphPreview from './bar-graph/Preview.svelte'
import UnitCubesPreview from './unit-cubes/Preview.svelte'
import TwoWayTablePreview from './two-way-table/Preview.svelte'
import BoxPlotPreview from './box-plot/Preview.svelte'
import CirclePreview from './circle/Preview.svelte'
import CumulativeFrequencyPreview from './cumulative-frequency/Preview.svelte'
import CompositeShapePreview from '$lib/editors/composite-shape/Preview.svelte'
import Composite3DShapePreview from '$lib/editors/composite-3d/Preview.svelte'
import TransformationsPreview from '$lib/editors/transformations/Preview.svelte'
import NetworkDiagramPreview from '$lib/editors/network-diagram/Preview.svelte'
import ConePreview from './cone/Preview.svelte'
import CongruentTrianglesPreview from './congruent-triangles/Preview.svelte'
import CoordinateGridPreview from './coordinate-grid/Preview.svelte'
import PolarGraphPreview from './polar-graph/Preview.svelte'
import CylinderPreview from './cylinder/Preview.svelte'
import DotPlotPreview from './dot-plot/Preview.svelte'
import DoubleNumberLinePreview from './double-number-line/Preview.svelte'
import HistogramPreview from './histogram/Preview.svelte'
import KitePreview from './kite/Preview.svelte'
import LengthReadingPreview from './length-reading/Preview.svelte'
import MappingDiagramPreview from './mapping-diagram/Preview.svelte'
import NetPreview from './net/Preview.svelte'
import NormalCurvePreview from './normal-curve/Preview.svelte'
import NumberLinePreview from './number-line/Preview.svelte'
import ParallelLinesPreview from './parallel-lines/Preview.svelte'
import ParallelogramPreview from './parallelogram/Preview.svelte'
import PieChartPreview from './pie-chart/Preview.svelte'
import PrismPreview from './prism/Preview.svelte'
import ProtractorPreview from './protractor/Preview.svelte'
import PyramidPreview from './pyramid/Preview.svelte'
import RectanglePreview from './rectangle/Preview.svelte'
import RegularPolygonPreview from './regular-polygon/Preview.svelte'
import ScatterPlotPreview from './scatter-plot/Preview.svelte'
import SegmentAdditionPreview from './segment-addition/Preview.svelte'
import SimilarFiguresPreview from './similar-figures/Preview.svelte'
import SpherePreview from './sphere/Preview.svelte'
import StemAndLeafPreview from './stem-and-leaf/Preview.svelte'
import TableOfValuesPreview from './table-of-values/Preview.svelte'
import TapeDiagramPreview from './tape-diagram/Preview.svelte'
import TrapezoidPreview from './trapezoid/Preview.svelte'
import TreeDiagramPreview from './tree-diagram/Preview.svelte'
import TrianglePreview from './triangle/Preview.svelte'
import TriangleCentersPreview from './triangle-centers/Preview.svelte'
import UnitCirclePreview from './unit-circle/Preview.svelte'
import VennDiagramPreview from './venn-diagram/Preview.svelte'

/** Each generator's directory preview, by id. */
export const PREVIEWS: Record<string, Component> = {
  'coordinate-grid': CoordinateGridPreview,
  'polar-graph': PolarGraphPreview,
  'number-line': NumberLinePreview,
  'double-number-line': DoubleNumberLinePreview,
  'triangle': TrianglePreview,
  'congruent-triangles': CongruentTrianglesPreview,
  'triangle-centers': TriangleCentersPreview,
  'rectangle': RectanglePreview,
  'parallelogram': ParallelogramPreview,
  'trapezoid': TrapezoidPreview,
  'kite': KitePreview,
  'regular-polygon': RegularPolygonPreview,
  'similar-figures': SimilarFiguresPreview,
  'angles': AnglesPreview,
  'parallel-lines': ParallelLinesPreview,
  'segment-addition': SegmentAdditionPreview,
  'circle': CirclePreview,
  'unit-circle': UnitCirclePreview,
  'prism': PrismPreview,
  'unit-cubes': UnitCubesPreview,
  'cylinder': CylinderPreview,
  'pyramid': PyramidPreview,
  'cone': ConePreview,
  'sphere': SpherePreview,
  'net': NetPreview,
  'box-plot': BoxPlotPreview,
  'dot-plot': DotPlotPreview,
  'scatter-plot': ScatterPlotPreview,
  'bar-graph': BarGraphPreview,
  'stem-and-leaf': StemAndLeafPreview,
  'cumulative-frequency': CumulativeFrequencyPreview,
  'two-way-table': TwoWayTablePreview,
  'histogram': HistogramPreview,
  'normal-curve': NormalCurvePreview,
  'venn-diagram': VennDiagramPreview,
  'tree-diagram': TreeDiagramPreview,
  'pie-chart': PieChartPreview,
  'mapping-diagram': MappingDiagramPreview,
  'table-of-values': TableOfValuesPreview,
  'tape-diagram': TapeDiagramPreview,
  'length-reading': LengthReadingPreview,
  'protractor': ProtractorPreview,
  'composite-shape': CompositeShapePreview,
  'composite-3d-shape': Composite3DShapePreview,
  transformations: TransformationsPreview,
  'network-diagram': NetworkDiagramPreview,
}

export const GENERATORS = generatorsOn(SITE_ID, PREVIEWS)

export type Generator = (typeof GENERATORS)[number]

export const findGenerator = (path: string) => GENERATORS.find((g) => g.path === path)
