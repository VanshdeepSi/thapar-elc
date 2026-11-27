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
- A professor sees only the openings they lead or co-mentor: the openings list, opening pages,
  faculty profiles, the student directory's opening column and the finder are all scoped by the
  API (`mentorScope` in `backend/src/routes/faculty.ts`); another professor's opening is a 404.
  Students and admins see every approved opening.
- Only an admin issues certificates (`POST /api/pipeline/:id/certify` is admin-only); faculty see
  their students' document progress but no Certify control or "Ready to certify" filter. The
  cohort registry stays visible to all staff.
- The same per-professor rule covers the rest of the portal: faculty see the certificates ledger,
  doubts (plus general doubts with no opening) and student records only for their own openings or
  the teams they lead; they edit an event or read its roster only when they created it or are its
  mentor, and name only themselves as an event mentor. Students read other students' resolved
  doubts without the asker's name.
- Sessions end after 10 idle minutes. While someone types or clicks, the page checks in with the
  server at most every 4 minutes, so working is never "idle". Long forms (`useFormDraft`) keep
  their unsaved values in the tab per account and restore them after signing in again, with a
  notice and a Discard action; files are never stored.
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
- **Visual quality is a requirement.** Every role (student, faculty, admin) uses the workspace
  kit below; there is no separate student theme. Review desktop and mobile screenshots for a
  student and a staff account before calling UI done, and keep public-site changes out of portal
  work.
- The sidebar's finder button opens a finder (`Ctrl`/`⌘` + `K`) for pages and, from two typed
  characters, records the role may read: openings, faculty and (staff) students, five per group,
  loaded the first time it opens. On phones the sections move to a bottom tab bar (a 3 × 2 grid
  under 390px). Both are covered in `portal-shell.spec.ts`.
- On the Approved openings view, admins see proposals awaiting review above the ledger; Review opens
  the existing preview with its decision flow. Staff ledgers show seats as a bar beside the text.
- **Sidebar.** From 1101px a navy sidebar (264px) holds the ELC mark with "Portal" and the role's
  workspace, the finder, the role's sections with names, the current section's pages (the review
  queue shows its live awaiting count), for staff the active cycle with its next deadline as a
  countdown, and the account with Sign out. Cycle data comes from `/api/admin/dashboard` or `/api/faculty/overview`
  and refreshes when the section changes. The sidebar collapses to an icon rail (state kept in
  `sessionStorage`, never `localStorage`); collapsed, and from 821 to 1100px (`data-rail`), section
  names become hover/focus tooltips and the pages move to a row above the page. Phones get a top
  bar (mark, finder, account) and the bottom tab bar. Keep `Portal sections` and `<Section> pages`
  as separate navigation landmarks (the pages nav renders in the sidebar and as the row; CSS shows
  exactly one) and exactly one Sign out button.
- The layout and visual design are the ELC's own. The centre's earlier demo portal informs which
  data and actions exist, not how they look.

## Portal kit

The **workspace** (all roles) uses white cards on warm paper (`--p-bg`), a navy sidebar
with a white sliding selection and a red datum, 14px card radii and soft shadows. Inter (the
self-hosted `/fonts/inter-latin.woff2`) sets titles, text and controls; IBM Plex Mono is kept for
small uppercase labels, record numbers and ledger headers. Tokens live on
`.portal-app` in `portal.css` (the role is still exposed as `data-portal-role`); module styles use those `--p-*` variables and
their own prefix. Keep native tables, 14px reading text, tabular figures in ledgers, control
boundaries of at least 3:1 (`--p-line-strong`), visible focus and the six mobile destinations.
Charts use the ordinal navy ramp `--p-r1`…`--p-r5` (validated: one hue, monotone lightness) and
always print their figures beside the marks.

Import primitives from `components/PortalShell`: existing names and props remain compatible.

- `PortalShell` renders the page heading: title, one `.portal-meta` line of real context, an
  optional cycle chip (`cycle={{ name, status }}`, from existing page data, never a new shell
  request) and actions. There is no decorative title block.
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
- The staff dashboard's Pipeline view opens with `dashboard/StaffOverview.tsx`: cycle phases built
  only from recorded dates (no invented start date), headline cards (applications with a 14-day
  trend from `appliedAt`, needs screening, seats taken, enrolled), the signed-in person's actions
  (proposals to review, applications to screen, interviews, pending offers, certificates ready),
  stages reached (chart with a table view), seats by opening and the latest applications. Every
  figure is derived from loaded records; nothing is estimated.
- `FlowSchematic({ nodes, active, onSelect, label? })` remains available for stage filters that
  need counts; derive every count from actual records.

Motion is 140–240ms (connectors 400ms), disabled by the reduced-motion hook and CSS kill switch.
Do not remount readouts or the schematic on query changes. Pattern references:
[21st.dev Dock Tabs](https://21st.dev/community/components/aliimam/dock-tabs/default) for the moving
field, [React Bits Animated Content](https://reactbits.dev/animations/animated-content) for
short transform/opacity acquisition and cleanup, React Bits Spotlight Card and Animated List for
the overview cards and action list, and 21st.dev Border Beam and bento dashboards for the action
card's edge light and the overview grid. Endless decorative motion (the edge light, loading
shimmer) is CSS only and stops under reduced motion. Only interaction ideas were reimplemented with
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
