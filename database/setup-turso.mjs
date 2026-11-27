// Applies the shared portal schema to Turso. No remote reset operation is provided.
import { readFile, readdir } from 'node:fs/promises'
import { createClient } from '@libsql/client'
import { sqlStatements, tursoSql } from '../backend/src/turso-sql.mjs'

const args = new Set(process.argv.slice(2))
const url = process.env.TURSO_DATABASE_URL
const authToken = process.env.TURSO_AUTH_TOKEN
if (!url || !authToken) {
  console.error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN before running Turso setup.')
  process.exit(1)
}
if (args.has('--seed') && !args.has('--development')) {
  console.error(
    'Fictional demo records require both --seed and --development. Never seed production.',
  )
  process.exit(1)
}
if (args.has('--reset')) {
  console.error('Remote database resets are not supported.')
  process.exit(1)
}

const client = createClient({ url, authToken })
const read = (name) => readFile(new URL(name, import.meta.url), 'utf8')

// SQLite has no ADD COLUMN IF NOT EXISTS. Inspect columns before additive migrations.
async function apply(source) {
  const statements = sqlStatements(source)
  for (const original of statements) {
    const alter = original.match(/^ALTER TABLE (\w+) ADD COLUMN IF NOT EXISTS (\w+) ([\s\S]+)$/i)
    if (alter) {
      const columns = await client.execute(`PRAGMA table_info(${alter[1]})`)
      if (columns.rows.some((column) => column.name === alter[2])) continue
    }
    let sql = original
      .replace(/ADD COLUMN IF NOT EXISTS/gi, 'ADD COLUMN')
      .replace(/\b(?:TIMESTAMPTZ|DATE|TIME|JSONB)\b/gi, 'TEXT')
      .replace(/\bBOOLEAN\b/gi, 'INTEGER')
      .replace(/NUMERIC\(\d+,\s*\d+\)/gi, 'REAL')
      .replace(/DEFAULT now\(\)/gi, "DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))")
    // SQLite cannot add a column with a nonconstant default to an existing table.
    // Fresh installs put updated_at in submissions before executing the additive statement.
    if (/^CREATE TABLE IF NOT EXISTS submissions\b/.test(sql))
      sql = sql.replace(
        /submitted_at TEXT NOT NULL/,
        "updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),\n  submitted_at TEXT NOT NULL",
      )
    sql = tursoSql(sql)
    await client.execute(sql)
  }
}

try {
  await client.execute('PRAGMA foreign_keys = ON')
  await apply(await read('./schema.sql'))
  for (const name of (await readdir(new URL('./schema.d/', import.meta.url))).sort())
    if (name.endsWith('.sql')) await apply(await read(`./schema.d/${name}`))
  console.log('Applied the portal schema to Turso.')
  if (args.has('--seed')) {
    await apply(await read('./seed.sql'))
    for (const name of (await readdir(new URL('./seeds/', import.meta.url))).sort())
      if (name.endsWith('.sql')) await apply(await read(`./seeds/${name}`))
    console.log('Applied fictional development records.')
  }
  const result = await client.execute(
    "SELECT count(*) AS tables FROM sqlite_schema WHERE type = 'table'",
  )
  console.log(`Turso has ${result.rows[0].tables} portal tables.`)
} catch (error) {
  console.error(
    'Turso setup failed:',
    error instanceof Error ? error.message.replaceAll(authToken, '[redacted]') : 'unknown error',
  )
  process.exitCode = 1
} finally {
  client.close()
}
