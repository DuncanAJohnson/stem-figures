import { describe, expect, test } from 'vitest'
import { DEFAULT_SETTINGS, cleanSettings, layersOf, settingsFromParams, settingsToQuery } from './settings.js'

const roundTrip = (s: ReturnType<typeof cleanSettings>) => settingsFromParams(new URLSearchParams(settingsToQuery(s)))

describe('the page address', () => {
  test('defaults write nothing', () => {
    expect(settingsToQuery(cleanSettings({}))).toBe('')
    expect(cleanSettings({})).toEqual(DEFAULT_SETTINGS)
  })

  test('changed settings go in and come back out', () => {
    const s = cleanSettings({ length: 6, height: 5, labels: 'length', blank: 'height', missing: 'question', fill: 'layers', layers: 2, column: false, highlight: true, unit: 'in', labelSize: 'large' })
    expect(settingsToQuery(s)).toBe('length=6&height=5&labels=length&blank=height&missing=question&fill=layers&layers=2&column=0&highlight=1&unit=in&labelSize=large')
    expect(roundTrip(s)).toEqual(s)
  })

  test('sizes are whole numbers from 1 to 10', () => {
    const s = cleanSettings({ length: 0, width: 11, height: 2.5, layers: -1 })
    expect([s.length, s.width, s.height, s.layers]).toEqual([4, 3, 3, 1])
    expect(settingsFromParams(new URLSearchParams('length=10&width=1')).length).toBe(10)
    expect(settingsFromParams(new URLSearchParams('length=10&width=1')).width).toBe(1)
  })

  test('unknown choices fall back to the defaults', () => {
    const s = cleanSettings({ fill: 'some', labels: 'x', missing: 'y', unit: 'furlongs' })
    expect(s.fill).toBe('all')
    expect(s.labels).toBe('count')
    expect(s.missing).toBe('line')
    expect(s.unit).toBe('cm')
  })

  test('blank edges: known ones only, each once, in length, width, height order', () => {
    expect(cleanSettings({ blank: 'height, length,depth,height' }).blank).toBe('length,height')
    expect(cleanSettings({ blank: 'nope' }).blank).toBe('')
  })

  test('old addresses with a label for each edge still open, as one label for all three', () => {
    const from = (q: string) => settingsFromParams(new URLSearchParams(q))
    expect(from('heightLabel=blank')).toMatchObject({ labels: 'count', blank: 'height' })
    expect(from('lengthLabel=length&widthLabel=length&heightLabel=length')).toMatchObject({ labels: 'length', blank: '' })
    expect(from('lengthLabel=length&widthLabel=count&heightLabel=none')).toMatchObject({ labels: 'length' })
    expect(from('lengthLabel=none&widthLabel=none&heightLabel=none')).toMatchObject({ labels: 'none' })
    expect(from('lengthLabel=blank&widthLabel=blank&heightLabel=blank')).toMatchObject({ labels: 'count', blank: 'length,width,height' })
    expect(settingsToQuery(from('heightLabel=blank&length=5'))).toBe('length=5&blank=height')
    // A stored preset from before the change, too.
    expect(cleanSettings({ lengthLabel: 'count', widthLabel: 'blank', heightLabel: 'count' })).toMatchObject({ labels: 'count', blank: 'width' })
  })

  test('more layers than the box holds fill it', () => {
    expect(layersOf(cleanSettings({ height: 3, layers: 7 }))).toBe(3)
  })
})
