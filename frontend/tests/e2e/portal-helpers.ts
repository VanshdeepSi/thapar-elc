import { expect, request as playwrightRequest } from '@playwright/test'
import type { APIRequestContext, Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { Database } from '../../../backend/src/db'

/** Shared helpers for the portal suites. Each suite creates the records it needs. */
export const API = 'http://localhost:8787'
export const PORTAL_ORIGIN = 'http://localhost:5173'
export const DATABASE_URL = process.env.DATABASE_URL ?? 'postgres://elc:elc@127.0.0.1:54329/elc'

/** Direct fixtures use the same database adapter as the API, including time-dependent records. */
export async function sql(text: string, values: unknown[] = []) {
  const database = new Database(
    DATABASE_URL,
    process.env.TURSO_DATABASE_URL,
    process.env.TURSO_AUTH_TOKEN,
  )
  try {
    return await database.query<Record<string, string>>(text, values)
  } finally {
    await database.close()
  }
}
export const ADMIN = 'admin.elc@thapar.edu'
export const FACULTY = 'faculty.one@thapar.edu'
export const CO_MENTOR = 'faculty.two@thapar.edu'
export const STUDENT = 'student.four@thapar.edu'
export const LONG_DESCRIPTION =
  'Students design, build and test a working prototype over eight weeks in the ELC studios.'

export const unique = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** Signs the browser in through the development sign-in (never enabled in production). */
export async function signIn(page: Page, email: string, name?: string) {
  const response = await page.request.post('/api/auth/dev-login', {
    headers: { Origin: PORTAL_ORIGIN },
    data: { email, name },
  })
  expect(response.ok()).toBe(true)
}

/** A separate API session for another person acting in the same scenario. */
export async function apiAs(email: string, name?: string): Promise<APIRequestContext> {
  const context = await playwrightRequest.newContext({
    baseURL: API,
    extraHTTPHeaders: { Origin: PORTAL_ORIGIN },
  })
  const response = await context.post('/api/auth/dev-login', { data: { email, name } })
  expect(response.ok()).toBe(true)
  return context
}

/** Unwraps `{ success, data }`. */
export async function data<T>(response: { json(): Promise<unknown> }): Promise<T> {
  return ((await response.json()) as { data: T }).data
}

/** A new student account with its own API session. */
export async function newStudent(name = 'Test Applicant') {
  const email = `e2e.${unique()}@thapar.edu`
  return { email, name, context: await apiAs(email, name) }
}

/** An approved opening led by the seeded faculty account. */
export async function approvedOpening(seatsTotal = 2, title = `Opening ${unique()}`) {
  const faculty = await apiAs(FACULTY)
  const admin = await apiAs(ADMIN)
  const { id } = await data<{ id: string }>(
    await faculty.post('/api/faculty/projects', {
      data: {
        title,
        description: LONG_DESCRIPTION,
        department: 'Mechanical Engineering',
        seatsTotal,
        coMentorEmails: [CO_MENTOR],
        screeningQuestions: ['Why this project?'],
      },
    }),
  )
  expect((await faculty.post(`/api/faculty/projects/${id}/submit`)).ok()).toBe(true)
  expect(
    (await admin.post(`/api/admin/projects/${id}/review`, { data: { decision: 'approve' } })).ok(),
  ).toBe(true)
  return { id, title, faculty, admin }
}

/**
 * The contact details and resume every application now carries, in the applicant's own name.
 * The resume is a minimal PDF, small enough for the API's request-size limit.
 */
export function applicationProfile(
  person: { name: string; email: string } = {
    name: 'Test Applicant',
    email: 'applicant@thapar.edu',
  },
) {
  return {
    name: person.name,
    phone: '9876543210',
    email: person.email,
    skills: 'Arduino, CAD',
    githubId: 'test-applicant',
    linkedinId: 'test-applicant',
    projects: 'A line-following robot.',
    resumeFilename: 'resume.pdf',
    resumeData: `data:application/pdf;base64,${Buffer.from('%PDF-1.4\n%%EOF\n').toString('base64')}`,
  }
}

/** A student enrolled on `projectId`: applied, offered and accepted. */
export async function enrolledStudent(
  projectId: string,
  faculty: APIRequestContext,
  name = 'Enrolled Student',
) {
  const student = await newStudent(name)
  const applied = await data<{ id: string }>(
    await student.context.post(`/api/student/projects/${projectId}/apply`, {
      data: { ...applicationProfile(student), answers: ['I want to build things.'] },
    }),
  )
  const offer = await data<{ id: string }>(
    await faculty.post(`/api/faculty/projects/${projectId}/applicants/${applied.id}/offer`),
  )
  expect(
    (
      await student.context.post(`/api/student/offers/${offer.id}/respond`, {
        data: { decision: 'accept' },
      })
    ).ok(),
  ).toBe(true)
  const me = await data<{ user: { id: string } }>(await student.context.get('/api/auth/me'))
  return { ...student, id: me.user.id, enquiryId: applied.id }
}

/**
 * Waits for entrance animations to finish, so checks measure the settled page rather than a
 * half-faded frame. Endless decorative animations (shimmer, pulse, glow) are ignored.
 */
export async function settled(page: Page) {
  await page.evaluate(async () => {
    const finite = () =>
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
    while (finite().some((animation) => animation.playState === 'running'))
      await Promise.all(finite().map((animation) => animation.finished.catch(() => undefined)))
  })
  // The page transition is driven by the motion library and may not be a CSS animation.
  // (Public pages such as /verify have no portal stage.)
  const stage = page.locator('.portal-stage')
  if (await stage.count()) await expect(stage).toHaveCSS('opacity', '1')
}

/** No horizontal overflow at desktop, phone and 280 px, and no WCAG A/AA violations. */
export async function expectResponsiveAndAccessible(page: Page, name: string) {
  for (const width of [1440, 390, 280]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.evaluate(() => document.fonts.ready)
    await settled(page)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `${name} overflows at ${width}px`,
    ).toBe(true)
    if (width === 280) continue
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(
      result.violations.map((item) => ({
        id: item.id,
        targets: item.nodes.map((node) => node.target),
      })),
      `${name} at ${width}px`,
    ).toEqual([])
  }
  await page.setViewportSize({ width: 1440, height: 1000 })
}
