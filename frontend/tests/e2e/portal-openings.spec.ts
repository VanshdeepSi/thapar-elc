import { test, expect } from '@playwright/test'
import type { APIRequestContext, Page } from '@playwright/test'
import {
  applicationProfile,
  ADMIN,
  API,
  CO_MENTOR,
  FACULTY,
  LONG_DESCRIPTION,
  STUDENT,
  apiAs,
  approvedOpening,
  data,
  expectResponsiveAndAccessible,
  newStudent,
  signIn,
  sql,
  unique,
} from './portal-helpers'

async function apply(
  student: { context: APIRequestContext; name: string; email: string },
  projectId: string,
) {
  const response = await student.context.post(`/api/student/projects/${projectId}/apply`, {
    data: { ...applicationProfile(student), answers: ['I want to build things.'] },
  })
  expect(response.ok()).toBe(true)
  return (await data<{ id: string }>(response)).id
}

const error = async (response: { json(): Promise<unknown> }) =>
  ((await response.json()) as { error: string }).error

test('concurrent offers cannot reserve the same final seat', async () => {
  const opening = await approvedOpening(1, `Final seat ${unique()}`)
  const first = await newStudent('First final-seat applicant')
  const second = await newStudent('Second final-seat applicant')
  const firstId = await apply(first, opening.id)
  const secondId = await apply(second, opening.id)
  const base = `/api/faculty/projects/${opening.id}`
  const responses = await Promise.all([
    opening.faculty.post(`${base}/applicants/${firstId}/offer`),
    opening.faculty.post(`${base}/applicants/${secondId}/offer`),
  ])
  expect(responses.map((response) => response.status()).sort()).toEqual([200, 409])
  const rejected = responses.find((response) => response.status() === 409)!
  expect(await error(rejected)).toContain('seat')
  const detail = await data<{ applicants: { offer: { status: string } | null }[] }>(
    await opening.faculty.get(base),
  )
  expect(
    detail.applicants.filter((applicant) => applicant.offer?.status === 'pending'),
  ).toHaveLength(1)
  await Promise.all([
    first.context.dispose(),
    second.context.dispose(),
    opening.faculty.dispose(),
    opening.admin.dispose(),
  ])
})

const row = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text })
/** Cells after the row header: CGPA, applied, interview, status, offer, actions. */
const statusOf = (page: Page, name: string) => row(page, name).getByRole('cell').nth(3)
const offerOf = (page: Page, name: string) => row(page, name).getByRole('cell').nth(4)

test('opening routes refuse the wrong role, other mentors and other origins', async ({
  page,
  request,
}) => {
  expect((await request.get(`${API}/api/faculty/overview`)).status()).toBe(401)
  expect((await request.get(`${API}/api/student/applications`)).status()).toBe(401)
  expect((await request.get(`${API}/api/admin/projects`)).status()).toBe(401)

  const student = await apiAs(STUDENT)
  expect((await student.get('/api/faculty/overview')).status()).toBe(403)
  expect((await student.get('/api/faculty/projects/prj_dev_approved')).status()).toBe(403)
  expect((await student.get('/api/admin/projects')).status()).toBe(403)
  expect(
    (
      await student.post('/api/faculty/projects', { data: { title: 'Not allowed', seatsTotal: 2 } })
    ).status(),
  ).toBe(403)

  const faculty = await apiAs(FACULTY)
  expect((await faculty.get('/api/admin/projects')).status()).toBe(403)
  expect((await faculty.get('/api/admin/exports/projects.csv')).status()).toBe(403)
  expect(
    (
      await faculty.post('/api/admin/projects/prj_dev_submitted/review', {
        data: { decision: 'approve' },
      })
    ).status(),
  ).toBe(403)
  expect((await faculty.post('/api/student/projects/prj_dev_approved/apply')).status()).toBe(403)
  // Another mentor's unapproved opening is indistinguishable from a missing one.
  expect((await faculty.get('/api/faculty/projects/prj_dev_submitted')).status()).toBe(404)
  expect((await faculty.get('/api/faculty/projects/prj_missing')).status()).toBe(404)
  const crossSite = await faculty.post('/api/faculty/projects', {
    headers: { Origin: 'https://evil.example' },
    data: { title: 'Cross-site request', seatsTotal: 2 },
  })
  expect(crossSite.status()).toBe(403)

  // A professor sees only the openings they lead or co-mentor: another mentor cannot read one.
  const opening = await approvedOpening(1)
  const applicant = await newStudent('Hidden Applicant')
  const enquiryId = await apply(applicant, opening.id)
  const outsiderEmail = `prof.${unique()}@thapar.edu`
  expect(
    (
      await opening.admin.post('/api/admin/users', {
        data: { email: outsiderEmail, name: 'Prof. Outside Mentor', role: 'faculty' },
      })
    ).ok(),
  ).toBe(true)
  const outsider = await apiAs(outsiderEmail)
  expect((await outsider.get(`/api/faculty/projects/${opening.id}`)).status()).toBe(404)
  const listed = async (who: APIRequestContext, query = '') =>
    (await data<{ projects: { id: string }[] }>(await who.get(`/api/projects${query}`))).projects
      .map((item) => item.id)
      .includes(opening.id)
  expect(await listed(outsider)).toBe(false)
  expect(await listed(outsider, `?id=${opening.id}`)).toBe(false)
  // The lead and a co-mentor still see it; students and admins see every approved opening.
  expect(await listed(opening.faculty)).toBe(true)
  expect(await listed(await apiAs(CO_MENTOR))).toBe(true)
  expect(await listed(applicant.context)).toBe(true)
  expect(await listed(opening.admin)).toBe(true)
  // Nor does the lead's faculty profile when another professor opens it.
  const leadId = (await data<{ user: { id: string } }>(await opening.faculty.get('/api/auth/me')))
    .user.id
  const profile = await data<{ openings: { id: string }[] }>(
    await outsider.get(`/api/people/faculty/${leadId}`),
  )
  expect(profile.openings.map((item) => item.id)).not.toContain(opening.id)
  const base = `/api/faculty/projects/${opening.id}`
  expect(
    (await outsider.put(base, { data: { title: 'Taken over', seatsTotal: 1 } })).status(),
  ).toBe(404)
  expect((await outsider.post(`${base}/applicants/${enquiryId}/offer`)).status()).toBe(404)
  expect(
    (
      await outsider.post(`${base}/applicants/${enquiryId}/status`, {
        data: { status: 'declined' },
      })
    ).status(),
  ).toBe(404)
  expect(
    (
      await outsider.post(`${base}/slots`, {
        data: {
          mode: 'offline',
          locationOrUrl: 'Room 1',
          startTime: '2099-05-01T10:30:00Z',
          durationMinutes: 15,
          capacity: 1,
        },
      })
    ).status(),
  ).toBe(404)
  // An admin who is not a mentor reads everything but cannot act as the mentor.
  const adminView = await data<{ project: { access: string }; applicants: unknown[] }>(
    await opening.admin.get(base),
  )
  expect(adminView.project.access).toBe('admin')
  expect(adminView.applicants).toHaveLength(1)
  expect((await opening.admin.post(`${base}/applicants/${enquiryId}/offer`)).status()).toBe(404)

  // A student's pages offer no staff controls.
  await signIn(page, STUDENT)
  await page.goto('/portal/openings')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Openings')
  await expect(page.getByRole('region', { name: 'Openings', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'New opening' })).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Openings views' })).toHaveCount(0)
  await page.goto('/portal/openings?view=mine')
  await expect(page.getByRole('region', { name: 'Openings', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'My openings' })).toHaveCount(0)
  await page.goto('/portal/openings/review')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No access')
  await page.goto('/portal/openings/new')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No access')
  await page.goto('/portal/openings/prj_dev_submitted')
  await expect(page.getByRole('alert')).toContainText('Opening not found.')
})

