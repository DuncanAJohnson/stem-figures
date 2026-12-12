// A unit circle figure's answer key, worked out by the generator's own
// reading of it: on a chart, what each blank stands for; for one angle, its
// quadrant, reference angle, point, trig values and coterminal angles.

import { degreesText, radiansText, valueText } from './exact.js'
import { chartAngles, chartValues, labelState, readAngle } from './read.js'
import type { Kind, Settings } from './settings.js'

const pretty = (math: string) => math.replace(/sqrt\((\d+)\)/g, '√$1').replace(/pi/g, 'π').replace(/-/g, '−').replace(/,/g, ', ')
const ratioText = (top: number, bottom: number) => (Math.abs(bottom) < 1e-12 ? 'undefined' : valueText(top / bottom))

export function unitCircleAnswer(s: Settings): { heading: string; lines: string[] } | null {
  if (s.view === 'chart') {
    // Each angle with a blank, and every value written there.
    const lines = chartAngles(s).flatMap((deg) => {
      const kinds: Kind[] = ['d', 'r', 'c', 't']
      if (!kinds.some((k) => labelState(s, k, deg) === 'blank')) return []
      const v = chartValues(deg)
      const parts = [degreesText(deg), radiansText(deg)]
      if (labelState(s, 'c', deg) !== 'hide') parts.push(pretty(v.coords))
      if (labelState(s, 't', deg) !== 'hide') parts.push(`tan θ = ${v.tan === null ? 'undefined' : pretty(v.tan)}`)
      return [parts.join(' · ')]
    })
    return lines.length ? { heading: 'Answer key', lines } : null
  }

  const a = readAngle(s)
  if (!a.ok) throw new Error(`The unit circle example can’t be drawn as written: ${Object.values(a.problems).join(' ')}`)
  const measure = (deg: number) => (a.radians ? `${radiansText(deg)} (${degreesText(deg)})` : degreesText(deg))
  const lines = [
    `θ = ${measure(a.degrees)}, turning ${a.degrees < 0 ? 'clockwise' : 'counterclockwise'}`,
    a.quadrant ? `Terminal side in quadrant ${['I', 'II', 'III', 'IV'][a.quadrant - 1]}` : 'Terminal side on an axis',
  ]
  if (a.reference !== null) lines.push(`Reference angle: ${measure(a.reference)}`)
  lines.push(`Point: (${pretty(a.xMath)}, ${pretty(a.yMath)}), r = ${pretty(a.rMath)}`)
  lines.push(`sin θ = ${ratioText(a.y, a.r)}, cos θ = ${ratioText(a.x, a.r)}, tan θ = ${ratioText(a.y, a.x)}`)
  lines.push(
    a.degrees >= 0 && a.degrees < 360
      ? `Coterminal angles: ${measure(a.degrees + 360)} and ${measure(a.degrees - 360)}`
      : `Coterminal with ${measure(a.final)}`,
  )
  return { heading: 'Answer key', lines }
}
