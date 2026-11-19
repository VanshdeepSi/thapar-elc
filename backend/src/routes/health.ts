import type { Database } from '../db.js'
import type { Env, HealthStatus } from '../types.js'

export async function health(env: Env, db: Database): Promise<HealthStatus> {
  let database: HealthStatus['database'] = 'not_configured'
  if (env.TURSO_DATABASE_URL || env.DATABASE_URL) {
    try {
      await db.query('SELECT 1')
      database = 'connected'
    } catch {
      database = 'unreachable'
    }
  }
  return {
    status: database === 'connected' ? 'ok' : 'degraded',
    service: 'elc-backend-worker',
    version: '1.0.0',
    environment: env.ENVIRONMENT || 'development',
    database,
    docsUrl: '/docs',
  }
}
