<script lang="ts">
  // Moon Phase's picture on the directory: the eight phases in two rows of
  // four, no labels, to read at the card's size.
  import MoonPhaseFigure from './MoonPhaseFigure.svelte'
  import { moonPhaseSettings } from './settings'

  const settings = moonPhaseSettings.tidy({
    ...moonPhaseSettings.defaults,
    view: 'row',
    count: 8,
    f1: 'new', f2: 'waxingCrescent', f3: 'firstQuarter', f4: 'waxingGibbous',
    f5: 'full', f6: 'waningGibbous', f7: 'thirdQuarter', f8: 'waningCrescent',
    itemLabels: 'none',
    rows: '2',
    size: 'large',
  })
</script>

<MoonPhaseFigure {settings} />
