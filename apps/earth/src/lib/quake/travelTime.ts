// How long earthquake waves take to reach a station: P waves first, S waves
// later, and the gap between them (S − P) grows with distance. Times come
// from the USGS travel-time table for a surface quake, which matches the
// curve on the NY reference tables' Earthquake P-wave and S-wave Travel Time
// graph to within one grid square. The Epicenter map and the Seismogram both
// use these, so a station's distance, its circle and its trace always agree.

/** Distances in the table, km. */
const KM = [0, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000]
/** P-wave travel time, seconds. */
const P = [0, 128, 248, 339, 418, 492, 561, 624, 680, 731, 776]
/** S − P, seconds. */
const SP = [0, 101, 200, 276, 337, 397, 454, 509, 560, 607, 651]
const S = P.map((p, i) => p + SP[i])

export const MAX_KM = 10000

/** Monotone cubic (Fritsch–Carlson) through the table, so the curve is smooth and never wiggles back. */
function monotone(xs: number[], ys: number[]) {
  const n = xs.length
  const d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]))
  const m = ys.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2))
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = m[i + 1] = 0
      continue
    }
    const a = m[i] / d[i]
    const b = m[i + 1] / d[i]
    const s = a * a + b * b
    if (s > 9) {
      const t = 3 / Math.sqrt(s)
      m[i] = t * a * d[i]
      m[i + 1] = t * b * d[i]
    }
  }
  return (x: number) => {
    const cx = Math.min(xs[n - 1], Math.max(xs[0], x))
    let i = Math.min(n - 2, xs.findIndex((v, k) => k < n - 1 && cx <= xs[k + 1]))
    if (i < 0) i = n - 2
    const h = xs[i + 1] - xs[i]
    const t = (cx - xs[i]) / h
    const h00 = 2 * t ** 3 - 3 * t ** 2 + 1
    const h10 = t ** 3 - 2 * t ** 2 + t
    const h01 = -2 * t ** 3 + 3 * t ** 2
    const h11 = t ** 3 - t ** 2
    return h00 * ys[i] + h10 * h * m[i] + h01 * ys[i + 1] + h11 * h * m[i + 1]
  }
}

/** Seconds for the P wave to travel `km`. */
export const pSeconds = monotone(KM, P)
/** Seconds for the S wave to travel `km`. */
export const sSeconds = monotone(KM, S)
/** The S − P gap at `km`, seconds. */
export const spSeconds = (km: number) => sSeconds(km) - pSeconds(km)

/** The distance (km) for an S − P gap in seconds: the table read backward, as students read the graph. */
export function kmFromSP(seconds: number): number {
  let lo = 0
  let hi = MAX_KM
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2
    if (spSeconds(mid) < seconds) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** Seconds rounded to a step (10 s, 20 s or 60 s), as students read the graph. */
export const roundTo = (seconds: number, step: number) => Math.round(seconds / step) * step

/** "2:01", "11:40": minutes and seconds. */
export function minSec(seconds: number): string {
  const s = Math.round(seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** A clock time from seconds after midnight: "10:04:20". */
export function clock(secondsOfDay: number, withSeconds = true): string {
  const t = ((Math.round(secondsOfDay) % 86400) + 86400) % 86400
  const h = Math.floor(t / 3600)
  const m = Math.floor((t % 3600) / 60)
  const s = t % 60
  return withSeconds ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${h}:${String(m).padStart(2, '0')}`
}

/** "10:04:20" or "10:04" → seconds after midnight; null if it isn't a time. */
export function parseClock(text: string): number | null {
  const m = /^\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*$/.exec(text)
  if (!m) return null
  const [h, min, s] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)]
  if (h > 23 || min > 59 || s > 59) return null
  return h * 3600 + min * 60 + s
}

/** When the waves reach a station `km` away from a quake at `originSeconds` (seconds after midnight). */
export function arrivals(originSeconds: number, km: number) {
  const p = originSeconds + pSeconds(km)
  const s = originSeconds + sSeconds(km)
  return { p, s, sp: s - p }
}

/** Straight-line distance in km between two map points given in km. */
export const kmBetween = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(b.x - a.x, b.y - a.y)
