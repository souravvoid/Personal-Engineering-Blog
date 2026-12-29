# Sourav — Engineering notes

A small, static engineering blog about **System Design**, **Operating Systems**, and **AI Engineering**.

Visitors land on a single question prompt, can search every guide without a backend, can read a short manually curated list of the author's best guides, and can browse the three categories. Articles are committed to Git as MDX.

All code examples in articles are **Python or TypeScript only**. A build-time validator rejects any other fenced code language.

## Stack

- [Astro](https://astro.build) with MDX and static output
- TypeScript
- Plain CSS with design tokens (no UI framework), Neubrutalist visual system with a four-colour palette and hard borders/shadows
- System UI font stack for body and UI, with JetBrains Mono via Fontsource (self-hosted) for code and metadata
- Static client-side search over `/search-index.json`
- Palette-only custom Shiki theme for syntax-highlighted code blocks

No database, CMS, server runtime, analytics, or third-party scripts.

## Local development

Requires Node.js 22.x.

```bash
npm install
npm run dev
```

Open `http://localhost:4321`.

```bash
npm run validate:content   # check article code fences
npm run check              # Astro + TypeScript checks
npm run build              # validate, check, and build to dist/
npm run preview            # preview the production build
```

The build command runs content validation and `astro check` before `astro build`, so invalid code fences or type errors fail the build.

## Adding an article

Create `src/content/articles/<slug>.mdx`. The filename becomes the URL: `/articles/<slug>`.

```mdx
---
title: 'How a job queue works'
description: 'A short, plain-language description used in listings and search results.'
publishedAt: 2026-12-29
category: system-design
---

Your article starts here.
```

### Frontmatter

| Field | Required | Rules |
| --- | --- | --- |
| `title` | Yes | 1–100 characters |
| `description` | Yes | 1–200 characters |
| `publishedAt` | Yes | Date |
| `category` | Yes | `system-design`, `operating-systems`, or `ai-engineering` |
| `updatedAt` | No | Date |

- One category per article.
- There is no draft mechanism: anything in `src/content/articles` is published.
- There is no frontmatter `slug`, `author`, `tags`, `readingTime`, or `draft` field.
- Images are not supported in v1.

### Code blocks

Fenced code blocks must use `python`, `py`, `typescript`, or `ts`:

````mdx
```python
def retry(attempt: int) -> bool:
    return attempt < 3
```
````

Anything else — `bash`, `json`, `yaml`, `text`, or a fence with no language — fails `npm run validate:content` and the build. Code blocks are highlighted with the custom palette-only Shiki theme in `src/lib/shiki-theme.mjs`; keep it consistent with the four design tokens.

### Callouts

Two MDX components are available without imports:

```mdx
<Note>
This is a note. Inline Markdown still works.
</Note>

<Warning>
This is a warning.
</Warning>
```

Use them sparingly.

## Curating the homepage

The “Best engineering, selected by me” section reads its order from `src/data/featured.ts`:

```ts
export const featuredSlugs: readonly string[] = [
  'how-a-job-queue-works',
  'how-the-linux-scheduler-works',
];
```

- Order in the array is the order shown on the homepage.
- Keep the list small and deliberate (3–6 guides is a good target).
- A missing or duplicate slug fails the build with a clear error.
- An empty list shows a calm empty state.

## How search works

- `src/pages/search-index.json.ts` builds `/search-index.json` at build time from all articles, including frontmatter, headings, and plain-text body content.
- `/search` loads that file and filters client-side. No backend or database is involved.
- Search covers title, description, category, headings, and body.
- Every word in the query must appear somewhere in the document. Results are ranked by field weight, with phrase bonuses.
- The `q` query parameter is updated with `history.replaceState`, so searches are shareable without polluting browser history.

## Project structure

```text
src/
  components/          Header, footer, search prompt, cards, TOC, code blocks, MDX callouts
  content/articles/    MDX articles (empty at launch)
  data/                Categories, featured order, site metadata
  layouts/             Base HTML layout
  lib/                 Article helpers, search, search index, date formatting, code-fence remark plugin, Shiki theme
  pages/               Home, search, category and article routes, 404, search-index.json
  styles/global.css    Design tokens and all site styles
  content.config.ts    Content collection schema
scripts/
  validate-content.mjs Standalone code-fence validator
docs/PRD.md            Product requirements and decisions
```

## Deployment

The site is a static Astro build and deploys to Vercel with no adapter.

- Vercel project: `sourav-dev-blog` (scope `sourav-dev1`)
- GitHub repo: `souravvoid/Personal-Engineering-Blog` (connected for preview and production deploys)
- Build command: `npm run build`
- Output directory: `dist`
- `vercel.json` enables clean URLs, so pages are served as `/search`, `/articles/<slug>`, and `/categories/<category>`.

### CI/CD

- **CI:** `.github/workflows/ci.yml` runs `npm ci` and `npm run build` on every push to `main` and pull request targeting `main`.
- **CD:** Vercel's GitHub integration deploys pull requests as previews and `main` as production. No Vercel token or duplicate deploy workflow is needed in GitHub Actions.

No environment variables are required.
