import { expect, request as playwrightRequest, test } from '@playwright/test'
import type { APIRequestContext, Page } from '@playwright/test'
import {
  ADMIN,
  API,
  CO_MENTOR,
  FACULTY,
  LONG_DESCRIPTION,
  apiAs,
  approvedOpening,
  data,
  enrolledStudent,
  expectResponsiveAndAccessible,
  newStudent,
  signIn,
  unique,
} from './portal-helpers'

const pad = (value: number) => String(value).padStart(2, '0')

/** A 'YYYY-MM-DD' date `days` before today (UTC), which is never in the future in India. */
function daysAgo(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)
}

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000)

/** A `datetime-local` value in the browser's (and this process's) time zone. */
function localInput(when: Date) {
  return (
    `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}` +
    `T${pad(when.getHours())}:${pad(when.getMinutes())}`
  )
}

async function userId(context: APIRequestContext) {
  return (await data<{ user: { id: string } }>(await context.get('/api/auth/me'))).user.id
}

async function errorOf(response: { json(): Promise<unknown> }) {
  return ((await response.json()) as { error: string }).error
}

interface SessionRow {
  id: string
  studentId: string
  projectId: string
  hours: number
  status: string
}

interface MeetingRow {
  id: string
  status: string
  agenda: string
  facultyId: string
  studentId: string
  projectId: string | null
}

const stat = (page: Page, label: string) =>
  page.locator('dl.portal-stats > div').filter({ hasText: label }).locator('dd')

