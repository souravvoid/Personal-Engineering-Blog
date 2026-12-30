# Product Requirements Document: Sourav Engineering Blog

**Status:** v2 — editorial publication upgrade implemented
**Owner:** Sourav
**Last updated:** 2026-12-29
**Project type:** Personal technical publication / static website

This v2 PRD supersedes the launch v1 PRD. The site keeps the static Astro + MDX
architecture and the four-token Neubrutalist palette family, and evolves it into a
distinctive editorial publication with themes, discovery, SEO, optional real view
counts, and accessibility/responsive quality gates.

---

## 1. Summary

A fast, text-first engineering publication covering system design, operating systems,
and AI engineering, with Python and TypeScript examples. Visitors can search static
content, browse featured and latest articles, explore topics and categories, read in
light or dark mode, and subscribe via RSS. Articles are committed to Git as MDX. There
is no CMS, database, account system, or required server runtime.

Optional article view counting uses a single Vercel serverless function backed by
Upstash Redis REST; it is disabled/inert when credentials are not configured and never
fabricates counts. Google Search Console is used separately for organic search
monitoring.

## 2. Goals

- Feel like a deliberate small technical journal, not a generic SaaS template.
- Make discovery work: search, archive filters/sorting, featured/latest, topics,
  categories, tags, related articles, most-read (recorded only).
- Provide a comfortable long-form reading experience in both light and dark themes.
- Keep authoring simple and validated: one MDX file per article, strict code-language
  policy, honest metadata, documented workflow and redirects.
- Ship complete SEO: unique metadata, canonical URLs, Open Graph/Twitter cards, JSON-LD,
  RSS 2.0, dynamic sitemap, robots.txt.
- Keep the stack static-first, dependency-light, and deployable on Vercel with CI.
- Protect reader privacy: no third-party trackers; view counting stores only daily
  aggregate counts with daily dedupe and no raw IP persistence.

## 3. Non-goals

- User accounts, login, comments, likes, bookmarks, newsletter signup
- Database or CMS
- Client-side UI framework (React/Vue/Svelte); plain CSS design system
- Languages other than Python and TypeScript in article code blocks
- Mermaid runtime or arbitrary embedded HTML widgets; diagrams use static,
  repository-authored SVG/raster assets (`docs/DIAGRAMS.md`)
- Custom domain at launch; the site ships on its `.vercel.app` URL
- Fabricated popularity, citations, benchmarks, or credentials
- Search Console API integration by default (optional, documented, secret-gated)

## 4. Audience and jobs

Primary audience: hiring managers and engineers evaluating Sourav's engineering depth,
writing clarity, and judgement.

1. "I have an engineering question — let me search."
2. "I do not know what to read — show me featured, latest, or most-read guides."
3. "I want to browse a subject — topics, categories, or tags."
4. "I want to read a focused article with clean typography and readable code."
5. "I want to check sources, updates, and editorial standards before trusting a claim."

## 5. Core decisions

| Area | Decision |
| --- | --- |
| Site name / wordmark | `Sourav` |
| Site title / URL | `Sourav — Engineering notes`; `https://sourav-dev-blog.vercel.app` |
| Framework | Astro 7 static output with MDX, TypeScript 6, plain CSS |
| Design | Editorial grid + restrained Neubrutalism; `DESIGN.md` is authoritative |
| Themes | Light parchment + dark charcoal; saved preference → system → light; no flash |
| Typography | System UI chrome; serif display/reading; JetBrains Mono for code/meta |
| Content source | MDX files in `src/content/articles/`; filename = slug |
| Categories | Fixed: `system-design`, `operating-systems`, `ai-engineering` |
| Topics | `backend-engineering`, `python`, `ai-engineering`, `distributed-systems`, `system-design`, `databases`; matched by category/tag |
| Tags | Free-form frontmatter, max 8; slugified static routes |
| Drafts | `draft: true` excludes from every surface and route |
| Featured | Manual `src/data/featured.ts` order when non-empty; else `featured: true`; else empty state |
| Code policy | Only `python`, `py`, `typescript`, `ts`; enforced by script + remark plugin |
| MDX components | `<Note>`, `<Warning>`, `<References>`, `<Diagram>` |
| Search | Build-time JSON index, client filtering/ranking/highlighting/keyboard nav, `?q=` |
| View counts | Optional Vercel `/api/track` + Upstash REST → `scripts/sync-popularity.mjs` → `src/data/popularity.json` |
| SEO | Central metadata + JSON-LD, canonical, OG/Twitter, RSS, sitemap, robots |
| Empty content | Honest zero-count empty states everywhere; no placeholder articles |
| Deployment | Vercel static project `sourav-dev-blog`; CI via GitHub Actions, CD via Vercel Git |

## 6. Routes

