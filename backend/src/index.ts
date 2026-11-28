import { Database } from './db.js'
import { ADMIN, HttpError, MENTOR, STUDENT, route, type Context, type Route } from './http.js'
import { buildOpenApi } from './openapi.js'
import * as admin from './routes/admin.js'
import * as auth from './routes/auth.js'
import { verifyCertificate } from './routes/certificates.js'
import * as faculty from './routes/faculty.js'
import { health } from './routes/health.js'
import { publicProjects } from './routes/projects.js'
import * as student from './routes/student.js'
import { routes as attendanceRoutes } from './routes/portal/attendance.js'
import { routes as peopleRoutes } from './routes/portal/people.js'
import { routes as pipelineRoutes } from './routes/portal/pipeline.js'
import { routes as programmeRoutes } from './routes/portal/programme.js'
import { routes as supportRoutes } from './routes/portal/support.js'
import { adminEmails, currentUser } from './session.js'
import { renderSwaggerUi } from './swagger-ui.js'
import type { Env, SessionUser } from './types.js'

const routes: Route[] = [
  route('GET', '/api/auth/config', null, auth.authConfig),
  route('POST', '/api/auth/google', null, auth.googleLogin),
  route('POST', '/api/auth/dev-login', null, auth.devLogin),
  route('POST', '/api/auth/logout', null, auth.logout),
  route('GET', '/api/auth/me', null, async (ctx) => {
    const user = await currentUser(ctx.db, ctx.request)
    return {
      user: user
        ? {
            ...user,
            canSwitchRole: adminEmails(ctx.env).includes(user.email.toLowerCase()),
          }
        : null,
    }
  }),
  route('POST', '/api/auth/switch-role', null, auth.switchRole),

  route('GET', '/api/projects', null, publicProjects),
  route('GET', '/api/verify/:number', null, verifyCertificate),

  route('GET', '/api/faculty/overview', MENTOR, faculty.overview),
  route('GET', '/api/faculty/mentors', MENTOR, faculty.mentors),
  route('GET', '/api/faculty/applicants', MENTOR, faculty.applicants),
  route('POST', '/api/faculty/projects', MENTOR, faculty.createProject),
  route('GET', '/api/faculty/projects/:id', MENTOR, faculty.projectDetail),
  route(
    'GET',
    '/api/faculty/projects/:id/applicants/:enquiryId',
    MENTOR,
    faculty.applicantProfile,
    { tag: 'Faculty', summary: 'Private details for one applicant on a reviewable opening' },
  ),
  route(
    'GET',
    '/api/faculty/projects/:id/applicants/:enquiryId/resume',
    MENTOR,
    faculty.downloadResume,
    {
      tag: 'Faculty',
      summary: 'Download one applicant’s PDF for an opening the caller can review',
    },
  ),
  route('PUT', '/api/faculty/projects/:id', MENTOR, faculty.updateProject),
  route('DELETE', '/api/faculty/projects/:id', MENTOR, faculty.deleteProject),
  route('POST', '/api/faculty/projects/:id/submit', MENTOR, faculty.submitProject),
  route('POST', '/api/faculty/projects/:id/withdraw', MENTOR, faculty.withdrawProject),
  route('POST', '/api/faculty/projects/:id/slots', MENTOR, faculty.createSlot),
  route('DELETE', '/api/faculty/projects/:id/slots/:slotId', MENTOR, faculty.deleteSlot),
  route(
    'POST',
    '/api/faculty/projects/:id/applicants/:enquiryId/status',
    MENTOR,
    faculty.setApplicantStatus,
  ),
  route('POST', '/api/faculty/projects/:id/applicants/:enquiryId/offer', MENTOR, faculty.sendOffer),
  route(
    'POST',
    '/api/faculty/projects/:id/offers/:offerId/withdraw',
    MENTOR,
    faculty.withdrawOffer,
  ),

  route('GET', '/api/admin/dashboard', ADMIN, admin.dashboard),
  route('GET', '/api/admin/cycles', ADMIN, admin.listCycles),
  route('POST', '/api/admin/cycles', ADMIN, admin.createCycle),
  route('PUT', '/api/admin/cycles/:id', ADMIN, admin.updateCycle),
  route('POST', '/api/admin/cycles/:id/activate', ADMIN, admin.setCycleActive(true)),
  route('POST', '/api/admin/cycles/:id/deactivate', ADMIN, admin.setCycleActive(false)),
  route('GET', '/api/admin/projects', ADMIN, admin.listProjects),
  route('GET', '/api/admin/projects/:id', ADMIN, admin.projectDetail),
  route('POST', '/api/admin/projects/:id/review', ADMIN, admin.reviewProject),
  route('GET', '/api/admin/students', ADMIN, admin.listStudents),
  route('GET', '/api/admin/users', ADMIN, admin.listUsers),
  route('POST', '/api/admin/users', ADMIN, admin.createUser),
  route('PUT', '/api/admin/users/:id', ADMIN, admin.updateUser),
  route('GET', '/api/admin/audit', ADMIN, admin.auditLog),
  route('GET', '/api/admin/exports/projects.csv', ADMIN, admin.exportProjects),

  route('GET', '/api/student/applications', STUDENT, student.applications),
  route('POST', '/api/student/projects/:id/apply', STUDENT, student.apply),
  route('POST', '/api/student/offers/:id/respond', STUDENT, student.respondToOffer),

  // Portal feature modules. Each owns its routes, handlers and docs.
  ...pipelineRoutes,
  ...attendanceRoutes,
  ...programmeRoutes,
  ...supportRoutes,
  ...peopleRoutes,
]

const openApiSpec = buildOpenApi(routes)

