# Design system — Sourav, Engineering notes

This file is the single source of truth for the visual system. Tokens live in
`src/styles/global.css`; if the two disagree, the CSS is the implementation and this
document must be corrected.

## Direction

**Editorial grid + restrained Neubrutalism.** The site should read like a small
technical journal: a warm paper surface, generous rhythm, a serif voice for reading and
headlines, monospace for metadata and code, and a visible grid. Neubrutalist hard
borders and offset shadows are used selectively on interactive surfaces and covers,
not applied to every element.

Avoid generic SaaS layouts (gradient hero, three equal feature cards, glassmorphism),
heavy animation, 3D effects, tiny low-contrast type, stock photography, and content
that pretends the archive is busier than it is.

## Token hierarchy

Styling is plain CSS custom properties in `src/styles/global.css` — no utility
framework or build-time token transform. Three layers keep changes small and
predictable:

1. **Primitive values** — hex colours, rem sizes, and durations declared once in
   `:root` and overridden only in `[data-theme='dark']`.
2. **Semantic tokens** — purpose-named surfaces, ink, borders, and accents
   (`--bg`, `--paper`, `--ink`, `--accent`). Components reference these, never raw hex.
3. **Component tokens and variants** — code, shape, elevation, focus, and motion
   tokens (`--code-bg`, `--radius`, `--shadow`, `--focus-ring`), composed into
   selector variants (`.article-row-ranked`, `[data-state='error']`,
   `[aria-current='page']`). Component state order is base → variant →
   `:hover` / `:active` / `:focus-visible`, all derived from semantic tokens.
   Add new variants as CSS rules using existing tokens before adding new tokens.

## Colour tokens

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#f7f1e3` | `#181614` | Page background (warm parchment / charcoal) |
| `--bg-elevated` | `#fffaf0` | `#23201c` | Cards, panels, header |
| `--bg-muted` | `#eee5d2` | `#2b2722` | Alternating sections, controls |
| `--paper` | `#fffaf0` | `#201d19` | Article reading surface |
| `--paper-ink` | `#1b1813` | `#f4ecdc` | Text on article reading surface |
| `--paper-muted` | `#544b3e` | `#c7bca8` | Metadata and secondary text on paper |
| `--ink` | `#191714` | `#f4ecdc` | Primary text |
| `--ink-muted` | `#4f473b` | `#c4b9a6` | Secondary text, metadata |
| `--border` | `#191714` | `#efe6d6` | Structural borders |
| `--border-soft` | `#a99d89` | `#7c7263` | Rules, quiet separators, TOC rail |
| `--accent` | `#ffeb3b` | `#f5df3a` | Primary highlight, active controls |
| `--accent-hover` | `#f2dc24` | `#e2cb25` | Accent hover state |
| `--accent-blue` | `#2196f3` | `#4da3ff` | Category labels, progress, info states |
| `--accent-blue-hover` | `#1976d2` | `#2f8de6` | Blue hover state |
| `--accent-red` | `#ff5252` | `#ff6b6b` | Warnings, error states, one cover family |
| `--accent-red-hover` | `#d93636` | `#e64c4c` | Red hover state |
| `--accent-ink` | `#191714` | `#11100e` | Text on accent fills |
| `--surface-dark` | `#191714` | `#0f0e0d` | Footer, inverse surfaces |
| `--on-dark` | `#f7f1e3` | `#f4ecdc` | Text on inverse surfaces |
| `--code-bg` | `#12100e` | `#0d0c0b` | Code block and inline code surface |
| `--code-header` | `#2196f3` | `#2a2925` | Code block header strip |
| `--code-ink` | `#f4ecdc` | `#f4ecdc` | Code block text |
| `--shadow-color` | `#191714` | `#000000` | Hard offset shadow colour |
| `--focus-ring` | `#191714` | `#f5df3a` | Keyboard focus outline |
| `--yellow-on-dark` | `#ffeb3b` | `#f5df3a` | Inline code, footer accents |

Rules:

- Accent fills always pair with `--accent-ink`. Never place `--yellow-on-dark` on a
  light surface.
- Hover and pressed states are derived from the same tokens (`--accent-hover`,
  `--accent-blue-hover`, `--accent-red-hover`) or by swapping between surface tokens.
- Do not add off-palette hues, gradients, blurred shadows, or glass effects.
- Syntax highlighting uses `src/lib/shiki-theme.mjs` on the dark code surface; tokens
  stay inside the yellow/red/blue family.
- Text contrast is targeted to WCAG 2.2 AA in both themes. Verify any new pairing with a
  contrast checker before shipping.

## Typography

| Role | Family | Notes |
| --- | --- | --- |
| UI, labels, navigation | System UI stack (`--font-sans`) | Fast, native chrome; no webfont cost |
| Headlines and article prose | Serif stack (`--font-serif`) | Iowan Old Style / Palatino / Georgia; editorial voice |
| Code, metadata, counts, dates | `JetBrains Mono Variable` via Fontsource | Self-hosted; tabular numbers for counts |

