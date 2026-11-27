import type { Database } from './db.js'
import type { Env, SessionUser, UserRole } from './types.js'

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

export interface Context {
  request: Request
  env: Env
  url: URL
  db: Database
  params: string[]
  /** The signed-in user. Present on every route that declares roles. */
  user: SessionUser
}

export type Body = Record<string, unknown>

export type Handler = (ctx: Context) => Promise<unknown> | unknown

export interface Route {
  method: string
  path: string
  pattern: RegExp
  /** Roles allowed to call the route. `null` means no sign-in is required. */
  roles: readonly UserRole[] | null
  handler: Handler
  /** One line for the generated API docs. */
  summary?: string
  tag?: string
}

export const ANYONE = ['student', 'faculty', 'admin'] as const
export const MENTOR = ['faculty', 'admin'] as const
export const ADMIN = ['admin'] as const
export const STUDENT = ['student'] as const

/**
 * Declares one API route. `:name` segments become `ctx.params` in order.
 * Feature modules export an array of these; `index.ts` mounts them and the docs list them.
 */
export function route(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  roles: readonly UserRole[] | null,
  handler: Handler,
  docs: { summary?: string; tag?: string } = {},
): Route {
  const pattern = new RegExp(`^${path.replace(/:[a-zA-Z]+/g, '([^/]+)')}$`)
  return { method, path, pattern, roles, handler, ...docs }
}

const MAX_BODY_BYTES = 64 * 1024

export async function readBody(request: Request, limit = MAX_BODY_BYTES): Promise<Body> {
  const tooLarge = () => new HttpError(413, 'Request body is too large.')
  if (Number(request.headers.get('Content-Length')) > limit) throw tooLarge()
  if (!request.body) return {}
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let bytes = 0
  let text = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > limit) {
        void reader.cancel().catch(() => undefined)
        throw tooLarge()
      }
      text += decoder.decode(value, { stream: true })
    }
    text += decoder.decode()
  } finally {
    reader.releaseLock()
  }
  if (!text) return {}
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new HttpError(400, 'Request body must be valid JSON.')
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new HttpError(400, 'Request body must be a JSON object.')
  return value as Body
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`
}

/** A trimmed string field. Throws a 400 naming the field when it is invalid. */
export function text(
  body: Body,
  key: string,
  label: string,
  options: { min?: number; max: number },
): string {
  const raw = body[key]
  if (raw !== undefined && raw !== null && typeof raw !== 'string')
    throw new HttpError(400, `${label} must be text.`)
  const value = (raw ?? '').trim()
  const min = options.min ?? 0
  if (value.length < min)
    throw new HttpError(
      400,
      value ? `${label} must be at least ${min} characters.` : `${label} is required.`,
    )
  if (value.length > options.max)
    throw new HttpError(400, `${label} must be at most ${options.max} characters.`)
  return value
}

export function integer(body: Body, key: string, label: string, min: number, max: number): number {
  const value = body[key]
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max)
    throw new HttpError(400, `${label} must be a whole number from ${min} to ${max}.`)
  return value
}

export function oneOf<T extends string>(
  body: Body,
  key: string,
  label: string,
  allowed: readonly T[],
): T {
  const value = body[key]
  if (typeof value !== 'string' || !allowed.includes(value as T))
    throw new HttpError(400, `${label} must be one of: ${allowed.join(', ')}.`)
  return value as T
}

export function stringList(
  body: Body,
  key: string,
  label: string,
  options: { maxItems: number; maxLength: number },
): string[] {
  const raw = body[key] ?? []
  if (!Array.isArray(raw) || raw.some((item) => typeof item !== 'string'))
    throw new HttpError(400, `${label} must be a list of text values.`)
  const values = (raw as string[]).map((item) => item.trim()).filter(Boolean)
  if (values.length > options.maxItems)
    throw new HttpError(400, `${label} can have at most ${options.maxItems} entries.`)
  if (values.some((item) => item.length > options.maxLength))
    throw new HttpError(
      400,
      `Each entry in ${label.toLowerCase()} must be at most ${options.maxLength} characters.`,
    )
  return values
}

/** A calendar date as 'YYYY-MM-DD', or null when `required` is false and it is empty. */
export function date(body: Body, key: string, label: string, required: true): string
export function date(body: Body, key: string, label: string, required: false): string | null
export function date(body: Body, key: string, label: string, required: boolean): string | null {
  const value = body[key]
  if (value === undefined || value === null || value === '') {
    if (required) throw new HttpError(400, `${label} is required.`)
    return null
  }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new HttpError(400, `${label} must be a date in YYYY-MM-DD format.`)
  const parsed = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value)
    throw new HttpError(400, `${label} is not a real calendar date.`)
  return value
}

export function thaparEmail(value: unknown, label = 'Email'): string {
  if (typeof value !== 'string') throw new HttpError(400, `${label} is required.`)
  const email = value.trim().toLowerCase()
  if (!/^[a-z0-9._%+-]+@thapar\.edu$/.test(email) || email.length > 254)
    throw new HttpError(400, `${label} must be a valid @thapar.edu address.`)
  return email
}

export async function audit(
  ctx: Context,
  action: string,
  entityType: string,
  entityId: string,
  details: Record<string, unknown> = {},
): Promise<void> {
  await ctx.db.query(
    `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, details)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [newId('aud'), ctx.user.id, action, entityType, entityId, JSON.stringify(details)],
  )
}
