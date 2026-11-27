# UI design guide

Use this guide for every UI change to the [ELC repository](https://github.com/MicrosoftStudentChapter/elc).
Read it alongside [AGENTS.md](AGENTS.md) and [PLANNER.md](PLANNER.md). Extend the existing
engineering and editorial style; update this guide when an intentional design decision changes it.

## Visual foundations

The site should feel like a working engineering centre: warm paper, clear typography, fine rules,
authentic projects and restrained interactive illustrations.

| Purpose                   | Existing token or treatment           |
| ------------------------- | ------------------------------------- |
| Page background           | `--paper: #faf9f6`                    |
| Primary brand colour      | `--navy: #163354`                     |
| Annotations and focus     | Existing `--red` token; use sparingly |
| Main text                 | `--ink: #191e24`                      |
| Supporting text           | `--text-secondary: #52606c`           |
| Secondary surface         | `--surface: #f0efea`                  |
| Dividers                  | `--rule: #dcdad3`                     |
| Headings and display      | `--font-display`: Fraunces            |
| Body and controls         | `--font-body`: Instrument Sans        |
| Small labels and metadata | `--font-note`: JetBrains Mono         |

Reuse CSS variables instead of repeating colour or font values; never name a font family directly
in page CSS, SVG or canvas code except where a token cannot reach (SVG `fontFamily` attributes and
canvas `ctx.font`, which use the same family names). Fonts are self-hosted variable fonts in
`frontend/public/fonts/` (see its README and licences) and `font-synthesis: none` is set, so use
only real weights: Fraunces 100–900, Instrument Sans 400–700, JetBrains Mono 400–800, each with a
real italic. Every `h1`–`h3` and `.font-display` on public pages uses Fraunces; keep display tracking
between `-0.01em` and `-0.025em`. The home headline is always two lines (`.hero-title-line`) and is
sized by one fluid rule in `hero.css`. The portal keeps its own type (Inter and IBM Plex Mono). Keep font and asset licence notices.

`frontend/src/main.tsx` loads base and page styles before `frontend/src/styles/editorial.css`.
The final stylesheet supplies shared overrides. Inspect the cascade before changing global rules;
do not reorder imports casually. Shared tokens currently span `styles/global.css`,
`pages/home/hero.css` and `styles/editorial.css`.

## Building a page

Whenever building or substantially rebuilding a UI component, consult both
[21st.dev](https://21st.dev) and [React Bits](https://reactbits.dev) for suitable component patterns
and use relevant examples as a starting point. Adapt them to the ELC tokens, typography and existing
shared components. Preserve keyboard access, responsive behaviour and reduced-motion support;
check licences and dependencies before incorporating code. If neither library has a suitable pattern
or a site is unavailable, record that briefly and proceed with the existing ELC patterns.

1. Start with the user task and the closest existing page. Keep a clear heading, short introduction,
   useful content and an obvious next action.
2. Register routes in `frontend/src/app/App.tsx` within `SiteLayout`. Follow existing lazy loading
   for secondary routes and preserve loading and error recovery.
3. Reuse `PageFrame` or `SectionMasthead` where appropriate. Keep one main landmark, one page-level
   heading, logical heading levels and the `page-content` focus/skip-link destination.
4. Keep page components and styles in `frontend/src/pages/<page>/`. Reuse shared cards, media
   viewers and controls from `frontend/src/components/`; shared records belong in `src/data/`.
5. Update navigation and route metadata in `SiteLayout` when adding a public destination.
   Detail pages must work on direct entry and reload, with useful missing-record states.
6. Verify the changed page and any other pages affected by shared styles using [PLANNER.md](PLANNER.md).

## Layout and interaction

- Retain the floating glass dock, shared footer, generous spacing and readable content widths.
  Glass belongs primarily on navigation; use paper-like surfaces for reading content. The current
  page is navy text over a short `--red` rule (a left-edge rule in the compact menu), not a tinted
  pill; Sign in stays solid navy.
- Label objects in the hero scene as drafting callouts: an upright Plex Mono label on a hairline
  shelf with a leader and dot to the object. No badges, stickers, gradients, glows or emoji;
  controls in the scene are plain outlined text buttons that stay within the viewport.
- Desktop navigation starts Home, Activities, About. At compact widths, retain direct access
  to Activities and Sign in beside Menu. Keep headings and controls clear of the dock.
- Stack columns on small screens. Check 280, 390, 768, 1024 and 1440 px, plus wider layouts when
  changing the homepage. Fix overflowing elements rather than concealing inaccessible content.
- Use links for destinations and buttons for actions. Provide visible focus, descriptive labels,
  sufficient contrast and comfortable touch targets. Do not rely on hover or colour alone.
- Filters should preserve shareable URL state where the existing directory does. Verify combined
  filters, empty results, reset, reload, browser history and return from a detail page.
- Dialogs and image viewers must support keyboard opening, focus containment, Escape dismissal,
  background isolation and focus restoration. Prefer the existing implementations.
- Keep motion brief and purposeful. Respect `prefers-reduced-motion` and the shared
  `useReducedMotion` hook. Animated scenes must retain pause controls and suspend unnecessary work
  when offscreen or when the document is hidden.

## Content and imagery

Use documented centre content and the original local photographs, portraits and posters. Keep
descriptive alternative text for meaningful images and empty alternative text for decoration.
Use lightweight previews in lists and load original artwork when the viewer needs it.

Do not invent statistics, biographies, citations, affiliations or mentor credits. Keep source notes
and distinguish student work, faculty-led projects, historical news and research publications.
See the provenance in [README.md](README.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Sign-in is Google-only for `@thapar.edu` accounts. Never add password fields, store a session in
script-readable storage or show a signed-in state the API has not confirmed.

## The portal application

Everything under `/portal` is a separate application from the public site: it renders in
`PortalLayout` with its own dock, a row of pages for the current section and account controls.
It never shows the public dock or footer and does not use the editorial page styles.

- **Data only.** Portal pages show records, counts and controls. No introductions, taglines,
  helper paragraphs or explanatory notices. Allowed text is headings, column headers, labels,
  values, validation and error messages, and short empty states.
- Build from the kit in `frontend/src/pages/portal/components/PortalShell.tsx` (`PortalShell`,
  `Section`, `Tabs`/`useTab`, `Stats`, `TableWrap`, `StatusBadge`, `Notice`, `Loadable`,
  `Dialog`, `useAction`) and the classes in `portal.css`. Module-specific styles live in
  `<module>/<module>.css` with a module prefix.
- Records go in tables; cards only where a record has no natural columns. Create and edit forms
  open in `Dialog` unless the form is a page of its own.
- New pages are added to `SECTIONS` in `PortalLayout.tsx` with the roles that may see them, and
  routed in `App.tsx` under the `portal` route.
- Hiding a control is a convenience only; the API enforces every role and state rule. Show the
  server's message when it refuses an action, then reload the data.
- A status is always a text label; colour only reinforces it. Staff views use one status key:
  **green** for approved or complete (`ok`), **yellow** for awaiting action (`wait`) and **red**
  for rejected, refused or absent (`stop`); drafts and closed records stay neutral. `StatusBadge`
  derives the tone from the status (`statusTone`), and `Stats`, `Tabs`, `Segmented` and
  `FlowSchematic` take an optional `tone` that adds the same colour as a dot or numeral. The
  status tokens (`--p-ok`, `--p-wait`, `--p-stop` and their `-soft`, `-edge`, `-on-navy`
  variants) are separate from the red navigation accent; row hover uses navy so red only means
  a refusal inside data.
- Views and filters live in the URL (`?tab=`, `?status=`, `?q=`).
- Every list has loading, empty and failure states. Each row's buttons name their subject
  (`aria-label="Certify <name>"`).
- **Visual quality is a requirement.** Faculty and admin use the Drawing Office kit below.
  Review desktop and mobile screenshots before calling UI done. Student presentation remains
  in `components/portal-student.css`; keep public and student visual changes out of staff work.
- The dock offers a page finder (`Ctrl`/`⌘` + `K`). On phones the sections move to a bottom tab
  bar. Both are covered in `portal-shell.spec.ts`.
- **Side dock (staff, 821px and wider).** A slim navy rail (68px) holds the finder, six section
  icons and the account; section names stay in each link and appear as a tooltip on hover or
  focus. From 1101px a paper panel is joined to the rail: the section name, its pages (the
  review queue shows its live awaiting count), the active cycle's deadlines and the signed-in
  account with Sign out. Panel data comes from `/api/admin/dashboard` or `/api/faculty/overview`
  and refreshes when the section changes. The panel collapses from the rail (state kept in
  `sessionStorage`, never `localStorage`); collapsed, and from 821 to 1100px, the pages return to
  a row above the content and Sign out moves to the rail. Keep `Portal sections` and `<Section>
pages` as separate navigation landmarks and exactly one visible Sign out button. Ledgers are
  sized to fit beside the open panel at 1440px (desktop table minimums of about 1040px).
- The layout and visual design are the ELC's own. The centre's earlier demo portal informs which
  data and actions exist, not how they look.

## Portal kit

The faculty/admin **Drawing Office** uses warm paper, a solid navy floating dock numbered from
`SECTIONS`, a sliding paper selection with a red datum, and a ruled title block. Source Serif 4
(600) titles, IBM Plex Sans controls and Plex Mono readouts use the existing self-hosted fonts.
Tokens live on `.portal-app[data-portal-role]` in `portal.css`; module styles use those `--p-*`
variables and their own prefix. Keep native tables, 14px reading text, tabular figures, strong
control boundaries, visible focus and the six mobile navigation destinations.

Import primitives from `components/PortalShell`: existing names and props remain compatible.

- `PortalShell` supplies the sheet number and section from the canonical navigation order; its
  optional `cycle={{ name, status }}` must use existing page data, never a new shell request.
- `Stats` renders separate paper readout tiles: an uppercase note-face label and one exact value.
  `tone` adds a dot beside the label and colours the value; never add dividers, accent bars or
  tally marks. `Readout` reveals the exact value through a mask; it never counts fake values.
- A revoked certificate number uses `CertificateNumber` (struck through, with a small red
  "Revoked" note beneath), never an inline badge beside the number.
- `TableWrap` is a ruled, keyboard-scrollable ledger. Row numbers occupy the first cell's gutter
  without changing cell indexes or accessible text; use `numbered={false}` when a module supplies
  its own positions. Hover/focus adds a red datum. Call `ackFlash(rowElement)` only after a confirmed
  save, or set `data-ack="saved"` briefly, for a 320ms green acknowledgement.
- Dense staff ledgers (the dashboard pipeline) stay tables, not cards: no empty Actions column
  (actions share the outcome cell), omit a column whose value is identical on every row, keep
  secondary dates on the badge's line, and on wide screens let the page scroll with a sticky
  header instead of clipping rows. A row click or its `Details` button opens the record in a `Sheet`;
  rows needing staff action are tinted with `data-ready` and have their own URL filter.
- `Tabs`/`useTab` keep link-based URL views and a red datum. `Segmented({ label, parameter, options })`
  is a URL filter with a sliding navy field, `aria-pressed` buttons and optional counts. Its first
  option is the default; other search parameters survive.
- `StatusBadge` combines existing text labels with meaningful glyphs. `Notice`, `Loadable` and
  `SkeletonRows` retain inline errors, retry rules and ruled loading geometry (`Loadable rows={n}`).
- `Dialog` handles forms; `Sheet` has the same `title`, `open`, `onClose`, `children` contract for
  read-only previews at the right paper seam. Native modal isolation, focus trapping, Escape and
  focus return are shared. Keep validation inside the modal.
- `useToast()` returns `{ toast, dismiss }`: call `toast('Saved.', { tone: 'success' })` after the
  API succeeds. `PortalLayout` owns the provider and one `Toaster` live region. Hover/focus pauses
  dismissal; errors remain inline. Do not mount another toaster in a module.
- `FlowSchematic({ nodes, active, onSelect, label? })` accepts `{ id, label, count }` nodes and
  buttons named by the visible stage label and count. Use the same URL filter as `Segmented` and derive every count
  from actual records. Connectors draw once on mount and do not replay when selection changes.

Motion is 140–240ms (connectors 400ms), disabled by the reduced-motion hook and CSS kill switch.
Do not remount readouts or the schematic on query changes. Pattern references:
[21st.dev Dock Tabs](https://21st.dev/community/components/aliimam/dock-tabs/default) for the moving
field, and [React Bits Animated Content](https://reactbits.dev/animations/animated-content) for
short transform/opacity acquisition and cleanup. Only interaction ideas were reimplemented with
existing Motion/CSS; no source or dependencies were copied (21st's licence was unspecified;
React Bits source is MIT plus Commons Clause).

### Staff decisions and narrow screens

Show a record’s name, status and primary action together on phones. Move secondary facts into the preview or applicant sheet and preserve the originating list filters. Counts in the navigation and review queue share their scope. Keep zero counts neutral and name the scope beside the queue. Confirm actions that close a cycle or send a time-limited offer with the affected record and consequence visible.

Keep **Save draft** in reach while scrolling, with links from the draft summary to missing required fields. On narrow screens, use a select for long domain names, a day agenda for the timetable and a disclosure for secondary page context. Dates in the cycle ledger stay on one line. Order milestones chronologically and identify the next one in text.

Allow unbroken record titles to wrap beside the dialog’s Close button. Verify the opened dialog’s own scroll width and keyboard focus on a small screen. Its native focus handling can scroll horizontally even when the page behind it fits.

## Reviewing and evolving the UI

Inspect desktop and mobile rendering, long labels, empty states, keyboard use and reduced motion.
Automated accessibility checks complement this review; a green test run alone does not establish
visual quality or complete accessibility. Use the test map in [AGENTS.md](AGENTS.md).

For an intentional change to tokens, navigation, shared components or interaction conventions,
update this file and affected tests in the same change. Keep [docs/site-wireframes.md](docs/site-wireframes.md)
aligned; its image is a historical reference, not an exact specification of the current UI.
