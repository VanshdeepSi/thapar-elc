import type { Database } from './db.js'
import { HttpError, newId } from './http.js'
import type { Env, SessionUser } from './types.js'

const MAX_SESSION_HOURS = 8
const IDLE_TIMEOUT_MINUTES = 10
/** Extend an active session only once half its idle window is used: one write per 5 minutes. */
const REFRESH_WITHIN_MINUTES = IDLE_TIMEOUT_MINUTES / 2

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function readToken(request: Request): string | null {
  const header = request.headers.get('Cookie') ?? ''
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=')
    if (name === cookieName(request)) {
      const token = rest.join('=')
      return /^[0-9a-f]{64}$/.test(token) ? token : null
    }
  }
  return null
}

function cookieName(request: Request): string {
  return new URL(request.url).protocol === 'https:' ? '__Host-elc_session' : 'elc_session'
}

function cookie(request: Request, value: string, maxAge: number): string {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  return `${cookieName(request)}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`
}

export async function currentUser(db: Database, request: Request): Promise<SessionUser | null> {
  const token = readToken(request)
  if (!token) return null
  const tokenHash = await sha256Hex(token)

  const row = await db.one<SessionUser & { refresh: boolean | number }>(
    `SELECT u.id, u.email, u.name, u.role, u.department,
            s.expires_at < now() + interval '${REFRESH_WITHIN_MINUTES} minutes' AS refresh
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()
        AND s.created_at > now() - interval '${MAX_SESSION_HOURS} hours'`,
    [tokenHash],
  )
  if (!row) return null
  const { refresh, ...user } = row

  // Activity keeps the session alive: an idle session ends 5 to 10 minutes after the last
  // request. Turso reports the comparison as 1 or 0, PostgreSQL as a boolean.
  if (refresh)
    await db.query(
      `UPDATE sessions
          SET expires_at = now() + interval '${IDLE_TIMEOUT_MINUTES} minutes'
        WHERE token_hash = $1 AND expires_at > now()`,
      [tokenHash],
    )

  return user
}

/** Creates a session row and returns the Set-Cookie header value. */
export async function startSession(
  db: Database,
  request: Request,
  userId: string,
): Promise<string> {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  const token = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  await db.query(`DELETE FROM sessions WHERE expires_at <= now()
                     OR created_at <= now() - interval '${MAX_SESSION_HOURS} hours'`)
  await db.query(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, now() + interval '${IDLE_TIMEOUT_MINUTES} minutes')`,
    [await sha256Hex(token), userId],
  )
  return cookie(request, token, MAX_SESSION_HOURS * 3600)
}

/** Deletes the current session and returns a Set-Cookie header that clears the cookie. */
export async function endSession(db: Database, request: Request): Promise<string> {
  const token = readToken(request)
  if (token) await db.query('DELETE FROM sessions WHERE token_hash = $1', [await sha256Hex(token)])
  return cookie(request, '', 0)
}

export function adminEmails(env: Env): string[] {
  return (env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
}

/**
 * Finds or creates the account for a verified @thapar.edu identity.
 * Roles are never inferred from the address: configured admins are admins, accounts an admin
 * has already created keep their role, and everyone else starts as a student.
 */
export async function signInUser(
  db: Database,
  env: Env,
  identity: { email: string; name: string; sub?: string },
): Promise<SessionUser> {
  const email = identity.email.toLowerCase()
  if (!email.endsWith('@thapar.edu'))
    throw new HttpError(403, 'Only @thapar.edu accounts can sign in to the ELC portal.')
  const name = identity.name.trim().slice(0, 120) || email.split('@')[0]
  const isAdmin = adminEmails(env).includes(email)
  const user = await db.one<SessionUser>(
    `INSERT INTO users (id, email, name, role, google_sub, last_login_at)
     VALUES ($1, $2, $3, $4, $5, now())
     ON CONFLICT (email) DO UPDATE SET
       name = CASE WHEN users.google_sub IS NULL AND $5::text IS NOT NULL
                   THEN EXCLUDED.name ELSE users.name END,
       google_sub = COALESCE(users.google_sub, EXCLUDED.google_sub),
       last_login_at = now(),
       updated_at = now()
     WHERE users.google_sub IS NULL OR users.google_sub = EXCLUDED.google_sub
     RETURNING id, email, name, role, department`,
    [newId('usr'), email, name, isAdmin ? 'admin' : 'student', identity.sub ?? null],
  )
  if (!user) throw new HttpError(403, 'This identity cannot sign in to this account.')
  if (isAdmin && user.role !== 'admin') {
    await db.query("UPDATE users SET role = 'admin' WHERE id = $1", [user.id])
    await db.query('DELETE FROM sessions WHERE user_id = $1', [user.id])
    user.role = 'admin'
  }
  return user
}

// ---------------------------------------------------------------------------
// Google ID token verification (RS256 against Google's published keys)
// ---------------------------------------------------------------------------

type GoogleJwk = JsonWebKey & { kid?: string }
let keyCache: { keys: GoogleJwk[]; expires: number } | null = null

async function googleKeys(): Promise<GoogleJwk[]> {
  if (keyCache && keyCache.expires > Date.now()) return keyCache.keys
  const response = await fetch('https://www.googleapis.com/oauth2/v3/certs')
  if (!response.ok) throw new HttpError(503, 'Google sign-in keys are unavailable. Try again.')
  const body = (await response.json()) as { keys: GoogleJwk[] }
  keyCache = { keys: body.keys, expires: Date.now() + 60 * 60 * 1000 }
  return body.keys
}

function decodeBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

function decodeJson(value: string): Record<string, unknown> {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value))) as Record<string, unknown>
}

export async function verifyGoogleIdToken(
  token: string,
  clientId: string,
): Promise<{ email: string; name: string; sub: string }> {
  const invalid = new HttpError(401, 'Google sign-in could not be verified. Please try again.')
  const parts = token.split('.')
  if (parts.length !== 3) throw invalid
  let header: Record<string, unknown>
  let payload: Record<string, unknown>
  let signature: Uint8Array<ArrayBuffer>
  try {
    header = decodeJson(parts[0])
    payload = decodeJson(parts[1])
    signature = decodeBase64Url(parts[2])
  } catch {
    throw invalid
  }
  if (!header || !payload || header.alg !== 'RS256' || typeof header.kid !== 'string') throw invalid
  const jwk = (await googleKeys()).find((key) => key.kid === header.kid)
  if (!jwk) throw invalid
  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, signed))) throw invalid

  const now = Math.floor(Date.now() / 1000)
  const issuerOk =
    payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com'
  if (!issuerOk || payload.aud !== clientId) throw invalid
  if (typeof payload.exp !== 'number' || payload.exp <= now) throw invalid
  if (typeof payload.iat !== 'number' || payload.iat > now + 60 || payload.iat >= payload.exp)
    throw invalid
  if (typeof payload.email !== 'string' || typeof payload.sub !== 'string' || !payload.sub.trim())
    throw invalid
  // `hd` is the Google Workspace domain; checking it as well as the address rejects
  // consumer accounts that merely carry a thapar.edu alias.
  if (
    payload.email_verified !== true ||
    payload.hd !== 'thapar.edu' ||
    !payload.email.toLowerCase().endsWith('@thapar.edu')
  )
    throw new HttpError(403, 'Only @thapar.edu Google accounts can sign in to the ELC portal.')
  return {
    email: payload.email,
    name: typeof payload.name === 'string' ? payload.name : '',
    sub: payload.sub,
  }
}
