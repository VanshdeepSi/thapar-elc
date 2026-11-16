# ELC portal database

PostgreSQL schema, development seed and setup scripts. See [docs/database.md](../docs/database.md)
for the table reference.

## Local

```sh
npm run db:start         # start Postgres 17 in docker or podman on 127.0.0.1:54329
npm run db:setup:local   # apply schema.sql and seed.sql (keeps existing rows)
npm run db:reset:local   # drop everything, then schema.sql and seed.sql
```

The seed creates fictional accounts for the development sign-in: `admin.elc@thapar.edu`,
`faculty.one@thapar.edu`, `faculty.two@thapar.edu` and `student.one` to `student.four`.

To inspect the local database:

```sh
podman exec -it elc-postgres psql -U elc -d elc   # or docker exec
```

Set `DATABASE_URL` to use a different Postgres server with the same scripts.

## Production (Neon)

1. Create a Neon project and copy its **pooled** connection string.
2. Apply the schema: `DATABASE_URL='postgres://...' npm run db:setup:remote`. It is idempotent
   and never applies the seed.
3. Give the Worker the same string: `cd backend && npx wrangler secret put DATABASE_URL`.
4. Query it with `psql "$DATABASE_URL"`.

Schema changes: edit `schema.sql` so a fresh database is correct, and for a database that already
holds data add an explicit `ALTER TABLE` and run it with `psql`; `CREATE TABLE IF NOT EXISTS`
does not alter existing tables.
