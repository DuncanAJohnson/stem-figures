<script lang="ts">
  // A box for a whole number of degrees, with a Random button when given
  // `onrandom`. The figure follows as the teacher types; the box is tidied
  // to the value the settings kept once they leave it or press Enter.
  import { tick } from 'svelte'
  import { Dices } from '@lucide/svelte'

  interface Props {
    label: string
    value: number
    min: number
    max: number
    hint?: string
    onchange: (value: number) => void
    onrandom?: () => void
  }
  let { label, value, min, max, hint, onchange, onrandom }: Props = $props()

  const id = $props.id()
  let input: HTMLInputElement

  $effect(() => {
    const text = String(value)
    if (document.activeElement !== input) input.value = text
  })

  function update() {
    const v = Number(input.value.replace('°', '').trim())
    if (input.value.trim() !== '' && Number.isFinite(v)) onchange(v)
  }

  async function commit() {
    update()
    await tick()
    input.value = String(value)
  }
</script>

<div class="degrees">
  <label for={id}>{label}</label>
  <div class="row">
    <input {id} type="text" inputmode="numeric" autocomplete="off" spellcheck="false" defaultValue={String(value)} bind:this={input} oninput={update} onchange={commit} />
    <span class="unit">°</span>
    {#if onrandom}
      <button type="button" class="btn-ghost random" onclick={onrandom}><Dices size={17} aria-hidden="true" /> Random</button>
    {/if}
  </div>
  <p class="hint">{hint ?? `From ${min}° to ${max}°, in whole degrees.`}</p>
</div>

<style>
  label { display: block; margin-bottom: 0.35rem; font-weight: 700; font-size: 0.9rem; }
  .row { display: flex; align-items: center; gap: 0.5rem; }
  .row input { max-width: 6rem; font-variant-numeric: tabular-nums; }
  .unit { color: var(--muted); font-weight: 600; }
  .random { margin-left: auto; padding: 0.5rem 0.8rem; font-size: 0.9rem; }
  .hint { margin: 0.35rem 0 0; color: var(--muted); font-size: 0.8rem; }
</style>
