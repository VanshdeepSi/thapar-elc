import { createHash, generateKeyPairSync, sign } from 'node:crypto'
import { test, expect } from '@playwright/test'
import worker from '../../../backend/src/index'
import {
  ADMIN,
  API,
  CO_MENTOR,
  DATABASE_URL,
  FACULTY,
  PORTAL_ORIGIN,
  apiAs,
  applicationProfile,
  approvedOpening,
  data,
  newStudent,
  signIn,
  sql,
  unique,
} from './portal-helpers'

test('verified Google accounts stay bound to their subject and HTTPS host cookie', async () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'portal-test-key' }
  const realFetch = globalThis.fetch
  const email = `e2e.google.${unique()}@thapar.edu`
  const sub = unique()
  const host = 'https://api.example.test'
  const origin = 'https://portal.example.test'
  const env = {
    DATABASE_URL,
    TURSO_DATABASE_URL: process.env.TURSO_DATABASE_URL,
    TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN,
    ENVIRONMENT: 'production',
    DEV_LOGIN: 'true',
    PORTAL_ORIGIN: origin,
    GOOGLE_CLIENT_ID: 'portal-test',
    PUBLIC_REQUEST_LIMIT: { limit: async () => ({ success: true }) },
    SIGNIN_LIMIT: { limit: async () => ({ success: true }) },
    WRITE_LIMIT: { limit: async () => ({ success: true }) },
  }
  const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString('base64url')
  const login = (subject: string) => {
    const now = Math.floor(Date.now() / 1000)
    const claims = {
      sub: subject,
      email,
      aud: env.GOOGLE_CLIENT_ID,
      iss: 'accounts.google.com',
      hd: 'thapar.edu',
      email_verified: true,
      iat: now,
      exp: now + 600,
    }
    const payload = encode({ kid: jwk.kid, alg: 'RS256' }) + '.' + encode(claims)
    const credential =
      payload + '.' + sign('RSA-SHA256', Buffer.from(payload), privateKey).toString('base64url')
    return worker.fetch(
      new Request(host + '/api/auth/google', {
        method: 'POST',
        headers: { Origin: origin },
        body: JSON.stringify({ credential }),
      }),
      env,
    )
  }
  try {
    globalThis.fetch = (input, init) =>
      String(input) === 'https://www.googleapis.com/oauth2/v3/certs'
        ? Promise.resolve(Response.json({ keys: [jwk] }))
        : realFetch(input, init)
    const first = await login(sub)
    expect(first.status).toBe(200)
    const cookie = first.headers.get('Set-Cookie')!
    expect(cookie).toMatch(/^__Host-elc_session=[a-f0-9]{64};/)
    for (const flag of ['Secure', 'HttpOnly', 'Path=/', 'SameSite=Strict'])
      expect(cookie).toContain(flag)
    expect(cookie).not.toContain('Domain=')
    const me = await worker.fetch(
      new Request(host + '/api/auth/me', {
        headers: { Cookie: cookie.split(';')[0] },
      }),
      env,
    )
    const signedInUser = (await me.json()).data.user
    expect(signedInUser.email).toBe(email)
    // The sign-in is on the audit trail.
    const trail = await sql(
      `SELECT details FROM audit_logs WHERE action = 'auth.sign_in' AND entity_id = $1`,
      [signedInUser.id],
    )
    expect(trail.length).toBeGreaterThan(0)
    const mismatch = await login(unique())
    expect(mismatch.status).toBe(403)
    expect(mismatch.headers.has('Set-Cookie')).toBe(false)
    expect((await login(sub)).status).toBe(200)
    for (const path of ['/api/verify/example', '/api/auth/google']) {
      const limited = await worker.fetch(
        new Request(host + path, {
          method: path.endsWith('google') ? 'POST' : 'GET',
          headers: { Origin: origin },
        }),
        // Sign-in has its own, higher budget; certificate checks use the public one.
        {
          ...env,
          [path.endsWith('google') ? 'SIGNIN_LIMIT' : 'PUBLIC_REQUEST_LIMIT']: {
            limit: async () => ({ success: false }),
          },
        },
      )
      expect(limited.status).toBe(429)
      expect(limited.headers.get('Retry-After')).toBe('60')
    }
    // Signed-in writes have a per-account budget; reads stay unlimited.
    const session = (await login(sub)).headers.get('Set-Cookie')!.split(';')[0]
    const exhausted = { ...env, WRITE_LIMIT: { limit: async () => ({ success: false }) } }
    const write = await worker.fetch(
      new Request(host + '/api/doubts', {
        method: 'POST',
        headers: { Origin: origin, Cookie: session, 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }),
      exhausted,
    )
    expect(write.status).toBe(429)
    const read = await worker.fetch(
      new Request(host + '/api/doubts', { headers: { Cookie: session } }),
      exhausted,
    )
    expect(read.status).toBe(200)
    for (const environment of ['production', 'development', '']) {
      const config = await worker.fetch(new Request(host + '/api/auth/config'), {
        ...env,
        ENVIRONMENT: environment,
      })
      expect((await config.json()).data.devLogin).toBe(false)
      const refused = await worker.fetch(
        new Request(host + '/api/auth/dev-login', {
          method: 'POST',
          headers: { Origin: origin },
          body: JSON.stringify({ email }),
        }),
        { ...env, ENVIRONMENT: environment },
      )
      expect(refused.status).toBe(404)
    }
  } finally {
    globalThis.fetch = realFetch
  }
})

