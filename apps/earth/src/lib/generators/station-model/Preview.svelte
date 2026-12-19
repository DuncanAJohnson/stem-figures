<script lang="ts">
  // Station Model's picture on the directory: one model with every value
  // shown (28 °F, snow, 1019.6 mb rising, SW wind at 15 knots), large enough
  // to read at the card's size.
  import StationFigure from './StationFigure.svelte'
  import { stationSettings } from './settings'
  import { STARTS } from './starts'

  const settings = stationSettings.tidy({ ...stationSettings.defaults, ...STARTS.find((x) => x.id === 'decode')!.settings })
</script>

<StationFigure {settings} />
