# AGENTS.md

## Project

Static Astro 7 + MDX + TypeScript engineering publication. No CMS or database. Optional
article view counting uses `api/track.js` (Vercel serverless) + Upstash Redis REST; the
site builds and runs without those secrets. `docs/PRD.md` defines product scope, and
`DESIGN.md` is the design-system source of truth. Read both before adding routes,
features, tokens, or UI.

## Commands

- Requires Node 22.x and npm.
- `npm run dev` — local server at `http://localhost:4321`.
- `npm run validate:content` — checks article code fences only.
- `npm run diagrams:build` — renders Excalidraw sources and copies SVG/raster sources
  into `public/diagrams/`.
- `npm run validate:diagrams` — checks the diagram manifest, SVG XML/accessibility,
  and article references.
- `npm run check` — Astro and TypeScript diagnostics.
- `npm run build` — the main verification gate; runs `validate:content` →
  `diagrams:build` → `validate:diagrams` → `astro check` → `astro build` into
  `dist/`. There is no separate test suite.
- `npm run preview` — serve the production build locally.
- `npm run analytics:sync` — optional; requires Upstash env vars and rewrites
  `src/data/popularity.json`.
- TypeScript is intentionally held at 6.x because `@astrojs/check` does not support
  TypeScript 7 yet. Check its peer range before bumping TypeScript.

## Content rules

- Articles live at `src/content/articles/<slug>.mdx`. The filename is the article
  id/slug and the URL is `/articles/<slug>`; there is no `slug` frontmatter field.
- Frontmatter schema is in `src/content.config.ts` and supports `title`, `description`,
  `publishedAt`, `updatedAt`, `category`, `tags`, `author`, `featured`, `draft`,
  `coverImage`, `coverImageAlt`, and `canonicalUrl`. `draft: true` excludes an article
  from every listing, route, search, RSS, and sitemap.
- Fixed categories are in `src/data/categories.ts` (`system-design`,
  `operating-systems`, `ai-engineering`). Topic landing pages are in
  `src/data/topics.ts` and match by category and/or tag.
- Code fences must be `python`, `py`, `typescript`, or `ts`. This is enforced twice:
  `scripts/validate-content.mjs` before `astro check`, and
  `src/lib/remark-code-languages.mjs` during the Astro build. Keep both allowlists in
  sync.
- `<Note>`, `<Warning>`, `<References>`, and `<Diagram>` are the available article
  MDX components. MDX component overrides (`pre`, headings, callouts, references,
  diagrams) are mapped in `src/pages/articles/[slug].astro`.
- Diagrams are static SVG/raster assets built from `src/data/diagrams/` via
  `scripts/build-diagrams.mjs` and validated against the manifest, article references,
  and XML/accessibility, 4px-grid, and text-width rules. Only add diagrams for existing
  articles; never hand-edit `public/diagrams/`. Workflow: `docs/DIAGRAMS.md`.
- Homepage curation order is the manual list in `src/data/featured.ts`. A missing or
  duplicate slug fails the build; an empty list is valid and falls back to articles with
  `featured: true`, otherwise shows an empty state.
- View counts must come only from recorded analytics in `src/data/popularity.json`.
  Never fabricate counts, citations, benchmarks, or credentials. Search Console data is
  separate from on-site views and must never be merged with it.
- Article workflow and slug redirects: `docs/ARTICLES.md`.

## Architecture and deployment gotchas

- Styling is plain CSS with design tokens in `src/styles/global.css` (no UI framework).
  Follow `DESIGN.md`: warm parchment light theme, charcoal dark theme, hard 3px/2px
  borders, `4px 4px 0` hard shadows on interactive surfaces, 8px base radius, no blur,
  gradients, or glass effects. Do not add off-palette accents. Body/UI uses the system
  font stack; reading prose/display use the serif stack; JetBrains Mono is self-hosted
  through Fontsource for code, metadata, and technical values.
- Theme is resolved pre-paint by an inline script in `src/layouts/BaseLayout.astro`
  using saved `localStorage.theme`, then `prefers-color-scheme`. Keep `ThemeToggle.astro`
  labels/behavior in sync.
- Hero/page artwork is palette-only geometric SVG (`HeroArt.astro`, `ArticleCover.astro`);
  keep gradients, filters, and raster stock imagery out. Real `coverImage` files are
  allowed for articles.
- Shiki uses the palette code theme in `src/lib/shiki-theme.mjs` wired through
  `astro.config.mjs`. Keep syntax colors within the palette family and the code surface
  dark in both themes.
- Astro uses its Astro 7 `unified()` markdown processor (`markdown.processor` in
  `astro.config.mjs`) with the code-language remark plugin. Do not move that plugin into
  a legacy markdown option.
- Search is static: `src/pages/search-index.json.ts` builds the index from
  `src/lib/search-index.ts`; `src/pages/search.astro` fetches it and calls
  `searchArticles` in `src/lib/search.ts`. Keep the index shape and client search fields
  in sync. Matching is AND across query terms with field-weighted ranking and
  `?q=` updated via `history.replaceState`; `/search` is `noindex`.
- SEO metadata, canonical URLs, Open Graph/Twitter tags, and JSON-LD are generated via
  `src/layouts/BaseLayout.astro` + `src/lib/seo.ts`. JSON-LD must stay grounded in
  visible content/site data. Sitemap (`src/pages/sitemap.xml.ts`) excludes drafts,
  `/search`, API routes, and cross-posts with an external `canonicalUrl`; RSS is
  `src/pages/rss.xml.ts`; `public/robots.txt` points to the sitemap.
- Analytics: `api/track.js` is an optional Vercel function (Upstash REST, daily dedupe,
  no raw IP stored). `scripts/sync-popularity.mjs` aggregates into
  `src/data/popularity.json`. Never expose Redis tokens via `PUBLIC_*` variables or
  commit `.env*` secrets. Details: `docs/ANALYTICS.md` and `docs/SEARCH-CONSOLE.md`.
- `build.format: 'file'` produces `.html` files in `dist/`; extensionless URLs rely on
  `cleanUrls: true` in `vercel.json`. Renamed slugs need permanent redirects in
  `vercel.json`.
- Vercel project is `sourav-dev-blog` under scope `sourav-dev1`; the CLI is not installed
  globally, so use `npx vercel@latest`. `.vercel/` is local-only and ignored.
- `main` is the production branch connected to GitHub. Do not push to `main` or deploy
  production without approval; deploy a preview first. Vercel forces a project's first
  deployment to production, so use a separate preview project or branch when the
  production project has no deployments yet.
- CI is `.github/workflows/ci.yml` (GitHub Actions: `npm ci` + `npm run build` on pushes
  to `main` and PRs). CD is Vercel's Git integration; do not add a Vercel deploy step or
  token to GitHub Actions.

## Project skills

- Superpowers skills are installed per-project under `.agents/skills/` and pinned in
  `skills-lock.json`. Update them with `npx skills`, not by hand-editing vendored files.
