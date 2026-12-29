# Product Requirements Document: Sourav Engineering Blog

**Status:** Final — all question rounds resolved; ready for implementation  
**Owner:** Sourav  
**Last updated:** 2026-12-29  
**Project type:** Personal technical publication / static website

---

## 1. Summary

A small, fast, text-first engineering blog for publishing long-form explanations of:

1. System Design
2. Operating Systems
3. AI Engineering

The site is intentionally minimal. A visitor lands on one question prompt, can search immediately, sees a manually curated list of the author's best guides, and can browse the three categories. Articles are committed to Git as MDX. There is no CMS, database, user account, or server runtime.

All code examples in articles must be **Python or TypeScript only**.

---

## 2. Goals

- Make the site feel calmer and simpler than the previous Next.js implementation.
- Make search the primary entry point through a single, obvious question prompt.
- Make the author's best work easy to find through a manual curated list.
- Keep content authoring simple: one MDX file per article, with frontmatter metadata.
- Keep the stack static-first and low-maintenance.
- Use current stable package versions and keep dependencies to a minimum.
- Make deletion/cleanup of the previous project deliberate and tidy: remove the old Vercel project, reset Git history, and start from a clean scaffold.

## 3. Non-goals

The following are explicitly out of scope for v1:

- User accounts, login, comments, likes, bookmarks, or newsletter signup
- Database or CMS
- View counters, analytics, or engagement metrics
- Tags, series, archive page, or reading lists
- RSS feed, sitemap, robots file, Open Graph image generation, or JSON-LD
- About page
- Client-side UI framework (React/Vue/Svelte)
- Server functions or API routes other than the static search-index file
- Languages other than Python and TypeScript in article code blocks
- Images inside articles
- Mermaid diagrams or custom components beyond the `<Note>` and `<Warning>` callouts
- Dark mode or a theme switcher
- Custom domain at launch; the site ships on a `.vercel.app` URL

---

## 4. Target user and jobs to be done

**Primary user:** a hiring manager or engineer evaluating Sourav's engineering depth, writing clarity, and ability to explain systems. The site is a working portfolio piece: it should demonstrate judgement, not just list claims.

Jobs:

1. “I have a question about how a system works — let me search for it.”
2. “I do not know what to read — show me the author's best guides.”
3. “I want to browse a topic — show me System Design / Operating Systems / AI Engineering.”
4. “I want to read a focused article with clean typography and readable Python or TypeScript examples.”
5. “I want to quickly judge whether this person understands engineering trade-offs and can communicate them.”

---

## 5. Locked decisions

| Area | Decision |
| --- | --- |
| Site name / wordmark | `Sourav` |
| Site purpose | Hiring/portfolio showcase demonstrating engineering depth and clear writing |
| About page | None; no About link anywhere |
| Framework | Astro with MDX |
| Language | TypeScript |
| Styling | Plain CSS with design tokens |
| Fonts | Inter Variable and Geist Mono via Fontsource |
| Hosting | Vercel, static deployment |
| Content source | MDX files in Git |
| Categories | System Design → Operating Systems → AI Engineering, fixed order |
| Category descriptions | Visible on homepage cards and category pages, using drafted copy |
| Homepage | Question prompt + curated best guides + category cards |
| Hero copy | Eyebrow “Engineering notes by Sourav”; headline “What do you want to understand?”; support line “A public record of how I reason about system design, operating systems, and AI engineering — written to be useful, with Python and TypeScript examples.” |
| Metadata | Title “Sourav — Engineering notes”; description “A public record of how Sourav reasons about system design, operating systems, and AI engineering, with Python and TypeScript examples.” |
| Curated list | Manual order in `src/data/featured.ts`; no hard limit, aim for 3–6 guides |
| Search | Static search index, client-side filtering on `/search`; live results while typing, `?q=` kept shareable via `replaceState` |
| Search scope | Title, description, category, headings, body text; all query words must match (AND), results ranked by field weight |
| Header | Wordmark + Categories + Search links |
| Footer | Copyright + three category links + plain-label external links “GitHub” (`https://github.com/souravvoid`) and “LinkedIn” (`https://www.linkedin.com/in/sourav-873471302/`) |
| Article slugs | Derived from filename only; no frontmatter override |
| Article layout | Centered reading column (~68–72ch); sticky right-side desktop TOC; subtle heading anchor links |
| Article components | MDX `<Note>` and `<Warning>` callouts only; text and code only (no images in v1) |
| Article code blocks | Shiki `github-light`; copy button + language badge; no filename label or line numbers |
| Article footer nav | Back to category + back home; internal and external links open in the same tab |
| Drafts | No draft mechanism; anything in `src/content/articles` is published |
| Article code languages | Python and TypeScript only; strict fence policy (`python`, `py`, `typescript`, `ts` allowed; everything else fails) |
| Visual direction | Stripe-inspired light theme |
| Empty content | Show calm empty states with honest counts; no placeholder/fake articles |
| Existing project | Delete old Vercel project and local app; reset Git history to clean initial commit |
| Launch content | No articles at launch; first article topic to be chosen after scaffold |
| Site URL | Generated `.vercel.app` URL for now (Vercel project `sourav-dev-blog` under scope `sourav-dev1`) |
| GitHub integration | Connect repo `souravvoid/Personal-Engineering-Blog` to the Vercel project for preview/production auto deploys |
| Git history | Force-push a fresh initial commit to the existing `main` branch (confirmed destructive; replaces old history) |
| Git author | `souravvoid <125134322+souravvoid@users.noreply.github.com>` |
| Commit style | Conventional Commits |
| Testing | Content validator + `astro check` + production build + temporary smoke-test article; no extra test framework |
| Docs | `docs/PRD.md` stays in the repository |
| License | None — all rights reserved |
| Extras | No sitemap, robots.txt, RSS, analytics, comments, view counts, or JSON-LD |

