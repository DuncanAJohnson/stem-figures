<script lang="ts">
  // A part's or a box's shade, as a row of swatches: none, the light colors,
  // then the patterns that survive a black-and-white copier.
  import FillPatterns from '$lib/stats/FillPatterns.svelte'
  import { isPattern, paint, type Fill } from '$lib/stats/fills'
  import { SHADES, type Shade } from './settings.js'

  let { id, value, onpick }: { id: string; value: Shade; onpick: (s: Shade) => void } = $props()
  const TINTS: Record<string, string> = { none: '#fff', gray: '#d1d5db', blue: '#bfdbfe', yellow: '#fde68a' }
  const fillOf = (shade: Shade) => (isPattern(shade as Fill) ? paint(shade as Fill, `${id}-sw`) : TINTS[shade])
  const shades = Object.entries(SHADES) as [Shade, string][]
</script>

<svg width="0" height="0" class="defs" aria-hidden="true"><defs><FillPatterns id="{id}-sw" fills={['hatch', 'dots', 'cross']} /></defs></svg>
<div class="swatches" role="radiogroup" aria-labelledby={id}>
  {#each shades as [shade, name]}
    <button type="button" role="radio" aria-checked={value === shade} aria-label={name} title={name} class="swatch" class:on={value === shade} onclick={() => onpick(shade)}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <rect width="20" height="20" fill={fillOf(shade)} />
        {#if shade === 'none'}<path d="M6 6l8 8M14 6l-8 8" stroke="#6b7280" stroke-width="1.6" stroke-linecap="round" />{/if}
      </svg>
    </button>
  {/each}
</div>

<style>
  .defs { position: absolute; }
  .swatches { display: flex; flex-wrap: wrap; gap: 0.3rem; }
  .swatch { width: 1.75rem; height: 1.75rem; padding: 0; border: 1.5px solid var(--border); border-radius: 8px; overflow: hidden; display: grid; place-items: stretch; }
  .swatch svg { width: 100%; height: 100%; display: block; }
  .swatch.on { border-color: var(--blue); box-shadow: 0 0 0 2px var(--blue-soft); }
</style>
