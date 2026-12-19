<script lang="ts" generics="T">
  // The "Start from" buttons under a generator's View picker: its starting
  // points for the view on screen, one click each. The one matching the
  // figure is highlighted. Every Earth Science generator uses this, so they
  // all look and work the same.
  interface Props {
    starts: readonly T[]
    name: (start: T) => string
    /** whether the figure is this starting point as it stands */
    isOn: (start: T) => boolean
    pick: (start: T) => void
  }

  let { starts, name, isOn, pick }: Props = $props()
</script>

{#if starts.length}
  <div class="start-from">
    <span class="field-label" id="start-from-label">Start from</span>
    <div class="chips" role="group" aria-labelledby="start-from-label">
      {#each starts as start (name(start))}
        <button type="button" class="chip" class:on={isOn(start)} aria-pressed={isOn(start)} onclick={() => pick(start)}>{name(start)}</button>
      {/each}
    </div>
  </div>
{/if}

<style>
  .start-from { display: flex; flex-direction: column; gap: 0.4rem; }
  .field-label { font-weight: 600; font-size: 0.88rem; }
  .chip { font-size: 0.85rem; padding: 0.35rem 0.75rem; }
</style>