### Current latest packages verified on 2026-12-29

- `astro` 7.5.4
- `@astrojs/mdx` 8.2.1
- `typescript` 6.0.3
- `@astrojs/check` 0.9.12
- `@fontsource-variable/inter` 6.0.1
- `@fontsource-variable/geist-mono` 6.0.1
- Node engine minimum: `>=22.23.4`

**Package policy:** before adding or updating a dependency, check the latest stable version from npm, install it, commit `package-lock.json`, and run `npm run validate:content`, `npm run check`, and `npm run build`.

---

## 6. Information architecture

### Routes

| Route | Purpose |
| --- | --- |
| `/` | Question prompt, curated guides, three categories |
| `/search?q=...` | Search results for a question or keyword |
| `/categories/[category]` | All articles in one of the three categories |
| `/articles/[slug]` | Article reading page |
| `/search-index.json` | Build-time static search index consumed by `/search` |
| `/404` | Simple not-found page |

### Navigation

- Header: wordmark linking home; plain links to Categories and Search.
- Footer: copyright, the three category links, and external links to LinkedIn and GitHub.
- No other global navigation. No About link.
- Question/search input appears only on the homepage and `/search` — not on category or article pages.

---

## 7. Content model

### File layout

```text
src/content/articles/
  <slug>.mdx
```

The filename is the article slug.

### Frontmatter schema

| Field | Required | Rules |
| --- | --- | --- |
| `title` | Yes | 1–100 characters |
| `description` | Yes | 1–200 characters |
| `publishedAt` | Yes | Date |
| `category` | Yes | One of `system-design`, `operating-systems`, `ai-engineering` |
| `updatedAt` | No | Date |

No `slug`, `author`, `readingTime`, `tags`, or `draft` frontmatter fields.

### Category mapping

One article belongs to exactly one category.

| Slug | Display name |
| --- | --- |
| `system-design` | System Design |
| `operating-systems` | Operating Systems |
| `ai-engineering` | AI Engineering |

### Curation

- Curated homepage order is stored in `src/data/featured.ts` as an ordered list of article slugs.
- The list is intentionally manual.
- A missing or duplicate featured slug should fail the build with a clear error.

### Code policy

- Only fenced code blocks with `python`, `py`, `typescript`, or `ts` are allowed.
- A build-time remark plugin and `npm run validate:content` reject any other fenced language or missing language.
- Inline code is always allowed.

---

## 8. Page requirements

### 8.1 Homepage `/`

Sections in order:

1. **Hero / question prompt**
   - Eyebrow: “Engineering notes by Sourav”.
   - Headline: “What do you want to understand?”
   - Supporting sentence: “A public record of how I reason about system design, operating systems, and AI engineering — written to be useful, with Python and TypeScript examples.”
   - Question input placeholder: “How does a job queue work?”.
   - Search input and submit button. Submitting goes to `/search?q=...`.