| Route | Purpose |
| --- | --- |
| `/` | Hero + search, featured, latest, most-read, topics, categories |
| `/articles` | Archive with category/tag filters and latest/oldest/most-read sorting |
| `/articles/[slug]` | Article reading page (published, non-draft only) |
| `/search` | Static client search (noindex) |
| `/search-index.json` | Build-time search index |
| `/topics`, `/topics/[topic]` | Topic index and six topic landing pages |
| `/categories/[category]` | Three category pages |
| `/tags/[tag]` | Tag pages generated only for existing tags |
| `/about` | Honest author profile and publication scope |
| `/editorial-standards` | Research, code, corrections, updates, references policy |
| `/contact` | GitHub, LinkedIn, repository links |
| `/privacy` | Browser storage and view-counting explanation |
| `/rss.xml` | RSS 2.0 feed with autodiscovery |
| `/sitemap.xml` | Dynamic sitemap excluding drafts, search, API, external-canonical cross-posts |
| `/robots.txt` | Crawl rules + sitemap reference |
| `/404` | Not found (noindex) |

## 7. Content model

Frontmatter fields: `title` (1–100), `description` (1–200), `publishedAt` (date),
`updatedAt` (optional, ≥ publishedAt), `category`, `tags` (≤8, each ≤40), `author`
(defaults to Sourav), `featured` (bool), `draft` (bool), `coverImage`,
`coverImageAlt`, `canonicalUrl`. Schema lives in `src/content.config.ts`; authoring
details and redirect process are in `docs/ARTICLES.md`.

Derived data: reading time (~200 words/min), tag/category extraction, related articles
(shared tags/category/keywords), adjacent articles (publication order), search index
(title, description, category, tags, headings, plain text), RSS, sitemap, JSON-LD.

## 8. Page requirements

### Homepage
Masthead/header with wordmark, primary nav, search, theme toggle, mobile menu; editorial
intro with search prompt; featured article (or honest empty state); latest articles;
most-read weekly/monthly/all-time tabs using recorded counts only; six-topic grid;
three-category grid; full footer.

### Archive
Filter by category and tag, sort latest/oldest/most-read, reflect state in URL query
params, live count, clear-filters empty state, zero-article empty state.

### Search
Visible label, live debounced results, AND semantics with weighted ranking over all
fields, highlighted matches, result snippets/meta, keyboard navigation (Arrow Up/Down,
Home/End, Escape), loading / error / no-query / no-results / no-content states, URL `q`
sync, noindex.

### Article
Title, description, author link, published/updated dates, reading time, category, tags,
cover image, canonical, breadcrumb; sticky TOC desktop and collapsible TOC mobile;
reading progress; heading anchors copying section URL; copy-link and copy-code;
responsive code/tables; callouts/references; author card; prev/next; related articles;
optional view beacon.

### Other pages
Topic/category/tag pages include intro/description, real counts, and honest empty states.
About, editorial standards, contact, and privacy are factual and contain no invented
credentials or policies. 404 offers home/search links.

## 9. SEO and editorial trust

- Unique title/description per page; canonical URL (article override supported).
- Open Graph + Twitter card metadata with default `public/og-default.png` or real cover.
- JSON-LD: `WebSite` + `Person` on home, `BlogPosting` + `BreadcrumbList` on articles,
  `CollectionPage` + `BreadcrumbList` on listings, `WebPage`/`Person` on static pages;
  only visible/site data is used, no fake organization or awards.
- RSS 2.0 with Atom self-link and autodiscovery.
- Dynamic sitemap with lastmod where known.
- Editorial standards, references component, update dates, GitHub repository links.
- Analytics docs explicitly separate on-site views from Search Console clicks.

## 10. Quality gates

- `npm run validate:content`, `npm run validate:diagrams`, `npm run check`, `npm run build` pass.
- Diagram assets pass XML/accessibility validation, match the manifest, and are referenced
  by existing articles (no orphan assets).
- Smoke article exercise (route, TOC/anchors, code copy, callouts, references, search,
  tags/topics, related/adjacent, RSS, sitemap, metadata, JSON-LD, analytics beacon),
  then removed or kept only if real authored content.
- Responsive/browser QA at 360, 390, 430, 768, 1024, 1440 widths in light and dark:
  no horizontal page overflow, readable type, wrapped headings, comfortable tap targets,
  collapsible nav/TOC, scrollable code/tables only, no console errors.
- Theme persistence/no flash, keyboard focus, contrast AA checks.
- SEO artifacts checked: canonicals, unique titles, OG/Twitter tags, RSS XML, sitemap
  exclusion of drafts/search, robots, JSON-LD, links.
- Lighthouse/PageSpeed attempted; targets LCP ≤2.5s, INP ≤200ms, CLS ≤0.1.
- Never commit `.env` secrets, `.vercel`, build outputs, or local files. Never push
  `main` or deploy production without approval.

## 11. Dependencies

`astro` 7.5.4, `@astrojs/mdx` 8.2.1, `@astrojs/markdown-remark` 7.4.0,
`@fontsource-variable/jetbrains-mono` 6.0.1, `@astrojs/check` 0.9.12, `typescript`
6.0.3. No UI framework and no Redis client dependency (REST via `fetch`). Check peer
ranges before updating TypeScript.
