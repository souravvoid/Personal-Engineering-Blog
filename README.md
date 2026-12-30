# Sourav — Engineering notes

A static engineering publication about **System Design**, **Operating Systems**, and
**AI Engineering**, built with Astro 7, MDX, TypeScript, and plain CSS. It is a working
portfolio piece: searchable essays, a real archive, topic pages, an accessible reading
experience, light/dark themes, SEO infrastructure, and honest (optional) read counts.

## Features

- Editorial-grid homepage with featured guide, latest articles, most-read tabs, topics,
  and categories
- Static client-side search over titles, descriptions, headings, categories, tags, and
  body text, with ranking, highlighting, and keyboard navigation
- Archive with category/tag filters and latest / oldest / most-read sorting
- Article pages with sticky desktop TOC, collapsible mobile TOC, heading anchors,
  reading progress, copy-link, copy-code, callouts, references, static diagrams,
  author card, related articles, and previous/next navigation
- Six topic landing pages, three fixed categories, tag pages
- Light/dark themes with saved preference, system preference fallback, and no flash
- RSS, dynamic sitemap, robots.txt, JSON-LD, canonical/Open Graph/Twitter metadata
- Optional privacy-conscious view counting via a Vercel function + Upstash Redis REST
- About, editorial standards, contact, privacy, search, and 404 pages

## Stack

- [Astro](https://astro.build) 7 with MDX and static output
- TypeScript 6 (held at 6.x because `@astrojs/check` does not support TypeScript 7 yet)
- Plain CSS with design tokens — see `DESIGN.md`
- Self-hosted JetBrains Mono via Fontsource; system UI and serif stacks for the rest
- Static `/search-index.json`; no client framework
- Custom Shiki theme for Python/TypeScript code blocks

No database, CMS, user accounts, or third-party trackers are required. The optional
view counter uses Vercel serverless + Upstash Redis REST and is inert without secrets.

## Local development

Requires Node.js 22.x and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:4321`.

```bash
npm run validate:content   # check article code fences
npm run diagrams:build     # render/copy diagrams into public/diagrams/
npm run validate:diagrams  # validate diagram manifest, SVG XML, and article references
npm run check              # Astro + TypeScript diagnostics
npm run build              # validate, check, and build to dist/
npm run preview            # serve the production build
npm run analytics:sync     # optional: pull Upstash view counts into popularity.json
```

`npm run build` is the main verification gate. There is no separate test suite.

## Content

Articles live at `src/content/articles/<slug>.mdx`; the filename is the slug/URL.
Frontmatter supports `title`, `description`, `publishedAt`, `updatedAt`, `category`,
`tags`, `author`, `featured`, `draft`, `coverImage`, `coverImageAlt`, and
`canonicalUrl`. See `docs/ARTICLES.md` for the full workflow, frontmatter rules, MDX
components, code-fence policy, and slug redirects.

Only `python`, `py`, `typescript`, and `ts` code fences are allowed. Both
`scripts/validate-content.mjs` and `src/lib/remark-code-languages.mjs` enforce this;
keep their allowlists in sync.

Diagrams are authored in `src/data/diagrams/` (editable Excalidraw JSON, hand-authored
SVG, or raster artwork), registered in `manifest.json`, and built into
`public/diagrams/`. See `docs/DIAGRAMS.md`.

## Configuration and optional services

`.env.example` lists the optional variables. Nothing is required to build or run the
site.

- **View counts / most-read** — set Upstash Redis REST variables in Vercel and run
  `npm run analytics:sync` before deploying to refresh `src/data/popularity.json`.
  Details in `docs/ANALYTICS.md`.
- **Google Search Console** — verify the property, submit `/sitemap.xml`, monitor
  separately from on-site views. Details in `docs/SEARCH-CONSOLE.md`.
- **Analytics beacon override** — `PUBLIC_ANALYTICS_ENDPOINT` defaults to `/api/track`.

Never commit `.env*` files with real values, `.vercel/`, `dist/`, `.astro/`, or
`node_modules/`.

## Project structure

```text
api/track.js                 Optional Vercel serverless view counter
docs/                        PRD, article workflow, analytics, Search Console notes
public/                      Favicon, OG image, robots.txt
scripts/
  validate-content.mjs       Code-fence validation before build
  build-diagrams.mjs         Render Excalidraw + copy diagram sources
  validate-diagrams.mjs      Diagram manifest, XML, accessibility, reference checks
  sync-popularity.mjs        Upstash aggregates → src/data/popularity.json
src/
  components/                Header/footer, cards, covers, search, TOC, theme, MDX
  content/articles/          MDX articles (drafts excluded via frontmatter)
  data/                      Site, categories, topics, featured order, popularity,
                             diagram sources + manifest
  layouts/BaseLayout.astro   Metadata, JSON-LD, theme bootstrap, skip link
  lib/                       Article queries, search, SEO, format, Shiki theme
  pages/                     Home, archive, search, topics, tags, categories,
                             articles, about/editorial/contact/privacy, RSS,
                             sitemap, search index, 404
  styles/global.css          Design tokens and all styles (see DESIGN.md)
DESIGN.md                    Design-system source of truth
AGENTS.md                    Repository rules for agents/contributors
```

## Deployment

Static Astro build deployed to Vercel with no adapter.

- Vercel project: `sourav-dev-blog` (scope `sourav-dev1`)
- GitHub repo: `souravvoid/Personal-Engineering-Blog`
- Build command: `npm run build`; output directory: `dist`
- `vercel.json` sets `cleanUrls: true`; add permanent redirects there for renamed slugs
- `main` is production; do not push `main` or promote a deployment without approval
- CI (`.github/workflows/ci.yml`) runs `npm ci` and `npm run build` on pushes to `main`
  and pull requests. CD is Vercel's Git integration; no Vercel token is needed in CI.

## License

All rights reserved.
