<script lang="ts">
  // The Magnetic Force on a Wire Generator: the setup and its directions,
  // what students are given (current, field and force each shown, hidden or
  // reversed), the other forces, the labels, the title and answer key down the
  // left, the figure on the right. Settings live in the page address. There is
  // no Mirror: a mirrored figure would turn the force the wrong way (ADR 0006),
  // and the direction choices already give every way round.
  import { Eye, Magnet, MoveUpRight, SlidersHorizontal, Tag, Type } from '@lucide/svelte'
  import Choice, { radioKeys, radioTabIndex } from '$lib/shared/Choice.svelte'
  import DirectionField from '$lib/shared/DirectionField.svelte'
  import LabelField from '$lib/shared/LabelField.svelte'
  import { typeLabel, type Label } from '$lib/shared/label'
  import Section from '$lib/shared/Section.svelte'
  import FigureTextSettings from '$shared/FigureTextSettings.svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import { answerLines, currentOf, fieldOf, forceOf, words } from './force'
  import MagneticForce from './MagneticForce.svelte'
  import { MAX_HANG, MAX_SLOPE, MIN_HANG, MIN_SLOPE, SETUP_NAMES, SETUPS, magneticSettings, type Shown } from './settings'

  const gen = generatorState(magneticSettings, 'magnetic-force-on-a-wire', {
    history: 'physicsfigures.magnetic-force-on-a-wire.history',
    presets: 'physicsfigures.magnetic-force-on-a-wire.presets',
  })
  const s = gen.s
  const clean = $derived(gen.snapshot())
  let svg = $state<SVGSVGElement>()

  const say = (d: ReturnType<typeof forceOf>) => words(d, clean.setup, clean.slope)
  const force = $derived(forceOf(clean))
  const noForce = $derived(Math.hypot(force.x, force.y, force.z) < 1e-9)
  const otherForces = $derived(clean.setup === 'incline' || clean.setup === 'hanging')

  const shown = (l: Label) => (l.mode === 'text' ? `“${typeLabel(l.text)}”` : l.mode === 'blank' ? 'blank' : 'no label')
  const SHOWN_WORDS: Record<Shown, string> = { show: 'shown', hide: 'hidden', reverse: 'reversed' }
  const setupSummary = $derived(`${SETUP_NAMES[clean.setup]} · current ${say(currentOf(clean))} · field ${say(fieldOf(clean))}`)
  const givenSummary = $derived(
    `current ${SHOWN_WORDS[clean.currentShown]} · field ${SHOWN_WORDS[clean.fieldShown]} · force ${noForce ? 'none' : SHOWN_WORDS[clean.forceShown]}`,
  )
  const othersSummary = $derived(
    [clean.weight ? 'weight' : '', clean.setup === 'incline' && clean.normal ? 'normal force' : '', clean.setup === 'hanging' && clean.tension ? 'tension' : '']
      .filter(Boolean)
      .join(' · ') || 'none',
  )
  const labelsSummary = $derived([shown(clean.currentLabel), shown(clean.fieldLabel), shown(clean.forceLabel)].join(' · '))
  const textSummary = $derived(
    [clean.titleMode === 'text' && clean.title ? `“${clean.title}”` : 'No title', clean.answerKey ? 'answer key' : 'no answer key'].join(', '),
  )

  const SHOW_OPTIONS = [
    ['show', 'Show'],
    ['hide', 'Hide'],
    ['reverse', 'Reverse'],
  ] as const
  const anglesOn = $derived(
    (clean.setup === 'straight' && clean.wireField === 'plane') || clean.setup === 'incline' || clean.setup === 'hanging',
  )
</script>

