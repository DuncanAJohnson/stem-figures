<script lang="ts">
  // The TruthTable page: its search engine details, the generator and its About drawer.
  import { findGenerator } from '$lib/generators/index'
  import Generator from '$lib/generators/truth-table/Generator.svelte'
  import GeneratorAbout from '$lib/site/GeneratorAbout.svelte'
  import Seo from '$lib/site/Seo.svelte'
  import { copyFor } from '$lib/site/generatorCopy'
  import { generatorJsonLd } from '$lib/site/structuredData'

  const generator = findGenerator('/truth-table')!
  const copy = copyFor(generator.id)
  const image = '/og/truth-table.png'
</script>

<Seo
  title="{generator.name} Generator"
  description={generator.description}
  path={generator.path}
  {image}
  imageAlt={copy.imageAlt}
  jsonLd={generatorJsonLd(generator, copy, image)}
/>
<Generator />
<GeneratorAbout {generator} {copy} />
