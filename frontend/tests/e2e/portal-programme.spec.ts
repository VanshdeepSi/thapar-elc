import { expect, test } from '@playwright/test'
import type { APIRequestContext } from '@playwright/test'
import {
  ADMIN,
  apiAs,
  CO_MENTOR,
  data,
  expectResponsiveAndAccessible,
  FACULTY,
  newStudent,
  signIn,
  STUDENT,
  unique,
} from './portal-helpers'

const LEAD_ID = 'usr_dev_faculty1'

/** The centre's calendar day shifted by `days`, as 'YYYY-MM-DD'. The API dates events in IST. */
function campusDate(days = 0) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const [year, month, day] = today.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

async function errorOf(response: { json(): Promise<unknown> }) {
  return ((await response.json()) as { error: string }).error
}

async function newTeam(admin: APIRequestContext, seatsTotal = 2) {
  const code = `T${unique()}`.toUpperCase()
  const name = `Team ${code}`
  const response = await admin.post('/api/teams', {
    data: { code, name, domain: 'Test domain', leadMentorId: LEAD_ID, seatsTotal },
  })
  expect(response.ok()).toBe(true)
  return { ...(await data<{ id: string }>(response)), code, name }
}

function eventInput(title: string, eventDate: string) {
  return {
    title,
    kind: 'workshop',
    eventDate,
    startTime: '10:00',
    endTime: '12:30',
    location: 'Room 104',
    mentorId: LEAD_ID,
  }
}

async function newEvent(staff: APIRequestContext, days: number, title = `Event ${unique()}`) {
  const response = await staff.post('/api/events', { data: eventInput(title, campusDate(days)) })
  expect(response.ok()).toBe(true)
  return { ...(await data<{ id: string }>(response)), title }
}