Scale:

- `--text-xs` `0.75rem`, `--text-sm` `0.875rem`, `--text-base` `1rem`,
  `--text-lg` `1.25rem`, `--text-xl` `1.5rem`, `--text-2xl` `2.25rem`.
- Hero: `clamp(2.5rem, 5vw, 4.25rem)`, serif, weight 700, tight tracking, balanced.
- Page title: `clamp(2rem, 4.5vw, 3.25rem)`. Article title: `clamp(2.1rem, 5vw, 3.15rem)`.
- Section title: `clamp(1.6rem, 2.4vw, 2rem)`.
- Article prose: serif `1.125rem` (18px) on desktop with `1.72` line-height; `1.0625rem`
  below 768px. Measure is `44rem` (~704px), inside the ~680–740px target.
- Metadata uses monospace at `0.75–0.875rem`.
- Headings wrap (`text-wrap: balance`) and long words/titles use `overflow-wrap: anywhere`.

## Spacing, layout, and shape

- Base rhythm `0.5rem` (`--space-1`); steps `0.5 / 1 / 1.5 / 2 / 3 / 4rem`.
- Section gap `clamp(4rem, 8vw, 7rem)`.
- Container max width `1240px`; gutter `1.5rem` desktop, `1rem` below 420px.
- Reading column `44rem`; full-bleed sections use the container grid.
- Radius: `0.5rem` base, `0.25rem` small. Pills use `999px`.
- Borders: `3px` structural cards/sections/buttons, `2px` secondary accents,
  `1px` inputs and quiet rules.
- Hard offset shadows only: `2px 2px 0`, `4px 4px 0`, hover `8px 8px 0`.
  Hover lifts by translating `-2px, -2px`; active presses into the shadow.
- Footer is an inverse surface (`--surface-dark` with `--on-dark`).

### Breakpoints

| Range | Behaviour |
| --- | --- |
| `> 1024px` | Article TOC sits in a sticky right rail; desktop nav visible |
| `≤ 1024px` | TOC collapses into an inline `<details>`; sticky rail hidden |
| `≤ 900px` | Primary nav collapses into a `<details>` menu; featured card stacks |
| `≤ 768px` | Hero/page headers stack; grids become one column; article adjacent links stack; search prompt stacks |
| `≤ 420px` | Tighter gutter (`1rem`), reduced display sizes |

No page may overflow horizontally from `360px` upward. Only code blocks, prose
tables, and diagram frames scroll horizontally within their own container.

## Themes

- Light is the default: warm parchment surfaces with charcoal ink.
- Dark is a charcoal reading surface with warm off-white ink and slightly brightened
  accents so contrast stays AA.
- Theme resolution happens in an inline script in `<head>` before first paint:
  1. saved `localStorage.theme` (`light` or `dark`) wins;
  2. otherwise `prefers-color-scheme`;
  3. fallback light.
- Toggling updates `data-theme`, `color-scheme`, the button label/title, and persists
  the choice. System changes apply only when the visitor has not saved a choice.
- `meta name="theme-color"` follows the chosen surface family.

### Light Theme Policy

Light mode is the primary visual identity of this engineering publication. The
light theme establishes the site's editorial voice, reading rhythm, and colour
palette. It is the identity that visitors encounter first and remember.

- The light theme must achieve excellent readability during long technical
  reading sessions (18px serif on desktop, 1rem below 768px, 44rem measure).
- Colours must complement the existing Editorial Neubrutalism palette: warm ivory
  surfaces (`#f7f1e3`), charcoal ink (`#191714`), restrained yellow accents
  (`#ffeb3b`), and black syntax-highlighted code.
- All colours must have accessible contrast (WCAG 2.2 AA for normal text, 3:1 for
  UI graphics/controls) verified against both light and dark surface variations.
- The light theme must not be compromised for the sake of a dark theme; if a
  dark theme cannot achieve equivalent visual quality, readability, and
  accessibility, the site remains light‑only.
- The light theme takes priority in all design decisions, including token
  values, spacing, and layout. The dark theme is a complementary experience,
  not an afterthought.

### Dark Mode Policy

Do not implement dark mode merely for feature completeness.

Only introduce dark mode if it can achieve the same level of visual quality,
readability, accessibility and design consistency as the primary light theme.

If a genuinely excellent dark theme cannot be achieved, keep the website light-only.

Do not ship an unfinished, automatically inverted or visually inferior dark theme.

The quality of the reading experience takes priority over the number of theme options.

- The dark theme must use the same design token family as the light theme, with
  appropriate inversions and accent adjustments.
- Contrast ratios must meet WCAG 2.2 AA in both themes.
- Meaningful UI graphics and controls must have at least 3:1 contrast against
  adjacent colours where required.
- The dark theme is toggleable via the theme control; system preference
  (`prefers-color-scheme`) is applied only when the visitor has not saved a
  choice.
