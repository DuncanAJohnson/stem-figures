<script lang="ts">
  // The directory: the site's generators, and those it lists from other
  // sites, searchable across every STEM Figures site.
  import { PREVIEWS } from '$lib/generators/index'
  import { SITE_ID } from '$lib/site/config'
  import Seo from '$lib/site/Seo.svelte'
  import { homeJsonLd } from '$lib/site/structuredData'
  import { BIG_O } from '$lib/site/bigO'
  import { ArrowUpRight } from '@lucide/svelte'
  import GeneratorDirectory from '$shared/GeneratorDirectory.svelte'

  const description =
    'Free generators for clean, printable computer science figures. Make one to fit your lesson, then copy it straight into a test, worksheet or slide.'
</script>

<Seo {description} path="/" jsonLd={homeJsonLd(description)} />

<div class="page">
  <header class="hero">
    <h1>Computer science figures for your tests and worksheets</h1>
    <p>Make one to fit your lesson, then copy it straight into your document. Free, with no sign-up.</p>
  </header>

  <GeneratorDirectory site={SITE_ID} previews={PREVIEWS} placeholder="Search figures, like “truth table”" />

  <section class="big-o">
    <h2>Big-O growth graphs</h2>
    <p>Ready to edit in Math Figures’ Coordinate Grid.</p>
    <ul>
      {#each BIG_O as g (g.href)}
        <li>
          <a class="card" href={g.href}>
            <img src={g.image} alt={g.alt} loading="lazy" />
            <span class="text"><b>{g.title}</b><span>{g.text}</span><span class="from">Math Figures<ArrowUpRight size={13} aria-hidden="true" /></span></span>
          </a>
        </li>
      {/each}
    </ul>
  </section>
</div>

<style>
  .big-o { margin-top: 2.25rem; }
  .big-o h2 { font-size: 1.05rem; font-weight: 800; }
  .big-o p { margin: 0.25rem 0 0.75rem; color: var(--muted); font-size: 0.92rem; }
  .big-o ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr)); gap: 1rem; margin: 0; padding: 0; list-style: none; }
  .big-o a { display: flex; align-items: center; gap: 0.9rem; height: 100%; padding: 0.75rem; color: inherit; text-decoration: none; }
  .big-o a:hover { border-color: var(--blue-border); }
  .big-o img { width: 9rem; height: 8rem; flex: none; object-fit: contain; }
  .big-o .text { display: flex; flex-direction: column; gap: 0.25rem; color: var(--muted); font-size: 0.85rem; line-height: 1.35; }
  .big-o b { color: var(--ink); font-size: 0.98rem; }
  .big-o .from { display: inline-flex; align-items: center; gap: 0.15rem; color: var(--blue-dark); font-size: 0.78rem; font-weight: 700; }
  .page { max-width: 58rem; margin: 0 auto; padding: 2.5rem 1.25rem 1rem; }
  h1 { font-size: 1.9rem; font-weight: 800; }
  .hero p { max-width: 42rem; margin: 0.55rem 0 0; color: var(--muted); font-size: 1.02rem; }
</style>