<GeneratorPage name="Magnetic Force on a Wire Generator" filename="magnetic-force-on-a-wire" {gen} {svg}>
  {#snippet settings()}
    <Section title="Setup" icon={Magnet} summary={setupSummary}>
      <div class="setups" role="radiogroup" aria-label="Setup">
        {#each SETUPS as setup (setup)}
          <button
            type="button"
            role="radio"
            aria-checked={clean.setup === setup}
            tabindex={radioTabIndex(SETUPS, clean.setup, setup)}
            class:on={clean.setup === setup}
            onclick={() => (s.setup = setup)}
            onkeydown={(e) => radioKeys(e, SETUPS, clean.setup, (next) => (s.setup = next))}
          >
            {SETUP_NAMES[setup]}
          </button>
        {/each}
      </div>

      {#if clean.setup === 'straight'}
        <div class="field">
          Current
          <Choice name="Current" options={[['right', 'Right'], ['left', 'Left'], ['up', 'Up'], ['down', 'Down']] as const} bind:value={s.wireCurrent} />
        </div>
        <div class="field">
          Field
          <Choice name="Field" options={[['in', 'Into the page'], ['out', 'Out of the page'], ['plane', 'Along the page']] as const} bind:value={s.wireField} />
        </div>
        {#if clean.wireField === 'plane'}
          <DirectionField name="Field" bind:value={s.fieldAngle} />
          {#if noForce}<p class="note">The field runs along the wire, so there is no force on it.</p>{/if}
        {/if}
      {:else if clean.setup === 'poles'}
        <div class="field">
          Current
          <Choice name="Current" options={[['toward', 'Toward you'], ['away', 'Away from you']] as const} bind:value={s.polesCurrent} />
        </div>
        <div class="field">
          N pole on the
          <Choice name="N pole" options={[['left', 'Left'], ['right', 'Right']] as const} bind:value={s.northOn} />
        </div>
        <label class="check"><input type="checkbox" bind:checked={s.poleLabels} /> Letter the poles N and S</label>
        {#if !clean.poleLabels}<p class="note">Both poles are drawn alike, for students to find which is N.</p>{/if}
      {:else if clean.setup === 'rails'}
        <div class="field">
          Battery’s + terminal
          <Choice name="Battery’s + terminal" options={[['top', 'Top rail'], ['bottom', 'Bottom rail']] as const} bind:value={s.batteryPlus} />
        </div>
        <div class="field">
          Field
          <Choice name="Field" options={[['in', 'Into the page'], ['out', 'Out of the page']] as const} bind:value={s.railsField} />
        </div>
      {:else if clean.setup === 'incline'}
        <label class="field">
          Slope
          <span class="slider">
            <input type="range" min={MIN_SLOPE} max={MAX_SLOPE} bind:value={s.slope} />
            <output>{clean.slope}°</output>
          </span>
        </label>
        <div class="field">
          Field
          <Choice
            name="Field"
            options={[['up', 'Up'], ['down', 'Down'], ['awayFromRails', 'Out of the rails'], ['intoRails', 'Into the rails']] as const}
            bind:value={s.inclineField}
          />
        </div>
        <p class="note">Up and down are vertical; out of and into the rails are at right angles to them.</p>
        <div class="field">
          Current in the rod
          <Choice name="Current in the rod" options={[['in', 'Into the page'], ['out', 'Out of the page']] as const} bind:value={s.inclineCurrent} />
        </div>
      {:else}
        <label class="field">
          Angle from the vertical
          <span class="slider">
            <input type="range" min={MIN_HANG} max={MAX_HANG} bind:value={s.hangAngle} />
            <output>{clean.hangAngle}°</output>
          </span>
        </label>
        <div class="field">
          Field
          <Choice name="Field" options={[['up', 'Up'], ['down', 'Down']] as const} bind:value={s.hangField} />
        </div>
        <div class="field">
          Current in the rod
          <Choice name="Current in the rod" options={[['in', 'Into the page'], ['out', 'Out of the page']] as const} bind:value={s.hangCurrent} />
        </div>
        <p class="note">The rod swings out the way the magnetic force pushes it.</p>
      {/if}
      <p class="note">
        {#if noForce}No force on the wire.{:else}The force is worked out from the current and the field: {say(force)}.{/if}
      </p>
    </Section>

    <Section title="What students see" icon={Eye} summary={givenSummary}>
      <div class="field">
        Current
        <Choice name="Current shown" options={SHOW_OPTIONS} bind:value={s.currentShown} />
      </div>
      {#if clean.setup === 'rails' && clean.currentShown === 'hide'}<p class="note">The battery’s + and − are left off too.</p>{/if}
      <div class="field">
        Field
        <Choice name="Field shown" options={SHOW_OPTIONS} bind:value={s.fieldShown} />
      </div>
      <div class="field">
        Magnetic force
        <Choice name="Magnetic force shown" options={SHOW_OPTIONS} bind:value={s.forceShown} />
      </div>
      <p class="note">Hide one for students to find. Reverse draws it the wrong way on purpose, for a multiple-choice distractor; the answer key says so.</p>
    </Section>

    {#if otherForces}
      <Section title="Other forces" icon={MoveUpRight} summary={othersSummary}>
        <label class="check"><input type="checkbox" bind:checked={s.weight} /> Weight</label>
        {#if clean.setup === 'incline'}
          <label class="check"><input type="checkbox" bind:checked={s.normal} /> Normal force</label>
        {:else}
          <label class="check"><input type="checkbox" bind:checked={s.tension} /> Tension</label>
        {/if}
        <p class="note">Arrows show directions only, not sizes.</p>
      </Section>
    {/if}

    <Section title="Labels" icon={Tag} summary={labelsSummary}>
      <div class="field">Current <LabelField name="Current label" bind:label={s.currentLabel} placeholder="I" /></div>
      <div class="field">Field <LabelField name="Field label" bind:label={s.fieldLabel} placeholder="B" /></div>
      <div class="field">Magnetic force <LabelField name="Magnetic force label" bind:label={s.forceLabel} placeholder="F" /></div>
      {#if clean.setup === 'rails'}
        <label class="check"><input type="checkbox" bind:checked={s.lengthMark} /> The rod’s length between the rails</label>
        {#if clean.lengthMark}<div class="field"><LabelField name="Length label" bind:label={s.lengthLabel} placeholder="ℓ" /></div>{/if}
      {/if}
      {#if anglesOn}
        <label class="check">
          <input type="checkbox" bind:checked={s.angleMark} />
          {clean.setup === 'hanging' ? 'Angle from the vertical' : clean.setup === 'incline' ? 'Angle of the slope' : 'Angle between the wire and the field'}
        </label>
        {#if clean.angleMark}
          {#if clean.setup === 'hanging'}
            <div class="field"><LabelField name="Angle label" bind:label={s.hangAngleLabel} placeholder="θ" /></div>
          {:else}
            <div class="field"><LabelField name="Angle label" bind:label={s.angleLabel} placeholder="α" /></div>
          {/if}
        {/if}
      {/if}
      {#if otherForces}
        {#if clean.weight}<div class="field">Weight <LabelField name="Weight label" bind:label={s.weightLabel} placeholder="mg" /></div>{/if}
        {#if clean.setup === 'incline' && clean.normal}<div class="field">Normal force <LabelField name="Normal force label" bind:label={s.normalLabel} placeholder="F_N" /></div>{/if}
        {#if clean.setup === 'hanging' && clean.tension}<div class="field">Tension <LabelField name="Tension label" bind:label={s.tensionLabel} placeholder="T" /></div>{/if}
      {/if}
      <div class="field">
        Vector notation
        <Choice name="Vector notation" options={[['none', 'None'], ['arrow', 'Arrow'], ['bold', 'Bold']] as const} bind:value={s.notation} />
      </div>
      <p class="note">On the field and the forces; the current stays as typed.</p>
    </Section>

    <Section title="Title and answer key" icon={Type} summary={textSummary}>
      <FigureTextSettings bind:titleMode={s.titleMode} bind:title={s.title} bind:answerKey={s.answerKey} answer={answerLines(clean).join(' · ')} />
    </Section>

    <Section title="Figure" icon={SlidersHorizontal} summary={clean.color ? 'color' : 'black and white'}>
      <label class="check"><input type="checkbox" bind:checked={s.color} /> Color (for slides)</label>
    </Section>
  {/snippet}

  {#snippet figure()}
    <MagneticForce settings={clean} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .setups { display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem; margin-bottom: 0.75rem; }
  .setups button {
    padding: 0.45rem 0.6rem;
    border: 1px solid var(--border);
    border-radius: 9px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-size: 0.9rem;
    cursor: pointer;
  }
  .setups button:hover { background: var(--blue-soft); }
  .setups button.on { border-color: var(--blue); background: var(--blue-soft); color: var(--blue-dark); font-weight: 700; }
</style>
