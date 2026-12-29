# AGENTS.md

## Project

Static Astro 7 + MDX + TypeScript engineering blog. No backend, CMS, or analytics. `docs/PRD.md` holds the locked product, copy, and visual decisions; check it before adding routes, features, or UI.

## Commands

- Requires Node 22.x and npm.
- `npm run dev` — local server at `http://localhost:4321`.
- `npm run validate:content` — checks article code fences only.
- `npm run check` — Astro and TypeScript diagnostics.
- `npm run build` — the main verification gate; runs `validate:content` → `astro check` → `astro build` into `dist/`. There is no separate test suite.
- `npm run preview` — serve the production build locally.
- TypeScript is intentionally held at 6.x because `@astrojs/check` does not support TypeScript 7 yet. Check its peer range before bumping TypeScript.

## Content rules

- Articles live at `src/content/articles/<slug>.mdx`. The filename is the article id/slug and the URL is `/articles/<slug>`; there is no `slug` frontmatter field.
- Every file in `src/content/articles` is published; there is no draft mechanism. Schema is in `src/content.config.ts`, and the fixed category list is in `src/data/categories.ts`.
- Code fences must be `python`, `py`, `typescript`, or `ts`. This is enforced twice: `scripts/validate-content.mjs` before `astro check`, and `src/lib/remark-code-languages.mjs` during the Astro build. Keep both allowlists in sync.
- `<Note>` and `<Warning>` are the only article callouts. MDX component overrides (`pre`, headings, callouts) are mapped in `src/pages/articles/[slug].astro`; add new MDX components there.
- Homepage curation order is the manual list in `src/data/featured.ts`. A missing or duplicate slug fails the build; an empty list is valid and shows an empty state.
- Do not add images (v1), tags, feeds, analytics, comments, an About page, or JSON-LD; these are explicit PRD non-goals.

## Architecture and deployment gotchas

- Styling is plain CSS with design tokens in `src/styles/global.css` (no UI framework, light mode only). The visual direction is Neubrutalism: use only the four `DESIGN.md` palette tokens (`#FFEB3B`, `#FF5252`, `#2196F3`, `#000000`), hard 3px/2px black borders, `4px 4px 0` black shadows, 8px base radius, no blur or gradients. Do not introduce off-palette colours. Body/UI uses the system font stack; JetBrains Mono is self-hosted through Fontsource for code, metadata, and technical values.
- Hero/page-header artwork is the palette-only geometric SVG in `src/components/HeroArt.astro`; keep gradients, filters, and raster images out. Shiki uses the palette-only theme in `src/lib/shiki-theme.mjs` wired through `astro.config.mjs`; keep both in sync with the four tokens.
- Astro uses its Astro 7 `unified()` markdown processor (`markdown.processor` in `astro.config.mjs`) with the code-language remark plugin. Do not move that plugin into a legacy markdown option.
- Search is fully static: `src/pages/search-index.json.ts` builds the index from `src/lib/search-index.ts`; `src/pages/search.astro` fetches it and calls `searchArticles` in `src/lib/search.ts`. Keep the index shape and client search fields in sync. Matching is AND across query terms, and `?q=` is updated with `history.replaceState`.
- `build.format: 'file'` produces `.html` files in `dist/`; extensionless URLs rely on `cleanUrls: true` in `vercel.json`.
- Vercel project is `sourav-dev-blog` under scope `sourav-dev1`; the CLI is not installed globally, so use `npx vercel@latest`. `.vercel/` is local-only and ignored.
- `main` is the production branch connected to GitHub. Do not push to `main` or deploy production without approval; deploy a preview first. Vercel forces a project's first deployment to production, so use a separate preview project or branch when the production project has no deployments yet. No environment variables are required.
- CI is `.github/workflows/ci.yml` (GitHub Actions: `npm ci` + `npm run build` on pushes to `main` and PRs). CD is Vercel's Git integration; do not add a Vercel deploy step or token to GitHub Actions.

## Project skills

- Superpowers skills are installed per-project under `.agents/skills/` and pinned in `skills-lock.json`. Update them with `npx skills`, not by hand-editing vendored files.