test('opening input is validated and older requests stay valid', async () => {
  const faculty = await apiAs(FACULTY)
  const create = (extra: Record<string, unknown>) =>
    faculty.post('/api/faculty/projects', {
      data: { title: `Validation ${unique()}`, seatsTotal: 2, ...extra },
    })

  const badKind = await create({ kind: 'internship' })
  expect(badKind.status()).toBe(400)
  expect(await error(badKind)).toContain('Kind must be one of')
  const badDate = await create({ applicationDeadline: '2099-02-30' })
  expect(badDate.status()).toBe(400)
  expect(await error(badDate)).toBe('Application deadline is not a real calendar date.')
  expect((await create({ applicationDeadline: '31/12/2099' })).status()).toBe(400)
  expect((await create({ reward: 'x'.repeat(201) })).status()).toBe(400)
  expect((await create({ seatsTotal: 11 })).status()).toBe(400)
  expect((await create({ title: 'abc' })).status()).toBe(400)
  expect((await create({ coMentorEmails: [FACULTY] })).status()).toBe(400)
  expect((await create({ coMentorEmails: ['nobody.here@thapar.edu'] })).status()).toBe(400)
  expect((await faculty.get('/api/projects?kind=internship')).status()).toBe(400)

  // A request without the new fields still creates a project with no reward or deadline.
  const plain = await data<{ id: string }>(await create({ description: LONG_DESCRIPTION }))
  const created = await data<{
    project: { kind: string; reward: string; applicationDeadline: string | null }
  }>(await faculty.get(`/api/faculty/projects/${plain.id}`))
  expect(created.project).toMatchObject({ kind: 'project', reward: '', applicationDeadline: null })

  // The new fields are stored, edited and cleared.
  const update = (extra: Record<string, unknown>) =>
    faculty.put(`/api/faculty/projects/${plain.id}`, {
      data: { title: 'Validation edited', seatsTotal: 3, department: 'Civil', ...extra },
    })
  expect(
    (
      await update({
        kind: 'fellowship',
        reward: 'Certificate',
        applicationDeadline: '2099-12-31',
        description: LONG_DESCRIPTION,
      })
    ).ok(),
  ).toBe(true)
  const edited = await data<{ project: Record<string, unknown> }>(
    await faculty.get(`/api/faculty/projects/${plain.id}`),
  )
  expect(edited.project).toMatchObject({
    kind: 'fellowship',
    reward: 'Certificate',
    applicationDeadline: '2099-12-31',
    seatsTotal: 3,
  })

  // An opening whose application deadline has already passed cannot be sent for review.
  expect(
    (await update({ applicationDeadline: '2020-01-01', description: LONG_DESCRIPTION })).ok(),
  ).toBe(true)
  const lapsed = await faculty.post(`/api/faculty/projects/${plain.id}/submit`)
  expect(lapsed.status()).toBe(400)
  expect(await error(lapsed)).toContain('application deadline')
  expect((await update({ description: LONG_DESCRIPTION })).ok()).toBe(true)
  expect((await faculty.post(`/api/faculty/projects/${plain.id}/submit`)).ok()).toBe(true)

  // Reviews need a known decision, a reason when refusing, and a proposal awaiting review.
  const admin = await apiAs(ADMIN)
  const review = (body: Record<string, unknown>) =>
    admin.post(`/api/admin/projects/${plain.id}/review`, { data: body })
  expect((await review({ decision: 'maybe' })).status()).toBe(400)
  expect((await review({ decision: 'reject', note: 'No.' })).status()).toBe(400)
  expect(
    (await review({ decision: 'reject', note: 'Outside the scope of this cycle.' })).ok(),
  ).toBe(true)
  expect((await review({ decision: 'approve' })).status()).toBe(409)
  expect((await admin.get('/api/admin/projects?status=unknown')).status()).toBe(400)
  // A rejected opening is final for its mentor too.
  expect((await faculty.post(`/api/faculty/projects/${plain.id}/submit`)).status()).toBe(409)
  expect((await update({})).status()).toBe(409)
  expect((await faculty.delete(`/api/faculty/projects/${plain.id}`)).status()).toBe(409)
})

