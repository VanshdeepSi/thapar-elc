// Applies the schema (and optionally the development seed) to a Postgres database.
// Usage: node database/setup.mjs [--reset] [--seed]
// Reads DATABASE_URL, falling back to the local development container.
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

export const LOCAL_DATABASE_URL = 'postgres://elc:elc@127.0.0.1:54329/elc'

const args = new Set(process.argv.slice(2))
const connectionString = process.env.DATABASE_URL || LOCAL_DATABASE_URL
const host = new URL(connectionString).hostname
const isLocal = ['127.0.0.1', 'localhost', '::1'].includes(host)

if ((args.has('--reset') || args.has('--seed')) && !isLocal) {
  console.error(`Refusing --reset/--seed against non-local database host "${host}".`)
  process.exit(1)
}

const read = (name) => readFile(fileURLToPath(new URL(name, import.meta.url)), 'utf8')
const client = new pg.Client({ connectionString })

try {
  await client.connect()
} catch (error) {
  console.error(`Could not connect to Postgres at ${host}: ${error.message}`)
  if (isLocal) console.error('Start the local database first: npm run db:start')
  process.exit(1)
}

try {
  if (args.has('--reset')) {
    await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;')
    console.log('Reset schema "public".')
  }
  await client.query(await read('./schema.sql'))
  console.log('Applied database/schema.sql.')
  // Additive, idempotent changes owned by one portal module each.
  const extras = (await readdir(new URL('./schema.d/', import.meta.url)).catch(() => []))
    .filter((name) => name.endsWith('.sql'))
    .sort()
  for (const name of extras) {
    await client.query(await read(`./schema.d/${name}`))
    console.log(`Applied database/schema.d/${name}.`)
  }
  if (args.has('--seed')) {
    await client.query(await read('./seed.sql'))
    console.log('Applied database/seed.sql (development records).')
    // Each portal feature keeps its own development records in database/seeds/.
    const seeds = (await readdir(new URL('./seeds/', import.meta.url)).catch(() => []))
      .filter((name) => name.endsWith('.sql'))
      .sort()
    for (const name of seeds) {
      await client.query(await read(`./seeds/${name}`))
      console.log(`Applied database/seeds/${name}.`)
    }
  }
  const { rows } = await client.query(
    "SELECT count(*)::int AS tables FROM information_schema.tables WHERE table_schema = 'public'",
  )
  console.log(`Database at ${host} has ${rows[0].tables} tables.`)
} finally {
  await client.end()
}
