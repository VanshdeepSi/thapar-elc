import { test, expect } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  ADMIN,
  API,
  FACULTY,
  PORTAL_ORIGIN,
  STUDENT,
  apiAs,
  data,
  expectResponsiveAndAccessible,
  signIn,
  sql,
  unique,
} from './portal-helpers'

test('the development server serves frontend files and denies backend files and credentials', async ({
  request,
}) => {
  const frontend = fileURLToPath(new URL('../../', import.meta.url))
  const folder = await mkdtemp(join(frontend, '.credential-test-'))
  try {
    const workerSource = fileURLToPath(new URL('../../../backend/src/http.ts', import.meta.url))
    expect((await request.get(`/@fs${workerSource}`)).status()).toBe(403)
    const publicFile = join(folder, 'public.txt')
    await writeFile(publicFile, 'Public fixture')
    expect((await request.get(`/@fs${publicFile}`)).status()).toBe(200)
    for (const name of ['.dev.vars', '.dev.vars.dev', '.env.turso']) {
      const path = join(folder, name)
      await writeFile(path, 'Dummy credential fixture', { mode: 0o600 })
      expect((await request.get(`/@fs${path}`)).status(), name).toBe(403)
      expect((await request.get(`/@fs${path}?raw`)).status(), `${name}?raw`).toBe(403)
    }
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})

test('sign-in is limited to Thapar accounts and protects portal routes', async ({ page }) => {
  await page.goto('/portal/openings')
  await expect(page).toHaveURL(/\/signin\?next=%2Fportal%2Fopenings$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in')
  await expect(page.getByText('Only @thapar.edu addresses can sign in')).toBeVisible()

  const email = page.getByLabel('Thapar email address')
  await email.fill('someone@gmail.com')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByText('Enter an @thapar.edu email address.')).toBeVisible()
  await expect(email).toBeFocused()
  await expect(email).toHaveAttribute('aria-invalid', 'true')

  await email.fill(FACULTY)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/portal\/openings$/)
  await expect(page).toHaveTitle('Openings | ELC Portal')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow')
  // The session lives in an HttpOnly cookie, never in script-readable storage.
  expect(await page.evaluate(() => [localStorage.length, document.cookie])).toEqual([0, ''])

  await page.reload()
  await expect(page.getByRole('navigation', { name: 'Portal sections' })).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/signin$/)
  await page.goto('/portal/dashboard')
  await expect(page).toHaveURL(/\/signin\?next=/)
})

test('an untrusted next parameter cannot redirect away from the portal', async ({ page }) => {
  await signIn(page, FACULTY)
  await page.goto('/signin?next=//evil.example/portal')
  await expect(page).toHaveURL(/\/portal\/openings$/)
})

