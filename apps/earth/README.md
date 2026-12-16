# Earth Science Figures

Generators for clean, printable Earth science figures that teachers paste into
tests, worksheets and slides. To go live at **https://earthsciencefigures.com**,
a teacher.dev project. See `CONTEXT.md` for the vocabulary (figure, generator,
directory…).

The site shell (top bar, footer, About, Privacy, Reuse, sitemap, About drawer
and example figures) started as a copy of Biology Figures'. It has no
generators yet, so the directory shows only the card to request one.

## Pages

- `/` **Directory**: every generator as a card with a live preview, plus a
  card to request one we don't make yet.
- `/about`, `/privacy`, `/reuse`: about the site, what it collects (nothing
  personal) and how figures may be reused (CC0).

## Adding a generator

1. Its entry in `packages/shared/src/catalog/earth.ts`.
2. Its code in `src/lib/generators/<id>/` (settings, figure, `Generator.svelte`,
   `Preview.svelte`) and its preview in `src/lib/generators/index.ts`.
3. Its page in `src/routes/<id>/+page.svelte`, and its About drawer words in
   `src/lib/site/generatorCopy.ts`.
4. A preview snapshot for the other sites' directories:
   `node scripts/snapshot-previews.mjs <this site's address>` from the
   monorepo root.

Example figures (`src/lib/examples/`) are empty for now. When a generator gets
some, bring back Biology Figures' example pages route and
`details.server.ts`.

## Development

```bash
npm install                # once, at the monorepo root
bun run dev                # Vite dev server
npm run check              # svelte-check
npm test                   # vitest
npm run build
```
