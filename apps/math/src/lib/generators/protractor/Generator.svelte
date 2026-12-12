<script lang="ts">
  // The Protractor Generator: an angle with a 180° protractor laid over it,
  // its center on the vertex, for students to read; or just the first ray,
  // for them to draw the angle. Length Reading's partner: the same kind of
  // settings, chart title and answer key, with a protractor for the ruler.
  import { Angle, CaseUpper, Gauge, Type } from '@lucide/svelte'
  import FigureTextSettings from '$shared/FigureTextSettings.svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import CapPicker from '../parallel-lines/CapPicker.svelte'
  import { CAPS } from '../parallel-lines/settings.js'
  import DegreeField from './DegreeField.svelte'
  import ProtractorFigure from './ProtractorFigure.svelte'
  import {
    ANGLE_LABELS, ANGLE_LABEL_NAMES, MARKS, MODES, MODE_NAMES, NUMBERS, SCALES, SCALE_NAMES, STARTS, START_NAMES,
    answerLine, hasNext, protractorSettings, randomAngle, type ProtractorSettings,
  } from './settings'

  const gen = generatorState(protractorSettings, 'protractor')
  const s = gen.s
  let svg = $state<SVGSVGElement>()

  /** Changes settings, keeping the rest within the rules between them (every ray on the protractor). */
  const set = (patch: Partial<ProtractorSettings>) => Object.assign(s, protractorSettings.tidy({ ...$state.snapshot(s), ...patch }))

  const draw = $derived(s.mode === 'draw')
  const second = $derived(hasNext(s))
  const marksBetween = $derived(s.angle % Number(s.marks) !== 0 || (s.start === 'any' && s.from % Number(s.marks) !== 0))

  const angleSummary = $derived(
    [`${draw ? 'Draw' : 'Measure'} ${s.angle}°`, second ? `and ${s.next}°` : '', `from the ${START_NAMES[s.start].toLowerCase()}`, s.turn ? `turned ${s.turn}°` : '']
      .filter(Boolean)
      .join(' '),
  )
  const protractorSummary = $derived(`${SCALE_NAMES[s.scales]}, ${s.marks}° marks, numbered every ${s.numbers}°`)
  const raysSummary = $derived(
    [s.past ? 'Past the edge' : 'To the edge', s.points ? 'points' : '', !draw && s.arc ? (s.label === 'none' ? 'arc' : `arc with ${ANGLE_LABEL_NAMES[s.label].toLowerCase()}`) : '']
      .filter(Boolean)
      .join(', '),
  )
  const textSummary = $derived(
    [s.titleMode === 'text' && s.title ? `“${s.title}”` : 'No title', s.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )
  const letters = $derived(
    [
      { key: 'p1', label: 'First ray' },
      { key: 'vertex', label: 'Vertex' },
      ...(draw ? [] : [{ key: 'p2', label: 'Second ray' }]),
      ...(second ? [{ key: 'p3', label: 'Third ray' }] : []),
    ] as { key: 'p1' | 'vertex' | 'p2' | 'p3'; label: string }[],
  )
</script>

<GeneratorPage name="Protractor Generator" filename="protractor" settingsWidth={27} {gen} {svg} bind:labelSize={s.labelSize}>
  {#snippet settings()}
    <Section title="Angle" summary={angleSummary} icon={Angle} open>
      <div class="segmented" role="radiogroup" aria-label="Students">
        {#each MODES as mode (mode)}
          <button type="button" role="radio" aria-checked={s.mode === mode} class:on={s.mode === mode} onclick={() => (s.mode = mode)}>
            {MODE_NAMES[mode]} the angle
          </button>
        {/each}
      </div>
      <p class="note">
        {draw ? 'Only the first ray is drawn, with the protractor on it, for students to draw the angle.' : 'Both rays are drawn, for students to read the angle.'}
      </p>
      <div class="fields">
        <DegreeField
          label={draw ? 'Angle to draw' : 'Angle'}
          value={s.angle}
          min={1}
          max={Math.min(179, 180 - (second ? s.next : 0))}
          onchange={(angle) => set({ angle })}
          onrandom={() => set({ angle: randomAngle(s) })}
        />
      </div>
      <p class="field-label">First ray on</p>
      <div class="segmented" role="radiogroup" aria-label="First ray on">
        {#each STARTS as start (start)}
          <button type="button" role="radio" aria-checked={s.start === start} class:on={s.start === start} onclick={() => set({ start })}>
            {START_NAMES[start]}
          </button>
        {/each}
      </div>
      {#if s.start === 'any'}
        <div class="fields">
          <DegreeField
            label="First ray at"
            value={s.from}
            min={0}
            max={180 - s.angle - (second ? s.next : 0)}
            hint="Its reading on the inner scale. The angle opens counterclockwise from it, so students subtract two readings."
            onchange={(from) => set({ from })}
          />
        </div>
      {:else if s.start === 'left' && s.scales === 'two' && !draw}
        <p class="note">The angle opens to the left, so it’s read on the outer scale: {s.angle}°, not {180 - s.angle}°.</p>
      {/if}
      {#if !draw}
        <label class="check">
          <input type="checkbox" checked={s.next > 0} onchange={(e) => set({ next: e.currentTarget.checked ? Math.max(1, Math.min(40, 180 - s.angle)) : 0 })} />
          <span>
            <strong>A second angle beside it</strong>
            <small>Sharing the second ray, for adding adjacent angles.</small>
          </span>
        </label>
        {#if second}
          <div class="fields">
            <DegreeField label="Second angle" value={s.next} min={1} max={180 - s.angle} onchange={(next) => set({ next: Math.max(1, next) })} />
          </div>
        {/if}
      {/if}
      <div class="fields">
        <DegreeField
          label="Turn"
          value={s.turn}
          min={-180}
          max={180}
          hint="Turns the protractor and rays together, counterclockwise, so the first ray isn’t level."
          onchange={(turn) => set({ turn })}
        />
      </div>
      {#if marksBetween}
        <p class="note">A ray falls between the {s.marks}° marks, so students estimate its reading.</p>
      {/if}
    </Section>

    <Section title="Protractor" summary={protractorSummary} icon={Gauge} open>
      <div class="segmented" role="radiogroup" aria-label="Scales">
        {#each SCALES as scales (scales)}
          <button type="button" role="radio" aria-checked={s.scales === scales} class:on={s.scales === scales} onclick={() => (s.scales = scales)}>
            {SCALE_NAMES[scales]}
          </button>
        {/each}
      </div>
      <p class="note">
        {s.scales === 'two'
          ? 'The inner row counts from 0 on the right, the outer row from 0 on the left.'
          : `One row of numbers, counting from the 0 on the ${s.start === 'left' ? 'left' : 'right'}, where the first ray is.`}
      </p>
      <p class="field-label">Smallest marks</p>
      <div class="chips" role="radiogroup" aria-label="Smallest marks">
        {#each MARKS as marks (marks)}
          <button type="button" role="radio" aria-checked={s.marks === marks} class="chip" class:on={s.marks === marks} onclick={() => (s.marks = marks)}>{marks}°</button>
        {/each}
      </div>
      <p class="field-label">Numbered every</p>
      <div class="chips" role="radiogroup" aria-label="Numbered every">
        {#each NUMBERS as numbers (numbers)}
          <button type="button" role="radio" aria-checked={s.numbers === numbers} class="chip" class:on={s.numbers === numbers} onclick={() => (s.numbers = numbers)}>
            {numbers}°
          </button>
        {/each}
      </div>
    </Section>

    <Section title="Rays, points and arcs" summary={raysSummary} icon={CaseUpper}>
      <label class="check first">
        <input type="checkbox" bind:checked={s.past} />
        <span>
          <strong>Rays run past the edge</strong>
          <small>Otherwise they stop at the protractor’s edge.</small>
        </span>
      </label>
      <p class="field-label">Ray ends</p>
      <div class="cap-row"><CapPicker bind:value={s.cap} side="end" label="Ray ends" /></div>
      {#if s.points && !s.past && s.cap !== 'none'}
        <p class="note">Rays that stop at the edge end in their points instead of the {CAPS[s.cap].toLowerCase()}.</p>
      {/if}
      <label class="check">
        <input type="checkbox" bind:checked={s.points} />
        <span>
          <strong>Points with letters</strong>
          <small>A point on each ray and at the vertex, to name the angle {draw ? '' : `like ∠${s.p1}${s.vertex}${s.p2}`}.</small>
        </span>
      </label>
      {#if s.points}
        <div class="letters">
          {#each letters as l (l.key)}
            <label>
              <span>{l.label}</span>
              <input type="text" maxlength="3" autocomplete="off" spellcheck="false" bind:value={s[l.key]} />
            </label>
          {/each}
        </div>
      {/if}
      {#if !draw}
        <label class="check">
          <input type="checkbox" bind:checked={s.arc} />
          <span>
            <strong>Angle arc</strong>
            <small>{second ? 'An arc in each angle' : 'An arc in the angle'}, to show which one to measure.</small>
          </span>
        </label>
        {#if s.arc}
          <p class="field-label">In the arc</p>
          <div class="segmented" role="radiogroup" aria-label="In the arc">
            {#each ANGLE_LABELS as label (label)}
              <button type="button" role="radio" aria-checked={s.label === label} class:on={s.label === label} onclick={() => (s.label = label)}>
                {ANGLE_LABEL_NAMES[label]}
              </button>
            {/each}
          </div>
          {#if s.label === 'text'}
            <div class="letters">
              <label><span>{second ? 'First angle' : 'Angle'}</span><input type="text" maxlength="12" bind:value={s.text1} /></label>
              {#if second}<label><span>Second angle</span><input type="text" maxlength="12" bind:value={s.text2} /></label>{/if}
            </div>
          {:else if s.label === 'measure'}
            <p class="note">The measure is the answer, so this is for an answer key or a worked example.</p>
          {/if}
        {/if}
      {/if}
    </Section>

    <Section title="Title and answer key" summary={textSummary} icon={Type}>
      <FigureTextSettings bind:titleMode={s.titleMode} bind:title={s.title} bind:answerKey={s.answerKey} answer={answerLine(s)} />
    </Section>
  {/snippet}
  {#snippet figure()}
    <ProtractorFigure settings={s} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .field-label { margin: 0.9rem 0 0.45rem; font-weight: 700; font-size: 0.9rem; }
  .fields { margin-top: 0.9rem; }
  .note { margin: 0.7rem 0 0; color: var(--muted); font-size: 0.85rem; }
  .segmented button { font-size: 0.8rem; }
  .cap-row { display: flex; max-width: 8rem; }
  .check { display: flex; align-items: flex-start; gap: 0.6rem; margin-top: 1rem; cursor: pointer; }
  .check.first { margin-top: 0; }
  .check input { width: 1.1rem; height: 1.1rem; margin: 0.15rem 0 0; accent-color: var(--blue); }
  .check span { display: flex; flex-direction: column; }
  .check strong { font-size: 0.9rem; }
  .check small { color: var(--muted); font-size: 0.82rem; }
  .letters { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 0.7rem; }
  .letters label { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.8rem; font-weight: 600; color: var(--muted); }
  .letters input { width: 5.5rem; }
</style>
