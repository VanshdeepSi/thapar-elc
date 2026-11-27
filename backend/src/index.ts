import { Database } from './db.js'
import { ADMIN, HttpError, MENTOR, STUDENT, route, type Context, type Route } from './http.js'
import { buildOpenApi } from './openapi.js'
import * as admin from './routes/admin.js'
import * as auth from './routes/auth.js'
import { verifyCertificate } from './routes/certificates.js'
import { handleContact } from './routes/contact.js'
import * as faculty from './routes/faculty.js'
import { health } from './routes/health.js'
import { publicProjects } from './routes/projects.js'
import * as student from './routes/student.js'
import { routes as attendanceRoutes } from './routes/portal/attendance.js'
import { routes as peopleRoutes } from './routes/portal/people.js'
import { routes as pipelineRoutes } from './routes/portal/pipeline.js'
import { routes as programmeRoutes } from './routes/portal/programme.js'
import { routes as supportRoutes } from './routes/portal/support.js'
import { currentUser } from './session.js'
import { renderSwaggerUi } from './swagger-ui.js'
import type { Env, SessionUser } from './types.js'

const routes: Route[] = [
  route('GET', '/api/auth/config', null, auth.authConfig),
  route('POST', '/api/auth/google', null, auth.googleLogin),
  route('POST', '/api/auth/dev-login', null, auth.devLogin),
  route('POST', '/api/auth/logout', null, auth.logout),
  route('GET', '/api/auth/me', null, async (ctx) => ({
    user: await currentUser(ctx.db, ctx.request),
  })),

  route('GET', '/api/projects', null, publicProjects),
  route('GET', '/api/verify/:number', null, verifyCertificate),

  route('GET', '/api/faculty/overview', MENTOR, faculty.overview),
  route('GET', '/api/faculty/mentors', MENTOR, faculty.mentors),
  route('GET', '/api/faculty/applicants', MENTOR, faculty.applicants),
  route('POST', '/api/faculty/projects', MENTOR, faculty.createProject),
  route('GET', '/api/faculty/projects/:id', MENTOR, faculty.projectDetail),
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
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}

const fail = (status: number, error: string) =>
  json({ success: false, error, timestamp: new Date().toISOString() }, status)

async function handle(request: Request, env: Env, db: Database): Promise<Response> {
  const url = new URL(request.url)
  const pathname = url.pathname.replace(/\/+$/, '') || '/'
  const method = request.method

  if (method === 'OPTIONS') return new Response(null, { status: 204 })

  // A browser always sends Origin on state-changing requests. Refusing unknown origins
  // (together with the SameSite=Lax session cookie) blocks cross-site request forgery.
  const origin = request.headers.get('Origin')
  if (method !== 'GET' && method !== 'HEAD' && origin && !allowedOrigins(env).includes(origin))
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
      return new Response(renderSwaggerUi('/openapi.json'), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
  }

  if (pathname === '/api/contact' && method === 'POST') {
    const result = handleContact(await request.json().catch(() => null))
    return json(result.response, result.statusCode)
  }

  const candidates = routes.filter((item) => item.pattern.test(pathname))
  const matched = candidates.find((item) => item.method === method)
  if (!matched)
    return candidates.length
      ? fail(405, `Method ${method} is not allowed for ${pathname}.`)
      : fail(404, `Route not found: ${method} ${pathname}. Visit /docs for available endpoints.`)

  let user: SessionUser | null = null
  if (matched.roles) {
    user = await currentUser(db, request)
    if (!user) return fail(401, 'Sign in with your @thapar.edu account to continue.')
    if (!matched.roles.includes(user.role))
      return fail(403, 'Your account does not have access to this part of the portal.')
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
    for (const [name, value] of Object.entries(corsHeaders(request, env))) headers.set(name, value)
    return new Response(response.body, { status: response.status, headers })
  },
}
