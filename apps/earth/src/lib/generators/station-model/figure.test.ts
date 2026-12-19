import { describe, expect, it } from 'vitest'
import { boxesMeet, segmentHits } from '$lib/shared/placement'
import { COMPASS } from '$lib/wx/station'
import { answerLines, buildFigure, choicesOf, describe as describeFigure, questionFor, spread, spreadWarning, wrongChoices } from './figure'
import { buildModel, compassWords, knotsOf, obsOf, precipText, trendText, valueText, type Modes } from './model'
import { modesOf, readingOf, stationSettings, type StationSettings } from './settings'
import { STARTS } from './starts'

const settingsOf = (query: string) => stationSettings.fromParams(new URLSearchParams(query))
const ALL: Modes = { temp: 'shown', dew: 'shown', weather: 'shown', visibility: 'shown', pressure: 'shown', trend: 'shown', precipitation: 'shown', wind: 'shown', cover: 'shown' }
const SAMPLE = settingsOf('key=esrt2011&temp1=28&dew1=27&mb1=1019.6&change1=1.9&dir1=SW&speed1=15&cover1=75&wx1=snow&vis1=1/2&precip1=0.25')
const obs = (s: StationSettings) => obsOf(readingOf(s, 1), s.units)

describe('the settings', () => {
  it('keep the dew point at or below the temperature', () => {
    const s = settingsOf('temp1=50&dew1=62')
    expect(s.dew1).toBe(50)
    expect(settingsOf('temp1=50&dew1=40').dew1).toBe(40)
  })

  it('snap the sky cover to the steps the chosen tables use', () => {
    expect(settingsOf('key=esrt2011&cover1=30').cover1).toBe(25)
    expect(settingsOf('key=rtess2024&cover1=30').cover1).toBe(30)
    expect(settingsOf('key=rtess2024&cover1=25').cover1).toBe(30)
    expect(settingsOf('cover1=-1').cover1).toBe(-1)
  })

  it('start on the 2024 tables, one model, every value shown', () => {
    const d = stationSettings.defaults
    expect(d.key).toBe('rtess2024')
    expect(d.view).toBe('one')
    expect(d.temp1).toBe(57)
    expect(d.mb1).toBe(1010.7)
    expect(Object.values(modesOf(d)).filter((m) => m === 'off')).toEqual(['off']) // precipitation, which 2024 doesn't have
  })

  it('keep the right answer among the choices', () => {
    expect(settingsOf('models=2&correct=4').correct).toBe(2)
  })
})

describe('the values', () => {
  it('code the pressure as its last three digits in tenths', () => {
    expect(valueText('pressure', obs(SAMPLE))).toBe('196')
    expect(valueText('pressure', obs(settingsOf('mb1=998.2')))).toBe('982')
    expect(valueText('pressure', obs(settingsOf('mb1=1000.4')))).toBe('004')
  })

  it('write the trend, precipitation and negative temperatures as the tables do', () => {
    expect(trendText(1.9)).toBe('+19/')
    expect(trendText(-4.5)).toBe('−45\\')
    expect(trendText(0)).toBe('0—')
    expect(precipText(0.25)).toBe('.25')
    expect(precipText(1.1)).toBe('1.10')
    expect(valueText('temp', obs(settingsOf('temp1=-5&dew1=-9')))).toBe('−5')
  })

  it('turn mph into knots for the barb', () => {
    expect(knotsOf(17, 'mph')).toBe(15)
    expect(knotsOf(15, 'knots')).toBe(15)
  })

  it('leave precipitation off under the 2024 tables', () => {
    const m24 = buildModel(obs(SAMPLE), ALL, 'rtess2024')
    const m11 = buildModel(obs(SAMPLE), ALL, 'esrt2011')
    expect(m24.values.map((v) => v.id)).not.toContain('precipitation')
    expect(m11.values.map((v) => v.id)).toContain('precipitation')
  })

  it('draw a blank line for a blank value and nothing for one left off', () => {
    const m = buildModel(obs(SAMPLE), { ...ALL, pressure: 'blank', dew: 'off' }, 'esrt2011')
    expect(m.values.find((v) => v.id === 'pressure')?.glyph.kind).toBe('blank')
    expect(m.values.find((v) => v.id === 'dew')).toBeUndefined()
  })
})

describe('the wind', () => {
  it('points the staff toward where the wind comes from', () => {
    const sw = buildModel(obs(SAMPLE), ALL, 'esrt2011')
    const [, end] = sw.barb && !sw.barb.calm ? sw.barb.staff : [null, { x: 0, y: 0 }]
    expect(end.x).toBeLessThan(0) // west
    expect(end.y).toBeGreaterThan(0) // south (down the page)
    const n = buildModel(obs(settingsOf('dir1=N&speed1=20')), ALL, 'esrt2011')
    if (n.barb && !n.barb.calm) expect(n.barb.staff[1].y).toBeLessThan(-40)
  })

  it('counts feathers in knots: half 5, full 10, flag 50', () => {
    const barb = (kt: number) => buildModel(obs(settingsOf(`speed1=${kt}`)), ALL, 'esrt2011').barb
    const b15 = barb(15)
    const b65 = barb(65)
    if (!b15 || b15.calm || !b65 || b65.calm) throw new Error('expected barbs')
    expect(b15.lines).toHaveLength(2)
    expect(b15.triangles).toHaveLength(0)
    expect(b65.triangles).toHaveLength(1)
    expect(b65.lines).toHaveLength(2)
  })

  it('draws calm as a circle round the station', () => {
    const m = buildModel(obs(settingsOf('speed1=0')), ALL, 'esrt2011')
    expect(m.calm).toBe(true)
    expect(m.barb?.calm).toBe(true)
  })

  it('says the direction in words', () => {
    expect(compassWords('SW')).toBe('southwest')
    expect(compassWords('SSW')).toBe('south-southwest')
    expect(compassWords('N')).toBe('north')
  })
})

