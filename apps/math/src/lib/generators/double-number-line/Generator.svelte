<script lang="ts">
  // The Double Number Line Generator: presets and the lines on the left (each
  // line's label, start, count-by and how its numbers are written, the number
  // of equal parts, and the answer key), the figure's settings under them, and
  // the figure card on the right, where clicking a tick's number changes what
  // it shows: its number, a blank box, a ? or nothing. Settings are mirrored
  // into the page address so a bookmark or shared link brings back exactly
  // this figure, and the server renders that same figure on first load.
  import { Link, Plus, Ruler, X } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import CapPicker from '$shared/graph/CapPicker.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import PickLayer from '$lib/labeling/PickLayer.svelte'
  import type { Part } from '$lib/labeling/pick.js'
  import MathInput from '$lib/shared/MathInput.svelte'
  import DoubleNumberLine from './DoubleNumberLine.svelte'
  import { buildDouble } from './layout.js'
  import {
    CAPS, FORMATS, LINE_DEFAULTS, MARK_STYLES, MAX_INTERVALS, MAX_LINES, MIN_INTERVALS, NEXT_SHOW, SHOWS,
    answerLines, cleanSettings, lineName, readLines, settingsFromParams, settingsToQuery, typedParts, valueText,
    type Format, type MarkStyle, type RawSettings, type Show,
  } from './settings.js'

  const gen = generatorState(
    {
      tidy: (s) => cleanSettings(s as RawSettings),
      fromParams: settingsFromParams,
      toQuery: settingsToQuery,
      keyOf: settingsToQuery,
    },
    'double-number-line',
    { history: 'mathfigures.double-number-line.history', presets: 'mathfigures.double-number-line.presets' },
  )
  const s = gen.s
  const clean = $derived(gen.snapshot())
  const drawing = $derived(buildDouble(clean))
  const read = $derived(readLines(clean))
  const answers = $derived(answerLines(clean))

  /** Every tick on a line shows the same thing. */
  const showAll = (i: number, show: Show) => (s.lines[i].shows = show.repeat(clean.intervals + 1))
  /** Clicking a tick's number on the figure moves it on: number, blank box, ?, nothing. */
  function cycle(part: Part) {
    const [i, k] = part.key.split('-').map(Number)
    const shows = [...clean.lines[i].shows]
    shows[k] = NEXT_SHOW[shows[k] as Show]
    s.lines[i].shows = shows.join('')
  }
  const pickable = $derived({
    frame: { x: 0, y: 0, w: drawing.width, h: drawing.height },
    segments: [],
    angles: [],
    spots: [],
    labels: [],
    areas: drawing.hits.map((h) => {
      const show = clean.lines[h.line].shows[h.tick] as Show
      return {
        key: `${h.line}-${h.tick}`,
        d: `M${h.x} ${h.y}h${h.w}v${h.h}h${-h.w}Z`,
        anchor: [h.x + h.w / 2, h.y + h.h / 2] as [number, number],
        name: `${lineName(clean, h.line)}, tick ${h.tick + 1}: ${SHOWS[show].toLowerCase()}. Click to show ${SHOWS[NEXT_SHOW[show]].toLowerCase()}.`,
      }
    }),
  })

  function addLine() {
    s.lines.push({ ...LINE_DEFAULTS[s.lines.length] })
  }
  const toggleMark = (k: number) => (s.marked = clean.marked.includes(k) ? clean.marked.filter((m) => m !== k) : [...clean.marked, k])

  /** The equal parts box: a whole number from 1 to 20, shown back tidied so 50 reads 20 and 2.5 reads 3; anything else keeps what it had. */
  function setParts(e: Event & { currentTarget: HTMLInputElement }) {
    const n = typedParts(e.currentTarget.value)
    if (n !== null) s.intervals = n
    e.currentTarget.value = String(n ?? clean.intervals)
  }
  const RANGE_FIELDS = [
    ['start', 'Start'],
    ['step', 'Count by'],
  ] as const
  const ENDS = [
    ['startCap', 'Left end', 'left'],
    ['endCap', 'Right end', 'right'],
  ] as const
  const FORMAT_NAMES: Record<Format, string> = { number: '123', percent: '%', money: '$' }
  /** Set every tick on a line at once: its number, a blank box, a ? for students to find, or nothing. */
  const SHOW_ALL = [
    ['n', 'Numbers', 'Numbers'],
    ['b', 'Boxes', 'Blank boxes'],
    ['q', '?', 'Question marks'],
    ['x', 'None', 'Nothing'],
  ] as const

  // The first line's numbers name the ticks in the panel.
  const tickName = (k: number) => {
    const l = read.lines[0]
    return valueText(l.values[k], l.format, l.numbering)
  }
  const markSummary = $derived(
    clean.marked.length ? `${MARK_STYLES[clean.markStyle]} at ${clean.marked.map(tickName).join(', ')}` : 'None',
  )
  const endsSummary = $derived(`${CAPS[clean.startCap]} · ${CAPS[clean.endCap]}`)

  let svg = $state<SVGSVGElement>()
  const filename = 'double-number-line'