test('role changes, idle expiry and absolute expiry each invalidate existing sessions', async () => {
  const person = await newStudent()
  const { user } = await data<{ user: { id: string } }>(await person.context.get('/api/auth/me'))
  const admin = await apiAs(ADMIN)
  expect((await person.context.get('/api/faculty/overview')).status()).toBe(403)
  expect(
    (await admin.put(`/api/admin/users/${user.id}`, { data: { role: 'faculty' } })).status(),
  ).toBe(200)
  expect((await person.context.get('/api/faculty/overview')).status()).toBe(401)

  for (const set of [
    "expires_at = now() - interval '1 minute'",
    "created_at = now() - interval '9 hours'",
  ]) {
    const session = await apiAs(person.email)
    expect((await session.get('/api/faculty/overview')).status()).toBe(200)
    const cookie = (await session.storageState()).cookies.find(
      (item) => item.name === 'elc_session',
    )!
    const hash = createHash('sha256').update(cookie.value).digest('hex')
    await sql(`UPDATE sessions SET ${set} WHERE token_hash = $1`, [hash])
    expect((await session.get('/api/faculty/overview')).status()).toBe(401)
    await session.dispose()
  }
})

test('API responses prevent caching and authenticated mutations require a trusted origin', async ({
  request,
}) => {
  const login = await request.post(`${API}/api/auth/dev-login`, {
    headers: { Origin: PORTAL_ORIGIN },
    data: { email: ADMIN },
  })
  expect(login.status()).toBe(200)
  for (const response of [
    login,
    await request.get(`${API}/api/auth/me`),
    await request.get(`${API}/api/admin/exports/projects.csv`),
  ]) {
    expect(response.status()).toBe(200)
    expect(response.headers()['cache-control']).toContain('no-store')
    expect(response.headers()['x-content-type-options']).toBe('nosniff')
  }
  const missingOrigin = await request.post(`${API}/api/auth/logout`)
  expect(missingOrigin.status()).toBe(403)
  expect(missingOrigin.headers()['cache-control']).toContain('no-store')
  expect((await request.get(`${API}/api/admin/dashboard`)).status()).toBe(200)
  const logout = await request.post(`${API}/api/auth/logout`, {
    headers: { Origin: PORTAL_ORIGIN },
  })
  expect(logout.status()).toBe(200)
  expect(logout.headers()['cache-control']).toContain('no-store')
  expect((await request.get(`${API}/api/admin/dashboard`)).status()).toBe(401)
})