test('the portal is its own application with a dock for each role', async ({ page }) => {
  await signIn(page, ADMIN)
  await page.goto('/portal')
  await expect(page).toHaveURL(/\/portal\/dashboard$/)
  // None of the public site's chrome is present.
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toHaveCount(0)
  await expect(page.getByRole('contentinfo')).toHaveCount(0)
  await expect(page.getByRole('main')).toHaveCount(1)

  const dock = page.getByRole('navigation', { name: 'Portal sections' })
  await expect(dock.getByRole('link')).toHaveText([
    'Dashboard',
    'Openings',
    'People',
    'Programme',
    'Support',
    'Records',
  ])
  await expect(dock.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
    'aria-current',
    'true',
  )

  await dock.getByRole('link', { name: 'Records' }).click()
  await expect(page).toHaveURL(/\/portal\/certificates$/)
  const records = page.getByRole('navigation', { name: 'Records pages' })
  await expect(records.getByRole('link')).toHaveText(['Certificates', 'Cycles', 'Audit log'])
  await records.getByRole('link', { name: 'Audit log' }).click()
  await expect(page).toHaveURL(/\/portal\/audit$/)
  await expect(page).toHaveTitle('Audit log | ELC Portal')
  await expect(records.getByRole('link', { name: 'Audit log' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(page.getByRole('main')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/portal\/certificates$/)

  // Faculty only see Openings (to add openings and view drafts/all); students have no staff pages.
  await page.context().clearCookies()
  await signIn(page, FACULTY)
  await page.goto('/portal/openings')
  await expect(dock.getByRole('link')).toHaveText(['Openings'])
  await expect(
    page.getByRole('navigation', { name: 'Openings pages' }).getByRole('link'),
  ).toHaveText(['Openings', 'New opening'])
  await page.goto('/portal/certificates')
  await expect(page.getByRole('navigation', { name: 'Records pages' })).toHaveCount(0)

  await page.context().clearCookies()
  await signIn(page, STUDENT)
  await page.goto('/portal/faculty')
  await expect(page.getByRole('navigation', { name: 'People pages' }).getByRole('link')).toHaveText(
    ['Faculty', 'My profile'],
  )
  await page.goto('/portal/openings')
  await expect(page.getByRole('navigation', { name: 'Openings pages' })).toHaveCount(0)
  await page.goto('/portal/not-a-page')
  await expect(page).toHaveURL(/\/portal\/dashboard$/)
})

test('the API refuses outsiders, forged tokens, wrong roles and other origins', async ({
  request,
}) => {
  expect((await request.get(`${API}/api/faculty/overview`)).status()).toBe(401)
  for (const email of ['someone@gmail.com', 'someone@thapar.edu.evil.example'])
    expect(
      (
        await request.post(`${API}/api/auth/dev-login`, {
          headers: { Origin: PORTAL_ORIGIN },
          data: { email },
        })
      ).status(),
    ).toBe(400)
  expect(
    (
      await request.post(`${API}/api/auth/google`, {
        headers: { Origin: PORTAL_ORIGIN },
        data: { credential: 'a.b.c' },
      })
    ).ok(),
  ).toBe(false)

  const student = await apiAs(STUDENT)
  expect((await student.get('/api/admin/users')).status()).toBe(403)
  expect((await student.get('/api/faculty/overview')).status()).toBe(403)
  expect(
    (await student.put('/api/admin/users/usr_dev_student4', { data: { role: 'admin' } })).status(),
  ).toBe(403)

  const faculty = await apiAs(FACULTY)
  expect((await faculty.get('/api/admin/dashboard')).status()).toBe(403)
  const crossSite = await faculty.post('/api/faculty/projects', {
    headers: { Origin: 'https://evil.example' },
    data: { title: 'Cross-site request', seatsTotal: 2 },
  })
  expect(crossSite.status()).toBe(403)
})

test('the portal shell fits small screens and passes accessibility checks', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await signIn(page, ADMIN)
  await page.goto('/portal/dashboard')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dashboard')
  await expectResponsiveAndAccessible(page, 'dashboard')
  await page.setViewportSize({ width: 390, height: 900 })
  // Every section stays reachable on a phone.
  await page
    .getByRole('navigation', { name: 'Portal sections' })
    .getByRole('link', { name: 'Records' })
    .click()
  await expect(page).toHaveURL(/\/portal\/certificates$/)
})

test('the command palette jumps to any page the role can open', async ({ page }) => {
  await signIn(page, FACULTY)
  await page.goto('/portal/dashboard')
  const opener = page.getByRole('button', { name: 'Go to page' })
  await opener.click()
  const palette = page.getByRole('dialog', { name: 'Go to' })
  const search = palette.getByRole('searchbox', { name: 'Find a page' })
  await expect(search).toBeFocused()
  // Admin-only pages are not offered to faculty.
  await expect(palette.getByRole('link', { name: /Audit log/ })).toHaveCount(0)
  await search.fill('zzz')
  await expect(palette.getByText('No pages match.')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(palette).toBeHidden()
  await expect(opener).toBeFocused()

  await page.keyboard.press('Control+k')
  await search.fill('attendance')
  await expect(palette.getByRole('link', { name: /Attendance/ })).toHaveAttribute(
    'href',
    '/portal/dashboard?tab=attendance',
  )
  await search.fill('facil')
  await expect(palette.getByRole('link')).toHaveText([/Facilities/])
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/portal\/facilities$/)
  await expect(palette).toBeHidden()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Facilities')
})

test('on a phone the sections become a bottom tab bar that stays on screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page, ADMIN)
  await page.goto('/portal/students')
  const dock = page.getByRole('navigation', { name: 'Portal sections' })
  const box = await dock.boundingBox()
  expect(box && box.y + box.height).toBeGreaterThan(780)
  expect(box && box.y + box.height).toBeLessThanOrEqual(844)
  await expect(dock.getByRole('link')).toHaveCount(6)
  await page.mouse.wheel(0, 2000)
  await expect(dock.getByRole('link', { name: 'Support' })).toBeInViewport()
  await dock.getByRole('link', { name: 'Support' }).click()
  await expect(page).toHaveURL(/\/portal\/doubts$/)
})

/** A professor of their own, so expiring their session cannot disturb parallel tests. */
async function freshProfessor() {
  const email = `e2e.idle.${unique()}@thapar.edu`
  const created = await data<{ id: string }>(
    await (
      await apiAs(ADMIN)
    ).post('/api/admin/users', {
      data: { email, name: 'Idle Professor', role: 'faculty' },
    }),
  )
  return { email, id: created.id }
}

test('working in a form keeps the session alive', async ({ page }) => {
  const professor = await freshProfessor()
  await page.clock.install()
  await signIn(page, professor.email)
  // Let the page's own first requests finish: any real request also counts as activity.
  await page.goto('/portal/openings/new', { waitUntil: 'networkidle' })
  await expect(page.getByLabel(/^Description/)).toBeVisible()
  const checks: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/auth/me') checks.push(request.url())
  })
  const description = page.getByLabel(/^Description/)
  // Six minutes of typing with no other request: the page checks in before the idle limit.
  for (let minute = 0; minute < 6; minute += 1) {
    await page.clock.fastForward(60_000)
    await description.pressSequentially('x')
  }
  await expect.poll(() => checks.length).toBeGreaterThan(0)
  await expect(page).toHaveURL(/\/portal\/openings\/new$/)
})

test('an expired session keeps the unsaved opening for after sign-in', async ({ page }) => {
  const professor = await freshProfessor()
  await signIn(page, professor.email)
  await page.goto('/portal/openings/new')
  const title = page.getByLabel(/^Title/)
  await title.fill('Half-written opening')
  // Let the draft save, then let the session lapse as if the tab sat idle past 10 minutes.
  await expect
    .poll(() =>
      page.evaluate(() => Object.keys(sessionStorage).some((key) => key.startsWith('elc-draft:'))),
    )
    .toBe(true)
  await sql("UPDATE sessions SET expires_at = now() - interval '1 minute' WHERE user_id = $1", [
    professor.id,
  ])
  await page.evaluate(() => window.dispatchEvent(new Event('elc-session-refused')))
  await expect(page).toHaveURL(/\/signin\?next=%2Fportal%2Fopenings%2Fnew$/)

  await signIn(page, professor.email)
  await page.goto('/portal/openings/new')
  await expect(page.getByText('Your unsaved changes from earlier were restored.')).toBeVisible()
  await expect(title).toHaveValue('Half-written opening')
  await page.getByRole('button', { name: 'Discard them' }).click()
  await expect(title).toHaveValue('')
})
