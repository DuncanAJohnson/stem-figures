import { describe, expect, test } from 'vitest'
import { DEFAULT_SETTINGS, cleanSettings, layersOf, settingsFromParams, settingsToQuery } from './settings.js'

const roundTrip = (s: ReturnType<typeof cleanSettings>) => settingsFromParams(new URLSearchParams(settingsToQuery(s)))

describe('the page address', () => {
  test('defaults write nothing', () => {
    expect(settingsToQuery(cleanSettings({}))).toBe('')
    expect(cleanSettings({})).toEqual(DEFAULT_SETTINGS)
  })

  test('changed settings go in and come back out', () => {
    const s = cleanSettings({ length: 6, height: 5, fill: 'layers', layers: 2, column: false, heightLabel: 'blank', highlight: true, unit: 'in', labelSize: 'large' })
    expect(settingsToQuery(s)).toBe('length=6&height=5&heightLabel=blank&fill=layers&layers=2&column=0&highlight=1&unit=in&labelSize=large')
    expect(roundTrip(s)).toEqual(s)
  })

  test('sizes are whole numbers from 1 to 10', () => {
    const s = cleanSettings({ length: 0, width: 11, height: 2.5, layers: -1 })
    expect([s.length, s.width, s.height, s.layers]).toEqual([4, 3, 3, 1])
    expect(settingsFromParams(new URLSearchParams('length=10&width=1')).length).toBe(10)
    expect(settingsFromParams(new URLSearchParams('length=10&width=1')).width).toBe(1)
  })

  test('unknown choices fall back to the defaults', () => {
    const s = cleanSettings({ fill: 'some', lengthLabel: 'x', unit: 'furlongs' })
    expect(s.fill).toBe('all')
    expect(s.lengthLabel).toBe('count')
    expect(s.unit).toBe('cm')
  })

  test('more layers than the box holds fill it', () => {
    expect(layersOf(cleanSettings({ height: 3, layers: 7 }))).toBe(3)
  })
})
