import { expect, request as playwrightRequest, test } from '@playwright/test'
import type { APIRequestContext } from '@playwright/test'
import {
  applicationProfile,
  ADMIN,
  API,
  CO_MENTOR,
  FACULTY,
  apiAs,
  approvedOpening,
  data,
  enrolledStudent,
  expectResponsiveAndAccessible,
  newStudent,
  signIn,
  unique,
} from './portal-helpers'

const NUMBER = /^ELC-\d{4}-[A-Z0-9]{8}$/
const LINKS = {
  posterUrl: 'https://example.org/poster.pdf',
  reportUrl: 'https://example.org/report.pdf',
  repoUrl: 'https://example.org/repository',
}

interface Certificate {
  id: string
  number: string
  status: string
  issueDate: string
}

interface PipelineRow {
  id: string
  status: string
  canCertify: boolean
  opening: { id: string; title: string }
  applicant: Record<string, unknown> & { id: string; name: string }
  deliverables: { posterUrl: string | null; reportUrl: string | null } | null
  certificate: Certificate | null
}

const studentName = () => `Asha ${unique()}`

/** An enrolled student on a new opening, optionally with deliverables and a certificate. */
async function scenario(stage: 'enrolled' | 'delivered' | 'certified' = 'enrolled') {
  const opening = await approvedOpening(2)
  const student = await enrolledStudent(opening.id, opening.faculty, studentName())
  let certificate: Certificate | null = null
  if (stage !== 'enrolled') {
    const saved = await student.context.put(`/api/pipeline/${student.enquiryId}/deliverables`, {
      data: LINKS,
    })
    expect(saved.ok()).toBe(true)
  }
  if (stage === 'certified') {
    const issued = await opening.admin.post(`/api/pipeline/${student.enquiryId}/certify`)
    expect(issued.ok()).toBe(true)
    certificate = await data<Certificate>(issued)
  }
  return { opening, student, certificate }
}

async function pipelineRows(context: APIRequestContext) {
  const response = await context.get('/api/pipeline')
  expect(response.ok()).toBe(true)
  return (await data<{ rows: PipelineRow[] }>(response)).rows
}

async function message(response: { json(): Promise<unknown> }) {
  return ((await response.json()) as { error: string }).error
}

