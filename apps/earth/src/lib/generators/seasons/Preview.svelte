<script lang="ts">
  // Seasons' picture on the directory: Earth at its four places around the
  // Sun, every axis leaning the same way, with only the Sun named so it reads
  // at the card's size.
  import SeasonsFigure from './SeasonsFigure.svelte'
  import { seasonsSettings } from './settings'

  const settings = seasonsSettings.tidy({ ...seasonsSettings.defaults, labels: 'none', calloutPole: false })
</script>

<SeasonsFigure {settings} />