2. **Best engineering, selected by me**
   - Heading: “Best engineering, selected by me”.
   - Shows featured articles in the manual order set in `src/data/featured.ts`.
   - No hard limit; author aims for 3–6 focused picks.
   - When there are no featured articles, show a calm empty state rather than fake content.

3. **Categories**
   - Fixed order: System Design → Operating Systems → AI Engineering.
   - Each card has name, drafted description, real guide count, and link.
   - Counts are derived from actual articles; zero is displayed honestly.

### 8.2 Search page `/search`

- Same question prompt in compact form, using placeholder “How does a job queue work?”.
- Reads `q` from the URL query string on load.
- Loads `/search-index.json` and filters client-side with live updates while typing (debounced).
- Updates `?q=` in the address bar via `history.replaceState` so results remain shareable without polluting browser history.
- All query words must appear somewhere in the document; results are ranked by field weight (title > description > headings/category > body, plus phrase bonuses).
- Search covers title, description, category name, headings, and body text.
- Results link to article pages and show title, description, category, and date.
- Clear loading, no-query, no-results, and no-articles-published states.
- Works with no backend/database.

### 8.3 Category page `/categories/[category]`

- Breadcrumb: Home / Category name.
- Category name, description, and article list for that category.
- No search box on category pages.
- Empty state when the category has no articles.
- Unknown category routes should not be generated.

### 8.4 Article page `/articles/[slug]`

- Breadcrumb: Home / Category / Article.
- Title, description, published date, optional updated date, category link.
- Centered reading column (~68–72ch).
- Sticky right-side table of contents on desktop, generated from H2/H3 headings; hidden or collapsible on smaller screens.
- Heading anchor links: subtle link icon on hover/focus, keyboard accessible, copies/reveals section URL.
- Rendered MDX content; authors may use `<Note>` and `<Warning>` callout components.
- Images are not supported in v1.
- Syntax-highlighted code blocks using Shiki `github-light`, with a copy button and language badge (no filename label or line numbers).
- Links inside articles open in the same tab.
- Footer navigation: back to category and back home.
- No reading progress bar, share sheet, related posts, or view counter unless later requested.

### 8.5 404 page

- Simple message and link back home/search.

---

## 9. Visual design requirements

Direction: **Stripe-inspired light theme**, light mode only.

### Color tokens

| Token | Value | Use |
| --- | --- | --- |
| `--color-primary` | `#533afd` | Primary actions, links, focus rings |
| `--color-primary-deep` | `#4434d4` | Primary hover |
| `--color-primary-press` | `#2e2b8c` | Primary active |
| `--color-primary-subdued` | `#b9b9f9` | Selection, muted brand fills |
| `--color-ink` | `#0d253d` | Primary text |
| `--color-ink-secondary` | `#273951` | Supporting copy |
| `--color-ink-mute` | `#64748d` | Metadata and secondary labels |
| `--color-canvas` | `#ffffff` | Page background |
| `--color-canvas-soft` | `#f6f9fc` | Soft section bands, code headers, subtle fills |
| `--color-canvas-cream` | `#f5e9d4` | Warm mesh tone |
| `--color-hairline` | `#e3e8ee` | Borders and dividers |
| `--color-hairline-input` | `#a8c3de` | Input borders |
| `--color-lemon` | `#9b6829` | Warning accents |
| Mesh accents | `#f4b183`, `#665efd`, `#f96bee`, `#ea2261` | Atmospheric hero/header gradient mesh |

### Typography and layout

- Inter Variable for UI, headings, and body at weight 300; Geist Mono for code and inline code. `ss01` is enabled globally; numeric metadata and counts use `tnum`.
- Desktop hero headline up to 64px at weight 300 with tight negative tracking (-0.03em); scales down cleanly on mobile.
- Body copy 17px desktop / 16px mobile; article measure ~68–72ch.
- Container max width 1200px with 24px gutters.
- Radius: 12px cards and containers, 6px inputs, pill buttons.
- Pill primary buttons use `#533afd` background with `#ffffff` text and `8px 16px` padding.
- Subtle 120–150ms color/border/background transitions; all motion disabled under `prefers-reduced-motion`.
- Sticky header with subtle blur and 1px bottom border.
- Visible keyboard focus ring: indigo outline with offset and soft ring on inputs.
- Atmospheric gradient-mesh hero/header with a light scrim behind copy so text stays legible; fades to white at the bottom.
- Soft `#f6f9fc` bands separate major sections; cards use hairline borders and low-opacity navy shadows.
- Target WCAG 2.2 AA color contrast.