test.describe('pipeline in the browser', () => {
  test('a student files deliverables, an admin certifies and the number verifies', async ({
    page,
  }) => {
    const { opening, student } = await scenario()

    await signIn(page, student.email, student.name)
    await page.goto('/portal/dashboard')
    const own = page.getByRole('row', { name: new RegExp(opening.title) })
    await expect(own.getByText('Enrolled', { exact: true })).toBeVisible()
    await expect(own.getByText('None', { exact: true })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Applicant' })).toHaveCount(0)

    await own.getByRole('button', { name: `Edit deliverables for ${opening.title}` }).click()
    const form = page.getByRole('dialog', { name: 'Deliverables' })
    await form.getByLabel('Poster link').fill('http://example.org/poster.pdf')
    await form.getByRole('button', { name: 'Save deliverables' }).click()
    await expect(form.getByRole('alert')).toHaveText('Poster link must be an https:// link.')
    await form.getByLabel('Poster link').fill(LINKS.posterUrl)
    await form.getByLabel('Report link').fill(LINKS.reportUrl)
    await form.getByLabel('Repository link').fill(LINKS.repoUrl)
    await form.getByRole('button', { name: 'Save deliverables' }).click()
    await expect(form).toBeHidden()
    await expect(own.getByRole('link', { name: `Poster, ${opening.title}` })).toHaveAttribute(
      'href',
      LINKS.posterUrl,
    )
    await expect(own.getByRole('link', { name: `Report, ${opening.title}` })).toHaveAttribute(
      'href',
      LINKS.reportUrl,
    )
    await expect(own.getByRole('link', { name: `Repository, ${opening.title}` })).toBeVisible()

    // Only an admin issues certificates; the lead mentor sees the row without the control.
    await signIn(page, FACULTY)
    await page.goto('/portal/dashboard?stage=enrolled')
    const mentorRow = page.getByRole('row', { name: new RegExp(student.name) })
    await expect(mentorRow).toBeVisible()
    await expect(mentorRow.getByRole('button', { name: `Certify ${student.name}` })).toHaveCount(0)

    await page.context().clearCookies()
    await signIn(page, ADMIN)
    await page.goto('/portal/dashboard?stage=enrolled')
    await expect(page.getByRole('button', { name: 'Enrolled', pressed: true })).toBeVisible()
    const applicant = page.getByRole('row', { name: new RegExp(student.name) })
    await applicant.getByRole('button', { name: `Certify ${student.name}` }).click()
    const confirm = page.getByRole('dialog', { name: 'Certify' })
    await expect(confirm.getByText(student.name)).toBeVisible()
    await confirm.getByRole('button', { name: 'Issue certificate' }).click()
    await expect(confirm).toBeHidden()
    // Certified rows leave the "Enrolled" view.
    await expect(applicant).toHaveCount(0)

    await page.goto('/portal/dashboard?stage=certified')
    const certified = page.getByRole('row', { name: new RegExp(student.name) })
    const numberLink = certified.getByRole('link', { name: /^ELC-\d{4}-/ })
    const number = (await numberLink.textContent()) ?? ''
    expect(number).toMatch(NUMBER)
    await expect(certified.getByRole('button', { name: /Certify/ })).toHaveCount(0)

    await numberLink.click()
    await expect(page).toHaveURL(new RegExp(`/verify/${number}$`))
    const result = page.locator('.verify-result')
    await expect(result.getByRole('heading', { name: 'Valid certificate' })).toBeVisible()
    await expect(result).toContainText(student.name)
    await expect(result).toContainText(opening.title)
    await expect(result).toContainText(number)
    await expect(page.locator('main')).not.toContainText(student.email)

    // The student now sees the certificate and can no longer edit deliverables.
    await signIn(page, student.email, student.name)
    await page.goto('/portal/dashboard')
    const done = page.getByRole('row', { name: new RegExp(opening.title) })
    await expect(done.getByRole('link', { name: number })).toBeVisible()
    await expect(done.getByRole('button', { name: /Edit deliverables/ })).toHaveCount(0)
    await page.goto('/portal/certificates')
    await expect(page.getByRole('row', { name: new RegExp(number) })).toContainText(opening.title)
    await expect(page.getByRole('link', { name: 'Export CSV' })).toHaveCount(0)
  })

  test('a student declines one offer and accepts another from the pipeline', async ({ page }) => {
    const declined = await approvedOpening(1)
    const accepted = await approvedOpening(1)
    const student = await newStudent(studentName())
    for (const opening of [declined, accepted]) {
      const applied = await data<{ id: string }>(
        await student.context.post(`/api/student/projects/${opening.id}/apply`, {
          data: { ...applicationProfile(student), answers: ['I want to build things.'] },
        }),
      )
      expect(
        (
          await opening.faculty.post(
            `/api/faculty/projects/${opening.id}/applicants/${applied.id}/offer`,
          )
        ).ok(),
      ).toBe(true)
    }

    await signIn(page, FACULTY)
    await page.goto('/portal/dashboard')
    await page.getByRole('button', { name: 'Needs screening', exact: true }).click()
    await expect(page.getByRole('row', { name: new RegExp(accepted.title) })).toHaveCount(0)
    await page.getByRole('button', { name: 'Awaiting student response', exact: true }).click()
    await expect(page.getByRole('row', { name: new RegExp(accepted.title) })).toContainText(
      'Offer sent',
    )

    await signIn(page, student.email, student.name)
    await page.goto('/portal/dashboard')
    const first = page.getByRole('row', { name: new RegExp(declined.title) })
    const second = page.getByRole('row', { name: new RegExp(accepted.title) })
    await expect(first.getByText('Offer sent')).toBeVisible()
    await expect(first.getByText(/^Expires /)).toBeVisible()

    await first.getByRole('button', { name: `Decline offer for ${declined.title}` }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Offer declined.' })).toBeVisible()
    await expect(first.getByText('Closed', { exact: true })).toBeVisible()
    // Only the record's Details button remains on a closed application.
    await expect(first.getByRole('button')).toHaveText(['Details'])

    await second.getByRole('button', { name: `Accept offer for ${accepted.title}` }).click()
    await expect(
      page.getByRole('status').filter({ hasText: `Enrolled on ${accepted.title}.` }),
    ).toBeVisible()
    await expect(second.getByText('Enrolled', { exact: true })).toBeVisible()
    await expect(
      second.getByRole('button', { name: `Edit deliverables for ${accepted.title}` }),
    ).toBeVisible()

    // The stage filter lives in the URL and survives a reload.
    await page.getByRole('button', { name: 'Enrolled', exact: true }).click()
    await expect(page).toHaveURL(/stage=enrolled/)
    await page.reload()
    await expect(page.getByRole('row', { name: new RegExp(accepted.title) })).toBeVisible()
    await expect(page.getByRole('row', { name: new RegExp(declined.title) })).toHaveCount(0)
  })

  test('staff search the cohort and an admin revokes a certificate', async ({ page }) => {
    const { opening, student, certificate } = await scenario('certified')
    const number = certificate!.number

    await signIn(page, ADMIN)
    await page.goto(`/portal/dashboard?tab=cohort&q=${encodeURIComponent(student.name)}`)
    const cohort = page.getByRole('table')
    await expect(cohort.getByRole('row')).toHaveCount(2)
    const enrolled = cohort.getByRole('row', { name: new RegExp(student.name) })
    await expect(enrolled).toContainText(opening.title)
    await expect(enrolled.getByRole('link', { name: number })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Export CSV' })).toHaveAttribute(
      'href',
      `/api/cohort.csv?q=${encodeURIComponent(student.name)}`,
    )
    await page.getByLabel('Search cohort').fill(`no-such-student-${unique()}`)
    await expect(page.getByText('No enrolled students.')).toBeVisible()
    await page.getByLabel('Search cohort').fill(opening.title)
    await expect(page).toHaveURL(/q=Opening/)
    await expect(cohort.getByRole('row', { name: new RegExp(student.name) })).toBeVisible()

    await page.goto(`/portal/certificates?q=${number}`)
    const row = page.getByRole('row', { name: new RegExp(number) })
    await expect(row.getByText('Confirmed', { exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Export CSV' })).toHaveAttribute(
      'href',
      `/api/certificates.csv?q=${number}`,
    )
    await row.getByRole('button', { name: `Revoke ${number}` }).click()
    const form = page.getByRole('dialog', { name: 'Revoke certificate' })
    await form.getByRole('button', { name: 'Revoke certificate' }).click()
    await expect(form.getByRole('alert')).toHaveText('Reason is required.')
    await form.getByLabel('Reason').fill('Issued to the wrong student.')
    await form.getByRole('button', { name: 'Revoke certificate' }).click()
    await expect(form).toBeHidden()
    await expect(row.getByText('Revoked', { exact: true })).toBeVisible()
    await expect(row).toContainText('Issued to the wrong student.')
    await expect(row.getByRole('button', { name: /Revoke/ })).toHaveCount(0)

    await page.getByRole('button', { name: 'Confirmed', exact: true }).click()
    await expect(page).toHaveURL(/status=confirmed/)
    await expect(page.getByText('No certificates.')).toBeVisible()

    await page.goto(`/verify/${number}`)
    const result = page.locator('.verify-result')
    await expect(result.getByRole('heading', { name: 'Certificate revoked' })).toBeVisible()
    await expect(result).not.toContainText(student.name)
  })

  test('a student has no cohort registry', async ({ page }) => {
    const student = await newStudent(studentName())
    await signIn(page, student.email, student.name)
    // The view is not offered to students, a direct link falls back to their pipeline,
    // and the API refuses the data.
    await page.goto('/portal/dashboard?tab=cohort')
    const views = page.getByRole('navigation', { name: 'Dashboard views' })
    await expect(views.getByRole('link')).toHaveText(['Pipeline', 'Attendance', 'Schedule'])
    await expect(page.getByText('No applications.')).toBeVisible()
    expect((await student.context.get('/api/cohort')).status()).toBe(403)
  })

  test('the public check takes a number without signing in', async ({ page }) => {
    const { opening, student, certificate } = await scenario('certified')
    const missing = `ELC-2020-${unique().toUpperCase()}`

    await page.goto('/verify')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Certificate verification')
    await page.getByRole('button', { name: 'Verify' }).click()
    await expect(page.getByRole('alert')).toContainText('Enter the full certificate number')
    await expect(page).toHaveURL(/\/verify$/)

    await page.getByLabel('Certificate number').fill(missing.toLowerCase())
    await page.getByRole('button', { name: 'Verify' }).click()
    await expect(page).toHaveURL(new RegExp(`/verify/${missing}$`))
    const result = page.locator('.verify-result')
    await expect(result.getByRole('heading', { name: 'Certificate not found' })).toBeVisible()
    await expect(result).toContainText(missing)

    await page.getByLabel('Certificate number').fill(`  ${certificate!.number.toLowerCase()} `)
    await page.getByRole('button', { name: 'Verify' }).click()
    await expect(result.getByRole('heading', { name: 'Valid certificate' })).toBeVisible()
    await expect(result).toContainText(student.name)
    await expect(result).toContainText(opening.title)
    await expect(page.getByLabel('Certificate number')).toHaveValue(certificate!.number)
  })

  test('an admin filters rows ready to certify and works from the record sheet', async ({
    page,
  }) => {
    const ready = await scenario('delivered')
    const waiting = await scenario('enrolled')

    // Faculty do not issue certificates, so they have no ready filter, even by URL.
    await signIn(page, FACULTY)
    await page.goto('/portal/dashboard?stage=ready')
    await expect(page.getByRole('button', { name: 'Ready to certify' })).toHaveCount(0)
    await expect(page.getByRole('row', { name: new RegExp(waiting.student.name) })).toBeVisible()

    await page.context().clearCookies()
    await signIn(page, ADMIN)
    await page.goto('/portal/dashboard')
    const readyRow = page.getByRole('row', { name: new RegExp(ready.student.name) })
    await expect(readyRow).toHaveAttribute('data-ready', 'true')
    await expect(
      page.getByRole('row', { name: new RegExp(waiting.student.name) }),
    ).not.toHaveAttribute('data-ready')
    await expect(page.getByRole('columnheader', { name: 'Actions' })).toHaveCount(0)

    // Exact: the overview's "Show applications ready to certify" shortcut also matches by substring.
    await page.getByRole('button', { name: 'Ready to certify', exact: true }).click()
    await expect(page).toHaveURL(/stage=ready/)
    await expect(readyRow).toBeVisible()
    await expect(page.getByRole('row', { name: new RegExp(waiting.student.name) })).toHaveCount(0)

    // A click anywhere outside the row's links opens the record; the Details button does too.
    await readyRow.getByText(/^Applied /).click()
    const sheet = page.getByRole('dialog', { name: ready.student.name })
    await expect(sheet.getByText(ready.opening.title)).toBeVisible()
    await expect(sheet.getByRole('link', { name: `Poster, ${ready.student.name}` })).toBeVisible()
    await sheet.getByRole('button', { name: 'Close' }).click()
    await expect(sheet).toBeHidden()

    await readyRow.getByRole('button', { name: `Details for ${ready.student.name}` }).click()
    await sheet.getByRole('button', { name: `Certify ${ready.student.name}` }).click()
    const confirm = page.getByRole('dialog', { name: 'Certify' })
    await confirm.getByRole('button', { name: 'Issue certificate' }).click()
    await expect(confirm).toBeHidden()
    await expect(readyRow).toHaveCount(0)

    // Students keep the Mentor column and never see the staff-only filter, even by URL.
    await signIn(page, ready.student.email, ready.student.name)
    await page.goto('/portal/dashboard?stage=ready')
    await expect(page.getByRole('columnheader', { name: 'Mentor' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Ready to certify' })).toHaveCount(0)
    await expect(page.getByRole('row', { name: new RegExp(ready.opening.title) })).toBeVisible()
  })

  test('pipeline pages are responsive and accessible', async ({ page }) => {
    test.slow()
    const { student, certificate } = await scenario('certified')
    await scenario('delivered')

    await signIn(page, student.email, student.name)
    await page.goto('/portal/dashboard')
    await expect(page.getByRole('link', { name: certificate!.number })).toBeVisible()
    await expectResponsiveAndAccessible(page, 'student pipeline')

    await signIn(page, ADMIN)
    await page.goto('/portal/dashboard')
    await expect(page.getByRole('button', { name: /^Certify / }).first()).toBeVisible()
    await expectResponsiveAndAccessible(page, 'admin pipeline')
    await page
      .getByRole('button', { name: /^Certify / })
      .first()
      .click()
    await expect(page.getByRole('dialog', { name: 'Certify' })).toBeVisible()
    await expectResponsiveAndAccessible(page, 'certify dialog')

    await page.goto('/portal/dashboard?tab=cohort')
    await expect(page.getByRole('table')).toBeVisible()
    await expectResponsiveAndAccessible(page, 'cohort')

    await page.goto('/portal/certificates')
    await expect(page.getByRole('table')).toBeVisible()
    await expectResponsiveAndAccessible(page, 'certificates')
    await page
      .getByRole('button', { name: /^Revoke / })
      .first()
      .click()
    await expect(page.getByRole('dialog', { name: 'Revoke certificate' })).toBeVisible()
    await expectResponsiveAndAccessible(page, 'revoke dialog')

    await page.goto(`/verify/${certificate!.number}`)
    await expect(page.getByRole('heading', { name: 'Valid certificate' })).toBeVisible()
    await expectResponsiveAndAccessible(page, 'verify')
  })
})

test.describe('pipeline API', () => {
  test('pipeline rows are limited to what the caller may see', async () => {
    const { opening, student } = await scenario('delivered')
    const other = await scenario()
    const coMentor = await apiAs(CO_MENTOR)
    const anonymous = await playwrightRequest.newContext({ baseURL: API })

    expect((await anonymous.get('/api/pipeline')).status()).toBe(401)

    const own = await pipelineRows(student.context)
    expect(own.map((row) => row.id)).toEqual([student.enquiryId])
    expect(own[0]).toMatchObject({
      status: 'enrolled',
      canCertify: false,
      opening: { id: opening.id, title: opening.title },
      applicant: { id: student.id, name: student.name },
      deliverables: { posterUrl: LINKS.posterUrl, reportUrl: LINKS.reportUrl },
      certificate: null,
    })
    for (const field of ['email', 'cgpa', 'rollNumber', 'phone', 'hostel'])
      expect(own[0].applicant).not.toHaveProperty(field)

    // Faculty see their openings' rows but only an admin can certify.
    const lead = await pipelineRows(opening.faculty)
    expect(lead.find((row) => row.id === student.enquiryId)?.canCertify).toBe(false)
    expect(lead.some((row) => row.id === other.student.enquiryId)).toBe(true)

    const co = await pipelineRows(coMentor)
    expect(co.find((row) => row.id === student.enquiryId)?.canCertify).toBe(false)

    const all = await pipelineRows(opening.admin)
    expect(all.find((row) => row.id === other.student.enquiryId)?.canCertify).toBe(true)
  })

  test('deliverables are refused for the wrong person, state or input', async () => {
    const { opening, student } = await scenario()
    const path = `/api/pipeline/${student.enquiryId}/deliverables`
    const anonymous = await playwrightRequest.newContext({ baseURL: API })

    expect((await anonymous.put(path, { data: LINKS })).status()).toBe(401)
    expect((await opening.faculty.put(path, { data: LINKS })).status()).toBe(403)
    expect((await opening.admin.put(path, { data: LINKS })).status()).toBe(403)

    const stranger = await newStudent()
    expect((await stranger.context.put(path, { data: LINKS })).status()).toBe(404)
    expect(
      (
        await student.context.put('/api/pipeline/enq_missing/deliverables', { data: LINKS })
      ).status(),
    ).toBe(404)

    // Applied but not enrolled.
    const second = await approvedOpening(1)
    const applied = await data<{ id: string }>(
      await stranger.context.post(`/api/student/projects/${second.id}/apply`, {
        data: { ...applicationProfile(stranger), answers: ['I want to build things.'] },
      }),
    )
    const early = await stranger.context.put(`/api/pipeline/${applied.id}/deliverables`, {
      data: LINKS,
    })
    expect(early.status()).toBe(409)

    for (const [body, error] of [
      [
        { ...LINKS, posterUrl: 'http://example.org/p.pdf' },
        'Poster link must be an https:// link.',
      ],
      [{ ...LINKS, reportUrl: 'javascript:alert(1)' }, 'Report link must be an https:// link.'],
      [{ ...LINKS, repoUrl: 'https://' }, 'Repository link must be an https:// link.'],
      [{ ...LINKS, posterUrl: 42 }, 'Poster link must be text.'],
      [
        { ...LINKS, reportUrl: `https://example.org/${'a'.repeat(500)}` },
        'Report link must be at most 500 characters.',
      ],
    ] as const) {
      const refused = await student.context.put(path, { data: body })
      expect(refused.status()).toBe(400)
      expect(await message(refused)).toBe(error)
    }
    expect((await pipelineRows(student.context))[0].deliverables).toBeNull()

    // A partial save is allowed and replaces the previous links.
    expect((await student.context.put(path, { data: LINKS })).ok()).toBe(true)
    expect((await student.context.put(path, { data: { posterUrl: LINKS.posterUrl } })).ok()).toBe(
      true,
    )
    expect((await pipelineRows(student.context))[0].deliverables).toMatchObject({
      posterUrl: LINKS.posterUrl,
      reportUrl: null,
    })

    // Locked once certified.
    expect((await student.context.put(path, { data: LINKS })).ok()).toBe(true)
    expect((await opening.admin.post(`/api/pipeline/${student.enquiryId}/certify`)).ok()).toBe(true)
    const locked = await student.context.put(path, { data: LINKS })
    expect(locked.status()).toBe(409)
    expect(await message(locked)).toBe('Deliverables are locked after certification.')
  })

  test('certification needs an admin, enrolment and both documents', async () => {
    const { opening, student } = await scenario()
    const path = `/api/pipeline/${student.enquiryId}/certify`
    const coMentor = await apiAs(CO_MENTOR)
    const anonymous = await playwrightRequest.newContext({ baseURL: API })

    expect((await anonymous.post(path)).status()).toBe(401)
    expect((await student.context.post(path)).status()).toBe(403)
    // Neither a co-mentor nor the lead mentor may issue a certificate.
    expect((await coMentor.post(path)).status()).toBe(403)
    expect((await opening.faculty.post(path)).status()).toBe(403)
    expect((await opening.admin.post('/api/pipeline/enq_missing/certify')).status()).toBe(404)

    // Applied but not enrolled.
    const applicant = await newStudent()
    const applied = await data<{ id: string }>(
      await applicant.context.post(`/api/student/projects/${opening.id}/apply`, {
        data: { ...applicationProfile(applicant), answers: ['I want to build things.'] },
      }),
    )
    const early = await opening.admin.post(`/api/pipeline/${applied.id}/certify`)
    expect(early.status()).toBe(409)
    expect(await message(early)).toBe('Only an enrolled student can be certified.')

    const empty = await opening.admin.post(path)
    expect(empty.status()).toBe(409)
    expect(await message(empty)).toBe('A poster and a report are needed before certification.')
    await student.context.put(`/api/pipeline/${student.enquiryId}/deliverables`, {
      data: { posterUrl: LINKS.posterUrl },
    })
    expect((await opening.admin.post(path)).status()).toBe(409)
    expect((await pipelineRows(student.context))[0].certificate).toBeNull()

    await student.context.put(`/api/pipeline/${student.enquiryId}/deliverables`, { data: LINKS })
    const issued = await opening.admin.post(path)
    expect(issued.ok()).toBe(true)
    const certificate = await data<Certificate>(issued)
    expect(certificate.number).toMatch(NUMBER)
    expect(certificate.number.slice(4, 8)).toBe(String(new Date().getUTCFullYear()))
    expect(certificate.status).toBe('confirmed')

    const again = await opening.admin.post(path)
    expect(again.status()).toBe(409)
    expect(await message(again)).toBe('This student is already certified.')
    expect((await pipelineRows(student.context))[0].certificate).toMatchObject({
      id: certificate.id,
      number: certificate.number,
      status: 'confirmed',
    })

    const audit = await data<{ entries?: unknown; logs?: unknown }>(
      await opening.admin.get('/api/admin/audit'),
    )
    expect(JSON.stringify(audit)).toContain(certificate.number)
  })

  test('revocation is admin-only, needs a reason and stops verification', async () => {
    const { opening, student, certificate } = await scenario('certified')
    const path = `/api/certificates/${certificate!.id}/revoke`
    const reason = { reason: 'Issued to the wrong student.' }
    const anonymous = await playwrightRequest.newContext({ baseURL: API })

    const valid = await anonymous.get(`/api/verify/${certificate!.number}`)
    expect(valid.ok()).toBe(true)
    const shown = await data<Record<string, unknown>>(valid)
    expect(shown).toMatchObject({
      valid: true,
      certificateNumber: certificate!.number,
      studentName: student.name,
      projectTitle: opening.title,
    })
    expect(Object.keys(shown).sort()).toEqual([
      'certificateNumber',
      'issueDate',
      'mentorName',
      'projectNumber',
      'projectTitle',
      'status',
      'studentName',
      'valid',
    ])
    expect(JSON.stringify(shown)).not.toContain(student.email)
    // Numbers are matched without regard to case.
    expect((await anonymous.get(`/api/verify/${certificate!.number.toLowerCase()}`)).ok()).toBe(
      true,
    )

    expect((await anonymous.post(path, { data: reason })).status()).toBe(401)
    expect((await student.context.post(path, { data: reason })).status()).toBe(403)
    expect((await opening.faculty.post(path, { data: reason })).status()).toBe(403)
    const noReason = await opening.admin.post(path, { data: {} })
    expect(noReason.status()).toBe(400)
    expect(await message(noReason)).toBe('Reason is required.')
    expect((await opening.admin.post(path, { data: { reason: 'no' } })).status()).toBe(400)
    expect(
      (await opening.admin.post('/api/certificates/crt_missing/revoke', { data: reason })).status(),
    ).toBe(404)
    expect((await anonymous.get(`/api/verify/${certificate!.number}`)).ok()).toBe(true)

    expect((await opening.admin.post(path, { data: reason })).ok()).toBe(true)
    const again = await opening.admin.post(path, { data: reason })
    expect(again.status()).toBe(409)
    expect(await message(again)).toBe('This certificate is already revoked.')

    const revoked = await data<Record<string, unknown>>(
      await anonymous.get(`/api/verify/${certificate!.number}`),
    )
    expect(revoked).toMatchObject({
      valid: false,
      status: 'revoked',
      certificateNumber: certificate!.number,
    })
    expect(revoked).not.toHaveProperty('studentName')
    expect(revoked).not.toHaveProperty('projectTitle')

    const own = await data<{ rows: { number: string; status: string; revokeReason: string }[] }>(
      await student.context.get('/api/certificates'),
    )
    expect(own.rows).toEqual([
      expect.objectContaining({
        number: certificate!.number,
        status: 'revoked',
        revokeReason: reason.reason,
      }),
    ])

    // Certifying again reissues under a new number; the revoked number never verifies again.
    const reissued = await data<Certificate>(
      await opening.admin.post(`/api/pipeline/${student.enquiryId}/certify`),
    )
    expect(reissued.number).toMatch(NUMBER)
    expect(reissued.number).not.toBe(certificate!.number)
    expect((await anonymous.get(`/api/verify/${certificate!.number}`)).status()).toBe(404)
    expect((await anonymous.get(`/api/verify/${reissued.number}`)).ok()).toBe(true)
  })

  test('public verification refuses unknown and malformed numbers', async () => {
    const anonymous = await playwrightRequest.newContext({ baseURL: API })
    for (const number of [`ELC-2020-${unique().toUpperCase()}`, 'ELC', '%25', 'a'.repeat(80)]) {
      const response = await anonymous.get(`/api/verify/${number}`)
      expect(response.status(), number).toBe(404)
      expect(await message(response)).toBe('Certificate not found.')
    }
    expect((await anonymous.get('/api/verify/%E0%A4%A')).status()).toBe(404)
  })

  test('registries are staff-only, searchable and exportable', async () => {
    const { opening, student, certificate } = await scenario('certified')
    const waiting = await scenario()
    const anonymous = await playwrightRequest.newContext({ baseURL: API })
    const search = `?q=${encodeURIComponent(student.name)}`

    for (const path of ['/api/cohort', '/api/cohort.csv', '/api/certificates.csv']) {
      expect((await anonymous.get(path)).status(), path).toBe(401)
      expect((await student.context.get(path)).status(), path).toBe(403)
    }
    expect((await anonymous.get('/api/certificates')).status()).toBe(401)

    const cohort = await data<{ rows: Record<string, unknown>[] }>(
      await opening.faculty.get(`/api/cohort${search}`),
    )
    expect(cohort.rows).toEqual([
      expect.objectContaining({
        enquiryId: student.enquiryId,
        studentName: student.name,
        openingTitle: opening.title,
        certificateNumber: certificate!.number,
        certificateStatus: 'confirmed',
      }),
    ])
    for (const field of ['email', 'cgpa', 'rollNumber', 'phone', 'hostel'])
      expect(cohort.rows[0]).not.toHaveProperty(field)

    const everyone = await data<{
      rows: { enquiryId: string; certificateNumber: string | null }[]
    }>(await opening.admin.get('/api/cohort'))
    expect(
      everyone.rows.find((row) => row.enquiryId === waiting.student.enquiryId)?.certificateNumber,
    ).toBeNull()
    // Every word must match, and LIKE wildcards are literal.
    const narrowed = await opening.admin.get(
      `/api/cohort?q=${encodeURIComponent(`${student.name} no-such-word`)}`,
    )
    expect((await data<{ rows: unknown[] }>(narrowed)).rows).toEqual([])
    expect(
      (await data<{ rows: unknown[] }>(await opening.admin.get('/api/cohort?q=%25%25%25'))).rows,
    ).toEqual([])

    const csv = await opening.admin.get(`/api/cohort.csv${search}`)
    expect(csv.headers()['content-type']).toContain('text/csv')
    expect(csv.headers()['content-disposition']).toContain('elc-cohort.csv')
    const lines = (await csv.text()).trim().split('\r\n')
    expect(lines[0]).toBe(
      'serial,student,branch,opening,opening_number,mentor,certificate_number,certificate_status,issue_date',
    )
    expect(lines).toHaveLength(2)
    expect(lines[1]).toContain(student.name)
    expect(lines[1]).toContain(certificate!.number)

    const staffList = await data<{ rows: { number: string }[] }>(
      await opening.faculty.get('/api/certificates'),
    )
    expect(staffList.rows.some((row) => row.number === certificate!.number)).toBe(true)
    const ownList = await data<{ rows: { number: string }[] }>(
      await student.context.get('/api/certificates'),
    )
    expect(ownList.rows.map((row) => row.number)).toEqual([certificate!.number])
    const none = await data<{ rows: unknown[] }>(
      await waiting.student.context.get('/api/certificates'),
    )
    expect(none.rows).toEqual([])

    const certificatesCsv = await opening.faculty.get(`/api/certificates.csv${search}`)
    expect(certificatesCsv.headers()['content-type']).toContain('text/csv')
    const certificateLines = (await certificatesCsv.text()).trim().split('\r\n')
    expect(certificateLines).toHaveLength(2)
    expect(certificateLines[1]).toContain(certificate!.number)
    expect(certificateLines[1]).toContain(student.name)
  })
})