test('one resume downloads on demand only for reviewers of that application', async ({
  request,
  page,
}) => {
  const opening = await approvedOpening()
  const student = await newStudent()
  const profile = applicationProfile(student)
  const bytes = Buffer.concat([
    Buffer.from('%PDF-1.4\n'),
    Buffer.alloc(3 * 1024 * 1024 - Buffer.byteLength('%PDF-1.4\n\n%%EOF\n'), 32),
    Buffer.from('\n%%EOF\n'),
  ])
  const apply = (file: string) =>
    student.context.post(`/api/student/projects/${opening.id}/apply`, {
      data: {
        ...profile,
        resumeData: 'data:application/pdf;base64,' + file,
        answers: ['My response'],
      },
    })
  expect((await apply(Buffer.from('plain text').toString('base64'))).status()).toBe(400)
  const application = await apply(bytes.toString('base64'))
  expect(application.status()).toBe(200)
  const { id } = await data<{ id: string }>(application)
  const base = `/api/faculty/projects/${opening.id}`
  const detail = await data<{ applicants: Array<Record<string, unknown>> }>(
    await opening.faculty.get(base),
  )
  const listed = detail.applicants.find((applicant) => applicant.id === id)
  expect(listed).toBeDefined()
  for (const field of [
    'resumeData',
    'resumeFilename',
    'applicantPhone',
    'githubUrl',
    'linkedinUrl',
  ])
    expect(listed).not.toHaveProperty(field)
  const applicantPath = base + `/applicants/${id}`
  expect(await data(await opening.faculty.get(applicantPath))).toMatchObject({
    applicantPhone: profile.phone,
    resumeFilename: 'resume.pdf',
  })
  const path = base + `/applicants/${id}/resume`
  for (const reviewer of [opening.faculty, await apiAs(CO_MENTOR), opening.admin]) {
    const download = await reviewer.get(path)
    expect(download.status()).toBe(200)
    expect(download.headers()['content-type']).toBe('application/pdf')
    expect(download.headers()['content-disposition']).toBe('attachment; filename="resume.pdf"')
    expect(download.headers()['cache-control']).toContain('no-store')
    expect((await download.body()).equals(bytes)).toBe(true)
  }
  const outsider = await newStudent()
  const { user } = await data<{ user: { id: string } }>(await outsider.context.get('/api/auth/me'))
  await opening.admin.put(`/api/admin/users/${user.id}`, { data: { role: 'faculty' } })
  const unrelated = await apiAs(outsider.email)
  expect((await unrelated.get(path)).status()).toBe(404)
  expect((await unrelated.get(applicantPath)).status()).toBe(404)
  const owner = await data<{ user: { id: string } }>(await student.context.get('/api/auth/me'))
  const profilePath = '/api/people/students/' + owner.user.id
  const history = async (context: typeof unrelated) =>
    (await data<{ applications: { id: string }[] }>(await context.get(profilePath))).applications
  // A professor with no link to the student cannot open the record at all.
  expect((await unrelated.get(profilePath)).status()).toBe(404)
  expect(await history(opening.faculty)).toContainEqual(expect.objectContaining({ id }))
  expect(await history(student.context)).toContainEqual(expect.objectContaining({ id }))
  expect((await student.context.get(path)).status()).toBe(403)
  expect((await request.get(API + path)).status()).toBe(401)
  expect((await opening.faculty.get(base + '/applicants/missing/resume')).status()).toBe(404)
  // Exercise the normal review sheet and browser attachment handling.
  await signIn(page, FACULTY)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/portal/openings/' + opening.id)
  await page.getByRole('button', { name: 'Review applicant ' + student.name }).click()
  const downloaded = page.waitForEvent('download')
  await page.getByRole('link', { name: /Download Resume/ }).click()
  expect((await downloaded).suggestedFilename()).toBe('resume.pdf')
  const [audit] = await sql(
    "SELECT count(DISTINCT actor_id)::int AS reviewers FROM audit_logs WHERE action = 'application.resume_download' AND entity_id = $1",
    [id],
  )
  expect(Number(audit.reviewers)).toBe(3)
})

test('ordinary requests enforce the byte limit even without a Content-Length header', async () => {
  // Sign-in reads its body before anything else, so it exercises the streaming limit directly.
  const env = { PORTAL_ORIGIN: 'http://localhost', GOOGLE_CLIENT_ID: 'portal-test' }
  const signIn = (credential: string) => {
    const request = new Request('http://localhost/api/auth/google', {
      method: 'POST',
      headers: { Origin: 'http://localhost' },
      body: new Blob([JSON.stringify({ credential })]),
    })
    expect(request.headers.has('Content-Length')).toBe(false)
    return worker.fetch(request, env)
  }
  // A small body is read and validated (an empty credential is refused as invalid input)...
  expect((await signIn('')).status).toBe(400)
  // ...while an oversized one is refused while streaming, before it is parsed.
  expect((await signIn('é'.repeat(34_000))).status).toBe(413)
})

test('successful sign-out clears other tabs and failed sign-out can be retried', async ({
  page,
  context,
}) => {
  await signIn(page, ADMIN)
  await page.goto('/portal/dashboard')
  const second = await context.newPage()
  await second.goto('/portal/students')
  await expect(second.getByRole('heading', { name: 'Students', exact: true })).toBeVisible()
  await page.route('**/api/auth/logout', (route) => route.abort())
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('alert')).toContainText('Sign-out failed')
  await page.unroute('**/api/auth/logout')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/signin$/)
  await expect(second).toHaveURL(/\/signin/)
  await expect(second.getByRole('navigation', { name: 'Portal sections' })).toHaveCount(0)
})
