import { describe, expect, test } from 'vitest'
import { DEFAULT_SETTINGS, ROW_DEFAULTS, cleanSettings, ringSideOptions, rowFromParam, rowToParam, settingsFromParams, settingsToQuery } from './settings.js'

const roundTrip = (q: string) => settingsToQuery(settingsFromParams(new URLSearchParams(q)))

describe('polar graph settings', () => {
  test('the defaults make an empty address', () => {
    expect(settingsToQuery(DEFAULT_SETTINGS)).toBe('')
    expect(settingsFromParams(new URLSearchParams(''))).toEqual(DEFAULT_SETTINGS)
  })
  test('every setting goes through the address and back', () => {
    const s = cleanSettings({
      unit: 'both', spokes: 12, angleLabels: 'axes', rings: 8, ringStep: '0.5', ringEvery: 2, ringSide: 'up', sector: 'half',
      gridlines: 'bold', rGraph: 'beside', title: 'Roses', titleMode: 'text', labelSize: 'large',
      equations: [{ text: 'r=4cos(3theta)', color: 'red', dir: 'along', width: 'thick' }, { text: 'A(3,pi/3)', guide: 'triangle', names: 'coords' }],
    })
    const q = settingsToQuery(s)
    expect(settingsFromParams(new URLSearchParams(q))).toEqual(s)
    expect(roundTrip(q)).toBe(q)
  })
  test('anything it doesn’t understand is the default', () => {
    const s = settingsFromParams(new URLSearchParams('unit=grads&spokes=7&rings=40&ringEvery=3&sector=third&angleLabels=2'))
    expect(settingsToQuery(s)).toBe('')
    expect(cleanSettings({ rings: 0 }).rings).toBe(DEFAULT_SETTINGS.rings)
  })
  test('rows keep their style, and bars in their text', () => {
    const row = { ...ROW_DEFAULTS, text: 'r=|cos(theta)|', color: 'blue' as const, dir: 'end' as const }
    expect(rowToParam(row)).toBe('r=|cos(theta)||color=blue|dir=end')
    expect(rowFromParam(rowToParam(row))).toEqual(row)
    expect(rowFromParam('(3,pi)|guide=sideways')).toEqual({ ...ROW_DEFAULTS, text: '(3,pi)' })
  })
  test('ring numbers go along the axes the shape has, named in its angle unit', () => {
    expect(ringSideOptions({ sector: 'full', unit: 'radians' })).toEqual([['right', '0'], ['up', 'π/2'], ['left', 'π'], ['down', '3π/2']])
    expect(ringSideOptions({ sector: 'half', unit: 'degrees' })).toEqual([['right', '0°'], ['up', '90°'], ['left', '180°']])
    expect(ringSideOptions({ sector: 'quarter', unit: 'both' }).map(([k]) => k)).toEqual(['right', 'up'])
  })
  test('old addresses still work', () => {
    const s = settingsFromParams(new URLSearchParams('unit=both&spokes=12&angleLabels=axes&ringSide=up&rGraph=beside&eq=r%3D3'))
    expect(s).toMatchObject({ unit: 'both', spokes: 12, angleLabels: 'axes', ringSide: 'up', rGraph: 'beside' })
  })
})

describe('polar graph examples', () => {
  test('each draws as written, with its answer key', async () => {
    const { EXAMPLES } = await import('$lib/examples/examples')
    const { exampleDetails } = await import('$lib/examples/details.server')
    const examples = EXAMPLES.filter((e) => e.generator === 'polar-graph')
    expect(examples.length).toBeGreaterThanOrEqual(3)
    const answers = Object.fromEntries(examples.map((e) => [e.slug, exampleDetails(e).answer?.lines]))
    expect(answers['plotting-polar-points-in-degrees-with-negative-r']).toEqual([
      'A(3, 60°): x = 1.5, y = 2.6',
      'C(4, 225°): x = −2.83, y = −2.83',
      'D(1, 300°): x = 0.5, y = −0.87',
      'B(−2, 30°): x = −1.73, y = −1, plotted at 210° since r is negative',
    ])
    expect(answers['rose-curve-r-4cos-3theta-three-petals']).toEqual(['r = 4cos(3θ): drawn for 0 ≤ θ ≤ π'])
    expect(answers['converting-polar-to-rectangular-coordinates-right-triangle']).toEqual(['P(4, π/6): x = 3.46, y = 2'])
  }, 30_000) // the first import of every example is slow on a busy machine
})