</script>

<GeneratorPage name="Double Number Line Generator" {filename} {gen} {svg} bind:labelSize={s.labelSize}>
  {#snippet inputs()}
    <section class="lines">
      <div class="head-row">
        <h2 class="card-head">Lines</h2>
        <HelpTip id="lines-tip" label="How the lines line up">
          Every line has the same number of equal parts (1 to 20), so the tick marks line up. Give each line a start and what it counts by, like 0
          by 3 for cups or 0 by 20 for percent. Fractions like 1/4 stay fractions.
        </HelpTip>
      </div>

      <div class="parts-row">
        <label for="equal-parts">Equal parts</label>
        <input
          id="equal-parts" type="number" inputmode="numeric" min={MIN_INTERVALS} max={MAX_INTERVALS} step="1"
          aria-describedby="equal-parts-ticks" value={clean.intervals} onchange={setParts}
        />
        <span id="equal-parts-ticks" class="ticks-note">{clean.intervals + 1} tick marks</span>
      </div>

      {#each s.lines as line, i}
        {@const problems = read.lines[i]?.problems}
        <div class="line" role="group" aria-label="Line {i + 1}">
          <div class="line-head">
            <input type="text" aria-label="Line {i + 1} label" placeholder="Line {i + 1} label, like miles or cost ($)" bind:value={line.label} />
            {#if i >= 2}
              <button class="icon-btn small-icon" aria-label="Remove line {i + 1}" data-tip="Remove" onclick={() => s.lines.splice(i, 1)}><X size={16} /></button>
            {/if}
          </div>
          <div class="range-fields">
            {#each RANGE_FIELDS as [key, name]}
              <div class="range-field">
                <label for="line-{i}-{key}">{name}</label>
                <MathInput id="line-{i}-{key}" aria-invalid={!!problems?.[key]} bind:value={line[key]} />
              </div>
            {/each}
            <div class="range-field">
              <span id="line-{i}-format">Write as</span>
              <div class="segmented" role="radiogroup" aria-labelledby="line-{i}-format">
                {#each Object.entries(FORMATS) as [value, title]}
                  <button
                    type="button" role="radio" aria-label={title} data-tip={title} aria-checked={clean.lines[i]?.format === value}
                    class:on={clean.lines[i]?.format === value} onclick={() => (line.format = value as Format)}
                  >{FORMAT_NAMES[value as Format]}</button>
                {/each}
              </div>
            </div>
          </div>
          {#each RANGE_FIELDS as [key]}
            {#if problems?.[key]}<p class="help problem">{problems[key]}</p>{/if}
          {/each}
          <div class="show-all" role="group" aria-label="Line {i + 1}: every tick shows">
            <span>Every tick:</span>
            {#each SHOW_ALL as [show, name, title]}
              <button type="button" class="btn-ghost small" aria-label={title} onclick={() => showAll(i, show)}>{name}</button>
            {/each}
          </div>
        </div>
      {/each}
      {#if s.lines.length < MAX_LINES}
        <button class="add" onclick={addLine}><Plus size={16} aria-hidden="true" /> Add a third line</button>
      {/if}

      <p class="blank-bar">Click a number on the figure to change it to a blank box, a ? or nothing.</p>

      <div class="segmented" role="radiogroup" aria-label="Copy">
        <button type="button" role="radio" aria-checked={!clean.answers} class:on={!clean.answers} onclick={() => (s.answers = false)}>Student copy</button>
        <button type="button" role="radio" aria-checked={clean.answers} class:on={clean.answers} onclick={() => (s.answers = true)}>Answer key</button>
      </div>
      {#if answers.length}
        <ul class="readout" aria-live="polite">
          <li>{answers.length === 1 ? 'The blank:' : `The ${answers.length} blanks:`}</li>
          {#each answers as a}<li class="value">{a}</li>{/each}
        </ul>
      {/if}
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Marked pair" icon={Link} summary={markSummary}>
      <div class="part">
        <span class="part-name" id="marked-label">Link the numbers at</span>
        <div class="ticks" role="group" aria-labelledby="marked-label">
          {#each Array.from({ length: clean.intervals + 1 }, (_, k) => k) as k}
            <button type="button" class="chip small-chip" class:on={clean.marked.includes(k)} aria-pressed={clean.marked.includes(k)} onclick={() => toggleMark(k)}>{tickName(k)}</button>
          {/each}
        </div>
      </div>
      <div class="part">
        <span class="part-name" id="mark-style-label">With</span>
        <div class="segmented" role="radiogroup" aria-labelledby="mark-style-label">
          {#each Object.entries(MARK_STYLES) as [value, title]}
            <button type="button" role="radio" aria-checked={clean.markStyle === value} class:on={clean.markStyle === value} onclick={() => (s.markStyle = value as MarkStyle)}>{title}</button>
          {/each}
        </div>
      </div>
    </Section>

    <Section title="Line ends" icon={Ruler} summary={endsSummary}>
      <div class="ends">
        {#each ENDS as [key, name, direction]}
          <div class="field">
            <span>{name}</span>
            <CapPicker options={CAPS} label="Lines’ {name.toLowerCase()}" {direction} bind:value={s[key]} />
          </div>
        {/each}
      </div>
    </Section>
  {/snippet}

  {#snippet figure()}
    <div class="stage-figure">
      <DoubleNumberLine settings={clean} layout={drawing} bind:svg />
      <PickLayer figure={pickable} onpick={cycle} />
    </div>
  {/snippet}
</GeneratorPage>

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }

  .lines { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.6rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .parts-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; font-weight: 600; font-size: 0.88rem; padding-bottom: 0.7rem; border-bottom: 1px solid var(--border); }
  .parts-row input { width: 4.5rem; }
  .ticks-note { color: var(--muted); font-weight: 600; font-size: 0.84rem; }
  .line { display: flex; flex-direction: column; gap: 0.45rem; padding-bottom: 0.7rem; border-bottom: 1px solid var(--border); }
  .line-head { display: flex; align-items: center; gap: 0.35rem; }
  .line-head input { flex: 1; min-width: 0; }
  .small-icon { width: 1.8rem; height: 1.8rem; }
  .range-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)) minmax(0, 1.25fr); gap: 0.5rem; }
  .range-field { display: flex; flex-direction: column; gap: 0.3rem; font-weight: 600; font-size: 0.88rem; min-width: 0; }
  .range-field .segmented button { padding: 0.4rem 0.2rem; font-weight: 800; }
  .show-all { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; font-size: 0.84rem; color: var(--muted); font-weight: 600; }
  .small { padding: 0.25rem 0.4rem; border-radius: 8px; font-size: 0.8rem; min-width: 1.7rem; }
  .add {
    align-self: flex-start; display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.35rem 0.6rem;
    border: 1.5px dashed var(--border); border-radius: 999px; background: none; color: var(--blue-dark); font-weight: 700; font-size: 0.85rem;
  }
  .add:hover { background: var(--blue-soft); }
  .help { margin: 0; font-size: 0.84rem; color: var(--muted); }
  .help.problem { color: var(--red); font-weight: 600; }
  .blank-bar { margin: 0; padding: 0.55rem 0.75rem; border-radius: 10px; background: var(--blue-soft); font-size: 0.85rem; font-weight: 600; }
  .readout { margin: 0; padding: 0.55rem 0.75rem; list-style: none; border-radius: 10px; background: var(--blue-soft); font-size: 0.85rem; font-weight: 600; }
  .readout li + li { margin-top: 0.2rem; }
  .readout .value { font-weight: 400; }

  .part { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.75rem; }
  .part:last-child { margin-bottom: 0; }
  .part-name { font-weight: 600; font-size: 0.88rem; }
  .ticks { display: flex; flex-wrap: wrap; gap: 0.3rem; }
  .small-chip { padding: 0.25rem 0.6rem; font-size: 0.85rem; }
  .segmented button { flex: 1; }
  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; }
  .ends { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; }

  .stage-figure { position: relative; }
</style>
