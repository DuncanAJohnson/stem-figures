# Computer Science Figures

Generators for clean, printable computer science figures that teachers paste into
tests, worksheets and slides. To go live at **https://computersciencefigures.com**,
a teacher.dev project. See `CONTEXT.md` for the vocabulary (figure, generator,
directory…).

The site shell (top bar, footer, About, Privacy, Reuse, sitemap, About drawer
and example figures) started as a copy of Earth Science Figures'. It has seven
generators, and lists Math's Venn Diagrams and Network Diagram Editor, plus two
Big-O graphs made with Math's Coordinate Grid. Unlike the other STEM Figures sites, it is hosted on Cloudflare
Workers, not Vercel (see Hosting).

## Pages

- `/` **Directory**: every generator as a card with a live preview, plus a
  card to request one we don't make yet.
- `/about`, `/privacy`, `/reuse`: about the site, what it collects (nothing
  personal) and how figures may be reused (CC0).

## Adding a generator

1. Its entry in `packages/shared/src/catalog/cs.ts`.
2. Its code in `src/lib/generators/<id>/` (settings, figure, `Generator.svelte`,
   `Preview.svelte`) and its preview in `src/lib/generators/index.ts`.
3. Its page in `src/routes/<id>/+page.svelte`, and its About drawer words in
   `src/lib/site/generatorCopy.ts`.
4. A preview snapshot for the other sites' directories:
   `node scripts/snapshot-previews.mjs <this site's address>` from the
   monorepo root.

5. Its example figures in `src/lib/generators/<id>/examples.ts`, listed in
   `src/lib/examples/examples.ts`, then their pictures:
   `node scripts/snapshot-examples.mjs --app=cs <this site's address> <id>`
   from the monorepo root.

## Development

```bash
npm install                # once, at the monorepo root
bun run dev                # Vite dev server
npm run check              # svelte-check
npm test                   # vitest
npm run build
```

## Hosting

The site is a Cloudflare Worker named `computersciencefigures` (`wrangler.jsonc`),
built with `@sveltejs/adapter-cloudflare`. `npm run build` writes the Worker
and its static files to `.svelte-kit/cloudflare`; `npx wrangler deploy` (from
this folder) publishes them. With Workers Builds, set the root directory to
`apps/cs`, the build command to `npm run build` and the deploy command to
`npx wrangler deploy`.

Cloudflare Web Analytics is turned on in the Cloudflare dashboard, which adds
its beacon to every page, so there's no beacon in the code. The privacy page
says so.

