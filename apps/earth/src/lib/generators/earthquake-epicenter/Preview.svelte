<script lang="ts">
  // Earthquake Epicenter's picture on the directory: three stations on a
  // grid, each with its circle, meeting at the starred epicenter.
  import EpicenterFigure from './EpicenterFigure.svelte'
  import { epicenterSettings } from './settings'

  const settings = epicenterSettings.tidy({ ...epicenterSettings.defaults, circles: 'all', mark: 'star' })
</script>

<EpicenterFigure {settings} bare />
