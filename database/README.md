# ELC portal database

Shared portal schema, development seed and setup scripts for Turso and PostgreSQL.
See [docs/database.md](../docs/database.md) for the table reference.

## Turso

`elc` is the production database in the Mumbai region. `elc-demo` holds fictional development
records for the local demo. Production has the schema only; no demo accounts are seeded there.

The Worker selects Turso when `TURSO_DATABASE_URL` is present. Use a database-specific token in
`TURSO_AUTH_TOKEN`; the account management API key is only for provisioning. Local Worker
credentials belong in ignored `backend/.dev.vars`, with permissions limited to the owner:

```dotenv
TURSO_DATABASE_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your-database-token
```

Vite blocks these credential files through its filesystem deny list, including `/@fs` requests.
Keep this rule when updating the workspace or development server configuration.

The provisioned production credentials are stored locally in ignored `backend/.env.turso`.
To apply the production schema again from the repository root:

```sh
set -a
. backend/.env.turso
set +a
npm run db:setup:turso
```

Schema setup is idempotent and uses the existing `schema.sql` and `schema.d/` files. It maps
PostgreSQL column types to SQLite and checks columns before additive migrations. No remote reset
is provided. Seed records require the explicit `--seed --development` flags and a separate demo
or test database; never use those flags against production.

For the deployed Worker, set its database token with
`npx wrangler secret put TURSO_AUTH_TOKEN --config backend/wrangler.json`, then deploy through
the normal hosting workflow. Local credentials do not configure or deploy the hosted Worker.

Turso write transactions serialise writers before seat, offer and booking checks. The SQL
adapter preserves API boolean and JSON types and implements the portal's PostgreSQL-specific
expressions. Run its compatibility checks after SQL changes:

```sh
node --test backend/tests/turso-sql.test.mjs
```

Browser tests can reuse a Worker connected to an isolated Turso test database. Export the same
`TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for Playwright so direct fixtures use that database.
For cloud latency, run `npm run test:e2e -- --timeout 90000`. Keep normal assertion timeouts;
do not reuse production for tests. Default `CI=1` tests continue to start and seed PostgreSQL.

## Local

```sh
npm run db:start         # start Postgres 17 in docker or podman on 127.0.0.1:54329
npm run db:setup:local   # apply schema.sql and seed.sql (keeps existing rows)
npm run db:reset:local   # drop everything, then schema.sql and seed.sql
```

The schema creates an empty `development_login` table. Only the development seed inserts its opt-in row. Refresh the schema and seed on existing demo or test databases to enable local sign-in. Production uses schema setup alone.

The seed creates fictional accounts for the development sign-in: `admin.elc@thapar.edu`,
`faculty.one@thapar.edu`, `faculty.two@thapar.edu` and `student.one` to `student.four`.

To inspect the local database:

```sh
podman exec -it elc-postgres psql -U elc -d elc   # or docker exec
```

Set `DATABASE_URL` to use a different Postgres server with the same scripts.

## Alternative: PostgreSQL (Neon)

1. Create a Neon project and copy its **pooled** connection string.
2. Apply the schema: `DATABASE_URL='postgres://...' npm run db:setup:remote`. It is idempotent
   and never applies the seed.
3. Give the Worker the same string: `cd backend && npx wrangler secret put DATABASE_URL`.
4. Query it with `psql "$DATABASE_URL"`.

Schema changes: edit `schema.sql` so a fresh database is correct, and for a database that already
holds data add an explicit `ALTER TABLE` and run it with `psql`; `CREATE TABLE IF NOT EXISTS`
does not alter existing tables.