describe('the layout', () => {
  it('keeps every value clear of the barb and of the others, from every direction', () => {
    for (const dir of COMPASS) {
      for (const speed of [5, 15, 25, 65]) {
        const m = buildModel(obs(settingsOf(`dir1=${dir}&speed1=${speed}&wx1=rain&key=esrt2011`)), ALL, 'esrt2011')
        for (const v of m.values) {
          expect(m.lines.some((l) => segmentHits(v.box, l)), `${v.id} on the barb, wind ${dir} ${speed}`).toBe(false)
          for (const w of m.values) if (w !== v) expect(boxesMeet(v.box, w.box), `${v.id} on ${w.id}, wind ${dir}`).toBe(false)
        }
      }
    }
  })

  it('spreads labels at least a gap apart', () => {
    const ys = spread([0, 2, 4, 50], 20)
    ys.slice(1).forEach((y, i) => expect(y - ys[i]).toBeGreaterThanOrEqual(20 - 1e-9))
  })

  it('labels every value in the labeled diagram', () => {
    const f = buildFigure({ ...SAMPLE, view: 'labeled' })
    // 7 values, the wind and the sky cover
    expect(f.leaders).toHaveLength(9)
    const letters = buildFigure({ ...SAMPLE, view: 'labeled', labels: 'letters' })
    expect(letters.leaders.map((l) => (l.label.kind === 'text' ? l.label.text : '')).join('')).toBe('ABCDEFGHI')
  })

  it('fits everything inside the figure', () => {
    for (const st of STARTS) {
      const f = buildFigure(stationSettings.tidy({ ...stationSettings.defaults, ...st.settings, view: st.view }))
      for (const p of f.models) {
        const b = p.model.box
        expect(p.x + b.left * p.k).toBeGreaterThanOrEqual(0)
        expect(p.x + b.right * p.k).toBeLessThanOrEqual(f.width)
        expect(p.y + b.top * p.k).toBeGreaterThanOrEqual(0)
        expect(p.y + b.bottom * p.k).toBeLessThanOrEqual(f.height)
      }
    }
  })
})

describe('answer choices', () => {
  it('change only the chosen value, each one different', () => {
    const o = obs(SAMPLE)
    const dirs = wrongChoices(o, 'direction', 3, 'esrt2011').map((x) => x.dir)
    expect(new Set([o.dir, ...dirs]).size).toBe(4)
    const mbs = wrongChoices(o, 'pressure', 3, 'esrt2011')
    expect(new Set([o.mb, ...mbs.map((x) => x.mb)]).size).toBe(4)
    expect(mbs.every((x) => x.dir === o.dir && x.temp === o.temp)).toBe(true)
    const covers = wrongChoices(o, 'cover', 3, 'esrt2011').map((x) => x.cover)
    expect(new Set([o.cover, ...covers]).size).toBe(4)
    const speeds = wrongChoices(o, 'speed', 3, 'esrt2011').map((x) => Math.round(x.knots / 5))
    expect(new Set([3, ...speeds]).size).toBe(4)
  })

  it('put the right model at the chosen place', () => {
    const s = { ...SAMPLE, view: 'side' as const, row: 'choices' as const, models: 4, correct: 3 }
    expect(choicesOf(s)[2].dir).toBe('SW')
    expect(answerLines(s)[0]).toBe('Answer: (3), wind from the southwest')
    expect(questionFor(s)).toBe('Which station model shows a wind from the southwest?')
  })
})

describe('the words', () => {
  it('decode every value shown', () => {
    const text = answerLines(SAMPLE).join(' ')
    expect(text).toContain('Temperature 28 °F')
    expect(text).toContain('air pressure 1019.6 mb')
    expect(text).toContain('pressure rose 1.9 mb in 3 hours')
    expect(text).toContain('wind from the southwest at 15 knots')
    expect(text).toContain('75% cloud cover')
    expect(text).toContain('.25 in of precipitation')
    expect(describeFigure(SAMPLE)).toContain('Station model')
  })

  it('give each time in a series', () => {
    const s = settingsOf('view=side&row=series&models=3')
    expect(answerLines(s)).toHaveLength(3)
    expect(answerLines(s)[1]).toMatch(/^4 p\.m\./)
  })

  it('warn about fog with a wide temperature–dew point spread', () => {
    expect(spreadWarning(settingsOf('wx1=fog&temp1=70&dew1=50'))).toMatch(/Fog/)
    expect(spreadWarning(settingsOf('wx1=fog&temp1=57&dew1=56'))).toBeNull()
  })
})

describe('the starting points', () => {
  it('each build in every label and row style without throwing', () => {
    for (const st of STARTS) {
      for (const extra of [{}, { labels: 'letters' }, { labels: 'blank' }, { units: 'mph' }, { itemLabels: 'blank' }]) {
        const s = stationSettings.tidy({ ...stationSettings.defaults, ...st.settings, ...extra, view: st.view })
        const f = buildFigure(s)
        expect(f.width).toBeGreaterThan(0)
        expect(answerLines(s).length).toBeGreaterThan(0)
      }
    }
  })
})
