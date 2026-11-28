export interface Env {
  /** Postgres connection string (Neon pooled URL in production). Set as a Worker secret. */
  DATABASE_URL?: string
  /** Turso libsql:// URL and database-scoped token; token must be a Worker secret. */
  TURSO_DATABASE_URL?: string
  TURSO_AUTH_TOKEN?: string
  ENVIRONMENT?: string
  /** Comma-separated list of browser origins allowed to call the API with credentials. */
  PORTAL_ORIGIN?: string
  /** Google OAuth web client ID used to verify sign-in tokens. */
  GOOGLE_CLIENT_ID?: string
  /** Comma-separated @thapar.edu addresses that are always administrators. */
  ADMIN_EMAILS?: string
  /** Local development sign-in additionally requires loopback and a seeded development database. */
  DEV_LOGIN?: string
  PUBLIC_REQUEST_LIMIT?: {
    limit(input: { key: string }): Promise<{ success: boolean }>
  }
  /** Google sign-in: a higher per-IP budget than public certificate checks. */
  SIGNIN_LIMIT?: {
    limit(input: { key: string }): Promise<{ success: boolean }>
  }
  /** Signed-in writes: a per-account budget. */
  WRITE_LIMIT?: {
    limit(input: { key: string }): Promise<{ success: boolean }>
  }
}

export type UserRole = 'student' | 'faculty' | 'admin'

export interface SessionUser {
  id: string
  email: string
  name: string
  role: UserRole
  department: string | null
  canSwitchRole?: boolean
}

export type ProjectStatus = 'draft' | 'submitted' | 'changes_requested' | 'approved' | 'rejected'

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  timestamp: string
}

export interface HealthStatus {
  status: 'ok' | 'degraded'
  service: string
  version: string
  environment: string
  database: 'connected' | 'unreachable' | 'not_configured'
  docsUrl: string
}
