<script lang="ts" generics="V extends string">
  // One setting as a row of buttons, with its name over it. `wrap` sets long
  // options out two to a row.
  import { radioKeys, radioTabIndex } from './radio'

  let { name, options, value = $bindable(), wrap = false }: { name: string; options: Record<V, string>; value: V; wrap?: boolean } = $props()

  const id = $props.id()
  const values = $derived(Object.keys(options) as V[])
</script>

<div class="choice">
  <span class="name" id="{id}-name">{name}</span>
  <div class="segmented" class:wrap role="radiogroup" aria-labelledby="{id}-name">
    {#each values as v (v)}
      <button
        type="button" role="radio" aria-checked={value === v} class:on={value === v} tabindex={radioTabIndex(values, value, v)}
        onclick={() => (value = v)} onkeydown={(e) => radioKeys(e, values, value, (next) => (value = next))}
      >{options[v]}</button>
    {/each}
  </div>
</div>

<style>
  .choice { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.9rem; }
  .choice:last-child { margin-bottom: 0; }
  .name { font-weight: 600; font-size: 0.88rem; }
  .wrap { display: grid; grid-template-columns: 1fr 1fr; }
</style>
