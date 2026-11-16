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
| Editorial headings        | `--font-display`: Source Serif 4      |
| Body and controls         | `--font-body`: IBM Plex Sans          |
| Small labels and metadata | `--font-note`: IBM Plex Mono          |

Reuse CSS variables instead of repeating colour or font values. Fonts are self-hosted in
`frontend/public/fonts/`. Inter remains in legacy styles; the editorial font tokens are the
default for new public-page UI. Keep font and asset licence notices.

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
  Glass belongs primarily on navigation; use paper-like surfaces for reading content.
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
- A status is always a text label; colour only reinforces it.
- Views and filters live in the URL (`?tab=`, `?status=`, `?q=`).
- Every list has loading, empty and failure states. Each row's buttons name their subject
  (`aria-label="Certify <name>"`).
- **Visual quality is a requirement, not a finish.** The portal is judged on how it looks as
  well as what it shows: a floating glass dock, navy page headers, elevated cards and tables.
  A flat, unstyled admin look is not acceptable. Review screenshots before calling UI done.
- **Motion** uses `framer-motion` (already a dependency) for layout animation and CSS keyframes
  for entrances: the dock and sub-navigation pills and the tab indicator slide between items,
  pages rise in, stat numbers count up, rows and cards stagger, dialogs pop, loading shows a
  shimmer skeleton. Keep each under about half a second, never block input, and switch all of it
  off under `prefers-reduced-motion` (the stylesheet and `useReducedMotion` both do).
- Pattern references from 21st.dev, reimplemented in plain CSS and `framer-motion` because the
  originals are Tailwind/shadcn components and this repository has neither: Floating Dock
  (Manu Arora) and Dock Tabs (Ali Imam) for the dock, Animated Tabs (Build UI) and Vercel Tabs
  (Yadwinder Singh) for the sliding indicators. The stat spotlight follows the repository's own
  `SpotlightCard`. No code was copied and no dependency was added.
- The dock offers a page finder (`Ctrl`/`⌘` + `K`). On phones the sections move to a bottom tab
  bar. Both are covered in `portal-shell.spec.ts`.
- The layout and visual design are the ELC's own. The centre's earlier demo portal informs which
  data and actions exist, not how they look.

## Reviewing and evolving the UI

Inspect desktop and mobile rendering, long labels, empty states, keyboard use and reduced motion.
Automated accessibility checks complement this review; a green test run alone does not establish
visual quality or complete accessibility. Use the test map in [AGENTS.md](AGENTS.md).

For an intentional change to tokens, navigation, shared components or interaction conventions,
update this file and affected tests in the same change. Keep [docs/site-wireframes.md](docs/site-wireframes.md)
aligned; its image is a historical reference, not an exact specification of the current UI.
