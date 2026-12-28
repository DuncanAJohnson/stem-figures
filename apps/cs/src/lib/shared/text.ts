// How wide text is in Arial (Helvetica's widths, which Arial shares), so a
// layout can be worked out before anything is drawn, on the server too.

const NARROW: Record<string, number> = {
  ' ': 278, '!': 278, '"': 355, "'": 191, '(': 333, ')': 333, '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278, ':': 278, ';': 278,
  '<': 584, '=': 584, '>': 584, '?': 556, '%': 889, '&': 667, '|': 260, '[': 278, ']': 278, '_': 556, '~': 584, '^': 469, '#': 556, '@': 1015,
  A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778,
  R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611,
  a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556,
  r: 333, s: 500, t: 278, u: 556, v: 500, w: 722, x: 500, y: 500, z: 500,
  '·': 333, '−': 584, '–': 556, '—': 1000, '′': 220, '’': 222, '‘': 222, '“': 333, '”': 333,
  '∧': 620, '∨': 620, '¬': 584, '⊕': 770, '→': 1000, '↔': 1000, '∩': 720, '∪': 720, '△': 780, '≤': 549, '≥': 549, '≠': 549, 'Ø': 778, '∅': 800,
}

/** Bold letters run wider, by about this much. */
const BOLD: Record<string, number> = {
  A: 722, B: 722, J: 556, K: 722, L: 611, b: 611, c: 556, d: 611, f: 333, g: 611, h: 611, i: 278, j: 278, k: 556, l: 278, m: 889, n: 611, o: 611,
  p: 611, q: 611, r: 389, s: 556, t: 333, u: 611, v: 556, w: 778, x: 556, y: 556, '&': 722, ':': 333, ';': 333, '?': 611, '!': 333, '|': 280,
}

/** The width of a line of Arial at this size, in the size's units. */
export const textWidth = (text: string, size: number, bold = false) =>
  ([...text].reduce((w, ch) => w + ((bold ? BOLD[ch] : undefined) ?? NARROW[ch] ?? (/\d/.test(ch) ? 556 : /[\u0300-\u036f]/.test(ch) ? 0 : /[\u3000-\u9fff]/.test(ch) ? 1000 : 610)), 0) * size) / 1000

/** Rounded for an SVG attribute. */
export const r2 = (n: number) => Math.round(n * 100) / 100

export const INK = '#111'
/** A heading cell's gray, and the fills a click can shade with. */
export const HEAD_FILL = '#e5e7eb'
export const SHADE = '#cfe0ff'