test.describe('lab attendance', () => {
  test('a mentor logs, filters, corrects and deletes sessions; the student sees their log', async ({
    page,
  }) => {
    const opening = await approvedOpening(2)
    const student = await enrolledStudent(opening.id, opening.faculty, `Lab Student ${unique()}`)
    const note = `Bench work ${unique()}`

    await signIn(page, FACULTY)
    await page.goto('/portal/dashboard?tab=attendance')
    await page.getByRole('button', { name: 'Log session' }).click()
    const create = page.getByRole('dialog', { name: 'Log session' })
    await create.getByLabel('Opening').selectOption(opening.id)
    await expect(create.getByLabel('Student')).toHaveValue(student.id)
    await create.getByLabel('Date').fill(daysAgo(1))
    await create.getByLabel('Hours').fill('3.5')
    await create.getByLabel('Notes').fill(note)
    await create.getByRole('button', { name: 'Log session' }).click()
    await expect(page.getByText('Session logged.')).toBeVisible()
    await expect(create).toBeHidden()

    // The filters live in the URL and the totals describe the rows in view.
    await page.getByLabel('Opening').selectOption(opening.id)
    await expect(page).toHaveURL(new RegExp(`opening=${opening.id}`))
    const row = page.getByRole('row').filter({ hasText: note })
    await expect(row).toContainText(student.name)
    await expect(row).toContainText(opening.title)
    await expect(row).toContainText('3.5')
    await expect(row).toContainText('Present')
    await expect(row).toContainText('Test Faculty One')
    await expect(stat(page, 'Hours')).toHaveText('3.5')
    await expect(stat(page, 'Sessions')).toHaveText('1')
    await expect(stat(page, 'Attendance rate')).toContainText('100%')

    // A second, absent session logged by the co-mentor changes the rate.
    const coMentor = await apiAs(CO_MENTOR)
    const absent = await coMentor.post('/api/attendance', {
      data: {
        projectId: opening.id,
        studentId: student.id,
        date: daysAgo(2),
        status: 'absent',
        hours: 5,
        notes: '',
      },
    })
    expect(absent.ok()).toBe(true)
    await page.reload()
    await expect(stat(page, 'Sessions')).toHaveText('2')
    // An absence never counts hours, whatever was sent.
    await expect(stat(page, 'Hours')).toHaveText('3.5')
    await expect(stat(page, 'Attendance rate')).toContainText('50%')
    await expect(stat(page, 'Attendance rate')).toContainText('1 / 2 present')

    await page
      .getByRole('group', { name: 'Status' })
      .getByRole('button', { name: 'Absent' })
      .click()
    await expect(page).toHaveURL(/presence=absent/)
    await expect(stat(page, 'Sessions')).toHaveText('1')
    await expect(page.getByRole('row').filter({ hasText: note })).toHaveCount(0)
    await page.reload()
    await expect(
      page.getByRole('group', { name: 'Status' }).getByRole('button', { name: 'Absent' }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(stat(page, 'Sessions')).toHaveText('1')
    await page.getByRole('group', { name: 'Status' }).getByRole('button', { name: 'All' }).click()
    await expect(page).not.toHaveURL(/presence=/)

    await page.getByLabel('Search').fill(note)
    await expect(page).toHaveURL(/find=/)
    await expect(stat(page, 'Sessions')).toHaveText('1')

    // Correct the session; the server refuses a clash with the other date, then accepts.
    await row.getByRole('button', { name: new RegExp(`Edit session for ${student.name}`) }).click()
    const edit = page.getByRole('dialog', { name: 'Edit session' })
    await edit.getByLabel('Date').fill(daysAgo(2))
    await edit.getByRole('button', { name: 'Save' }).click()
    await expect(edit.getByRole('alert')).toHaveText(
      'A session is already logged for this student on that date.',
    )
    await edit.getByLabel('Date').fill(daysAgo(3))
    await edit.getByLabel('Hours').fill('2.25')
    await edit.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Session updated.')).toBeVisible()
    await expect(row).toContainText('2.25')
    await expect(stat(page, 'Hours')).toHaveText('2.25')

    // The student sees their own log without the staff controls.
    await signIn(page, student.email, student.name)
    await page.goto('/portal/dashboard?tab=attendance')
    await expect(page.getByRole('row').filter({ hasText: note })).toBeVisible()
    await expect(stat(page, 'Sessions')).toHaveText('2')
    await expect(stat(page, 'Hours')).toHaveText('2.25')
    await expect(page.getByRole('button', { name: 'Log session' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Edit session/ })).toHaveCount(0)
    await expect(page.getByRole('columnheader', { name: 'Student' })).toHaveCount(0)

    // The mentor deletes the session from its dialog.
    await signIn(page, FACULTY)
    await page.goto(`/portal/dashboard?tab=attendance&opening=${opening.id}`)
    await page
      .getByRole('row')
      .filter({ hasText: note })
      .getByRole('button', { name: /Edit session/ })
      .click()
    await page
      .getByRole('dialog', { name: 'Edit session' })
      .getByRole('button', { name: new RegExp(`Delete session for ${student.name}`) })
      .click()
    await expect(page.getByText('Session deleted.')).toBeVisible()
    await expect(page.getByRole('row').filter({ hasText: note })).toHaveCount(0)
    await expect(stat(page, 'Sessions')).toHaveText('1')
  })

  test('the API refuses the wrong role, other mentors, wrong states and invalid input', async () => {
    const opening = await approvedOpening(2)
    const student = await enrolledStudent(opening.id, opening.faculty)
    const outsider = await newStudent('Not Enrolled')
    const outsiderId = await userId(outsider.context)
    const body = {
      projectId: opening.id,
      studentId: student.id,
      date: daysAgo(1),
      hours: 4,
      status: 'present',
      notes: 'Assembly',
    }

    const anonymous = await playwrightRequest.newContext({ baseURL: API })
    expect((await anonymous.get('/api/attendance')).status()).toBe(401)
    expect((await student.context.post('/api/attendance', { data: body })).status()).toBe(403)
    expect((await student.context.get('/api/attendance/roster')).status()).toBe(403)

    // Invalid input.
    for (const [change, message] of [
      [{ hours: 13 }, 'Hours must be a number from 0.25 to 12.'],
      [{ hours: 0 }, 'Hours must be a number from 0.25 to 12.'],
      [{ hours: '4' }, 'Hours must be a number from 0.25 to 12.'],
      [{ hours: 1.1 }, 'Hours must be in quarter hours.'],
      [{ date: '2026-02-30' }, 'Date is not a real calendar date.'],
      [{ date: inDays(3).toISOString().slice(0, 10) }, 'Date cannot be in the future.'],
      [{ status: 'late' }, 'Status must be one of: present, absent.'],
      [{ notes: 'x'.repeat(501) }, 'Notes must be at most 500 characters.'],
    ] as const) {
      const response = await opening.faculty.post('/api/attendance', {
        data: { ...body, ...change },
      })
      expect(response.status(), JSON.stringify(change).slice(0, 60)).toBe(400)
      expect(await errorOf(response)).toBe(message)
    }

    // Wrong state: not enrolled, unknown opening, a second entry for the same day.
    const notEnrolled = await opening.faculty.post('/api/attendance', {
      data: { ...body, studentId: outsiderId },
    })
    expect(notEnrolled.status()).toBe(409)
    expect(
      (
        await opening.faculty.post('/api/attendance', { data: { ...body, projectId: 'prj_none' } })
      ).status(),
    ).toBe(404)
    const created = await opening.faculty.post('/api/attendance', { data: body })
    expect(created.ok()).toBe(true)
    const { id } = await data<{ id: string }>(created)
    const duplicate = await opening.faculty.post('/api/attendance', { data: body })
    expect(duplicate.status()).toBe(409)
    expect(await errorOf(duplicate)).toBe(
      'A session is already logged for this student on that date.',
    )

    // An opening led by another mentor, without this one as co-mentor.
    const other = await apiAs(CO_MENTOR)
    const otherOpening = await data<{ id: string }>(
      await other.post('/api/faculty/projects', {
        data: {
          title: `Opening ${unique()}`,
          description: LONG_DESCRIPTION,
          department: 'Electrical Engineering',
          seatsTotal: 1,
          coMentorEmails: [],
          screeningQuestions: ['Why this project?'],
        },
      }),
    )
    expect((await other.post(`/api/faculty/projects/${otherOpening.id}/submit`)).ok()).toBe(true)
    expect(
      (
        await opening.admin.post(`/api/admin/projects/${otherOpening.id}/review`, {
          data: { decision: 'approve' },
        })
      ).ok(),
    ).toBe(true)
    const otherStudent = await enrolledStudent(otherOpening.id, other)
    const otherBody = { ...body, projectId: otherOpening.id, studentId: otherStudent.id }
    expect((await opening.faculty.post('/api/attendance', { data: otherBody })).status()).toBe(404)
    // An admin can log for any opening.
    const byAdmin = await opening.admin.post('/api/attendance', { data: otherBody })
    expect(byAdmin.ok()).toBe(true)
    const otherSession = await data<{ id: string }>(byAdmin)
    expect(
      (
        await opening.faculty.put(`/api/attendance/${otherSession.id}`, { data: otherBody })
      ).status(),
    ).toBe(404)
    expect((await opening.faculty.delete(`/api/attendance/${otherSession.id}`)).status()).toBe(404)
    expect((await student.context.delete(`/api/attendance/${id}`)).status()).toBe(403)

    // Each person sees only their slice.
    const visibleTo = async (context: APIRequestContext) =>
      (await data<{ sessions: SessionRow[] }>(await context.get('/api/attendance'))).sessions
    const mentorRows = await visibleTo(opening.faculty)
    expect(mentorRows.some((row) => row.id === id)).toBe(true)
    expect(mentorRows.some((row) => row.id === otherSession.id)).toBe(false)
    expect((await visibleTo(student.context)).map((row) => row.id)).toEqual([id])
    expect(await visibleTo(otherStudent.context)).toHaveLength(1)
    expect(await visibleTo(outsider.context)).toEqual([])
    const adminRows = await visibleTo(opening.admin)
    expect(adminRows.some((row) => row.id === id)).toBe(true)
    expect(adminRows.some((row) => row.id === otherSession.id)).toBe(true)

    // The roster offers a mentor only their own openings and enrolled students.
    const roster = (
      await data<{ openings: { id: string; students: { id: string }[] }[] }>(
        await opening.faculty.get('/api/attendance/roster'),
      )
    ).openings
    expect(roster.find((item) => item.id === opening.id)?.students).toEqual([
      { id: student.id, name: student.name },
    ])
    expect(roster.some((item) => item.id === otherOpening.id)).toBe(false)

    expect((await opening.admin.delete(`/api/attendance/${otherSession.id}`)).ok()).toBe(true)
    expect((await opening.admin.delete(`/api/attendance/${otherSession.id}`)).status()).toBe(404)
  })
})

test.describe('timetable', () => {
  test('an admin adds, edits and deletes a block; everyone else only reads the week', async ({
    page,
  }) => {
    const title = `Block ${unique()}`
    const renamed = `${title} revised`
    await signIn(page, ADMIN)
    await page.goto('/portal/dashboard?tab=schedule')
    await expect(page.getByRole('heading', { name: 'Timetable' })).toBeVisible()
    await page.getByRole('button', { name: 'Add block' }).click()
    const create = page.getByRole('dialog', { name: 'Add block' })
    await create.getByLabel('Title').fill(title)
    await create.getByLabel('Day').selectOption({ label: 'Saturday' })
    await create.getByLabel('Start time').fill('08:00')
    await create.getByLabel('End time').fill('09:15')
    await create.getByLabel('Location').fill('ELC Bay C')
    await create.getByLabel('Cohort').fill('Cohort Z')
    await create.getByLabel('Mentor').selectOption('usr_dev_faculty2')
    await create.getByRole('button', { name: 'Add block' }).click()
    await expect(page.getByText('Block added.')).toBeVisible()
    const row = page.getByRole('row').filter({ hasText: title })
    await expect(row).toContainText('Saturday')
    await expect(row).toContainText('8:00 am – 9:15 am')
    await expect(row).toContainText('ELC Bay C')
    await expect(row).toContainText('Test Faculty Two')
    await expect(row).toContainText('Cohort Z')

    // The server's refusal is shown in the dialog; the corrected form then saves.
    await page.getByRole('button', { name: `Edit ${title}`, exact: true }).click()
    const edit = page.getByRole('dialog', { name: 'Edit block' })
    await edit.getByLabel('End time').fill('07:00')
    await edit.getByRole('button', { name: 'Save' }).click()
    await expect(edit.getByRole('alert')).toHaveText('End time must be after the start time.')
    await edit.getByLabel('End time').fill('10:30')
    await edit.getByLabel('Title').fill(renamed)
    await edit.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Block updated.')).toBeVisible()
    await expect(page.getByRole('row').filter({ hasText: renamed })).toContainText(
      '8:00 am – 10:30 am',
    )

    await page.setViewportSize({ width: 390, height: 844 })
    const agenda = page.locator('.dashboard-phone-agenda')
    await expect(agenda.getByRole('heading', { name: 'Saturday' })).toBeVisible()
    await expect(agenda.getByText(renamed)).toBeVisible()
    await page.getByRole('button', { name: 'Show weekly grid' }).click()
    await expect(page.getByRole('region', { name: 'Weekly timeline' })).toBeVisible()
    await page
      .getByRole('navigation', { name: 'Schedule sections' })
      .getByRole('link', { name: 'Meetings' })
      .click()
    await expect(page.getByRole('button', { name: 'Schedule meeting' })).toBeInViewport()
    await page.setViewportSize({ width: 1440, height: 900 })

    // A student reads the same week and has no controls.
    const student = await newStudent('Timetable Reader')
    await signIn(page, student.email, student.name)
    await page.goto('/portal/dashboard?tab=schedule')
    await expect(page.getByRole('row').filter({ hasText: renamed })).toContainText('Saturday')
    await expect(page.getByRole('button', { name: 'Add block' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: `Edit ${renamed}` })).toHaveCount(0)

    await signIn(page, ADMIN)
    await page.goto('/portal/dashboard?tab=schedule')
    await page.getByRole('button', { name: `Edit ${renamed}`, exact: true }).click()
    await page
      .getByRole('dialog', { name: 'Edit block' })
      .getByRole('button', { name: `Delete ${renamed}` })
      .click()
    await expect(page.getByText('Block deleted.')).toBeVisible()
    await expect(page.getByRole('row').filter({ hasText: renamed })).toHaveCount(0)
  })

  test('the API refuses non-admins and invalid blocks', async () => {
    const admin = await apiAs(ADMIN)
    const faculty = await apiAs(FACULTY)
    const student = await newStudent()
    const body = {
      weekday: 7,
      startTime: '09:00',
      endTime: '10:00',
      title: `Block ${unique()}`,
      location: '',
      cohort: '',
      mentorId: '',
    }
    expect((await faculty.post('/api/timetable', { data: body })).status()).toBe(403)
    expect((await student.context.post('/api/timetable', { data: body })).status()).toBe(403)

    for (const [change, message] of [
      [{ weekday: 8 }, 'Day must be a whole number from 1 to 7.'],
      [{ startTime: '9am' }, 'Start time must be a time in HH:MM format.'],
      [{ endTime: '25:00' }, 'End time must be a time in HH:MM format.'],
      [{ endTime: '09:00' }, 'End time must be after the start time.'],
      [{ title: '' }, 'Title is required.'],
      [{ mentorId: 'usr_dev_student1' }, 'Mentor must be a faculty or admin account.'],
    ] as const) {
      const response = await admin.post('/api/timetable', { data: { ...body, ...change } })
      expect(response.status(), JSON.stringify(change)).toBe(400)
      expect(await errorOf(response)).toBe(message)
    }

    const created = await admin.post('/api/timetable', { data: body })
    expect(created.ok()).toBe(true)
    const { id } = await data<{ id: string }>(created)
    // Everyone reads the week; only admins receive the list of assignable mentors.
    const week = await data<{
      cycle: { id: string } | null
      blocks: { id: string; title: string; weekday: number; mentorName: string | null }[]
      mentors: unknown[]
    }>(await student.context.get('/api/timetable'))
    expect(week.cycle).not.toBeNull()
    expect(week.blocks.find((block) => block.id === id)).toMatchObject({
      title: body.title,
      weekday: 7,
      mentorName: null,
    })
    expect(week.mentors).toEqual([])

    expect((await faculty.put(`/api/timetable/${id}`, { data: body })).status()).toBe(403)
    expect((await faculty.delete(`/api/timetable/${id}`)).status()).toBe(403)
    expect((await admin.put('/api/timetable/ttb_none', { data: body })).status()).toBe(404)
    expect((await admin.delete(`/api/timetable/${id}`)).ok()).toBe(true)
    expect((await admin.delete(`/api/timetable/${id}`)).status()).toBe(404)
  })
})

test.describe('review meetings', () => {
  test('a student requests a meeting in the browser and the mentor completes it', async ({
    page,
  }) => {
    const opening = await approvedOpening(2)
    const student = await enrolledStudent(
      opening.id,
      opening.faculty,
      `Meeting Student ${unique()}`,
    )
    const agenda = `Prototype review ${unique()}`

    await signIn(page, student.email, student.name)
    await page.goto('/portal/dashboard?tab=schedule')
    await page.getByRole('button', { name: 'Request meeting' }).click()
    const dialog = page.getByRole('dialog', { name: 'Request meeting' })
    await dialog.getByLabel('Faculty').selectOption('usr_dev_faculty1')
    await dialog.getByLabel('Opening').selectOption(opening.id)
    await dialog.getByLabel('Date and time').fill(localInput(inDays(3)))
    await dialog.getByLabel('Agenda').fill(agenda)
    await dialog.getByRole('button', { name: 'Request meeting' }).click()
    await expect(page.getByText('Meeting scheduled.')).toBeVisible()
    const mine = page.getByRole('row').filter({ hasText: agenda })
    await expect(mine).toContainText('Test Faculty One')
    await expect(mine).toContainText(opening.title)
    await expect(mine).toContainText('Scheduled')

    // The mentor finds it under their meetings and marks it completed.
    await signIn(page, FACULTY)
    await page.goto('/portal/dashboard?tab=schedule')
    const row = page.getByRole('row').filter({ hasText: agenda })
    await expect(row).toContainText(student.name)
    await row
      .getByRole('button', { name: new RegExp(`Complete meeting of ${student.name}`) })
      .click()
    await expect(page.getByText('Meeting completed.')).toBeVisible()
    await expect(row).toContainText('Completed')
    await expect(row.getByRole('button')).toHaveCount(0)

    // The status filter lives in the URL.
    await page
      .getByRole('group', { name: 'Meeting status' })
      .getByRole('button', { name: 'Scheduled' })
      .click()
    await expect(page).toHaveURL(/meetings=scheduled/)
    await expect(page.getByRole('row').filter({ hasText: agenda })).toHaveCount(0)
    await page
      .getByRole('group', { name: 'Meeting status' })
      .getByRole('button', { name: 'Completed' })
      .click()
    await expect(page.getByRole('row').filter({ hasText: agenda })).toBeVisible()
  })

  test('a mentor schedules a meeting in the browser and the student cancels it', async ({
    page,
  }) => {
    const opening = await approvedOpening(2)
    const student = await enrolledStudent(opening.id, opening.faculty, `Invited ${unique()}`)
    const agenda = `Progress check ${unique()}`

    await signIn(page, FACULTY)
    await page.goto('/portal/dashboard?tab=schedule')
    await page.getByRole('button', { name: 'Schedule meeting' }).click()
    const dialog = page.getByRole('dialog', { name: 'Schedule meeting' })
    await dialog.getByLabel('Student').selectOption(student.id)
    await dialog.getByLabel('Date and time').fill(localInput(inDays(5)))
    await dialog.getByLabel('Agenda').fill(agenda)
    await dialog.getByRole('button', { name: 'Schedule meeting' }).click()
    await expect(page.getByText('Meeting scheduled.')).toBeVisible()
    await expect(page.getByRole('row').filter({ hasText: agenda })).toContainText(student.name)

    await signIn(page, student.email, student.name)
    await page.goto('/portal/dashboard?tab=schedule')
    const row = page.getByRole('row').filter({ hasText: agenda })
    await row.getByRole('button', { name: /Cancel meeting of/ }).click()
    await expect(page.getByText('Meeting cancelled.')).toBeVisible()
    await expect(row).toContainText('Cancelled')
  })

  test('the API follows the meetings contract and refuses everything else', async () => {
    const opening = await approvedOpening(2)
    const student = await enrolledStudent(opening.id, opening.faculty)
    const outsider = await newStudent('Outsider')
    const outsiderId = await userId(outsider.context)
    const facultyId = await userId(opening.faculty)
    const scheduledAt = inDays(2).toISOString()
    const agenda = `Design review ${unique()}`

    // A student must name the faculty member.
    const request = await student.context.post('/api/meetings', {
      data: { facultyId, scheduledAt, agenda, projectId: opening.id },
    })
    expect(request.ok()).toBe(true)
    const { id } = await data<{ id: string }>(request)

    for (const [body, status, message] of [
      [{ scheduledAt, agenda }, 400, 'Faculty member is required.'],
      [{ studentId: outsiderId, scheduledAt, agenda }, 400, 'Faculty member is required.'],
      [{ facultyId: outsiderId, scheduledAt, agenda }, 404, 'Faculty member not found.'],
      [{ facultyId, agenda }, 400, 'Date and time are required.'],
      [{ facultyId, scheduledAt: 'tomorrow', agenda }, 400, 'Date and time are required.'],
      [
        { facultyId, scheduledAt: inDays(-1).toISOString(), agenda },
        400,
        'Date and time must be in the future.',
      ],
      [{ facultyId, scheduledAt, agenda: '' }, 400, 'Agenda is required.'],
      [
        { facultyId, scheduledAt, agenda: 'x'.repeat(501) },
        400,
        'Agenda must be at most 500 characters.',
      ],
      [{ facultyId, scheduledAt, agenda, projectId: 'prj_none' }, 404, 'Opening not found.'],
      // An opening the named faculty member does not mentor.
      [
        { facultyId, scheduledAt, agenda, projectId: 'prj_dev_submitted' },
        404,
        'Opening not found.',
      ],
    ] as const) {
      const response = await student.context.post('/api/meetings', { data: body })
      expect(response.status(), JSON.stringify(body).slice(0, 80)).toBe(status)
      expect(await errorOf(response)).toBe(message)
    }

    // A mentor must name a student, and only one from their own openings.
    const invite = await opening.faculty.post('/api/meetings', {
      data: { studentId: student.id, scheduledAt, agenda: `${agenda} follow-up` },
    })
    expect(invite.ok()).toBe(true)
    const second = await data<{ id: string }>(invite)
    const noStudent = await opening.faculty.post('/api/meetings', {
      data: { facultyId, scheduledAt, agenda },
    })
    expect(noStudent.status()).toBe(400)
    expect(await errorOf(noStudent)).toBe('Student is required.')
    const stranger = await opening.faculty.post('/api/meetings', {
      data: { studentId: outsiderId, scheduledAt, agenda },
    })
    expect(stranger.status()).toBe(404)
    const notStudent = await opening.faculty.post('/api/meetings', {
      data: { studentId: 'usr_dev_faculty2', scheduledAt, agenda },
    })
    expect(notStudent.status()).toBe(404)
    // An admin may invite any student.
    const byAdmin = await opening.admin.post('/api/meetings', {
      data: { studentId: outsiderId, scheduledAt, agenda: `${agenda} admin` },
    })
    expect(byAdmin.ok()).toBe(true)
    const third = await data<{ id: string }>(byAdmin)

    // Participants see their meetings; an admin sees all; nobody else does.
    const meetingsOf = async (context: APIRequestContext) =>
      (await data<{ meetings: MeetingRow[] }>(await context.get('/api/meetings'))).meetings
    expect(
      (await meetingsOf(student.context))
        .map((meeting) => meeting.id)
        .sort((a, b) => a.localeCompare(b)),
    ).toEqual([id, second.id].sort((a, b) => a.localeCompare(b)))
    expect((await meetingsOf(opening.faculty)).find((meeting) => meeting.id === id)).toMatchObject({
      status: 'scheduled',
      agenda,
      facultyId,
      studentId: student.id,
      projectId: opening.id,
    })
    expect((await meetingsOf(outsider.context)).map((meeting) => meeting.id)).toEqual([third.id])
    const coMentor = await apiAs(CO_MENTOR)
    expect((await meetingsOf(coMentor)).some((meeting) => meeting.id === id)).toBe(false)
    const all = (await meetingsOf(opening.admin)).map((meeting) => meeting.id)
    expect(all).toEqual(expect.arrayContaining([id, second.id, third.id]))

    // Status changes: participants and admins only, and only while scheduled.
    const change = (context: APIRequestContext, meetingId: string, status: string) =>
      context.post(`/api/meetings/${meetingId}/status`, { data: { status } })
    expect((await change(outsider.context, id, 'cancelled')).status()).toBe(404)
    expect((await change(coMentor, id, 'completed')).status()).toBe(404)
    expect((await change(student.context, id, 'scheduled')).status()).toBe(400)
    expect((await change(student.context, 'mtg_none', 'cancelled')).status()).toBe(404)
    expect((await change(opening.faculty, id, 'completed')).ok()).toBe(true)
    const again = await change(student.context, id, 'cancelled')
    expect(again.status()).toBe(409)
    expect(await errorOf(again)).toBe('This meeting is already completed.')
    expect((await change(student.context, second.id, 'cancelled')).ok()).toBe(true)
    expect((await change(opening.admin, second.id, 'completed')).status()).toBe(409)
    expect((await change(opening.admin, third.id, 'cancelled')).ok()).toBe(true)
    expect((await meetingsOf(student.context)).find((meeting) => meeting.id === id)?.status).toBe(
      'completed',
    )
  })
})

test('attendance and schedule views are responsive and accessible', async ({ page }) => {
  test.slow()
  const opening = await approvedOpening(2)
  const student = await enrolledStudent(opening.id, opening.faculty, `Sweep Student ${unique()}`)
  expect(
    (
      await opening.faculty.post('/api/attendance', {
        data: {
          projectId: opening.id,
          studentId: student.id,
          date: daysAgo(1),
          hours: 3,
          status: 'present',
          notes: 'Soldering and continuity checks on the sensor board',
        },
      })
    ).ok(),
  ).toBe(true)
  expect(
    (
      await opening.faculty.post('/api/meetings', {
        data: {
          studentId: student.id,
          scheduledAt: inDays(4).toISOString(),
          agenda: 'Mid-point review of the prototype and the test plan',
          projectId: opening.id,
        },
      })
    ).ok(),
  ).toBe(true)

  await signIn(page, ADMIN)
  await page.goto('/portal/dashboard?tab=attendance')
  await expect(page.getByRole('table').filter({ hasText: 'Logged by' })).toBeVisible()
  await expectResponsiveAndAccessible(page, 'attendance (admin)')
  await page.getByRole('button', { name: 'Log session' }).click()
  await expect(page.getByRole('dialog', { name: 'Log session' })).toBeVisible()
  await expectResponsiveAndAccessible(page, 'log session dialog')
  await page.keyboard.press('Escape')

  await page.goto('/portal/dashboard?tab=schedule')
  await expect(page.getByRole('table').filter({ hasText: 'Cohort' })).toBeVisible()
  await expect(page.getByRole('table').filter({ hasText: 'Agenda' })).toBeVisible()
  await expectResponsiveAndAccessible(page, 'schedule (admin)')
  await page.getByRole('button', { name: 'Add block' }).click()
  await expect(page.getByRole('dialog', { name: 'Add block' })).toBeVisible()
  await expectResponsiveAndAccessible(page, 'add block dialog')
  await page.keyboard.press('Escape')

  await signIn(page, student.email, student.name)
  await page.goto('/portal/dashboard?tab=attendance')
  await expect(page.getByRole('table').filter({ hasText: 'Logged by' })).toBeVisible()
  await expectResponsiveAndAccessible(page, 'attendance (student)')
  await page.goto('/portal/dashboard?tab=schedule')
  await expect(page.getByRole('table').filter({ hasText: 'Agenda' })).toBeVisible()
  await expectResponsiveAndAccessible(page, 'schedule (student)')
})