- If the dark theme cannot meet these standards, it must not be shipped.

**Do / don't**

**Do**
- Verify both themes at 360, 390, 430, 768, 1024, and 1440 widths.
- Use the existing design tokens for both themes; do not introduce new accent
  colours or break the token family.
- Show honest empty, loading, error, and zero-count states in both themes.
- Keep the light theme as the primary/default visual identity.

**Don't**
- Add gradients, blur, glass panels, drop-shadow fuzz, or new accent colours.
- Use tiny type or place muted text below AA contrast in either theme.
- Animate layout properties or add scroll-jacking.
- Ship a dark theme that is visually inferior, has lower contrast, or was
  automatically inverted without design review.
- Prioritize the existence of a dark theme over the quality of the reading
  experience in either theme.
EOF

## Components

- **Header**: sticky, `--bg-elevated`, `3px` bottom border. Wordmark is a hard-shadow
  yellow pill. Active nav item uses blue fill with `aria-current="page"`. Theme toggle
  and mobile `<details>` menu are 40px+ targets with 44px menu rows.
- **Search prompt**: visible label, large input, yellow primary button. On mobile the
  input and button stack full width. Loading/error/empty/results states are explicit;
  loading uses a thin animated bar, never a spinner or fake results.
- **Article cards**: bordered elevated rows with optional rank badge and optional
  thumbnail; category label is blue, tags are quiet pills. Whole row is one link.
- **Featured card**: split cover + copy on desktop, stacked on mobile; hard shadow;
  arrow CTA moves on hover.
- **Covers**: either a real `coverImage` or a palette-only geometric SVG keyed by
  category. No raster stock imagery.
- **Category / topic grids**: editorial bordered grid rather than equal SaaS cards.
  Hover fills a topic cell with yellow.
- **Most-read**: tabs for week / month / all time, keyboard-operable; only recorded
  values appear, otherwise an honest empty state.
- **Article page**: paper reading surface, metadata row in mono, captioned cover/diagram
  plate (`Fig.` label in mono), inline collapsible TOC on narrow screens, sticky aside TOC
  on desktop, 4px reading progress bar, heading anchors, copy-link button, author card,
  references section, previous/next links, related articles.
- **Code blocks**: dark surface, hard border and shadow, `--code-header` strip (blue in
  light, neutral in dark) with language badge and copy button. Horizontal scrolling stays
  inside the block.
- **Prose tables**: horizontally scrollable wrapper behaviour, bordered cells, `min-width`
  so columns remain readable.
- **Callouts**: `<Note>` and `<Warning>` only. Note is elevated paper; Warning uses the
  red accent with dark text. Both have a mono uppercase label.
- **Diagrams**: `<Diagram>` renders a light editorial SVG/raster plate inside a hard
  `3px` bordered frame with a hard shadow, optional caption (`Fig.` label in mono), and
  optional no-JS full-size link and a mobile-only mono "Scroll to explore →" hint.
  Diagrams keep their intrinsic aspect ratio; below `768px` the frame scrolls horizontally
  inside itself at the diagram's native viewBox width so labels stay legible. Follow
  `docs/DIAGRAMS.md` for palette, typography, accessibility, and source conventions.
- **Empty states**: bordered elevated panel with a yellow icon, serif title, and an
  action; below `768px` the icon stacks above the text with tighter padding.
- **Footer**: inverse surface with brand, Explore, Publication, and Follow columns;
  links underlined; RSS, Sitemap, GitHub, LinkedIn, Contact, Privacy present.

## Accessibility

- Skip link is the first focusable element.
- Visible focus ring: `2px` solid `--focus-ring` with `3px` offset; yellow on dark
  surfaces.
- Interactive targets are at least `2.5rem` tall where practical; mobile nav rows
  `2.75rem`.
- Landmarks: header, primary nav, main, footer; breadcrumbs use `nav` + ordered list
  and `aria-current="page"`.
- Search has a real label, live status region, keyboard arrow navigation, and focus
  return. Progress bar is decorative (`aria-hidden`).
- Theme toggle has an explicit accessible name describing the next action.
- Motion is limited to opacity/transform entry and hover feedback; all animation and
  smooth scrolling are disabled under `prefers-reduced-motion`.
- Search and 404 are `noindex`.

## Do / don't

**Do**

- Keep the editorial grid visible and whitespace generous.
- Use serif for reading and display, system UI for chrome, mono for technical data.
- Use hard borders/shadows to signal interactive hierarchy.
- Show honest empty, loading, error, and zero-count states.
- Verify both themes at 360, 390, 430, 768, 1024, and 1440 widths.

**Don't**

- Don't add gradients, blur, glass panels, drop-shadow fuzz, or new accent colours.
- Don't use tiny type or place muted text below AA contrast.
- Don't animate layout properties or add scroll-jacking.
- Don't show fabricated read counts, testimonials, benchmarks, or articles.
- Don't introduce a UI framework just to recreate these tokens; plain CSS is intentional.
