// Exact values for a unit circle: a number like √3/2 or −5√2/2 found from its
// decimal value, and written two ways, as math text for the figure's labels
// ("-sqrt(3)/2", laid out by mathSvg.ts as a stacked fraction under a root)
// and as plain text for summaries and answer keys ("−√3/2").
//
// Every value a unit circle needs at its special angles is a whole number or
// fraction times the square root of a whole number, so a value is tried as
// p/q · √n for each square-free n in turn; one that isn't (cos 100°) is written
// as a decimal rounded to hundredths.

/** (p/q)·√rad, in lowest terms: q > 0, rad square-free (1 for a fraction). */
export type Surd = { p: number; q: number; rad: number }

const MAX_DENOMINATOR = 60
const MAX_RADICAND = 200
const SQUARE_FREE = Array.from({ length: MAX_RADICAND }, (_, i) => i + 1).filter((n) => {
  for (let k = 2; k * k <= n; k++) if (n % (k * k) === 0) return false
  return true
})

/** v as p/q with q up to `most`, or null. */
export function ratio(v: number, most = MAX_DENOMINATOR): { p: number; q: number } | null {
  for (let q = 1; q <= most; q++) {
    const p = Math.round(v * q)
    if (Math.abs(p) <= 1e6 && Math.abs(p / q - v) < 1e-9 * Math.max(1, Math.abs(v))) return { p, q }
  }
  return null
}

/** v as an exact (p/q)·√n, or null when it isn't one with a small denominator. */
export function surdOf(v: number): Surd | null {
  if (!Number.isFinite(v)) return null
  if (Math.abs(v) < 1e-12) return { p: 0, q: 1, rad: 1 }
  for (const rad of SQUARE_FREE) {
    const r = ratio(v / Math.sqrt(rad))
    if (r) return { ...r, rad }
  }
  return null
}

/** A number rounded to hundredths, with no float noise: "0.17", "−2.5". */
export const decimal = (v: number) => {
  const n = Math.round(v * 100) / 100
  return String(Object.is(n, -0) ? 0 : n)
}

/** A value as math text for layoutMath: "1/2", "-sqrt(3)/2", "5sqrt(2)", or a rounded decimal. */
export function valueMath(v: number): string {
  const s = surdOf(v)
  if (!s) return decimal(v)
  const sign = s.p < 0 ? '-' : ''
  const a = Math.abs(s.p)
  const top = s.rad === 1 ? String(a) : `${a === 1 ? '' : a}sqrt(${s.rad})`
  return sign + (s.q === 1 ? top : `${top}/${s.q}`)
}

/** A value as plain text: "1/2", "−√3/2", "5√2", "−0.17". */
export function valueText(v: number): string {
  return valueMath(v).replace(/sqrt\((\d+)\)/g, '√$1').replace(/-/g, '−')
}

/** Whether a value is exact (a fraction, or a fraction times a root), not rounded. */
export const isExact = (v: number) => surdOf(v) !== null

// ——— Angles ———

/** Degrees free of float noise, rounded to hundredths. */
export const cleanDegrees = (deg: number) => {
  const n = Math.round(deg * 1e6) / 1e6
  return Object.is(n, -0) ? 0 : n
}

/** Degrees as math text, without the ° (added as a suffix where it's drawn). */
export const degreesMath = (deg: number) => decimal(cleanDegrees(deg))
export const degreesText = (deg: number) => `${degreesMath(deg).replace('-', '−')}°`

/** An angle in degrees as radians, as math text: "5pi/6", "-pi/2", "2pi", "0", or a rounded decimal. */
export function radiansMath(deg: number): string {
  const r = ratio(cleanDegrees(deg) / 180, 720)
  if (!r) return decimal((deg * Math.PI) / 180)
  if (r.p === 0) return '0'
  const sign = r.p < 0 ? '-' : ''
  const top = `${Math.abs(r.p) === 1 ? '' : Math.abs(r.p)}pi`
  return sign + (r.q === 1 ? top : `${top}/${r.q}`)
}
export const radiansText = (deg: number) => radiansMath(deg).replace(/pi/g, 'π').replace(/-/g, '−')

/** cos, sin and tan of an angle in degrees, exact at multiples of 30° and 45° (no float noise at 90°). */
export function trigOf(deg: number) {
  const d = ((cleanDegrees(deg) % 360) + 360) % 360
  const RAD = Math.PI / 180
  const snap = (v: number) => (Math.abs(v) < 1e-12 ? 0 : v)
  const cos = snap(Math.cos(d * RAD))
  const sin = snap(Math.sin(d * RAD))
  return { cos, sin, tan: cos === 0 ? null : snap(sin / cos) }
}

/** Whether an angle is one of the special angles: a multiple of 30° or 45°. */
export const isSpecial = (deg: number) => {
  const d = cleanDegrees(deg)
  return Number.isInteger(d) && (d % 30 === 0 || d % 45 === 0)
}