test('an opening moves from draft through review to the approved list', async ({
  page,
  browser,
}) => {
  const title = `Solar tracker ${unique()}`
  await signIn(page, FACULTY)
  await page.goto('/portal/openings')
  await page.getByRole('link', { name: 'New opening' }).first().click()
  await expect(page).toHaveURL(/\/portal\/openings\/new$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('New opening')

  await page.setViewportSize({ width: 390, height: 520 })
  const saveDraft = page.getByRole('button', { name: 'Save draft' })
  await expect(saveDraft).toBeInViewport()
  await page.getByLabel('Description', { exact: true }).focus()
  await page
    .getByLabel('Description', { exact: true })
    .evaluate((field) => field.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await expect(saveDraft).toBeInViewport()
  await expect(page.getByLabel('Description', { exact: true })).toBeInViewport()
  await page.setViewportSize({ width: 1440, height: 1000 })

  await page.getByLabel('Seats').fill('12')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByText('Title must be at least 5 characters.')).toBeVisible()
  await expect(page.getByText('Seats must be a whole number from 1 to 10.')).toBeVisible()
  await expect(page.getByLabel('Title')).toBeFocused()
  await expect(page.getByLabel('Title')).toHaveAttribute('aria-invalid', 'true')

  await page.getByLabel('Title').fill(title)
  await expect(page.getByRole('link', { name: 'Add a department.' })).toBeVisible()
  await page.getByRole('link', { name: 'Add a description of at least 40 characters.' }).click()
  await expect(page.getByLabel('Description')).toBeFocused()
  await page.getByLabel('Kind').selectOption('fellowship')
  await page.getByLabel('Department').fill('Electrical Engineering')
  await page.getByLabel('Seats').fill('3')
  await page.getByLabel('Reward').fill('ELC certificate')
  await page.getByLabel('Application deadline').fill('2099-12-31')
  await page.getByLabel('Description').fill('Too short.')
  await page.getByRole('checkbox', { name: /Test Faculty Two/ }).check()
  await page.getByRole('button', { name: 'Add question' }).click()
  await page.getByRole('textbox', { name: 'Question 1' }).fill('What have you built before?')
  await page.getByRole('button', { name: 'Save draft' }).click()

  await expect(page).toHaveURL(/\/portal\/openings\/prj_\w+$/)
  const openingUrl = page.url()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(page.getByRole('status').filter({ hasText: 'Saved.' })).toBeVisible()
  const details = page.getByRole('region', { name: 'Details' })
  await expect(details.locator('.portal-badge')).toHaveText('Draft')
  await expect(details).toContainText('Fellowship')
  await expect(details).toContainText('Test Faculty Two')
  await expect(details).toContainText('ELC certificate')
  await expect(details).toContainText('31 Dec 2099')
  await expect(details).toContainText('What have you built before?')
  // Applicants and slots exist only once the opening is approved.
  await expect(page.getByRole('heading', { name: 'Applicants' })).toHaveCount(0)

  // The server refuses to submit an incomplete opening and says why.
  await page.getByRole('button', { name: 'Submit', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('at least 40 characters')
  await page.getByRole('link', { name: 'Edit', exact: true }).click()
  await expect(page).toHaveURL(/\/edit$/)
  await expect(page.getByLabel('Title')).toHaveValue(title)
  await expect(page.getByLabel('Kind')).toHaveValue('fellowship')
  await expect(page.getByLabel('Application deadline')).toHaveValue('2099-12-31')
  await expect(page.getByRole('checkbox', { name: /Test Faculty Two/ })).toBeChecked()
  await page.getByLabel('Description').fill(LONG_DESCRIPTION)
  await expect(page.getByText('Required fields complete.')).toBeVisible()
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page).toHaveURL(openingUrl)
  await page.getByRole('button', { name: 'Submit', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Submitted for review.' })).toBeVisible()
  await expect(details.locator('.portal-badge')).toHaveText('Awaiting review')
  await expect(page.getByRole('link', { name: 'Edit', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Withdraw' })).toBeVisible()
  // The mentor has no review form.
  await expect(page.getByRole('button', { name: 'Record decision' })).toHaveCount(0)

  // The mentor's own list shows the status; the approved list does not show it yet.
  await page.keyboard.press('Control+k')
  await page.getByRole('searchbox', { name: 'Find a page' }).fill('My openings')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/view=mine/)
  const findOpening = page.getByRole('searchbox', { name: 'Search', exact: true })
  await findOpening.fill(title)
  await expect(page).toHaveURL((url) => url.searchParams.get('q') === title)
  const filteredList = page.url()
  await page.getByRole('link', { name: title, exact: true }).click()
  await page.getByRole('main').getByRole('link', { name: 'Openings', exact: true }).click()
  await expect(page).toHaveURL(filteredList)
  await expect(findOpening).toHaveValue(title)
  await expect(row(page, title).locator('.portal-badge')).toHaveText('Awaiting review')
  await findOpening.fill('')
  // The cleared search leaves the URL before the view links are rebuilt; wait for it.
  await expect(page).not.toHaveURL(/[?&]q=/)
  await page.getByRole('navigation', { name: 'Openings views' }).getByRole('link').first().click()
  await expect(page).toHaveURL(/\/portal\/openings$/)
  await expect(page.getByRole('region', { name: 'Openings', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: title })).toHaveCount(0)

  // The admin reviews in a separate browser session.
  const adminContext = await browser.newContext()
  const admin = await adminContext.newPage()
  await signIn(admin, ADMIN)
  await admin.goto('/portal/openings/review')
  await expect(admin.getByRole('heading', { level: 1 })).toHaveText('Review queue')
  await expect(
    admin.getByRole('navigation', { name: 'Review status' }).locator('[aria-current]'),
  ).toContainText('Awaiting review')
  await admin.getByRole('link', { name: title }).click()
  await expect(admin.getByRole('heading', { level: 1 })).toHaveText(title)
  // An admin reviews but does not edit or submit on the mentor's behalf.
  await expect(admin.getByRole('button', { name: 'Withdraw' })).toHaveCount(0)
  await admin.getByRole('radio', { name: 'Return for changes' }).check()
  await admin.getByRole('button', { name: 'Record decision' }).click()
  await expect(admin.getByRole('alert')).toContainText('at least 10 characters')
  await expect(admin.getByLabel('Note to the mentor')).toBeFocused()
  await admin.getByLabel('Note to the mentor').fill('Please name the required lab equipment.')
  await admin.getByRole('button', { name: 'Record decision' }).click()
  await expect(admin.getByRole('status').filter({ hasText: 'Returned for changes.' })).toBeVisible()
  await expect(admin.getByRole('button', { name: 'Record decision' })).toHaveCount(0)
  await admin.goto('/portal/openings/review?status=changes_requested')
  await expect(admin.getByRole('link', { name: title })).toBeVisible()
  await admin.reload()
  await expect(
    admin.getByRole('navigation', { name: 'Review status' }).locator('[aria-current]'),
  ).toContainText('Changes requested')

  await page.goto(openingUrl)
  await expect(details).toContainText('Please name the required lab equipment.')
  await expect(details.locator('.portal-badge')).toHaveText('Changes requested')
  await page.getByRole('button', { name: 'Resubmit' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Submitted for review.' })).toBeVisible()

  await admin.goto(openingUrl)
  await admin.getByRole('checkbox', { name: 'Stipend funded' }).check()
  await admin.getByRole('button', { name: 'Record decision' }).click()
  await expect(admin.getByRole('status').filter({ hasText: 'Approved.' })).toBeVisible()
  await expect(admin.locator('.portal-heading .portal-meta')).toHaveText(/^ELC-\d{4}-\d{2,} · /)
  await adminContext.close()

  await page.goto(openingUrl)
  await expect(details.locator('.portal-badge')).toHaveText('Approved')
  await expect(details).toContainText('3 / 3 open')
  await expect(details).toContainText('Funded')
  await expect(page.getByRole('heading', { name: 'Applicants' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Interview slots' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Submit', exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Edit', exact: true })).toHaveCount(0)
  // An approved opening is locked for editing, in the page and the API.
  await page.goto(`${openingUrl}/edit`)
  await expect(page.getByRole('alert')).toContainText('This opening is locked.')

  // It is now listed, with its kind, deadline and reward, and found by the URL filters.
  await page.goto('/portal/openings')
  await page.getByRole('searchbox', { name: 'Search' }).fill(title)
  await expect(page).toHaveURL(/[?&]q=Solar/)
  const listed = row(page, title)
  await expect(listed).toContainText('Fellowship')
  await expect(listed).toContainText('Electrical Engineering')
  await expect(listed).toContainText('3 / 3 open')
  await expect(listed).toContainText('31 Dec 2099')
  await expect(listed).toContainText('ELC certificate')
  await expect(page.getByRole('status').filter({ hasText: /^1 opening/ })).toBeVisible()
  await page.getByLabel('Kind').selectOption('hackathon')
  await expect(page).toHaveURL(/kind=hackathon/)
  await expect(page.getByText('No openings.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Kind')).toHaveValue('hackathon')
  await expect(page.getByRole('searchbox', { name: 'Search' })).toHaveValue(title)
  await page.getByLabel('Kind').selectOption('fellowship')
  await page.getByLabel('Department').selectOption('Electrical Engineering')
  await expect(page).toHaveURL(/department=Electrical/)
  await expect(listed).toBeVisible()

  // The public directory carries the new fields and no contact details.
  const directory = await page.request.get('/api/projects?kind=fellowship')
  const entry = (await data<{ projects: Record<string, unknown>[] }>(directory)).projects.find(
    (project) => project.title === title,
  )
  expect(entry).toMatchObject({
    kind: 'fellowship',
    reward: 'ELC certificate',
    applicationDeadline: '2099-12-31',
    seatsOpen: 3,
    leadMentor: 'Test Faculty One',
    applicationsOpen: true,
  })
  expect(JSON.stringify(entry)).not.toContain('@thapar.edu')
  const others = await data<{ projects: { title: string }[] }>(
    await page.request.get('/api/projects?kind=event'),
  )
  expect(others.projects.map((project) => project.title)).not.toContain(title)
})

test('drafts stay private, can be withdrawn and deleted', async ({ page }) => {
  const title = `Private draft ${unique()}`
  const faculty = await apiAs(FACULTY)
  const admin = await apiAs(ADMIN)
  const coMentor = await apiAs(CO_MENTOR)
  const student = await apiAs(STUDENT)
  const { id } = await data<{ id: string }>(
    await faculty.post('/api/faculty/projects', {
      data: {
        title,
        description: LONG_DESCRIPTION,
        department: 'Civil',
        seatsTotal: 2,
        coMentorEmails: [CO_MENTOR],
      },
    }),
  )
  const titles = async (context: APIRequestContext, path: string) =>
    (await data<{ projects: { title: string }[] }>(await context.get(path))).projects.map(
      (project) => project.title,
    )
  // A draft is invisible to admins, to the directory and to students.
  expect((await admin.get(`/api/admin/projects/${id}`)).status()).toBe(404)
  expect((await admin.get(`/api/faculty/projects/${id}`)).status()).toBe(404)
  expect(await titles(admin, '/api/admin/projects')).not.toContain(title)
  expect(await titles(student, '/api/projects')).not.toContain(title)
  expect(await titles(student, `/api/projects?id=${id}`)).toEqual([])
  expect(
    (await student.post(`/api/student/projects/${id}/apply`, { data: { answers: [] } })).status(),
  ).toBe(404)
  // A co-mentor reads the draft but only the lead mentor changes it.
  expect((await coMentor.get(`/api/faculty/projects/${id}`)).ok()).toBe(true)
  expect((await coMentor.post(`/api/faculty/projects/${id}/submit`)).status()).toBe(403)
  expect((await coMentor.delete(`/api/faculty/projects/${id}`)).status()).toBe(403)
  expect(
    (
      await coMentor.put(`/api/faculty/projects/${id}`, { data: { title, seatsTotal: 9 } })
    ).status(),
  ).toBe(403)
  // Nothing about applicants or slots is available before approval.
  expect((await faculty.post(`/api/faculty/projects/${id}/withdraw`)).status()).toBe(409)
  expect(
    (
      await faculty.post(`/api/faculty/projects/${id}/slots`, {
        data: {
          mode: 'offline',
          locationOrUrl: 'Room 1',
          startTime: '2099-05-01T10:30:00Z',
          durationMinutes: 15,
          capacity: 1,
        },
      })
    ).status(),
  ).toBe(409)

  expect((await faculty.post(`/api/faculty/projects/${id}/submit`)).ok()).toBe(true)
  expect((await admin.get(`/api/admin/projects/${id}`)).ok()).toBe(true)
  expect(await titles(student, `/api/projects?id=${id}`)).toEqual([])
  // Submitted openings are locked until withdrawn.
  expect(
    (await faculty.put(`/api/faculty/projects/${id}`, { data: { title, seatsTotal: 9 } })).status(),
  ).toBe(409)
  expect((await faculty.delete(`/api/faculty/projects/${id}`)).status()).toBe(409)
  expect((await faculty.post(`/api/faculty/projects/${id}/submit`)).status()).toBe(409)

  await signIn(page, FACULTY)
  await page.goto(`/portal/openings/${id}`)
  await page.getByRole('button', { name: 'Withdraw' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Withdrawn to draft.' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Details' }).locator('.portal-badge')).toHaveText(
    'Draft',
  )
  expect((await admin.get(`/api/admin/projects/${id}`)).status()).toBe(404)

  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Delete draft' })
  await expect(dialog).toContainText(title)
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await dialog.getByRole('button', { name: 'Delete draft' }).click()
  await expect(page).toHaveURL(/\/portal\/openings\?view=mine$/)
  await expect(page.getByRole('region', { name: 'My openings' })).toBeVisible()
  await expect(page.getByRole('link', { name: title })).toHaveCount(0)
  await page.goto(`/portal/openings/${id}`)
  await expect(page.getByRole('alert')).toContainText('Project not found.')
})

test('mentors screen applicants and offers respect seats and the 24-hour limit', async ({
  page,
}) => {
  const opening = await approvedOpening(1)
  const base = `/api/faculty/projects/${opening.id}`
  const first = await newStudent('Asha Applicant')
  const second = await newStudent('Bela Applicant')
  await apply(first, opening.id)
  const belaId = await apply(second, opening.id)
  const again = await first.context.post(`/api/student/projects/${opening.id}/apply`, {
    data: { ...applicationProfile(first), answers: ['Again'] },
  })
  expect(again.status()).toBe(409)
  // A student cannot answer an offer that is not theirs or does not exist.
  expect(
    (
      await second.context.post('/api/student/offers/off_missing/respond', {
        data: { decision: 'accept' },
      })
    ).status(),
  ).toBe(404)

  await signIn(page, FACULTY)
  await page.goto(`/portal/openings/${opening.id}`)
  const applicants = page.getByRole('region', { name: 'Applicants' }).first()
  await expect(statusOf(page, 'Asha Applicant')).toHaveText('Applied')
  await page.getByRole('button', { name: 'Answers from Asha Applicant' }).click()
  const answers = page.getByRole('dialog', { name: 'Answers from Asha Applicant' })
  await expect(answers).toContainText('Why this project?')
  await expect(answers).toContainText('I want to build things.')
  await answers.getByRole('button', { name: 'Close' }).click()
  await expect(answers).toBeHidden()

  await page.getByRole('button', { name: 'Mark screened: Asha Applicant' }).click()
  await expect(statusOf(page, 'Asha Applicant')).toHaveText('Screened')
  await expect(page.getByRole('button', { name: 'Mark screened: Asha Applicant' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Decline Bela Applicant' }).click()
  await expect(statusOf(page, 'Bela Applicant')).toHaveText('Declined')
  // A declined applicant cannot be offered a seat until reconsidered.
  expect((await opening.faculty.post(`${base}/applicants/${belaId}/offer`)).status()).toBe(409)
  await page.getByRole('button', { name: 'Reconsider Bela Applicant' }).click()
  await expect(statusOf(page, 'Bela Applicant')).toHaveText('Screened')

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Review applicant Asha Applicant' }).click()
  const applicantSheet = page.getByRole('dialog', { name: 'Asha Applicant', exact: true })
  await applicantSheet.getByRole('button', { name: 'Offer Asha Applicant' }).click()
  const confirmation = page.getByRole('dialog', { name: 'Send 24-hour offer' })
  await expect(confirmation).toContainText(opening.title)
  await expect(confirmation).toContainText('24 hours after sending')
  await expect(confirmation).toContainText(/Estimated expiry.*IST/)
  await confirmation.getByRole('button', { name: 'Cancel' }).click()
  await expect(applicantSheet).toContainText('Screened')
  await applicantSheet.getByRole('button', { name: 'Close' }).click()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.getByRole('button', { name: 'Offer Asha Applicant', exact: true }).click()
  await page
    .getByRole('dialog', { name: 'Send 24-hour offer' })
    .getByRole('button', { name: 'Send 24-hour offer' })
    .click()
  await expect(
    page.getByRole('status').filter({ hasText: 'Offer sent to Asha Applicant.' }),
  ).toBeVisible()
  await expect(statusOf(page, 'Asha Applicant')).toHaveText('Offer sent')
  await expect(offerOf(page, 'Asha Applicant')).toContainText('Pending')
  await expect(offerOf(page, 'Asha Applicant')).toContainText('Expires')
  await expect(applicants).toContainText('1 offer pending')
  // One seat, one pending offer: no second offer can be made, in the page or the API.
  await expect(page.getByRole('button', { name: /^Offer / })).toHaveCount(0)
  const blocked = await opening.faculty.post(`${base}/applicants/${belaId}/offer`)
  expect(blocked.status()).toBe(409)
  expect(await error(blocked)).toContain('pending offer')
  expect((await opening.faculty.post(`${base}/applicants/enq_missing/offer`)).status()).toBe(404)
  expect(
    (
      await opening.faculty.post(`${base}/applicants/${belaId}/status`, {
        data: { status: 'enrolled' },
      })
    ).status(),
  ).toBe(400)
  // A co-mentor can see and screen applicants but only the lead mentor issues offers.
  const coMentor = await apiAs(CO_MENTOR)
  expect((await coMentor.get(base)).ok()).toBe(true)
  expect((await coMentor.post(`${base}/applicants/${belaId}/offer`)).status()).toBe(403)

  // Withdrawing the offer frees the seat for another offer.
  await page.getByRole('button', { name: 'Withdraw offer to Asha Applicant' }).click()
  await expect(offerOf(page, 'Asha Applicant')).toContainText('Withdrawn')
  await expect(statusOf(page, 'Asha Applicant')).toHaveText('Screened')
  expect((await opening.faculty.post(`${base}/offers/off_missing/withdraw`)).status()).toBe(409)
  await page.getByRole('button', { name: 'Offer Asha Applicant', exact: true }).click()
  await page
    .getByRole('dialog', { name: 'Send 24-hour offer' })
    .getByRole('button', { name: 'Send 24-hour offer' })
    .click()
  await expect(offerOf(page, 'Asha Applicant')).toContainText('Pending')

  // Let the offer lapse: 24 hours pass.
  await sql(
    `UPDATE offers SET expires_at = now() - interval '1 minute'
      WHERE project_id = $1 AND status = 'pending'`,
    [opening.id],
  )
  const offers = await data<{ applications: { offer: { id: string; status: string } }[] }>(
    await first.context.get('/api/student/applications'),
  )
  expect(offers.applications[0].offer.status).toBe('expired')
  const late = await first.context.post(
    `/api/student/offers/${offers.applications[0].offer.id}/respond`,
    { data: { decision: 'accept' } },
  )
  expect(late.status()).toBe(409)
  expect(await error(late)).toContain('24 hours')
  await page.reload()
  await expect(offerOf(page, 'Asha Applicant')).toHaveText('Expired')
  await expect(statusOf(page, 'Asha Applicant')).toHaveText('Screened')
  await expect(applicants).toContainText('1 / 1 open · 0 offers pending')

  // A fresh offer to the second applicant is accepted and fills the seat.
  await page.getByRole('button', { name: 'Offer Bela Applicant', exact: true }).click()
  await page
    .getByRole('dialog', { name: 'Send 24-hour offer' })
    .getByRole('button', { name: 'Send 24-hour offer' })
    .click()
  await expect(offerOf(page, 'Bela Applicant')).toContainText('Pending')
  const pending = await data<{ applications: { offer: { id: string } }[] }>(
    await second.context.get('/api/student/applications'),
  )
  const offerId = pending.applications[0].offer.id
  // Only the student it was sent to can answer it.
  expect(
    (
      await first.context.post(`/api/student/offers/${offerId}/respond`, {
        data: { decision: 'accept' },
      })
    ).status(),
  ).toBe(404)
  expect(
    (
      await second.context.post(`/api/student/offers/${offerId}/respond`, {
        data: { decision: 'maybe' },
      })
    ).status(),
  ).toBe(400)
  const accepted = await second.context.post(`/api/student/offers/${offerId}/respond`, {
    data: { decision: 'accept' },
  })
  expect(accepted.ok()).toBe(true)
  expect(
    (
      await second.context.post(`/api/student/offers/${offerId}/respond`, {
        data: { decision: 'decline' },
      })
    ).status(),
  ).toBe(409)
  await page.reload()
  await expect(statusOf(page, 'Bela Applicant')).toHaveText('Enrolled')
  await expect(offerOf(page, 'Bela Applicant')).toHaveText('Accepted')
  await expect(applicants).toContainText('0 / 1 open')
  await expect(page.getByRole('button', { name: /^Offer / })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^(Screen|Decline) Bela/ })).toHaveCount(0)

  // With every seat filled nobody else can be offered a place or apply.
  const ashaId = (
    await data<{ applicants: { id: string; student: { name: string } }[] }>(
      await opening.faculty.get(base),
    )
  ).applicants.find((item) => item.student.name === 'Asha Applicant')!.id
  const full = await opening.faculty.post(`${base}/applicants/${ashaId}/offer`)
  expect(full.status()).toBe(409)
  expect(await error(full)).toBe('Every seat on this project is filled.')
  const third = await newStudent('Late Applicant')
  const refused = await third.context.post(`/api/student/projects/${opening.id}/apply`, {
    data: { ...applicationProfile(third), answers: ['Is there room?'] },
  })
  expect(refused.status()).toBe(409)
  // An enrolled student cannot apply to another opening in the same cycle.
  const another = await approvedOpening(1)
  const elsewhere = await second.context.post(`/api/student/projects/${another.id}/apply`, {
    data: { ...applicationProfile(second), answers: ['One more.'] },
  })
  expect(elsewhere.status()).toBe(409)
  expect(await error(elsewhere)).toContain('already enrolled')
})

test('mentors manage interview slots and admins read an opening without acting', async ({
  page,
}) => {
  const opening = await approvedOpening(2)
  const applicant = await newStudent('Chitra Applicant')
  await apply(applicant, opening.id)
  await signIn(page, FACULTY)
  await page.goto(`/portal/openings/${opening.id}`)
  await expect(page.getByText('No slots.')).toBeVisible()
  await page.getByRole('button', { name: 'Add slot' }).click()
  const dialog = page.getByRole('dialog', { name: 'Interview slot' })
  await dialog.getByRole('button', { name: 'Save slot' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Location and start are required.')

  await dialog.getByLabel('Mode').selectOption('online')
  await dialog.getByLabel('Meeting link').fill('not-a-link')
  await dialog.getByLabel('Starts').fill('2099-05-01T10:30')
  await dialog.getByRole('button', { name: 'Save slot' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Meeting link must be an https:// address.')
  await dialog.getByLabel('Meeting link').fill('https://meet.example.org/elc')
  await dialog.getByLabel('Starts').fill('2020-05-01T10:30')
  await dialog.getByRole('button', { name: 'Save slot' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Start time must be in the future.')
  await dialog.getByLabel('Starts').fill('2099-05-01T10:30')
  await dialog.getByRole('button', { name: 'Save slot' }).click()
  await expect(dialog).toBeHidden()
  const slots = page.getByRole('region', { name: 'Interview slots' }).last()
  const slot = slots.getByRole('row').filter({ hasText: 'https://meet.example.org/elc' })
  await expect(slot).toContainText('Online')
  await expect(slot).toContainText('0 / 1')

  // A booked slot cannot be removed, and a full one cannot be booked again.
  const detail = await data<{ slots: { id: string }[] }>(
    await opening.faculty.get(`/api/faculty/projects/${opening.id}`),
  )
  const slotId = detail.slots[0].id
  const booker = await newStudent('Dhruv Applicant')
  expect(
    (
      await booker.context.post(`/api/student/projects/${opening.id}/apply`, {
        data: { ...applicationProfile(booker), answers: ['I want to build things.'], slotId },
      })
    ).ok(),
  ).toBe(true)
  const latecomer = await newStudent('Esha Applicant')
  const fullSlot = await latecomer.context.post(`/api/student/projects/${opening.id}/apply`, {
    data: { ...applicationProfile(latecomer), answers: ['I want to build things.'], slotId },
  })
  expect(fullSlot.status()).toBe(409)
  expect(await error(fullSlot)).toBe('That interview slot is full or unavailable.')
  expect(
    (await opening.faculty.delete(`/api/faculty/projects/${opening.id}/slots/${slotId}`)).status(),
  ).toBe(409)
  await page.reload()
  await expect(slot).toContainText('1 / 1')
  await expect(page.getByRole('button', { name: /^Remove slot on/ })).toHaveCount(0)
  await expect(statusOf(page, 'Dhruv Applicant')).toHaveText('Interview booked')

  // A second, unbooked slot is removed from the page.
  await page.getByRole('button', { name: 'Add slot' }).click()
  await dialog.getByLabel('Location').fill('ELC Block B, Room 104')
  await dialog.getByLabel('Starts').fill('2099-06-01T09:00')
  await dialog.getByRole('button', { name: 'Save slot' }).click()
  await expect(dialog).toBeHidden()
  await expect(slots.getByRole('row').filter({ hasText: 'ELC Block B, Room 104' })).toBeVisible()
  await page.getByRole('button', { name: /^Remove slot on/ }).click()
  await expect(slots.getByRole('row').filter({ hasText: 'ELC Block B, Room 104' })).toHaveCount(0)

  // The admin sees the same applicants and slots, with no mentor controls.
  await page.context().clearCookies()
  await signIn(page, ADMIN)
  await page.goto(`/portal/openings/${opening.id}`)
  await expect(statusOf(page, 'Chitra Applicant')).toHaveText('Applied')
  await expect(slot).toBeVisible()
  await expect(page.getByRole('button', { name: 'Answers from Chitra Applicant' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^(Screen|Offer|Decline) / })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Add slot' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Record decision' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Messages' })).toBeVisible()
})

test('a student applies, books a slot and answers an offer', async ({ page }) => {
  const opening = await approvedOpening(2)
  const base = `/api/faculty/projects/${opening.id}`
  expect(
    (
      await opening.faculty.post(`${base}/slots`, {
        data: {
          mode: 'offline',
          locationOrUrl: 'ELC Block B, Room 104',
          startTime: '2099-05-01T10:30:00Z',
          durationMinutes: 20,
          capacity: 2,
        },
      })
    ).ok(),
  ).toBe(true)
  // Slot details are for signed-in people only.
  const anonymous = await page.request.get(`/api/projects?id=${opening.id}`)
  const outside = await data<{ projects: unknown[]; slots?: unknown[] }>(anonymous)
  expect(outside.projects).toHaveLength(1)
  expect(outside.slots).toBeUndefined()
  expect(JSON.stringify(outside)).not.toContain('@thapar.edu')

  const student = await newStudent('Farah Applicant')
  await signIn(page, student.email, student.name)
  await page.goto('/portal/openings')
  await page.getByRole('searchbox', { name: 'Search' }).fill(opening.title)
  const listed = row(page, opening.title)
  await expect(listed).toContainText('2 / 2 open')
  // Not applied yet: the application column is empty.
  await expect(listed.locator('.portal-badge')).toHaveCount(0)
  await listed.getByRole('link', { name: opening.title }).click()
  await expect(page).toHaveURL(new RegExp(`/portal/openings/${opening.id}$`))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(opening.title)
  await expect(page.getByRole('region', { name: 'Details' })).toContainText('Test Faculty One')
  await expect(page.getByText('Not applied.')).toBeVisible()
  // Applicants are never shown to a student.
  await expect(page.getByRole('heading', { name: 'Applicants' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Messages' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Apply' }).click()
  const dialog = page.getByRole('dialog', { name: 'Application' })
  // Contact details first; missing screening answers are still caught before submission.
  await dialog.getByLabel('Full Name').fill(student.name)
  await dialog.getByLabel('Phone Number').fill('9876543210')
  await dialog.getByLabel('Thapar Email ID').fill(student.email)
  await dialog.getByLabel('Skills').fill('Arduino, line sensors')
  await dialog.getByLabel('GitHub ID / Profile URL').fill('farah-applicant')
  await dialog.getByLabel('LinkedIn ID / Profile URL').fill('farah-applicant')
  await dialog.getByRole('button', { name: 'Submit application' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Answer all 1 screening questions.')
  await expect(dialog.getByLabel('Why this project?')).toBeFocused()
  await dialog.getByLabel('Why this project?').fill('I have built a line follower.')
  await dialog.getByLabel('Interview slot').selectOption({ index: 1 })
  await dialog.getByLabel(/^Resume/).setInputFiles({
    name: 'resume.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n%%EOF\n'),
  })
  await expect(dialog.getByText('Selected: resume.pdf')).toBeVisible()
  await dialog.getByRole('button', { name: 'Submit application' }).click()
  await expect(dialog).toBeHidden()
  const application = page.getByRole('region', { name: 'Application', exact: true })
  await expect(application.locator('.portal-badge')).toHaveText('Interview booked')
  await expect(application).toContainText('ELC Block B, Room 104')
  await expect(page.getByRole('button', { name: 'Apply' })).toHaveCount(0)

  // The mentor sees the answer and the booking, then sends an offer.
  const detail = await data<{
    slots: { bookedCount: number }[]
    applicants: { id: string; answers: string[]; status: string }[]
  }>(await opening.faculty.get(base))
  expect(detail.slots[0].bookedCount).toBe(1)
  expect(detail.applicants[0]).toMatchObject({
    answers: ['I have built a line follower.'],
    status: 'slot_booked',
  })
  expect(
    (await opening.faculty.post(`${base}/applicants/${detail.applicants[0].id}/offer`)).ok(),
  ).toBe(true)
  await page.reload()
  await expect(application).toContainText('Offer sent')
  await expect(application).toContainText('Expires')
  await page.getByRole('button', { name: 'Accept offer' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Offer accepted.' })).toBeVisible()
  await expect(application.locator('.portal-badge').first()).toHaveText('Enrolled')
  await expect(page.getByRole('button', { name: 'Accept offer' })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Details' })).toContainText('1 / 2 open')
  // An enrolled student joins the opening's message thread.
  await expect(page.getByRole('heading', { name: 'Messages' })).toBeVisible()

  await page.goto(`/portal/openings?q=${encodeURIComponent(opening.title)}`)
  await expect(row(page, opening.title).locator('.portal-badge')).toHaveText('Enrolled')

  // Another student declines an offer in the page; the seat stays open.
  const other = await newStudent('Gauri Applicant')
  const otherId = await apply(other, opening.id)
  expect((await opening.faculty.post(`${base}/applicants/${otherId}/offer`)).ok()).toBe(true)
  await page.context().clearCookies()
  await signIn(page, other.email, other.name)
  await page.goto(`/portal/openings/${opening.id}`)
  await page.getByRole('button', { name: 'Decline offer' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Offer declined.' })).toBeVisible()
  await expect(application.locator('.portal-badge').first()).toHaveText('Closed')
  await expect(application).toContainText('Declined')
  await expect(page.getByRole('region', { name: 'Details' })).toContainText('1 / 2 open')
  await expect(page.getByRole('button', { name: 'Apply' })).toHaveCount(0)
})

test('applications are refused after the application deadline', async ({ page }) => {
  const title = `Deadline ${unique()}`
  // The database's own calendar date, so the test does not depend on the time zone.
  const [{ today }] = await sql('SELECT CURRENT_DATE::text AS today')
  const faculty = await apiAs(FACULTY)
  const admin = await apiAs(ADMIN)
  const { id } = await data<{ id: string }>(
    await faculty.post('/api/faculty/projects', {
      data: {
        title,
        kind: 'hackathon',
        description: LONG_DESCRIPTION,
        department: 'Mechanical Engineering',
        seatsTotal: 2,
        applicationDeadline: today,
        screeningQuestions: ['Why this project?'],
      },
    }),
  )
  expect((await faculty.post(`/api/faculty/projects/${id}/submit`)).ok()).toBe(true)
  expect(
    (await admin.post(`/api/admin/projects/${id}/review`, { data: { decision: 'approve' } })).ok(),
  ).toBe(true)
  const answers = { data: { ...applicationProfile(), answers: ['I want to build things.'] } }

  // The wrong number of answers is refused before anything is recorded.
  const early = await newStudent('Hari Applicant')
  const short = await early.context.post(`/api/student/projects/${id}/apply`, {
    data: { answers: [] },
  })
  expect(short.status()).toBe(400)
  expect(await error(short)).toBe('Answer all 1 screening questions.')
  expect(
    (
      await early.context.post(`/api/student/projects/${id}/apply`, {
        data: { answers: 'not a list' },
      })
    ).status(),
  ).toBe(400)
  // On the deadline day itself applications are still accepted.
  expect((await early.context.post(`/api/student/projects/${id}/apply`, answers)).ok()).toBe(true)

  // The day after the deadline.
  await sql(`UPDATE projects SET application_deadline = CURRENT_DATE - 1 WHERE id = $1`, [id])
  const late = await newStudent('Isha Applicant')
  const refused = await late.context.post(`/api/student/projects/${id}/apply`, answers)
  expect(refused.status()).toBe(409)
  expect(await error(refused)).toBe('The application deadline for this opening has passed.')
  const listing = await data<{ projects: { applicationsOpen: boolean; seatsOpen: number }[] }>(
    await late.context.get(`/api/projects?id=${id}`),
  )
  expect(listing.projects[0]).toMatchObject({ applicationsOpen: false, seatsOpen: 2 })

  await signIn(page, late.email, late.name)
  await page.goto(`/portal/openings/${id}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(page.getByText('Applications closed.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Apply' })).toHaveCount(0)
  await page.goto(`/portal/openings?kind=hackathon&q=${encodeURIComponent(title)}`)
  await expect(row(page, title).locator('.portal-badge')).toHaveText('Closed')

  // Someone who applied in time keeps their application and can still be offered a seat.
  const kept = await data<{ applications: { status: string; project: { id: string } }[] }>(
    await early.context.get('/api/student/applications'),
  )
  expect(kept.applications.find((item) => item.project.id === id)?.status).toBe('submitted')
})

test('opening pages fit small screens and pass accessibility checks', async ({ page }) => {
  test.slow()
  const opening = await approvedOpening(2)
  expect(
    (
      await opening.faculty.post(`/api/faculty/projects/${opening.id}/slots`, {
        data: {
          mode: 'online',
          locationOrUrl: 'https://meet.example.org/elc-interviews',
          startTime: '2099-05-01T10:30:00Z',
          durationMinutes: 15,
          capacity: 3,
        },
      })
    ).ok(),
  ).toBe(true)
  const applicant = await newStudent('Jaya Applicant')
  const enquiryId = await apply(applicant, opening.id)
  expect(
    (
      await opening.faculty.post(
        `/api/faculty/projects/${opening.id}/applicants/${enquiryId}/offer`,
      )
    ).ok(),
  ).toBe(true)
  const awaiting = await data<{ id: string }>(
    await opening.faculty.post('/api/faculty/projects', {
      data: {
        title: `Awaiting review ${unique()}`,
        kind: 'event',
        description: LONG_DESCRIPTION,
        department: 'Mechanical Engineering',
        reward: 'ELC certificate',
        applicationDeadline: '2099-12-31',
        seatsTotal: 4,
        coMentorEmails: [CO_MENTOR],
        screeningQuestions: ['Why this project?', 'What have you built before?'],
      },
    }),
  )
  expect((await opening.faculty.post(`/api/faculty/projects/${awaiting.id}/submit`)).ok()).toBe(
    true,
  )
  const draft = await data<{ id: string }>(
    await opening.faculty.post('/api/faculty/projects', {
      data: { title: `Sweep draft ${unique()}`, seatsTotal: 2, screeningQuestions: ['Why?'] },
    }),
  )

  const unapplied = await approvedOpening(2)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [name, path, email] of [
    ['approved list', '/portal/openings', FACULTY],
    ['mine', '/portal/openings?view=mine', FACULTY],
    ['new opening', '/portal/openings/new', FACULTY],
    ['edit opening', `/portal/openings/${draft.id}/edit`, FACULTY],
    ['mentor opening', `/portal/openings/${opening.id}`, FACULTY],
    ['mentor draft', `/portal/openings/${draft.id}`, FACULTY],
    ['review queue', '/portal/openings/review', ADMIN],
    ['all reviewed', '/portal/openings/review?status=all', ADMIN],
    ['admin review', `/portal/openings/${awaiting.id}`, ADMIN],
    ['student list', '/portal/openings', applicant.email],
    ['student opening', `/portal/openings/${opening.id}`, applicant.email],
    ['student unapplied', `/portal/openings/${unapplied.id}`, applicant.email],
  ] as const) {
    await page.context().clearCookies()
    await signIn(page, email)
    await page.goto(path)
    await expect(page.locator('.portal-main h1')).toBeVisible()
    await expect(page.locator('.portal-loading')).toHaveCount(0)
    // Every page in this sweep must show real content, not a failure state.
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page.locator('.portal-table, .portal-form, .portal-facts').first()).toBeVisible()
    await expectResponsiveAndAccessible(page, name)
  }

  // Dialogs are part of the pages: check the application form on a phone.
  await page.goto(`/portal/openings/${unapplied.id}`)
  await page.setViewportSize({ width: 390, height: 1000 })
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page.getByRole('dialog', { name: 'Application' })).toBeVisible()
  await expectResponsiveAndAccessible(page, 'application dialog')
  // Escape closes the dialog and returns focus to the control that opened it.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Apply' })).toBeFocused()
})
