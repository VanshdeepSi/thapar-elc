import pg from 'pg'
import { HttpError } from './http.js'

// Return DATE columns as 'YYYY-MM-DD' strings instead of local-time Date objects.
pg.types.setTypeParser(1082, (value: string) => value)

/** One lazily opened Postgres connection for the lifetime of a request. */
export class Database {
  private client: pg.Client | null = null

  constructor(private readonly connectionString: string | undefined) {}

  private async connect(): Promise<pg.Client> {
    if (this.client) return this.client
    if (!this.connectionString) throw new HttpError(503, 'The portal database is not configured.')
    const client = new pg.Client({ connectionString: this.connectionString })
    try {
      await client.connect()
    } catch (error) {
      console.error('Database connection failed', error)
      throw new HttpError(503, 'The portal database is unreachable.')
    }
    this.client = client
    return client
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const client = await this.connect()
    const result = await client.query(sql, params)
    return result.rows as T[]
  }

  async one<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
    return (await this.query<T>(sql, params))[0] ?? null
  }

  /** Runs `work` in a transaction, rolling back if it throws. */
  async tx<T>(work: () => Promise<T>): Promise<T> {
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
    const client = this.client
    this.client = null
    if (client) await client.end().catch(() => undefined)
  }
}