test.describe('teams', () => {
  test('an admin creates and edits a team in the browser', async ({ page }) => {
    const code = `T${unique()}`.toUpperCase()
    const name = `Team ${code}`
    await signIn(page, ADMIN)
    await page.goto('/portal/teams')
    await page.getByRole('button', { name: 'New team' }).click()

    const create = page.getByRole('dialog', { name: 'New team' })
    await create.getByLabel('Code').fill(code)
    await create.getByLabel('Name').fill(name)
    await create.getByLabel('Domain').fill('Embedded systems')
    await create.getByLabel('Description').fill('Created by the programme suite.')
    await create.getByLabel('Lead mentor').selectOption(LEAD_ID)
    await create.getByLabel('Seats').fill('3')
    await create.getByRole('button', { name: 'Create team' }).click()
    await expect(create).toBeHidden()

    await page.getByRole('searchbox', { name: 'Search' }).fill(code)
    await expect(page).toHaveURL(new RegExp(`q=${code}`))
    const row = page.getByRole('row', { name: new RegExp(code) })
    await expect(row).toHaveCount(1)
    await expect(row.getByRole('rowheader')).toContainText(name)
    await expect(row).toContainText('Embedded systems')
    await expect(row).toContainText('0 / 3')

    await page.getByRole('button', { name: `Edit ${name}` }).click()
    const edit = page.getByRole('dialog', { name: `Edit ${name}` })
    await expect(edit.getByLabel('Lead mentor')).toHaveValue(LEAD_ID)
    await edit.getByLabel('Seats').fill('5')
    await edit.getByLabel('Domain').fill(`Lab ${code}`)
    await edit.getByRole('button', { name: 'Save team' }).click()
    await expect(edit).toBeHidden()
    await expect(row).toContainText('0 / 5')
    await expect(row).toContainText(`Lab ${code}`)

    // The domain filter lives in the URL and survives a reload.
    await page
      .getByRole('group', { name: 'Domain' })
      .getByRole('button', { name: `Lab ${code}`, exact: true })
      .click()
    await expect(page).toHaveURL(new RegExp(`domain=Lab\\+${code}`))
    await page.reload()
    await expect(page.getByRole('row', { name: new RegExp(code) })).toHaveCount(1)

    await page.setViewportSize({ width: 390, height: 844 })
    const domainSelect = page.getByRole('combobox', { name: 'Domain' })
    await expect(domainSelect).toHaveValue(`Lab ${code}`)
    await domainSelect.selectOption('')
    await expect(page).not.toHaveURL(/domain=/)
    await page.setViewportSize({ width: 1440, height: 1000 })

    // A duplicate code is refused with the server's message inside the dialog.
    await page.getByRole('button', { name: 'New team' }).click()
    await create.getByLabel('Code').fill(code)
    await create.getByLabel('Name').fill('Duplicate')
    await create.getByRole('button', { name: 'Create team' }).click()
    await expect(create.getByRole('alert')).toContainText(`${code} already exists`)
  })

  test('a student applies and the lead mentor fills the last seat', async ({ page }) => {
    const admin = await apiAs(ADMIN)
    const team = await newTeam(admin, 1)
    const first = await newStudent(`First ${unique()}`)
    const second = await newStudent(`Second ${unique()}`)
    expect(
      (
        await second.context.post(`/api/teams/${team.id}/apply`, { data: { note: 'Via API' } })
      ).ok(),
    ).toBe(true)

    await signIn(page, first.email, first.name)
    await page.goto(`/portal/teams?q=${team.code}`)
    await expect(page.getByRole('button', { name: 'New team' })).toHaveCount(0)
    await page.getByRole('button', { name: `Apply to ${team.name}` }).click()
    const apply = page.getByRole('dialog', { name: `Apply to ${team.name}` })
    await apply.getByLabel('Note').fill('I have built two quadcopters.')
    await apply.getByRole('button', { name: 'Submit application' }).click()
    await expect(apply).toBeHidden()
    const row = page.getByRole('row', { name: new RegExp(team.code) })
    await expect(row).toContainText('Pending')
    await expect(page.getByRole('button', { name: `Apply to ${team.name}` })).toHaveCount(0)

    await signIn(page, FACULTY)
    await page.goto(`/portal/teams?q=${team.code}`)
    await expect(row).toContainText('2 pending')
    await expect(page.getByRole('button', { name: `Edit ${team.name}` })).toHaveCount(0)
    await page.getByRole('button', { name: `Applicants for ${team.name}` }).click()
    const applicants = page.getByRole('dialog', { name: `${team.name} applicants` })
    await expect(applicants.getByRole('row', { name: new RegExp(first.name) })).toContainText(
      'I have built two quadcopters.',
    )
    await applicants.getByRole('button', { name: `Accept ${first.name}` }).click()
    await expect(applicants.getByRole('row', { name: new RegExp(first.name) })).toContainText(
      'Accepted',
    )
    await expect(applicants).toContainText('1 / 1 seats filled')

    // The team is full: the server refuses and the page shows its message.
    await applicants.getByRole('button', { name: `Accept ${second.name}` }).click()
    await expect(applicants.getByRole('alert')).toContainText(`${team.name} has no seats left.`)
    await applicants.getByRole('button', { name: `Reject ${second.name}` }).click()
    await expect(applicants.getByRole('row', { name: new RegExp(second.name) })).toContainText(
      'Rejected',
    )
    await applicants.getByRole('button', { name: 'Close' }).click()
    await expect(row).toContainText('1 / 1')
    await expect(row).toContainText('0 pending')

    await signIn(page, first.email, first.name)
    await page.goto(`/portal/teams?q=${team.code}`)
    await expect(row).toContainText('Accepted')
  })

  test('the API refuses wrong roles, wrong states and invalid teams', async () => {
    const admin = await apiAs(ADMIN)
    const faculty = await apiAs(FACULTY)
    const other = await apiAs(CO_MENTOR)
    const student = await newStudent()
    const second = await newStudent()
    const team = await newTeam(admin, 1)
    const valid = { code: `V${unique()}`, name: 'Valid team', leadMentorId: LEAD_ID, seatsTotal: 4 }

    // Wrong role.
    expect((await student.context.post('/api/teams', { data: valid })).status()).toBe(403)
    expect((await faculty.post('/api/teams', { data: valid })).status()).toBe(403)
    expect((await faculty.put(`/api/teams/${team.id}`, { data: valid })).status()).toBe(403)
    expect((await admin.post(`/api/teams/${team.id}/apply`, { data: {} })).status()).toBe(403)
    expect((await student.context.get(`/api/teams/${team.id}/applications`)).status()).toBe(403)
    expect((await student.context.get('/api/programme/mentors')).status()).toBe(403)

    // Invalid input.
    for (const body of [
      { ...valid, seatsTotal: 0 },
      { ...valid, seatsTotal: 201 },
      { ...valid, code: 'has space' },
      { ...valid, name: '' },
      { ...valid, leadMentorId: 'usr_dev_student1' },
    ])
      expect((await admin.post('/api/teams', { data: body })).status()).toBe(400)
    const duplicate = await admin.post('/api/teams', { data: { ...valid, code: team.code } })
    expect(duplicate.status()).toBe(409)
    expect((await admin.put('/api/teams/team_missing', { data: valid })).status()).toBe(404)
    expect(
      (await student.context.post('/api/teams/team_missing/apply', { data: {} })).status(),
    ).toBe(404)

    // One application per team.
    const applied = await student.context.post(`/api/teams/${team.id}/apply`, { data: {} })
    expect(applied.ok()).toBe(true)
    const application = await data<{ id: string }>(applied)
    const again = await student.context.post(`/api/teams/${team.id}/apply`, { data: {} })
    expect(again.status()).toBe(409)
    expect(await errorOf(again)).toBe('You have already applied to this team.')
    const rival = await data<{ id: string }>(
      await second.context.post(`/api/teams/${team.id}/apply`, { data: {} }),
    )

    // Only the lead mentor or an admin reviews.
    const decide = (who: APIRequestContext, id: string, decision: string) =>
      who.post(`/api/teams/${team.id}/applications/${id}/decide`, { data: { decision } })
    expect((await other.get(`/api/teams/${team.id}/applications`)).status()).toBe(403)
    expect((await decide(other, application.id, 'accept')).status()).toBe(403)
    expect((await decide(student.context, application.id, 'accept')).status()).toBe(403)
    expect((await decide(faculty, application.id, 'maybe')).status()).toBe(400)
    expect((await decide(faculty, 'tap_missing', 'accept')).status()).toBe(404)

    // Another student's list never carries applicants or their private fields.
    const listed = await data<{ teams: Record<string, unknown>[] }>(
      await second.context.get('/api/teams'),
    )
    const mine = listed.teams.find((item) => item.id === team.id)
    expect(mine).toMatchObject({ myApplication: 'pending', seatsFilled: 0, canDecide: false })
    expect(JSON.stringify(listed)).not.toContain(student.email)

    // Seats never exceed the total, and a decision is final.
    expect((await decide(faculty, application.id, 'accept')).ok()).toBe(true)
    expect((await decide(faculty, application.id, 'reject')).status()).toBe(409)
    const full = await decide(admin, rival.id, 'accept')
    expect(full.status()).toBe(409)
    expect(await errorOf(full)).toContain('no seats left')
    const after = await data<{ teams: { id: string; seatsFilled: number }[] }>(
      await admin.get('/api/teams'),
    )
    expect(after.teams.find((item) => item.id === team.id)?.seatsFilled).toBe(1)

    // Raising the total frees a seat; it cannot then drop below the seats filled.
    const base = { code: team.code, name: team.name, leadMentorId: LEAD_ID }
    expect(
      (await admin.put(`/api/teams/${team.id}`, { data: { ...base, seatsTotal: 2 } })).ok(),
    ).toBe(true)
    expect((await decide(admin, rival.id, 'accept')).ok()).toBe(true)
    const shrink = await admin.put(`/api/teams/${team.id}`, { data: { ...base, seatsTotal: 1 } })
    expect(shrink.status()).toBe(409)

    const anonymous = await fetch('http://localhost:8787/api/teams')
    expect(anonymous.status).toBe(401)
  })
})