### Page-specific visual rules

- Homepage hero is left-aligned.
- Curated guides use numbered vertical rows (rank, title, description, category, date).
- Category cards use a 3-up bordered grid on desktop, stacking on mobile, showing name, description, real guide count, and arrow.
- Mobile header keeps wordmark + Categories + Search inline; no hamburger menu.
- Article code blocks: bordered container with a small header strip holding the language badge and copy button; Shiki `github-light` theme; no filename label or line numbers.

---

## 10. Technical architecture

```text
src/
  components/
    ArticleCard.astro
    ArticleToc.astro
    CategoryCard.astro
    CopyButton.astro
    SearchPrompt.astro
    SiteFooter.astro
    SiteHeader.astro
  components/mdx/
    Note.astro
    Warning.astro
  content/
    articles/
  data/
    categories.ts
    featured.ts
    site.ts
  layouts/
    BaseLayout.astro
  lib/
    articles.ts
    remark-code-languages.mjs
    search-index.ts
    search.ts
  pages/
    articles/[slug].astro
    categories/[category].astro
    404.astro
    index.astro
    search.astro
    search-index.json.ts
  styles/
    global.css
  content.config.ts
scripts/
  validate-content.mjs
docs/
  PRD.md
```

- Astro static output by default.
- Content collection schema uses Astro's glob loader and Zod schema.
- Search index is generated at build time as a static JSON endpoint.
- Code blocks are pre-rendered at build time; the only client-side JavaScript is the search page behavior, heading anchor copy/TOC behavior if needed, and the code copy buttons.
- `<Note>` and `<Warning>` are Astro MDX components injected globally for article rendering (or imported explicitly if injection is not possible).
- External links (footer profiles) open according to plain anchor defaults; article body links stay in the same tab.
- No server runtime required on Vercel.

---

## 11. Quality gates

Before release:

- Latest stable package versions verified against npm and lockfile committed.
- `npm run validate:content` passes.
- `npm run check` passes with no Astro/TypeScript errors.
- `npm run build` succeeds and generates all static routes.
- Temporary test article verifies article route, category page, search index, TOC/anchors, code copy button, `<Note>`/`<Warning>`, and search results; then it is removed.
- Content containing a disallowed code fence (e.g. `bash`) fails both the validator and the build; remove the test file afterward.
- Site ships with zero articles and honest empty states across homepage, categories, and search.
- Check mobile and desktop layouts in a browser.
- Check keyboard navigation and focus states.
- Vercel preview deploy is verified; production deploy happens only after user approval.

---

## 12. Step-by-step implementation plan

1. Finalize PRD through question rounds. ✅ Complete
2. Confirm clean project/Git/Vercel setup and current package versions.
3. Implement content schema and validation.
4. Implement data helpers and search index generation.
5. Implement layout, header, footer, and global design tokens.
6. Implement homepage.
7. Implement search page and client-side search behavior.
8. Implement category pages.
9. Implement article page, MDX components, TOC/anchors, and code block styling.
10. Implement 404 and empty states.
11. Run validation, type-check, production build, temporary smoke-test article, and manual browser checks.
12. Remove test content, commit with Conventional Commits, force-push fresh history to `main`, create Vercel project `sourav-dev-blog`, connect the GitHub repo, and deploy a preview.
13. After user approval, promote the verified build to production.

---

## 13. Open questions

### Round 1 — Product, brand, and content — RESOLVED

1. **Site name:** `Sourav`.
2. **Audience:** hiring managers and engineers evaluating engineering depth and writing quality; a working portfolio piece.
3. **About:** no About page and no About link anywhere.
4. **Category order:** System Design → Operating Systems → AI Engineering.
5. **Category descriptions:** visible on homepage cards and category pages, using the draft descriptions.
6. **Curated list size:** no hard limit; editorial target is 3–6 guides.
7. **Empty content:** show calm, honest empty states and zero counts; no fake/sample cards.
8. **Slugs:** filename only; no frontmatter slug override.

### Round 2 — Homepage, search, and navigation — RESOLVED

