# Google Search Console setup and monitoring

Search Console is the source of truth for Google organic search performance. It is
completely separate from the on-site article view counter (`docs/ANALYTICS.md`). Never
merge Search Console clicks with article reads in a report or dashboard.

## One-time setup

1. Open <https://search.google.com/search-console> and add a **URL-prefix** property
   for `https://sourav-dev-blog.vercel.app/` (or a Domain property if a custom domain
   is added later).
2. Verify ownership. The simplest option for a static Vercel site is an HTML meta tag
   or a DNS TXT record:
   - **Meta tag:** add the provided `<meta name="google-site-verification" ...>` to
     `src/layouts/BaseLayout.astro` `<head>` and deploy. Do not commit any private
     verification token other than the public meta tag.
   - **DNS:** add the TXT record at the DNS provider for a custom domain.
   - A `public/google<token>.html` file works too if you prefer file verification.
3. Submit the sitemap: **Indexing → Sitemaps → Add a new sitemap** and enter
   `sitemap.xml`. The live sitemap is at
   `https://sourav-dev-blog.vercel.app/sitemap.xml`. It is generated at build time and
   excludes drafts, `/search`, API endpoints, and cross-posted articles whose canonical
   points elsewhere.
4. Check `robots.txt` at `https://sourav-dev-blog.vercel.app/robots.txt` — it allows
   crawling, disallows `/api/`, and points to the sitemap.
5. Use **URL Inspection** on the homepage and one article URL to confirm they are
   indexable and Google sees the rendered canonical and metadata.

## What to monitor

- **Pages:** indexed vs. not indexed, especially “Crawled – currently not indexed” and
  “Duplicate without user-selected canonical”. A page with a cross-post
  `canonicalUrl` will intentionally report the external canonical.
- **Sitemaps:** last read status and discovered URL count. After adding or renaming
  articles, resubmit or wait for Google to re-fetch.
- **Performance:** queries, impressions, clicks, CTR, and average position. Treat low
  click volume as normal for a new site; do not invent benchmarks.
- **Core Web Vitals / Page experience:** validate after significant design changes.
- **Manual actions and security issues:** should stay empty.

## Linking changes to site work

- When renaming an article slug, add a permanent redirect in `vercel.json`
  (documented in `docs/ARTICLES.md`), update internal links, and leave the old URL
  redirecting long enough for Google to recrawl.
- When adding metadata or structured data, verify with the **Rich Results Test** and
  **URL Inspection → Test live URL** rather than assuming it validates.
- Search Console performance data lags by a few days; compare like-for-like date ranges.

## Optional secure API extension

Search Console has a read-only API for query/page metrics. If automated reporting is
wanted later:

1. Create a Google Cloud project and a service account with **Search Console API**
   enabled, then grant the service account read access as a user on the Search Console
   property.
2. Store the service account key only in a server-side secret store (for example a
   Vercel environment variable holding the JSON key, or a scheduled job runner). Never
   put it in `PUBLIC_*` variables, client code, or Git.
3. Fetch metrics through a separate serverless endpoint that authenticates the caller
   (for example a signed token or private dashboard) and returns only aggregate query
   data. Keep this separate from the public view-count endpoint in `api/track.js`.
4. Keep Search Console clicks and on-site reads as separate fields with separate labels.

No API key or secret is required for the site build, and no Search Console integration
is enabled by default.
