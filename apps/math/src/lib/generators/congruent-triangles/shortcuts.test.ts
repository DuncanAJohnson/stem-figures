import { describe, expect, test } from 'vitest'
import { shortcutMarks } from './shortcuts.js'

describe('shortcut marks', () => {
  test('SAS on a separate pair: two sides and the angle between them', () => {
    expect(shortcutMarks('SAS', 'separate', null, false)).toEqual({ S12: 1, A1: 1, S31: 2 })
  })

  test('SSS, ASA and AAS number their sides and angles in turn', () => {
    expect(shortcutMarks('SSS', 'separate', null, false)).toEqual({ S12: 1, S23: 2, S31: 3 })
    expect(shortcutMarks('ASA', 'separate', null, false)).toEqual({ A1: 1, S12: 1, A2: 2 })
    // AAS: the side is not the one between the two angles.
    expect(shortcutMarks('AAS', 'separate', null, false)).toEqual({ A1: 1, A2: 2, S23: 1 })
  })

  test('a kite uses its shared side, marked only when asked', () => {
    expect(shortcutMarks('SSS', 'shared', null, false)).toEqual({ S12: 1, S23: 2 })
    expect(shortcutMarks('SSS', 'shared', null, true)).toEqual({ S12: 1, S23: 2, S31: 3 })
    expect(shortcutMarks('SAS', 'shared', null, true)).toEqual({ S12: 1, A1: 1, S31: 2 })
  })

  test('a bowtie uses its vertical angles', () => {
    expect(shortcutMarks('SAS', 'vertical', null, true)).toEqual({ S23: 1, A3: 1, S31: 2 })
    expect(shortcutMarks('SAS', 'vertical', null, false)).toEqual({ S23: 1, S31: 2 })
  })

  test('a Z uses its alternate interior angles for ASA', () => {
    expect(shortcutMarks('ASA', 'parallel', null, false)).toEqual({ S12: 1 })
    expect(shortcutMarks('ASA', 'parallel', null, true)).toEqual({ A1: 1, S12: 1, A2: 2 })
  })

  test('overlapping triangles mark the outer pieces only with the near ones', () => {
    expect(shortcutMarks('SAS', 'overlap', null, true)).toEqual({ P: 1, A1: 1, S31: 2 })
    // ASA along the long side would leave the near pieces unmarked, so it goes along AD instead.
    expect(shortcutMarks('ASA', 'overlap', null, true)).toEqual({ A3: 1, S31: 1, A1: 2 })
  })

  test('HL needs a right angle: a leg and the hypotenuse', () => {
    expect(shortcutMarks('HL', 'separate', null, false)).toBeNull()
    expect(shortcutMarks('HL', 'right', 2, false)).toEqual({ S23: 1, S12: 2 })
    // On a kite with the right angle at C, the shared side is a leg.
    expect(shortcutMarks('HL', 'shared', 2, false)).toEqual({ S12: 2 })
  })
})
