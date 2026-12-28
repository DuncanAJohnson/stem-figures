<script lang="ts">
  // Linked Lists' picture on the directory: an insert into a short list.
  import ListFigure from './ListFigure.svelte'
  import { settings as linkedList } from './settings'

  const settings = linkedList.tidy({ ...linkedList.defaults, change: 'insert' })
</script>

<ListFigure {settings} />
