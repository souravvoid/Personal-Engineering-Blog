# Diagrams

Diagrams are static, repository-authored SVG (or raster) assets rendered through the
`<Diagram>` MDX component. They are built and validated as part of `npm run build`.
No Mermaid runtime, diagram CDN, or client-side rendering library is used.

## Directory layout

```text
src/data/diagrams/
  manifest.json                 source of truth for every diagram
  excalidraw/<slug>.excalidraw  editable conceptual diagram source
  svg/<slug>.svg                hand-authored architecture/flow source
  images/<slug>.png             original raster artwork
scripts/
  build-diagrams.mjs            renders Excalidraw + copies sources to public/diagrams/
  validate-diagrams.mjs         manifest, XML, accessibility, and article-reference checks
  lib/render-excalidraw.mjs     constrained Excalidraw JSON → palette-only SVG renderer
public/diagrams/                generated deployment assets (do not edit by hand)
```

The filename stem is shared across the source, manifest `src`, and output asset. For
example, `excalidraw/cap-theorem-partition.excalidraw` builds to
`public/diagrams/cap-theorem-partition.svg`, declared in the manifest as
`/diagrams/cap-theorem-partition.svg`.

## Manifest

Every diagram must be registered in `src/data/diagrams/manifest.json`:

```json
{
  "slug": "database-replication",
  "src": "/diagrams/database-replication.svg",
  "source": "svg/database-replication.svg",
  "sourceType": "svg",
  "title": "Replication and quorum reads",
  "description": "What the diagram shows, including the key relationships.",
  "article": "cap-theorem-explained",
  "topics": ["Replication", "Quorum"],
  "width": 960,
  "height": 620
}
```

`src` must match the source file's stem plus the deployed extension (`.svg` for
`excalidraw` and `svg` sources, the original extension for `raster`). `width` and
`height` must equal the SVG `viewBox` or raster image dimensions; the component uses
them for intrinsic sizing and native-width mobile scrolling. `article` must be the slug
of an existing `src/content/articles/<slug>.mdx` file, and the asset must be referenced
in that article. Validation rejects orphaned assets and stale files in
`public/diagrams/`.

## Choosing a source type

- **Excalidraw** (`sourceType: "excalidraw"`): conceptual illustrations and comparison
  panels. Edit `excalidraw/<slug>.excalidraw` in Excalidraw (or edit the JSON directly).
  The build renders a constrained, palette-only subset to clean SVG. Supported element
  types are `rectangle`, `ellipse`, `line`, `arrow`, and `text`; `strokeStyle: "dashed"`
  is supported for lines and arrows. Unsupported element types fail the build on
  purpose. Export the editable JSON source, not an exported PNG/SVG, into the repo.
- **SVG** (`sourceType: "svg"`): architecture, sequence, and flow diagrams that need
  precise geometry, custom groupings, or exact label placement. Hand-author the file
  in `src/data/diagrams/svg/` and copy it to `public/diagrams/` at build time.
- **Raster** (`sourceType: "raster"`): supplied editorial artwork only. Keep the
  original file in `src/data/diagrams/images/` and use descriptive alt text.

## Visual system

Follow `DESIGN.md`. SVG sources are light editorial plates so they stay readable in
both page themes when loaded through `<img>`:

| Role | Colour |
| --- | --- |
| Diagram plate / background | `#f7f1e3` (`--bg`) |
| Card / panel | `#fffaf0` (`--paper`) |
| Muted panel | `#eee5d2` (`--bg-muted`) |
| Ink / borders | `#191714` (`--ink`) |
| Secondary text | `#4f473b` (`--ink-muted`) |
| Quiet rules / dashed guides | `#a99d89` (`--border-soft`) |
| Highlight / positive state | `#ffeb3b` (`--accent`) |
| Information / read path | `#2196f3` (`--accent-blue`) |
| Failure / unavailable / warning | `#ff5252` (`--accent-red`) |

Rules:

- No gradients, filters, blur, glass effects, drop-shadow fuzz, or off-palette hues.
- No scripts, inline event handlers, external hrefs, or `data-theme-config` blocks.
  An SVG loaded via `<img>` cannot read page CSS variables or the page's `data-theme`.
- Use bold serif for diagram titles, system sans for labels, and mono for technical
  values (replica names, quorum formulas, bit fields).
