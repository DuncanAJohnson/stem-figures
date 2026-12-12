<script lang="ts">
  // The Polar Graph Generator: presets, what's graphed and collapsed settings
  // on the left, the figure card on the right. Settings are mirrored into the
  // page address so a bookmark or shared link brings back exactly this graph,
  // and the server renders that same graph on first load. Rows are typed and
  // styled the way the Coordinate Grid Generator's are.
  import { ChartSpline, Compass, Heading, Plus, Target, X } from '@lucide/svelte'
  import GeneratorPage from '$shared/GeneratorPage.svelte'
  import { generatorState } from '$shared/generatorState.svelte'
  import HelpTip from '$shared/HelpTip.svelte'
  import LabelField from '$shared/LabelField.svelte'
  import Section from '$shared/Section.svelte'
  import MathInput from '$lib/shared/MathInput.svelte'
  import RowStyle from '$lib/shared/RowStyle.svelte'
  import { buildPolar } from './layout.js'
  import PolarGraph from './PolarGraph.svelte'
  import { readRow } from './polar.js'
  import {
    ANGLE_LABELS, DIRECTIONS, GRIDLINES, GUIDES, MAX_RINGS, RING_SIDES, ROW_DEFAULTS, R_GRAPHS, SECTORS, SPOKES, UNITS, angleUnit,
    cleanSettings, ringStepOf, settingsFromParams, settingsToQuery, type Direction, type Guide, type RawSettings, type Row, type Settings,
  } from './settings.js'

  // There's always a row to type the next curve in.
  const blankRow = (): Row => ({ ...ROW_DEFAULTS })
  const withRow = (s: Settings): Settings => (s.equations.length ? s : { ...s, equations: [blankRow()] })

  const gen = generatorState(
    {
      tidy: (s) => withRow(cleanSettings(s as RawSettings)),
      fromParams: (params) => withRow(settingsFromParams(params)),
      toQuery: settingsToQuery,
      keyOf: settingsToQuery,
    },
    'polar-graph',
    { history: 'mathfigures.polar-graph.history', presets: 'mathfigures.polar-graph.presets' },
  )
  const s = gen.s
  const clean = $derived(gen.snapshot())
  const unit = $derived(angleUnit(clean))
  const reads = $derived(clean.equations.map((r) => readRow(r.text, unit)))
  const notes = $derived(buildPolar(clean).notes)
  const ringStep = $derived(ringStepOf(clean))

  // The usual curves, ready to change. Degrees get a spiral that fits in degrees.
  const CURVES = $derived([
    ['Circle through the pole', 'r=4cos(theta)'],
    ['Circle around the pole', 'r=3'],
    ['Cardioid', 'r=2+2cos(theta)'],
    ['Limaçon with an inner loop', 'r=1+2cos(theta)'],
    ['Dimpled limaçon', 'r=3+2cos(theta)'],
    ['Rose with 3 petals', 'r=4cos(3theta)'],
    ['Rose with 4 petals', 'r=4sin(2theta)'],
    ['Lemniscate', 'r^2=16cos(2theta)'],
    ['Spiral', unit === 'degrees' ? 'r=theta/180,0<=theta<=720' : 'r=theta/3,0<=theta<=4pi'],
    ['Line through the pole', 'theta=pi/4'],
  ])

  /** A new row, unless the last one is still empty, which gets the text (if any) or the focus instead. */
  function addRow(text = '') {
    if (s.equations.at(-1)?.text.trim() !== '') s.equations.push(blankRow())
    const i = s.equations.length - 1
    if (text) s.equations[i].text = text
    else requestAnimationFrame(() => document.getElementById(`eq-${i}`)?.focus())
  }
  function removeRow(i: number) {
    s.equations.splice(i, 1)
    if (!s.equations.length) s.equations.push(blankRow())
  }
  function addCurve(event: Event & { currentTarget: HTMLSelectElement }) {
    const text = event.currentTarget.value
    event.currentTarget.value = ''
    if (text) addRow(text)
  }

  const SPOKE_OPTIONS = $derived(
    Object.entries(SPOKES).map(([n, a]) => [Number(n), clean.unit === 'degrees' ? `Every ${a.degrees}` : `Every ${a.radians} (${a.degrees})`] as const),
  )
  const RING_EVERY_OPTIONS: [number, string][] = [
    [1, 'Every ring'],
    [2, 'Every 2nd ring'],
    [0, 'No numbers'],
  ]
  const ringSides = $derived(
    Object.entries(RING_SIDES)
      .filter(([k]) => clean.sector === 'full' || (k !== 'down' && (clean.sector === 'half' || k !== 'left')))
      .map(([k, name]) => [k, clean.unit === 'degrees' ? name.replace('3π/2', '270°').replace('π/2', '90°').replace('π', '180°').replace(/0$/, '0°') : name]),
  )

  const titleSummary = $derived(clean.titleMode === 'blank' ? 'Blank line' : clean.titleMode === 'text' && clean.title.trim() ? `“${clean.title.trim()}”` : 'None')
  const gridSummary = $derived(
    [
      SECTORS[clean.sector].replace(/ \(.*\)/, ''),
      `${clean.rings} ${clean.rings === 1 ? 'ring' : 'rings'} by ${ringStep.problem ? 1 : clean.ringStep}`,
      clean.ringEvery ? 'numbered' : 'unnumbered',
      clean.gridlines === 'none' ? 'no gridlines' : `${GRIDLINES[clean.gridlines].toLowerCase()} lines`,
    ].join(' · '),
  )
  const anglesSummary = $derived(
    [UNITS[clean.unit], `spokes every ${SPOKES[clean.spokes][clean.unit === 'degrees' ? 'degrees' : 'radians']}`, ANGLE_LABELS[clean.angleLabels].toLowerCase()].join(' · '),
  )

  let svg = $state<SVGSVGElement>()
  const filename = $derived(
    (clean.titleMode === 'text' && clean.title.trim() ? clean.title.trim() : 'polar-graph')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'polar-graph',
  )