1. **Hero copy:** eyebrow “Engineering notes by Sourav” and headline “What do you want to understand?” approved. Supporting sentence rewritten to the hiring-portfolio line and confirmed in Round 3.
2. **Search placeholder:** “How does a job queue work?”.
3. **Search behavior:** live while typing (debounced) on `/search`.
4. **Search fields:** title, description, category, headings, body.
5. **Match logic:** all query words must appear (AND), ranked with phrase bonuses.
6. **Result card:** title, description, category, date.
7. **Header:** wordmark + Categories + Search.
8. **Footer:** copyright + three category links.
9. **External links:** GitHub + LinkedIn in the footer.
10. **Category search box:** none; category pages stay focused on the list.
11. **Global search box:** only on homepage and `/search`; not on category or article pages.
12. **URL updates:** `?q=` updated live via `replaceState` so searches are shareable.

### Round 3 — Article experience, MDX, and code blocks — RESOLVED

1. **Hero supporting sentence:** “A public record of how I reason about system design, operating systems, and AI engineering — written to be useful, with Python and TypeScript examples.”
2. **LinkedIn URL:** `https://www.linkedin.com/in/sourav-873471302/` (confirmed in Round 5). GitHub is `https://github.com/souravvoid`. Footer labels: plain “GitHub” and “LinkedIn”.
3. **Article column:** centered, ~68–72ch.
4. **TOC:** sticky right-side TOC on desktop, built from H2/H3; hidden or collapsible on smaller screens.
5. **Heading anchors:** subtle anchor link on hover/focus, keyboard accessible.
6. **Code extras:** copy button + language badge only. No filename labels or line numbers.
7. **Shiki theme:** `github-light`.
8. **MDX components:** `<Note>` and `<Warning>` only.
9. **Images:** not supported in v1; text and code only.
10. **Drafts:** no draft mechanism; anything in `src/content/articles` is published.
11. **Article footer:** back to category + back home; no previous/next.
12. **Article links:** open in the same tab.
13. **GFM features:** tables, task lists, and strikethrough remain available through normal MDX/Markdown support (nothing custom added).
14. **Code-fence policy:** strict — `python`, `py`, `typescript`, `ts` allowed; everything else, including missing language, fails validation and build.

### Round 4 — Visual system, accessibility, and responsive behavior — RESOLVED

1. **Palette:** Vercel light — page `#ffffff`, surface `#fafafa`, text `#0a0a0a`, muted `#666666`, border `#eaeaea`, accent `#0070f3`.
2. **Primary button:** black background with white text; blue reserved for links and focus rings.
3. **Hero alignment:** left-aligned.
4. **Hero headline:** large, ~64px desktop, scaling down on mobile.
5. **Dark mode:** light only in v1; no theme toggle.
6. **Header:** sticky with subtle blur and a 1px bottom border.
7. **Curated guides:** numbered vertical rows — rank, title, description, category, date.
8. **Category cards:** 3-up bordered grid on desktop, stacking on mobile; name, description, count, arrow.
9. **Radius:** 8px cards, 6px controls.
10. **Body text:** 17px desktop / 16px mobile.
11. **Container:** 1120px max width with 24px gutters.
12. **Motion:** subtle 120–150ms color/border/background transitions; disabled under `prefers-reduced-motion`.
13. **Mobile header:** wordmark + Categories + Search kept inline; no hamburger menu, no JavaScript needed.

### Round 5 — Authoring, validation, deployment, and maintenance — RESOLVED

1. **LinkedIn URL:** `https://www.linkedin.com/in/sourav-873471302/`.
2. **Vercel project name:** `sourav-dev-blog` under scope `sourav-dev1`.
3. **GitHub integration:** connect `souravvoid/Personal-Engineering-Blog` for automatic preview/production deploys.
4. **Deployment timing:** preview first; production only after user approval.
5. **Git history:** force-push a fresh initial commit to existing `main`, replacing old history (destructive, confirmed).
6. **Git author:** `souravvoid <125134322+souravvoid@users.noreply.github.com>`.
7. **Commit style:** Conventional Commits.
8. **PRD:** keep `docs/PRD.md` in the repository.
9. **Testing:** content validator, `astro check`, production build, and a temporary smoke-test article (removed before launch); no extra test framework.
10. **Metadata:** title “Sourav — Engineering notes”; description “A public record of how Sourav reasons about system design, operating systems, and AI engineering, with Python and TypeScript examples.”
11. **README:** complete but concise — overview, stack, local setup, adding an article, curating featured posts, validation commands, deployment notes.
12. **Domain:** use the generated `.vercel.app` URL for now.
13. **License:** none — all rights reserved.
14. **Extras:** confirmed none — no sitemap, robots.txt, RSS, analytics, comments, view counts, or JSON-LD at launch.
