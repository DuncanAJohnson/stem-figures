<script lang="ts">
  // Station Model's picture on the directory: the first example, one model
  // with every value shown, large enough to read at the card's size.
  import StationFigure from './StationFigure.svelte'
  import { EXAMPLES } from './examples'
  import { stationSettings } from './settings'

  const settings = stationSettings.tidy({ ...stationSettings.defaults, ...EXAMPLES[0].settings })
</script>

<StationFigure {settings} />
