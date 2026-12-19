// The furniture around a map: its frame, a scale bar, a north arrow, the
// contour-interval note and a distance grid. Used by the Topographic Map, the
// Earthquake Epicenter map and the Weather Map.

import type { Point } from './geom'

export type DistanceUnit = 'km' | 'mi'

/** Map frame: where the map sits on the figure, and how many km one pixel is. */
export interface MapFrame {
  left: number
  top: number
  width: number
  height: number
  /** kilometers per pixel */
  kmPerPx: number
}

export const KM_PER_MI = 1.609344

/** A distance in the unit, as km. */
export const toKm = (value: number, unit: DistanceUnit) => (unit === 'km' ? value : value * KM_PER_MI)

/** The round lengths a scale bar may show, smallest first. */
const NICE = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000]

/**
 * A scale bar about `targetPx` long: the longest round length that fits,
 * split into segments that alternate black and white, with numbers under
 * the ends and the middle.
 */
export function scaleBar(kmPerPx: number, unit: DistanceUnit, targetPx = 120) {
  const unitPerPx = unit === 'km' ? kmPerPx : kmPerPx / KM_PER_MI
  const fits = NICE.filter((n) => n / unitPerPx <= targetPx)
  const length = fits.length ? fits[fits.length - 1] : NICE[0]
  const px = length / unitPerPx
  const parts = [2.5, 25, 250, 2500].includes(length) ? 5 : 2
  const segments = Array.from({ length: parts }, (_, i) => ({ from: (px * i) / parts, to: (px * (i + 1)) / parts, filled: i % 2 === 0 }))
  const ticks = [0, length / 2, length].map((v) => ({ px: v / unitPerPx, label: formatDistance(v) }))
  return { length, px, segments, ticks, unitLabel: unit }
}

/** 1000 → "1,000"; 0.5 → "0.5". */
export function formatDistance(v: number): string {
  return Number.isInteger(v) ? v.toLocaleString('en-US') : String(Number(v.toFixed(2)))
}

/** A north arrow: a shaft from `at` up `length` px with a head, and the N above it. */
export function northArrow(at: Point, length = 34) {
  return { from: at, to: { x: at.x, y: at.y - length }, n: { x: at.x, y: at.y - length - 8 } }
}

/** "Contour interval = 20 m". */
export const contourIntervalNote = (interval: number, unit: 'm' | 'ft') => `Contour interval = ${interval} ${unit === 'm' ? 'm' : 'ft'}`

/**
 * Grid lines every `everyKm` across a frame, as positions in px from the frame's
 * left and top, for the Epicenter map's distance grid.
 */
export function distanceGrid(frame: MapFrame, everyKm: number) {
  const stepPx = everyKm / frame.kmPerPx
  const xs: number[] = []
  const ys: number[] = []
  for (let x = stepPx; x < frame.width - 0.5; x += stepPx) xs.push(frame.left + x)
  for (let y = stepPx; y < frame.height - 0.5; y += stepPx) ys.push(frame.top + y)
  return { xs, ys, stepPx }
}

/** A circle of `km` radius around a point, in px: for compass circles on the Epicenter map. */
export const kmCircle = (frame: MapFrame, center: Point, km: number) => ({ center, r: km / frame.kmPerPx })

/** Is the point inside the frame? */
export const inFrame = (f: MapFrame, p: Point, pad = 0) =>
  p.x >= f.left + pad && p.x <= f.left + f.width - pad && p.y >= f.top + pad && p.y <= f.top + f.height - pad
