<script lang="ts">
  // The Network Diagram Editor's page: its search engine details and the editor.
  import NetworkEditor from '$lib/editors/network-diagram/NetworkEditor.svelte'
  import { findGenerator } from '$lib/generators/index.js'
  import Seo from '$lib/site/Seo.svelte'

  const editor = findGenerator('/network-diagram')!
</script>

<Seo title={editor.name} description={editor.description} path={editor.path} />
<NetworkEditor name={editor.name} />