- Structural geometry sits on a **4px grid**: panel origins, widths, heights, padding,
  and gaps divide by 4. Use `40px` outer margins, `24px` panel padding, `16px` card
  padding, and `16/24/36px` gaps.
- Type ramp (adapted from `diagram-design` to this site): `28px` serif title,
  `15px` sans subtitle, `14–16px` sans labels, `12px` mono eyebrows, `13–15px` mono
  formulas. Keep text at least `12px` at native viewBox size; shorten or wrap labels
  instead of shrinking fonts.
- Budget every line with the text-width check (`0.60em` per sans character,
  `0.62em` per mono character, `8px` inner padding). `validate:diagrams` fails when
  text exceeds its enclosing box or canvas. Leave no clipping on wider fallback fonts.
- Use 1–2 focal accents per diagram: yellow for the focal quorum/commit outcome,
  blue for read/reconcile/info, coral only for unavailable or failing states. Neutral
  ink/paper/muted boxes carry everything else.
- Use consistent arrow markers and `2.5` stroke widths for primary geometry; keep
  connectors orthogonal. A consistent-hash ring's dashed polygon is conceptual topology,
  not a data-flow connector.
- Include `<title>`, `<desc>`, `role="img"`, and `aria-labelledby` on every SVG.

Keep diagrams technically precise: distinguish normal operation from partition
behavior, write acknowledgement thresholds from actual writes, preferred replicas from
fallback/hint nodes, and requests from responses. Do not invent architecture details
that are not supported by the article or its references.

## Using a diagram in MDX

`<Diagram>` is available without an import:

```mdx
<Diagram
  src="/diagrams/database-replication.svg"
  alt="Five-node ring where key K is replicated to B, C, and D; write and read quorums of 2 overlap on replica C."
  caption="Write and read quorums of 2 overlap on at least one of the 3 replicas."
  zoom
/>
```

Props:

- `src` (required): `/diagrams/...` path to a registered asset.
- `alt` (required): non-empty description of what the diagram shows. Do not start
  with "Image of"; describe relationships and key labels.
- `caption` (optional): short editorial takeaway. The component adds the `Fig.` label.
- `zoom` (optional): adds an "Open full size" link to the asset in a new tab. No
  JavaScript is added.
- `eager` (optional): sets `loading="eager"` for a diagram near the top of an article.

Diagram frames have a hard border and offset shadow, keep their intrinsic aspect ratio,
and become horizontally scrollable inside their own frame below 768px at
`min-width: var(--diagram-min-width)` (the source viewBox width from the manifest) so
labels stay at native size instead of shrinking to unreadable sizes. The frame is
keyboard-focusable; print releases `min-width` so the whole diagram fits the sheet.

## Everyday commands

```bash
npm run diagrams:build     # render Excalidraw + copy SVG/raster to public/diagrams/
npm run validate:diagrams  # validate manifest, SVG XML/accessibility, and references
npm run build              # runs content validation, diagram build/validation, check, build
```

`validate:diagrams` checks manifest fields and dimensions, duplicate/unregistered
assets, XML well-formedness (including `xmllint` when installed), required SVG
accessibility metadata with `<slug>-title` / `<slug>-desc` IDs, 4px-grid viewBox
dimensions, the text-width budget, forbidden legacy artefacts (`%%` Mermaid comments,
`<arrow>`, `data-theme-config`, `height="auto"`, scripts, event handlers, external
hrefs), and that every article diagram reference exists and uses `<Diagram>` for
diagrams. For an additional `diagram-design` skill audit, wrap a standalone SVG in
temporary `<html><body>…</body></html>` and run its `self_check.py --offline` and
`verify_geometry.py`; the skill is not a build dependency.

## Adding a diagram

1. Confirm an existing article needs it. Do not add orphan diagrams for unwritten
   articles.
2. Create the editable source under `src/data/diagrams/excalidraw/` or
   `src/data/diagrams/svg/`.
3. Add a manifest entry with title, description, article slug, and topics.
4. Place `<Diagram>` near the relevant section of the article, not in a duplicate
   appendix.
5. Run `npm run build`, inspect the generated SVG (`xmllint --noout` if available),
   and check desktop + narrow layout and both themes in the browser.
