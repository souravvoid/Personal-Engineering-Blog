# Article views and popularity

The site can optionally count real article reads and rank the homepage “Most-read”
section. Nothing is fabricated: when no views have been recorded, `src/data/popularity.json`
is empty and the homepage shows an honest empty state.

## Architecture

1. **Beacon** — an article page sends one same-origin `POST /api/track` per browser per
   article per UTC day (also guarded by a local `localStorage` flag). The request uses
   `credentials: 'omit'` and carries only `{ "slug": "<article-slug>" }`.
2. **Endpoint** — `api/track.js` is a Vercel serverless function. It:
   - rejects non-POST requests and malformed slugs;
   - ignores obvious bots/crawlers and empty user agents;
   - hashes `date + IP + user-agent + salt` with SHA-256 and truncates to 16 hex chars
     so no raw IP is stored;
   - uses an Upstash Redis `SADD` on a per-day set to accept at most one view per
     visitor hash per article per day;
   - increments `view:day:<YYYY-MM-DD>:<slug>` and `view:total:<slug>` only on a new
     daily visitor.
3. **Aggregation** — `npm run analytics:sync` (`scripts/sync-popularity.mjs`) scans
   `view:day:*` and `view:total:*` and writes aggregate numeric counts to
   `src/data/popularity.json`:

   ```json
   {
     "generatedAt": "2027-01-05T03:00:00.000Z",
     "source": "upstash-redis",
     "articles": {
       "how-a-job-queue-works": { "weekly": 42, "monthly": 180, "allTime": 640 }
     }
   }
   ```

4. **Build** — Astro reads `popularity.json` at build time. The homepage tabs show
   weekly (last 7 UTC days), monthly (last 30 UTC days), and all-time counts.

If Redis is not configured, `/api/track` returns `204` and writes nothing. This is safe
for local development and previews.

## Setup

1. Create an Upstash Redis database (or use the Vercel Marketplace Upstash/KV
   integration). Copy the REST URL and REST token.
2. Add them in Vercel: **Project → Settings → Environment Variables**.

   | Variable | Where | Required | Purpose |
   | --- | --- | --- | --- |
   | `UPSTASH_REDIS_REST_URL` (or `KV_REST_API_URL`) | Server (Vercel) | For counting | Redis REST base URL |
   | `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_TOKEN`) | Server (Vercel) | For counting | Redis REST bearer token |
   | `ANALYTICS_HASH_SALT` | Server (Vercel) | Recommended | Extra secret mixed into daily visitor hashes |
   | `PUBLIC_ANALYTICS_ENDPOINT` | Build + client | Optional | Overrides the default `/api/track` beacon path |

   Never commit any of these values. `.env*` is gitignored; `.env.example` documents
   the names only. The API reads secrets only from `process.env` at request time, never
   from `PUBLIC_*` variables.
3. `vercel.json` still only sets `cleanUrls: true`; Vercel automatically serves
   `api/track.js` at `/api/track` for the static project. No adapter is needed.
4. To refresh counts before a deploy, run the sync script locally or in a scheduled job
   with the same two Redis variables exported:

   ```bash
   UPSTASH_REDIS_REST_URL=... UPSTASH_REDIS_REST_TOKEN=... npm run analytics:sync
   npm run build
   ```

   A weekly or daily manual sync is enough; commit the updated
   `src/data/popularity.json` when you want the homepage to reflect it. To automate it,
   run the sync in CI or a local cron and commit the file, or extend the pipeline with a
   scheduled workflow using repository secrets. Do not put Redis tokens in client-side
   code.

## What this is not

- **Not Google Search Console.** Search Console measures impressions and organic
  clicks from Google Search. Article views count visits to the page from any source,
  including direct visits and GitHub. Never add them together or present one as the
  other. See `docs/SEARCH-CONSOLE.md`.
- **Not full analytics.** No sessions, paths, referrers, geography, or cross-day user
  identity are stored — only per-article daily aggregates and totals. No advertising
  cookies or third-party scripts are used.
- **Not bot-proof.** The endpoint filters obvious bots and deduplicates per visitor
  hash/day, which prevents trivial refresh inflation. A determined script with rotating
  IPs and realistic user agents can still add reads; treat counts as approximate
  popularity signal, not audited traffic.

## Privacy notes

- Browser storage: `theme` preference and a daily `read:<slug>:<date>` flag. Neither
  identifies a person.
- Server storage: daily sets of truncated salted hashes expire after 36 hours; daily and
  total counters are plain integers.
- IP addresses are used transiently for the daily hash and are not logged or persisted.
- Document any material change to this design on `/privacy`.
