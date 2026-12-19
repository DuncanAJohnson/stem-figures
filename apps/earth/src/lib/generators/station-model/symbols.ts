// The present-weather symbols, drawn about (0, 0) about 20 px wide, as the
// reference tables print them: dots for rain, commas for drizzle, stars for
// snow, a triangle under a dot for showers, the bolt for thunderstorms, three
// lines for fog and ∞ for haze.

import type { PresentWeather } from '$lib/wx/station'

export interface WxSymbol {
  /** outlines, stroked and not filled */
  strokes: string[]
  /** filled shapes */
  fills: string[]
  dots: { x: number; y: number; r: number }[]
}

const star = (x: number, y: number, r = 4.5) =>
  [90, 30, 150]
    .map((a) => {
      const dx = r * Math.cos((a * Math.PI) / 180)
      const dy = r * Math.sin((a * Math.PI) / 180)
      return `M${+(x - dx).toFixed(2)} ${+(y - dy).toFixed(2)}L${+(x + dx).toFixed(2)} ${+(y + dy).toFixed(2)}`
    })
    .join('')

const comma = (x: number, y: number) => ({ dot: { x, y, r: 2.4 }, tail: `M${x + 2.2} ${y + 0.4}C${x + 2.2} ${y + 4} ${x} ${y + 6} ${x - 2.6} ${y + 7}` })

const EMPTY: WxSymbol = { strokes: [], fills: [], dots: [] }

export function weatherSymbol(kind: PresentWeather): WxSymbol {
  switch (kind) {
    case 'none':
      return EMPTY
    case 'rain':
      return { strokes: [], fills: [], dots: [{ x: -5, y: 0, r: 2.7 }, { x: 5, y: 0, r: 2.7 }] }
    case 'drizzle': {
      const a = comma(-5, -2)
      const b = comma(5, -2)
      return { strokes: [a.tail, b.tail], fills: [], dots: [a.dot, b.dot] }
    }
    case 'snow':
      return { strokes: [star(-5.5, 0) + star(5.5, 0)], fills: [], dots: [] }
    case 'sleet':
      // Ice pellets: an open triangle with a dot in it.
      return { strokes: ['M-7 6L7 6L0 -7Z'], fills: [], dots: [{ x: 0, y: 2, r: 1.8 }] }
    case 'hail':
      return { strokes: [], fills: ['M-7 6L7 6L0 -7Z'], dots: [] }
    case 'freezingRain':
      // A sideways S with a dot in each loop.
      return { strokes: ['M-10 0C-10 -7 0 -7 0 0C0 7 10 7 10 0'], fills: [], dots: [{ x: -5, y: -1.5, r: 1.9 }, { x: 5, y: 1.5, r: 1.9 }] }
    case 'rainShowers':
      return { strokes: ['M-6 -2L6 -2L0 9Z'], fills: [], dots: [{ x: 0, y: -7, r: 2.4 }] }
    case 'snowShowers':
      return { strokes: ['M-6 -1L6 -1L0 10Z', star(0, -7, 3.8)], fills: [], dots: [] }
    case 'thunderstorms':
      // The bracket with a lightning bolt coming down from it.
      return { strokes: ['M-7 9V-8H6L1 0H6L1.5 8'], fills: ['M-0.8 6.2L1 10.6L4 7Z'], dots: [] }
    case 'fog':
      return { strokes: ['M-9 -4.5H9M-9 0H9M-9 4.5H9'], fills: [], dots: [] }
    case 'haze':
      return { strokes: ['M0 0C-3 -5 -10 -5 -10 0C-10 5 -3 5 0 0C3 -5 10 -5 10 0C10 5 3 5 0 0Z'], fills: [], dots: [] }
    case 'smog':
      // A stack with smoke curling off its top.
      return { strokes: ['M-2 9V-3C-2 -7 3 -7 3 -4C3 -1 8 -1 8 -5', 'M-6 9H2'], fills: [], dots: [] }
  }
}

/** Half the symbol's width and height, for keeping text and lines off it. */
export const SYMBOL_HALF = { w: 10.5, h: 9 }