function allowedOrigins(env: Env): string[] {
  return (env.PORTAL_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
}

/** Credentialed CORS for the configured portal origins only; no wildcard. */
function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin')
  if (!origin || !allowedOrigins(env).includes(origin)) return { Vary: 'Origin' }
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const fail = (status: number, error: string) =>
  json({ success: false, error, timestamp: new Date().toISOString() }, status)

async function handle(request: Request, env: Env, db: Database): Promise<Response> {
  const url = new URL(request.url)
  const pathname = url.pathname.replace(/\/+$/, '') || '/'
  const method = request.method

  if (env.ENVIRONMENT === 'production' && url.protocol !== 'https:')
    return fail(403, 'HTTPS is required.')
  if (method === 'OPTIONS') return new Response(null, { status: 204 })

  // Require a trusted Origin for sign-in and cookie-authenticated mutations, including logout.
  const origin = request.headers.get('Origin')
  if (
    method !== 'GET' &&
    method !== 'HEAD' &&
    (origin !== null || request.headers.has('Cookie') || pathname.startsWith('/api/auth/')) &&
    (!origin || !allowedOrigins(env).includes(origin))
  )
    return fail(403, 'This origin is not allowed to call the ELC portal API.')

  if (method === 'GET') {
    if (pathname === '/health' || pathname === '/api/health')
      return json(
        { success: true, data: await health(env, db), timestamp: new Date().toISOString() },
        200,
      )
    if (pathname === '/openapi.json' || pathname === '/api/openapi.json')
      return json(openApiSpec, 200)
    if (pathname === '/' || pathname === '/docs' || pathname === '/api/docs')
      return renderSwaggerUi()
  }

  const candidates = routes.filter((item) => item.pattern.test(pathname))
  const matched = candidates.find((item) => item.method === method)
  if (!matched)
    return candidates.length
      ? fail(405, `Method ${method} is not allowed for ${pathname}.`)
      : fail(404, `Route not found: ${method} ${pathname}. Visit /docs for available endpoints.`)

  if (
    env.ENVIRONMENT === 'production' &&
    (matched.handler === auth.googleLogin || matched.handler === verifyCertificate)
  ) {
    // Sign-in gets a higher budget: campus networks share a few public addresses and the
    // 10-minute idle timeout makes people sign in often. Certificate checks stay at 60.
    const limiter =
      matched.handler === auth.googleLogin ? env.SIGNIN_LIMIT : env.PUBLIC_REQUEST_LIMIT
    if (!limiter) return fail(503, 'This service is temporarily unavailable.')
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const { success } = await limiter.limit({ key: `${matched.path}:${ip}` })
    if (!success) return fail(429, 'Too many requests. Try again in a minute.')
  }

  let user: SessionUser | null = null
  if (matched.roles) {
    user = await currentUser(db, request)
    if (!user) return fail(401, 'Sign in with your @thapar.edu account to continue.')
    if (!matched.roles.includes(user.role))
      return fail(403, 'Your account does not have access to this part of the portal.')
    // Every signed-in write is budgeted per account, so one account cannot flood messages,
    // doubts, applications or bookings. Reads are not limited.
    if (env.ENVIRONMENT === 'production' && method !== 'GET' && method !== 'HEAD') {
      if (!env.WRITE_LIMIT) return fail(503, 'This service is temporarily unavailable.')
      const { success } = await env.WRITE_LIMIT.limit({ key: `write:${user.id}` })
      if (!success) return fail(429, 'Too many requests. Try again in a minute.')
    }
  }

  const params = (matched.pattern.exec(pathname) ?? []).slice(1)
  // Routes without roles never read ctx.user.
  const ctx: Context = { request, env, url, db, params, user: user as SessionUser }
  const result = await matched.handler(ctx)
  if (result instanceof Response) return result
  return json({ success: true, data: result, timestamp: new Date().toISOString() }, 200)
}

export default {
  async fetch(request: Request, env: Env = {}): Promise<Response> {
    const db = new Database(env.DATABASE_URL, env.TURSO_DATABASE_URL, env.TURSO_AUTH_TOKEN)
    let response: Response
    try {
      response = await handle(request, env, db)
    } catch (error) {
      if (error instanceof HttpError) response = fail(error.status, error.message)
      else if (
        ['23505', 'SQLITE_CONSTRAINT_UNIQUE', 'SQLITE_CONSTRAINT_PRIMARYKEY'].includes(
          (error as { code?: string }).code ?? '',
        ) ||
        ((error as { code?: string }).code === 'SQLITE_CONSTRAINT' &&
          error instanceof Error &&
          error.message.includes('UNIQUE constraint failed'))
      )
        response = fail(409, 'That record already exists.')
      else {
        // Never return database or runtime error text to the client.
        // Error objects from database transports can include URLs or credentials.
        console.error(
          'Unhandled error',
          error instanceof Error ? error.name : 'unknown',
          (error as { code?: string }).code ?? '',
        )
        response = fail(500, 'Something went wrong. Please try again.')
      }
    } finally {
      await db.close()
    }
    const headers = new Headers(response.headers)
    headers.set('Cache-Control', 'private, no-store')
    headers.set('X-Content-Type-Options', 'nosniff')
    headers.set('Referrer-Policy', 'no-referrer')
    headers.set('X-Robots-Tag', 'noindex, nofollow')
    headers.set('X-Frame-Options', 'DENY')
    if (response.status === 429) headers.set('Retry-After', '60')
    if (!headers.has('Content-Security-Policy'))
      headers.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; sandbox")
    if (new URL(request.url).protocol === 'https:')
      headers.set('Strict-Transport-Security', 'max-age=31536000')
    for (const [name, value] of Object.entries(corsHeaders(request, env))) headers.set(name, value)
    return new Response(response.body, { status: response.status, headers })
  },
}