test.describe('events', () => {
  test('staff create an event, a student registers and cancels', async ({ page }) => {
    const title = `Soldering workshop ${unique()}`
    const student = await newStudent(`Attendee ${unique()}`)

    await signIn(page, FACULTY)
    await page.goto('/portal/events')
    await page.getByRole('button', { name: 'New event' }).click()
    const create = page.getByRole('dialog', { name: 'New event' })
    await create.getByLabel('Title').fill(title)
    await create.getByLabel('Kind').selectOption('bootcamp')
    await create.getByLabel('Date').fill(campusDate(5))
    await create.getByLabel('Start time').fill('14:00')
    await create.getByLabel('End time').fill('13:00')
    await create.getByLabel('Location').fill('MakerSpace')
    await create.getByLabel('Mentor').selectOption(LEAD_ID)
    await create.getByRole('button', { name: 'Create event' }).click()
    await expect(create.getByRole('alert')).toContainText('End time must be after the start time.')
    await create.getByLabel('End time').fill('16:30')
    await create.getByRole('button', { name: 'Create event' }).click()
    await expect(create).toBeHidden()

    const row = page.getByRole('row', { name: new RegExp(title) })
    await expect(row).toContainText('Bootcamp')
    await expect(row).toContainText('2:00 pm to 4:30 pm')
    await expect(row).toContainText('MakerSpace')

    await page.getByRole('button', { name: `Edit ${title}` }).click()
    const edit = page.getByRole('dialog', { name: `Edit ${title}` })
    await expect(edit.getByLabel('Date')).toHaveValue(campusDate(5))
    await edit.getByLabel('Location').fill('Room 210')
    await edit.getByRole('button', { name: 'Save event' }).click()
    await expect(edit).toBeHidden()
    await expect(row).toContainText('Room 210')

    await signIn(page, student.email, student.name)
    await page.goto('/portal/events')
    await expect(page.getByRole('button', { name: 'New event' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: `Roster for ${title}` })).toHaveCount(0)
    await page.getByRole('button', { name: `Register for ${title}` }).click()
    await expect(row).toContainText('Registered')
    await expect(row.getByRole('cell').nth(5)).toHaveText('1')

    await signIn(page, FACULTY)
    await page.goto('/portal/events')
    await page.getByRole('button', { name: `Roster for ${title}` }).click()
    const roster = page.getByRole('dialog', { name: `${title} roster` })
    await expect(roster.getByRole('row', { name: new RegExp(student.name) })).toContainText(
      student.email,
    )
    await roster.getByRole('button', { name: 'Close' }).click()

    await signIn(page, student.email, student.name)
    await page.goto('/portal/events')
    await page.getByRole('button', { name: `Cancel registration for ${title}` }).click()
    await expect(page.getByRole('button', { name: `Register for ${title}` })).toBeVisible()
    await expect(row.getByRole('cell').nth(5)).toHaveText('0')
  })

  test('upcoming, today and past views are kept in the URL', async ({ page }) => {
    const faculty = await apiAs(FACULTY)
    const upcoming = await newEvent(faculty, 4)
    const today = await newEvent(faculty, 0)
    const past = await newEvent(faculty, -4)

    await signIn(page, STUDENT)
    await page.goto('/portal/events')
    const views = page.getByRole('navigation', { name: 'Event period' })
    await expect(views.getByRole('link', { name: /Upcoming/ })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(page.getByRole('row', { name: new RegExp(upcoming.title) })).toBeVisible()
    await expect(page.getByRole('row', { name: new RegExp(today.title) })).toHaveCount(0)
    await expect(page.getByRole('row', { name: new RegExp(past.title) })).toHaveCount(0)

    await views.getByRole('link', { name: /Today/ }).click()
    await expect(page).toHaveURL(/when=today/)
    await expect(page.getByRole('row', { name: new RegExp(today.title) })).toBeVisible()
    await expect(page.getByRole('row', { name: new RegExp(upcoming.title) })).toHaveCount(0)
    await expect(page.getByRole('button', { name: `Register for ${today.title}` })).toBeVisible()

    await views.getByRole('link', { name: /Past/ }).click()
    await expect(page).toHaveURL(/when=past/)
    await page.reload()
    await expect(page.getByRole('row', { name: new RegExp(past.title) })).toBeVisible()
    await expect(page.getByRole('row', { name: new RegExp(today.title) })).toHaveCount(0)
    await expect(page.getByRole('button', { name: `Register for ${past.title}` })).toHaveCount(0)
  })

  test('the API refuses wrong roles, wrong states and invalid events', async () => {
    const admin = await apiAs(ADMIN)
    const faculty = await apiAs(FACULTY)
    const student = await newStudent()
    const valid = eventInput(`Event ${unique()}`, campusDate(6))

    expect((await student.context.post('/api/events', { data: valid })).status()).toBe(403)
    for (const body of [
      { ...valid, title: '' },
      { ...valid, kind: 'party' },
      { ...valid, eventDate: '2026-02-30' },
      { ...valid, eventDate: '' },
      { ...valid, startTime: '25:00' },
      { ...valid, endTime: valid.startTime },
      { ...valid, mentorId: 'usr_dev_student1' },
    ])
      expect((await faculty.post('/api/events', { data: body })).status()).toBe(400)

    const event = await newEvent(faculty, 6)
    const past = await newEvent(admin, -6)
    expect((await student.context.put(`/api/events/${event.id}`, { data: valid })).status()).toBe(
      403,
    )
    expect((await faculty.put('/api/events/evt_missing', { data: valid })).status()).toBe(404)
    expect((await student.context.get(`/api/events/${event.id}/roster`)).status()).toBe(403)
    expect((await faculty.get('/api/events/evt_missing/roster')).status()).toBe(404)
    expect((await student.context.post('/api/events/evt_missing/register')).status()).toBe(404)

    // Registration state.
    const register = () => student.context.post(`/api/events/${event.id}/register`)
    const cancel = () => student.context.delete(`/api/events/${event.id}/register`)
    expect((await cancel()).status()).toBe(409)
    expect((await register()).ok()).toBe(true)
    const again = await register()
    expect(again.status()).toBe(409)
    expect(await errorOf(again)).toBe('You are already registered for this event.')
    expect((await faculty.post(`/api/events/${event.id}/register`)).ok()).toBe(true)

    const closed = await student.context.post(`/api/events/${past.id}/register`)
    expect(closed.status()).toBe(409)
    expect(await errorOf(closed)).toBe('This event has already taken place.')

    // Students see counts and their own registration, never who else registered.
    const listed = await data<{ events: Record<string, unknown>[] }>(
      await student.context.get('/api/events'),
    )
    expect(listed.events.find((item) => item.id === event.id)).toMatchObject({
      period: 'upcoming',
      registered: true,
      registeredCount: 2,
    })
    expect(listed.events.find((item) => item.id === past.id)).toMatchObject({ period: 'past' })
    const roster = await data<{ roster: { email: string }[] }>(
      await admin.get(`/api/events/${event.id}/roster`),
    )
    expect(roster.roster.map((entry) => entry.email).sort()).toEqual(
      [FACULTY, student.email].sort(),
    )

    expect((await cancel()).ok()).toBe(true)
    expect((await cancel()).status()).toBe(409)

    const anonymous = await fetch('http://localhost:8787/api/events')
    expect(anonymous.status).toBe(401)
  })
})

test('programme pages are responsive and accessible', async ({ page }) => {
  test.slow()
  const admin = await apiAs(ADMIN)
  const team = await newTeam(admin)
  await newEvent(admin, 2)

  await signIn(page, ADMIN)
  await page.goto('/portal/teams')
  await expect(page.getByRole('row', { name: new RegExp(team.code) })).toBeVisible()
  await expectResponsiveAndAccessible(page, 'teams (admin)')
  await page.getByRole('button', { name: `Applicants for ${team.name}` }).click()
  await expect(page.getByRole('dialog')).toContainText('No applicants.')
  await expectResponsiveAndAccessible(page, 'team applicants dialog')
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'New team' }).click()
  await expect(page.getByRole('dialog').getByLabel('Lead mentor')).toBeEnabled()
  await expectResponsiveAndAccessible(page, 'team form dialog')

  await page.goto('/portal/events')
  await expect(page.getByRole('table')).toBeVisible()
  await expectResponsiveAndAccessible(page, 'events (admin)')
  await page.getByRole('button', { name: 'New event' }).click()
  await expect(page.getByRole('dialog').getByLabel('Mentor')).toBeEnabled()
  await expectResponsiveAndAccessible(page, 'event form dialog')

  await signIn(page, STUDENT)
  await page.goto('/portal/teams')
  await expect(page.getByRole('row', { name: new RegExp(team.code) })).toBeVisible()
  await expectResponsiveAndAccessible(page, 'teams (student)')
  await page.goto('/portal/events')
  await expect(page.getByRole('table')).toBeVisible()
  await expectResponsiveAndAccessible(page, 'events (student)')
})
