# Agent instructions

These instructions apply throughout this repository. The canonical repository is
[MicrosoftStudentChapter/elc](https://github.com/MicrosoftStudentChapter/elc); `origin` should point
there. `main` is the primary branch. Read [DESIGN.md](DESIGN.md) before UI work and use
[PLANNER.md](PLANNER.md) to plan, verify and record meaningful changes.

## Before editing

1. Read the user request, `git status --short`, relevant source and tests, and [README.md](README.md).
   Inspect any more specific instructions in the directories you touch.
2. Preserve existing user changes, including the frontend workspace reorganization. Do not reset,
   discard, overwrite or include unrelated work in a commit to make your task easier.
3. Define observable acceptance criteria. Identify shared components, routes, data and tests affected
   by the change. Use the smallest coherent implementation that meets the request.
4. Check `git remote -v` before any remote operation. Commit, push, merge or publish only within
   the user's authorized scope; a local remote change does not migrate hosting integrations.

## Implementation conventions

- The API in `backend/` is a Cloudflare Worker using Turso through `@libsql/client/web`, with
  PostgreSQL through `pg` retained for local development; SQL lives in the
  route handlers and `database/schema.sql`. Declare each route's allowed roles in the route table
  in `backend/src/index.ts`, or for a portal module export `routes` from
  `backend/src/routes/portal/<module>.ts` (mounted and documented automatically), validate input with the helpers in `http.ts`, use `db.tx` with
  `FOR UPDATE` for anything that changes seats or offers, and never return raw error text.
  Turso's write transaction replaces row locks. Verify new PostgreSQL constructs in
  `backend/src/turso-sql.mjs` and run `node --test backend/tests/turso-sql.test.mjs` after SQL changes.
  Keep Turso database tokens in ignored local files or Worker secrets. Remote browser tests need
  a separate seeded database and matching Turso credentials exported for direct test fixtures.
  `dev:e2e` explicitly disables Turso so ignored demo credentials cannot redirect a PostgreSQL
  test run to the cloud database, and disables Google sign-in so tests never load Google's script
  (it sets its own cookies and needs the network).
  Keep `.dev.vars` and its environment variants in Vite's filesystem deny list: the workspace
  root includes `backend/`. Keep Vite’s filesystem allow list scoped to the frontend and shared dependencies.
- The app uses React 19, TypeScript, React Router and Vite, managed by npm workspaces. Run commands
  from the repository root and retain the single root `package-lock.json`.
- Application code lives in `frontend/src/`. Keep page-specific code beside its page; put genuinely
  shared components, hooks, utilities and content in their existing shared directories.
- Follow existing TypeScript types and component patterns. Avoid broad casts, ignored type errors,
  unnecessary dependencies and unrelated refactors.
- Follow [DESIGN.md](DESIGN.md), preserve the stylesheet import order and test shared CSS changes
  across affected routes. Keep stable detail URLs, metadata, loading/error states and browsing context.
- Whenever building or substantially rebuilding a UI component, consult both
  [21st.dev](https://21st.dev) and [React Bits](https://reactbits.dev) and use suitable patterns.
  Adapt examples to the existing ELC components and design tokens; check licences, dependencies,
  keyboard access and reduced-motion behaviour. Record the source used, or briefly explain when
  no suitable example is available. Do not add a library solely because an example uses it.
- Keep content claims traceable and account availability honest. Do not add secrets, private source
  documents, generated builds, browser artifacts or dependency folders to version control.
- Format only the files you intentionally changed. Prettier uses no semicolons, single quotes,
  trailing commas and a 100-character print width; Markdown is also checked.

## Setup and required checks

Use Node 22.12+ for Vite and Wrangler.
On a fresh checkout, or after dependency changes:

```sh
npm ci
npx playwright install chromium
npm run db:start
```

`db:start` runs Postgres 17 in a docker or podman container on port 54329. The browser tests
start the API themselves and rebuild that database from `database/seed.sql` on each fresh start.

Run these checks from the repository root before declaring application changes complete:

```sh
npm run format:check
npm run typecheck
npm run build
npm run test:e2e
```

There is currently no separate lint or unit-test script. Do not claim either ran. For documentation-only
changes, formatting and link/path review are normally sufficient; if documenting a new verification
workflow, exercise its commands and report the actual results.

Playwright uses `frontend/playwright.config.ts`, two workers and `http://localhost:5173`. It starts
Vite and the API (`http://localhost:8787`) automatically; keep both ports available or verify an
existing server is this checkout. A reused API server keeps its existing data.
Set `CI=1` for a run that must start its own server. If the environment supplies Chromium, set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its real executable path. If browser dependencies are missing,
use the Playwright installation guidance; report environmental blockers separately from app failures.

## Test map

All suites live in `frontend/tests/e2e/`.

| Change area                                                 | Relevant suites                                           |
| ----------------------------------------------------------- | --------------------------------------------------------- |
| Homepage, photography, learning interactions                | `homepage.spec.ts`                                        |
| Engineering scene, pause, rocket and THAR-EV controls       | `hero-backdrop.spec.ts`                                   |
| Dock, logo, keyboard and reduced-motion behaviour           | `header-brand.spec.ts`                                    |
| Activities, filters, detail routes and the sign-in page     | `portal-pages.spec.ts`, `activities-interactions.spec.ts` |
| Portal shell, sign-in, dock per role, API refusals          | `portal-shell.spec.ts`                                    |
| Portal modules (openings, pipeline, attendance, …)          | `portal-<module>.spec.ts`, helpers in `portal-helpers.ts` |
| Faculty and project links, directories and viewers          | `faculty-projects.spec.ts`, `portfolio.spec.ts`           |
| Supplemental routes, mobile menu, posters and contacts      | `centre-pages.spec.ts`                                    |
| Shared editorial interactions, metadata, focus and recovery | `editorial.spec.ts`                                       |

During iteration, run the closest suite, for example:

```sh
npm run test:e2e -- tests/e2e/activities-interactions.spec.ts
```

Add or update regression coverage when changing meaningful behaviour. Prefer accessible roles,
names and observable results; avoid fixed sleeps and tests that merely repeat implementation details.
Retain responsive, image-loading, keyboard, URL-state and axe checks relevant to the change.
For API changes, assert the refusal as well as the success: wrong role, wrong owner and wrong state.
Portal pages animate in, so wait for `settled(page)` from `portal-helpers.ts` before measuring
layout or running axe (`expectResponsiveAndAccessible` already does). The portal suites share one database and run in parallel: create the records a test needs with
unique names (see `portal-helpers.ts`), never assert exact global counts, and never leave the
database without an active cycle.

## Fixing failures and finishing

1. Read the first actionable failure. For browser failures inspect screenshots, traces and error
   context under `frontend/test-results/`; open a trace with `npx playwright show-trace <trace-path>`.
2. Reproduce the failing scenario and fix its cause. Never skip tests, suppress accessibility rules,
   weaken assertions, add arbitrary retries or edit expected results solely to get a green run.
   Change an expectation only when the intended behaviour changed, and explain why.
3. Rerun the affected check, then the required checks after the final application edits. If a failure
   predates your work, identify it clearly and avoid silently rewriting unrelated user changes.
4. Inspect the final diff and keep docs current when architecture, commands or UI conventions change.
5. Report what changed, which checks passed, which failed or were not run, and any remaining blocker.
   Never describe an incomplete or partially executed suite as passing.

Keep improving these instructions when actual work reveals a repeatable lesson. Update
`DESIGN.md` for UI decisions, this file for repository-wide working rules, and `PLANNER.md` for
planning and verification workflow. Prefer concise durable rules over a growing session transcript.
