# Turso database support

Status: complete

## Outcome and scope

- Provision the ELC database in the authorised Turso account and connect the local demo.
- Preserve the existing PostgreSQL development path and route-level access controls.
- Keep management and database tokens out of tracked files and browser bundles.
- Acceptance: schema setup is repeatable, API health connects, all three roles can sign in,
  portal workflows and refusals pass against Turso, and existing required checks pass.

## Implementation steps

- [x] Inspect repository, database schema, SQL, setup scripts and browser tests.
- [x] Add a Turso adapter with write transactions and stable API value types.
- [x] Provision Turso and apply the schema; configure ignored local credentials.
- [x] Finish the full Turso run; PostgreSQL compatibility passed all 40 relevant browser tests.
- [x] Run formatting, type checking, build and full browser tests.
- [x] Review the diff and update setup and database guidance.

## Verification evidence

| Check                    | Result | Evidence                                                                                            |
| ------------------------ | ------ | --------------------------------------------------------------------------------------------------- |
| Dependency setup         | Passed | `npm ci`, Chromium installation and `npm run db:start`                                              |
| Formatting               | Passed | `npm run format:check` after final application edits                                                |
| TypeScript               | Passed | `npm run typecheck`                                                                                 |
| Production build         | Passed | `npm run build`                                                                                     |
| SQL compatibility        | Passed | Three SQLite execution tests, including escaped search patterns                                     |
| PostgreSQL browser tests | Passed | 40 tests across attendance, openings, people and pipeline; `CI=1`                                   |
| Full Turso browser suite | Passed | 126 tests in 7.5 minutes; isolated verification database, two workers, 90-second cloud test timeout |
| Database provisioning    | Passed | 23 tables each; production has zero users, demo has seven; foreign keys enabled                     |
| Secret scan              | Passed | Tokens absent from tracked files and frontend build; local credentials have mode 0600               |

## Decisions and follow-up

- No UI changes; UI reference research does not apply.
- The supplied token manages the account. The Worker will use a database-specific token.
- Turso serialises writes through a write transaction; PostgreSQL retains row locks.
- The hosted Worker needs its database token and the normal deployment workflow. Provisioning
  and local configuration do not publish application changes.
- Initial cloud runs exposed an escaped-LIKE difference, missing boolean conversions and Turso's
  generic uniqueness error code. These were fixed with regression checks. The initial runs were
  interrupted and are not counted as passing suites.

- Vite previously served Worker credentials through its workspace filesystem endpoint. The deny
  list now blocks `.dev.vars` and environment variants, including raw imports. A regression test
  uses dummy files and a readable sibling to verify the rule without handling real credentials.
- The local demo now uses `elc-demo`. Final smoke checks passed for the admin, both faculty
  accounts and a student, with database health connected and credential file requests refused.
- Deleted `elc-verification` after the full run and removed temporary management and database
  token files. Only `elc` and `elc-demo` remain; persistent local credentials are ignored and private.