</script>

<GeneratorPage name="Polar Graph Generator" {filename} {gen} {svg} bind:labelSize={s.labelSize}>
  {#snippet inputs()}
    <section class="equations">
      <div class="head-row">
        <h2 class="card-head">Curves and points</h2>
        <HelpTip id="polar-tip" label="How to type a curve or point">
          Type a curve as r = …, like r = 1 + 2cos θ, r = 4sin(3θ) or r = 3, or as r² = …, like r^2 = 9cos(2θ). Type theta for θ,
          pi for π and ^ for a power. To draw only part of a curve, give its θ range after a comma: r = θ, 0 ≤ θ ≤ 4π (type
          &lt;= for ≤). A line through the pole is θ = π/4. Points are (r, θ), like (3, π/3) or (−2, 30°), and can be named:
          A(3, π/3). A negative r is plotted the opposite way. Type ° (or deg) for degrees; on a graph in degrees, plain numbers are
          degrees too.
        </HelpTip>
      </div>
      {#each s.equations as row, i}
        {@const read = reads[i]}
        <div class="row">
          <RowStyle {row} id="eq-{i}-style" label="row {i + 1}" isPoints={!!read?.points} hasArrows={false} labelExample="A(3, π/3)">
            {#snippet extras()}
              {#if read?.points}
                <div class="extra">
                  <span class="name" id="eq-{i}-guide">Show</span>
                  <div class="segmented" role="radiogroup" aria-labelledby="eq-{i}-guide">
                    {#each Object.entries(GUIDES) as [v, name]}
                      <button type="button" role="radio" aria-checked={row.guide === v} class:on={row.guide === v} onclick={() => (row.guide = v as Guide)}>{name}</button>
                    {/each}
                  </div>
                </div>
              {:else if read?.curve}
                <div class="extra">
                  <span class="name" id="eq-{i}-dir">Direction arrows <span class="hint">as θ grows</span></span>
                  <div class="segmented" role="radiogroup" aria-labelledby="eq-{i}-dir">
                    {#each Object.entries(DIRECTIONS) as [v, name]}
                      <button type="button" role="radio" aria-checked={row.dir === v} class:on={row.dir === v} onclick={() => (row.dir = v as Direction)}>{name}</button>
                    {/each}
                  </div>
                </div>
              {/if}
            {/snippet}
          </RowStyle>
          <MathInput
            kind="equation"
            theta
            id="eq-{i}"
            aria-label="Curve or points {i + 1}"
            placeholder={i === 0 ? 'r = 1 + 2cos θ' : ''}
            aria-invalid={!!read?.problem}
            bind:value={row.text}
          />
          <button class="icon-btn" aria-label="Remove row {i + 1}" data-tip="Remove" onclick={() => removeRow(i)}><X size={17} /></button>
        </div>
        {#if notes[i]}<p class="help problem">{notes[i]}</p>{/if}
      {/each}
      <div class="adds">
        <button class="add" onclick={() => addRow()}><Plus size={16} aria-hidden="true" /> Add a row</button>
        <select class="curves" aria-label="Add a curve" onchange={addCurve}>
          <option value="">Add a curve…</option>
          {#each CURVES as [name, text]}<option value={text}>{name}</option>{/each}
        </select>
      </div>
    </section>
  {/snippet}

  {#snippet settings()}
    <Section title="Title" icon={Heading} summary={titleSummary}>
      <LabelField name="Chart title" placeholder="Graph of r = 1 + 2cos θ" bind:mode={s.titleMode} bind:text={s.title} />
    </Section>

    <Section title="Polar grid" icon={Target} summary={gridSummary}>
      <label class="field">
        Shape
        <select bind:value={s.sector}>
          {#each Object.entries(SECTORS) as [v, name]}<option value={v}>{name}</option>{/each}
        </select>
      </label>
      <div class="pair">
        <label class="field">
          Rings
          <select bind:value={s.rings}>
            {#each Array.from({ length: MAX_RINGS }, (_, k) => k + 1) as n}<option value={n}>{n}</option>{/each}
          </select>
        </label>
        <div class="field">
          <label for="ring-step">Count by</label>
          <MathInput id="ring-step" aria-invalid={!!ringStep.problem} bind:value={s.ringStep} />
        </div>
      </div>
      {#if ringStep.problem}<p class="help problem">{ringStep.problem}</p>{/if}
      <div class="pair">
        <label class="field">
          Ring numbers
          <select bind:value={s.ringEvery}>
            {#each RING_EVERY_OPTIONS as [v, name]}<option value={v}>{name}</option>{/each}
          </select>
        </label>
        {#if clean.ringEvery}
          <label class="field">
            Written
            <select bind:value={s.ringSide}>
              {#each ringSides as [v, name]}<option value={v}>{name}</option>{/each}
            </select>
          </label>
        {/if}
      </div>
      <label class="field">
        <span>Gridlines <span class="hint">bold for photocopies</span></span>
        <select bind:value={s.gridlines}>
          {#each Object.entries(GRIDLINES) as [v, name]}<option value={v}>{name}</option>{/each}
        </select>
      </label>
    </Section>

    <Section title="Angles" icon={Compass} summary={anglesSummary}>
      <label class="field">
        <span>Angles in <span class="hint">degrees also reads θ and plain numbers in degrees</span></span>
        <select bind:value={s.unit}>
          {#each Object.entries(UNITS) as [v, name]}<option value={v}>{name}</option>{/each}
        </select>
      </label>
      <label class="field">
        Spokes
        <select bind:value={s.spokes}>
          {#each SPOKE_OPTIONS as [v, name]}<option value={v}>{name}</option>{/each}
        </select>
      </label>
      <label class="field">
        Angles written
        <select bind:value={s.angleLabels}>
          {#each Object.entries(ANGLE_LABELS) as [v, name]}<option value={v}>{name}</option>{/each}
        </select>
      </label>
    </Section>

    <Section title="Graph of r against θ" icon={ChartSpline} summary={R_GRAPHS[clean.rGraph]}>
      <div class="segmented" role="radiogroup" aria-label="Graph of r against θ">
        {#each Object.entries(R_GRAPHS) as [v, name]}
          <button type="button" role="radio" aria-checked={clean.rGraph === v} class:on={clean.rGraph === v} onclick={() => (s.rGraph = v as Settings['rGraph'])}>{name}</button>
        {/each}
      </div>
      <p class="help below">The same curves on a coordinate grid, θ across and r up, to read where r is positive, negative or 0.</p>
    </Section>
  {/snippet}

  {#snippet figure()}
    <PolarGraph settings={clean} bind:svg />
  {/snippet}
</GeneratorPage>

<style>
  .card-head { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }

  .equations { padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.5rem; }
  .head-row { display: flex; align-items: center; justify-content: space-between; }
  .row { display: flex; align-items: center; gap: 0.25rem; }
  .row > :global(.caret-field) { flex: 1; min-width: 0; margin: 0 0.2rem 0 0.15rem; }
  .equations .help { margin: -0.2rem 0 0; font-size: 0.84rem; }
  .adds { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
  .add {
    display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.35rem 0.6rem;
    border: 1.5px dashed var(--border); border-radius: 999px; background: none; color: var(--blue-dark); font-weight: 700; font-size: 0.85rem;
  }
  .add:hover { background: var(--blue-soft); }
  .curves { width: auto; font-size: 0.85rem; }

  .extra { display: flex; flex-direction: column; gap: 0.35rem; }
  .extra .name { font-size: 0.75rem; font-weight: 700; color: var(--muted); }
  .extra .hint { font-weight: 400; }
  .extra .segmented button { padding: 0.3rem 0.6rem; font-size: 0.82rem; font-weight: 700; }

  .help { margin: 0; font-size: 0.84rem; color: var(--muted); }
  .help.problem { color: var(--red); font-weight: 600; }
  .help.below { margin-top: 0.6rem; }
  .field { display: flex; flex-direction: column; gap: 0.35rem; font-weight: 600; font-size: 0.88rem; margin-bottom: 0.75rem; min-width: 0; }
  .field .hint { font-weight: 400; color: var(--muted); }
  .pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; }
  .segmented button { flex: 1; }
</style>
