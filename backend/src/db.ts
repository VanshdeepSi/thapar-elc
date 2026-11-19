import pg from 'pg'
import { createClient, type Client, type InValue, type Transaction } from '@libsql/client/web'
import { HttpError } from './http.js'
import { tursoRow, tursoSql } from './turso-sql.mjs'

// Return DATE columns as 'YYYY-MM-DD' strings instead of local-time Date objects.
pg.types.setTypeParser(1082, (value: string) => value)

/** One database client for the lifetime of a request. Turso takes precedence when configured. */
export class Database {
  private client: pg.Client | null = null
  private turso: Client | null = null
  private transaction: Transaction | null = null

  constructor(
    private readonly connectionString: string | undefined,
    private readonly tursoUrl?: string,
    private readonly tursoAuthToken?: string,
  ) {}

  private async connect(): Promise<pg.Client> {
    if (this.client) return this.client
    if (!this.connectionString) throw new HttpError(503, 'The portal database is not configured.')
    const client = new pg.Client({ connectionString: this.connectionString })
    try {
      await client.connect()
    } catch (error) {
      console.error('Database connection failed', error instanceof Error ? error.name : 'unknown')
      throw new HttpError(503, 'The portal database is unreachable.')
    }
    this.client = client
    return client
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    if (this.tursoUrl) {
      const args: InValue[] = params.map((value) => {
        if (typeof value === 'boolean') return value ? 1 : 0
        if (Array.isArray(value)) return JSON.stringify(value)
        if (value === null || typeof value === 'string' || typeof value === 'number') return value
        throw new Error('Unsupported database parameter type.')
      })
      const result = await (this.transaction ?? this.tursoClient()).execute({
        sql: tursoSql(sql),
        args,
      })
      return result.rows.map((row) => tursoRow(row)) as T[]
    }
    const client = await this.connect()
    const result = await client.query(sql, params)
    return result.rows as T[]
  }

  private tursoClient(): Client {
    if (!this.tursoUrl || !this.tursoAuthToken)
      throw new HttpError(503, 'The Turso database is not configured.')
    if (!this.turso)
      this.turso = createClient({ url: this.tursoUrl, authToken: this.tursoAuthToken })
    return this.turso
  }

  async one<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
    return (await this.query<T>(sql, params))[0] ?? null
  }

  /** Runs `work` in a transaction, rolling back if it throws. */
  async tx<T>(work: () => Promise<T>): Promise<T> {
    if (this.tursoUrl) {
      if (this.transaction) throw new Error('Nested database transactions are not supported.')
      // A write transaction serialises competing writers before any seat/offer reads.
      const transaction = await this.tursoClient().transaction('write')
      this.transaction = transaction
      try {
        const result = await work()
        await transaction.commit()
        return result
      } catch (error) {
        await transaction.rollback().catch(() => undefined)
        throw error
      } finally {
        this.transaction = null
        transaction.close()
      }
    }
    await this.query('BEGIN')
    try {
      const result = await work()
      await this.query('COMMIT')
      return result
    } catch (error) {
      await this.query('ROLLBACK').catch(() => undefined)
      throw error
    }
  }

  async close(): Promise<void> {
    this.transaction?.close()
    this.transaction = null
    this.turso?.close()
    this.turso = null
    const client = this.client
    this.client = null
    if (client) await client.end().catch(() => undefined)
  }
}
