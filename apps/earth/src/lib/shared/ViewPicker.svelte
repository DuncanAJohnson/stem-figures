<script lang="ts" generics="V extends string">
  // The View choice at the top of a generator's settings: one picture button
  // per view, each a small drawing of the figure with its name and what it's
  // for. A radiogroup, so the arrow keys move between views.
  import type { Snippet } from 'svelte'
  import { radioKeys, radioTabIndex } from './radio'

  let {
    views,
    value = $bindable(),
    thumb,
  }: {
    views: readonly { id: V; name: string; what: string }[]
    value: V
    /** Draws the small picture for a view. */
    thumb: Snippet<[V]>
  } = $props()

  const ids = $derived(views.map((v) => v.id))
</script>

{#if views.length > 1}
  <div class="views" role="radiogroup" aria-label="View">
    {#each views as v (v.id)}
      <button
        type="button"
        role="radio"
        aria-checked={value === v.id}
        tabindex={radioTabIndex(ids, value, v.id)}
        class:on={value === v.id}
        onclick={() => (value = v.id)}
        onkeydown={(e) => radioKeys(e, ids, value, (next) => (value = next))}
      >
        <span class="thumb" aria-hidden="true">{@render thumb(v.id)}</span>
        <span class="name">{v.name}</span>
        <span class="what">{v.what}</span>
      </button>
    {/each}
  </div>
{/if}

<style>
  .views {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(9.5rem, 100%), 1fr));
    gap: 0.5rem;
  }
  button {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    padding: 0.4rem 0.5rem 0.55rem;
    border: 2px solid var(--line, #d4dde1);
    border-radius: 0.6rem;
    background: var(--card, #fff);
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  button:hover {
    border-color: var(--accent, #0b4f6c);
  }
  button:focus-visible {
    outline: 2px solid var(--accent, #0b4f6c);
    outline-offset: 2px;
  }
  button.on {
    border-color: var(--accent, #0b4f6c);
    box-shadow: inset 0 0 0 1px var(--accent, #0b4f6c);
  }
  .thumb {
    display: grid;
    place-items: center;
    height: 4.5rem;
    background: #fff;
    border-radius: 0.35rem;
    overflow: hidden;
  }
  .thumb :global(svg) {
    width: 100%;
    height: 100%;
  }
  .name {
    font-weight: 700;
    font-size: 0.9rem;
    margin-top: 0.2rem;
  }
  .what {
    font-size: 0.78rem;
    line-height: 1.3;
    color: var(--muted, #4b5a64);
  }
</style>
