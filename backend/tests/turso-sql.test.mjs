import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createClient } from '@libsql/client'
import { sqlStatements, tursoRow, tursoSql } from '../src/turso-sql.mjs'

test('DDL splitting preserves quoted semicolons, escaped quotes and comment markers', () => {
  assert.deepEqual(
    sqlStatements("-- header\nSELECT 'briefly; then -- continue'; SELECT 'it''s fine';"),
    ["SELECT 'briefly; then -- continue'", "SELECT 'it''s fine'"],
  )
})

test('Turso queries preserve bound parameter order and JSON search semantics', async () => {
  const client = createClient({ url: 'file::memory:' })
  try {
    await client.execute('CREATE TABLE users (id TEXT, email TEXT, name TEXT, department TEXT)')
    await client.execute("INSERT INTO users VALUES ('u1', 'one@thapar.edu', 'Asha Builder', NULL)")
    const query = (sql, args) => client.execute({ sql: tursoSql(sql), args })
    assert.equal(
      (await query('SELECT $2 AS second, $1 AS first, $2 AS repeated', ['a', 'b'])).rows[0].first,
      'a',
    )
    assert.equal(
      (await query('SELECT id FROM users WHERE email = ANY($1)', ['["one@thapar.edu"]'])).rows
        .length,
      1,
    )
    const search = `SELECT id FROM users WHERE ($1::text[] IS NULL OR
      concat_ws(' ', name, department) ILIKE ALL ($1))`
    assert.equal((await query(search, ['["%asha%","%builder%"]'])).rows.length, 1)
    assert.equal((await query(search, ['["%asha%","%missing%"]'])).rows.length, 0)
    assert.equal((await query(search, [null])).rows.length, 1)
    await client.execute("INSERT INTO users VALUES ('u2', 'two@thapar.edu', 'Rate_100%', NULL)")
    assert.equal((await query(search, [JSON.stringify(['%Rate\\_100\\%%'])])).rows.length, 1)
    const json = await query(
      "SELECT json_build_object('id', id, 'name', name) AS student FROM users",
      [],
    )
    assert.deepEqual(tursoRow(json.rows[0]).student, { id: 'u1', name: 'Asha Builder' })
  } finally {
    client.close()
  }
})

test('Turso dates, session expiry, numbering and API value types retain their meaning', async () => {
  const client = createClient({ url: 'file::memory:' })
  try {
    const result = await client.execute({
      sql: tursoSql(`SELECT now() + make_interval(days => $1) > now() AS live,
        now() - interval '1 minute' < now() AS past,
        now() + interval '10 minutes' > now() AS idle,
        (now() AT TIME ZONE 'Asia/Kolkata')::date AS today,
        to_char($2, 'HH24:MI') AS clock,
        extract(year FROM $3)::int AS year`),
      args: [7, '09:30:00', '2026-05-01'],
    })
    const row = tursoRow(result.rows[0])
    assert.equal(row.live, true)
    assert.equal(row.past, true)
    assert.ok(result.rows[0].idle)
    assert.equal(row.clock, '09:30')
    assert.equal(row.year, 2026)
    assert.match(row.today, /^\d{4}-\d{2}-\d{2}$/)
    await client.execute('CREATE TABLE projects (project_number TEXT)')
    await client.execute("INSERT INTO projects VALUES ('ELC-2026-09'), ('ELC-2026-10')")
    const numbered = await client.execute(
      tursoSql("SELECT max(substring(project_number FROM '[0-9]+$')::int) AS max FROM projects"),
    )
    assert.equal(numbered.rows[0].max, 10)
    assert.deepEqual(tursoRow({ lead: 1, registered: 0, mine: 1, allowed: 0, canRelease: 1 }), {
      lead: true,
      registered: false,
      mine: true,
      allowed: false,
      canRelease: true,
    })
    assert.deepEqual(tursoRow({ isActive: 0, stipendFunded: 1, skills: '["CAD"]', openings: 2 }), {
      isActive: false,
      stipendFunded: true,
      skills: ['CAD'],
      openings: 2,
    })
  } finally {
    client.close()
  }
})
