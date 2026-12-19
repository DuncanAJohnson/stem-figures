<script lang="ts">
  // Orbit and Eccentricity's picture on the directory: an eccentric orbit with
  // the Sun at one focus and Kepler's two equal-area wedges, with no labels,
  // to read at the card's size.
  import OrbitFigure from './OrbitFigure.svelte'
  import { orbitSettings } from './settings'

  const settings = orbitSettings.tidy({
    ...orbitSettings.defaults, e: 0.55, cm: 8, wedges: true, wedgeLabels: false, sunMode: 'none', checkBar: false,
  })
</script>

<OrbitFigure {settings} />
