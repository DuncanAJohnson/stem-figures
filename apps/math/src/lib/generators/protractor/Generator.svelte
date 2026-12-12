<script lang="ts">
  // The Protractor Generator: an angle with a 180° protractor laid over it,
  // its center on the vertex, for students to read; or just the first ray,
  // for them to draw the angle. Length Reading's partner: the same kind of
  // settings, chart title and answer key, with a protractor for the ruler.
  //
  // The angle card holds what makes the question (measure or draw, the
  // angle, where the first ray lies, a second angle); the rest of the look is
  // tucked into a collapsed section. Each angle's arc and label, and the
  // lettered points, are set on the figure itself, by clicking them, as on
  // the Parallel Lines and Angles Generators, whose picking and popups it shares.
  import { Gauge, Type } from '@lucide/svelte'
  import FigureTextSettings from '$shared/FigureTextSettings.svelte'
  import { frameBox } from '$shared/FigureFrame.svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import Section from '$shared/Section.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import LabelPicker from '$lib/labeling/LabelPicker.svelte'
  import PickLayer from '$lib/labeling/PickLayer.svelte'
  import PointOptions from '$lib/labeling/PointOptions.svelte'
  import Popover from '$lib/labeling/Popover.svelte'
  import type { Part } from '$lib/labeling/pick.js'
  import MathInput from '$lib/shared/MathInput.svelte'
  import CapPicker from '../parallel-lines/CapPicker.svelte'
  import { CAPS } from '../parallel-lines/settings.js'
  import DegreeField from './DegreeField.svelte'
  import ProtractorFigure from './ProtractorFigure.svelte'
  import { buildProtractor } from './layout'
  import {
    MARKS, MODES, MODE_NAMES, NUMBERS, SCALES, SCALE_NAMES, STARTS, START_NAMES,
    angleStyle, answerLine, hasNext, protractorSettings, randomAngle, styleAngle, type ProtractorSettings,
  } from './settings'

  const gen = generatorState(protractorSettings, 'protractor')
  const s = gen.s
  let svg = $state<SVGSVGElement>()

  /** Changes settings, keeping the rest within the rules between them (every ray on the protractor). */
  const set = (patch: Partial<ProtractorSettings>) => Object.assign(s, protractorSettings.tidy({ ...$state.snapshot(s), ...patch }))

  const draw = $derived(s.mode === 'draw')
  const second = $derived(hasNext(s))
  const marksBetween = $derived(s.angle % Number(s.marks) !== 0 || (s.start === 'any' && s.from % Number(s.marks) !== 0))

  const lookSummary = $derived(
    [`${SCALE_NAMES[s.scales]}, ${s.marks}° marks`, s.past ? 'rays past the edge' : 'rays to the edge', s.turn ? `turned ${s.turn}°` : '']
      .filter(Boolean)
      .join(' · '),
  )
  const textSummary = $derived(
    [s.titleMode === 'text' && s.title ? `“${s.title}”` : 'No title', s.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )

  // What can be clicked on the figure, over the frame FigureFrame draws it in.
  const drawing = $derived(buildProtractor(s))
  const pickable = $derived.by(() => {
    const f = drawing.frame
    const box = frameBox(f.w, f.h, s.titleMode === 'text' ? s.title : '', s.answerKey ? answerLine(s) : '')
    return { frame: { x: f.x - box.left, y: f.y - box.top, w: box.w, h: box.h }, segments: [], ...drawing.pick, labels: drawing.labels }
  })

  // The popup open, for an angle or a point, and where.
  let popup = $state<{ part: Part; at: { x: number; y: number } } | null>(null)
  const close = () => (popup = null)
  // A part that's gone (draw mode, or the second angle taken away) closes its popup.
  $effect(() => {
    if (!popup) return
    const { kind, key } = popup.part
    if (!(kind === 'angle' ? drawing.pick.angles : drawing.pick.spots).some((p) => p.key === key)) close()
  })

  const POINT_KEYS = { v: 'vertex', p1: 'p1', p2: 'p2', p3: 'p3' } as const
  const POINT_TITLES = { v: 'The vertex', p1: 'A point on the first ray', p2: 'A point on the second ray', p3: 'A point on the third ray' }
  /** Shows or hides the points (all of them, so the angle can be named), or renames this one. */
  function setPoint(key: keyof typeof POINT_KEYS, name: string | undefined) {
    if (name === undefined) s.points = false
    else if (!s.points) s.points = true
    else set({ [POINT_KEYS[key]]: name })
  }
</script>

<GeneratorPage name="Protractor Generator" filename="protractor" {gen} {svg} bind:labelSize={s.labelSize}>
  {#snippet inputs()}
    <section class="card-body">
      <div class="head-row">
        <h2 class="card-head">Angle</h2>
        <HelpTip id="protractor-tip" label="How the figure works">
          Measure draws both rays, for students to read the angle; Draw shows only the first ray with the protractor on it,
          for students to draw the second. The first ray lies on the right-hand 0, the left-hand 0 (so the angle is read on
          the outer scale) or any reading (so students read both rays and subtract). Click an angle on the figure to give it
          an arc, its measure or a letter, or click the vertex or a ray's end for lettered points that name it, like ∠ABC.
        </HelpTip>
      </div>
      <div class="segmented" role="radiogroup" aria-label="Students">
        {#each MODES as mode (mode)}
          <button type="button" role="radio" aria-checked={s.mode === mode} class:on={s.mode === mode} onclick={() => (s.mode = mode)}>
            {MODE_NAMES[mode]} the angle
          </button>
        {/each}
      </div>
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
            hint="Its reading on the inner scale. The angle opens counterclockwise from it."
            onchange={(from) => set({ from })}
          />
        </div>
      {:else if s.start === 'left' && s.scales === 'two' && !draw}
        <p class="note">It opens to the left, so it’s read on the outer scale: {s.angle}°, not {180 - s.angle}°.</p>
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
      {#if marksBetween}
        <p class="note">A ray falls between the {s.marks}° marks, so students estimate its reading.</p>
      {/if}
      <p class="note on-figure">
        On the figure, click {draw ? 'the vertex or the ray’s end' : `${second ? 'an angle' : 'the angle'} to give it an arc, its measure or a letter, or the vertex or a ray’s end`} to add lettered points.
      </p>
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Protractor and rays" summary={lookSummary} icon={Gauge}>
      <p class="field-label first">Scales</p>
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
      <div class="pair">
        <label>
          Marks every
          <select bind:value={s.marks}>{#each MARKS as m (m)}<option value={m}>{m}°</option>{/each}</select>
        </label>
        <label>
          Numbered every
          <select bind:value={s.numbers}>{#each NUMBERS as n (n)}<option value={n}>{n}°</option>{/each}</select>
        </label>
      </div>
      <p class="field-label">Rays</p>
      <div class="rays">
        <div class="segmented" role="radiogroup" aria-label="Rays">
          <button type="button" role="radio" aria-checked={s.past} class:on={s.past} onclick={() => (s.past = true)}>Past the edge</button>
          <button type="button" role="radio" aria-checked={!s.past} class:on={!s.past} onclick={() => (s.past = false)}>To the edge</button>
        </div>
        <div class="cap"><CapPicker bind:value={s.cap} side="end" label="Ray ends" /></div>
      </div>
      {#if s.points && !s.past && s.cap !== 'none'}
        <p class="note">Rays that stop at the edge end in their points instead of the {CAPS[s.cap].toLowerCase()}.</p>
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
    </Section>

    <Section title="Title and answer key" summary={textSummary} icon={Type}>
      <FigureTextSettings bind:titleMode={s.titleMode} bind:title={s.title} bind:answerKey={s.answerKey} answer={answerLine(s)} />
    </Section>
  {/snippet}

  {#snippet figure()}
    <div class="stage">
      <ProtractorFigure settings={s} bind:svg />
      <PickLayer figure={pickable} selected={popup?.part ?? null} onpick={(part, at) => (popup = { part, at })} />
    </div>
  {/snippet}
</GeneratorPage>

{#if popup}
  <Popover at={popup.at} onclose={close} label="Settings for this part of the figure">
    {#if popup.part.kind === 'angle'}
      {@const i = Number(popup.part.key) - 1}
      {@const a = angleStyle(s, i)}
      {@const measure = drawing.angles[i]?.measure ?? 0}
      <div class="pop-head">
        <span>{second ? (i === 0 ? 'The first angle' : 'The second angle') : 'The angle'}</span>
        <span class="measure">{measure}°</span>
      </div>
      <div class="group">
        <span class="name" id="pop-arc">Arc</span>
        <div class="segmented" role="radiogroup" aria-labelledby="pop-arc">
          <button type="button" role="radio" aria-checked={!a.arc} class:on={!a.arc} onclick={() => set(styleAngle(s, i, { arc: false }))}>None</button>
          <button type="button" role="radio" aria-checked={a.arc} class:on={a.arc} onclick={() => set(styleAngle(s, i, { arc: true }))}>Arc</button>
        </div>
      </div>
      <div class="group">
        <span class="name" id="pop-label">Label in the arc</span>
        <LabelPicker id="pop-label" value={a.label} onpick={(label) => set(styleAngle(s, i, { label }))} />
        {#if a.label === 'text'}
          <MathInput id="pop-text" aria-label="Label text" placeholder={i === 0 ? 'x' : 'y'} maxlength="12" bind:value={() => a.text, (text) => set(styleAngle(s, i, { text }))} />
        {/if}
      </div>
      {#if a.label === 'measure'}<p class="hint">The measure is the answer, so this is for an answer key or a worked example.</p>{/if}
    {:else if popup.part.kind === 'point'}
      {@const key = popup.part.key as keyof typeof POINT_KEYS}
      <div class="pop-head"><span>{POINT_TITLES[key]}</span></div>
      <PointOptions name={s.points ? s[POINT_KEYS[key]] : undefined} onchange={(name) => setPoint(key, name)} />
      <p class="hint">Points come as a set: one on each ray and at the vertex.</p>
    {/if}
  </Popover>
{/if}

<style>
  .card-body { padding: 1rem 1.1rem; display: flex; flex-direction: column; }
  .head-row { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.6rem; }
  .card-head { margin: 0; font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .field-label { margin: 0.9rem 0 0.45rem; font-weight: 700; font-size: 0.9rem; }
  .field-label.first { margin-top: 0; }
  .fields { margin-top: 0.9rem; }
  .note { margin: 0.7rem 0 0; color: var(--muted); font-size: 0.85rem; }
  .on-figure { margin-top: 1rem; }
  .segmented button { font-size: 0.8rem; }
  .check { display: flex; align-items: flex-start; gap: 0.6rem; margin-top: 1rem; cursor: pointer; }
  .check input { width: 1.1rem; height: 1.1rem; margin: 0.15rem 0 0; accent-color: var(--blue); }
  .check span { display: flex; flex-direction: column; }
  .check strong { font-size: 0.9rem; }
  .check small { color: var(--muted); font-size: 0.82rem; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; margin-top: 0.9rem; }
  .pair label { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 700; font-size: 0.9rem; }
  .rays { display: flex; align-items: center; gap: 0.5rem; }
  .rays .segmented { flex: 1; }
  .rays .segmented button { white-space: nowrap; }
  .cap { display: flex; width: 5.5rem; flex: none; }
  .stage { position: relative; }
</style>
