import { test as base, expect } from '@playwright/test'
import type { APIRequestContext } from '@playwright/test'
import {
  applicationProfile,
  ADMIN,
  API,
  CO_MENTOR,
  FACULTY,
  STUDENT,
  apiAs,
  approvedOpening,
  data,
  enrolledStudent,
  expectResponsiveAndAccessible,
  newStudent,
  signIn,
  settled,
  sql,
  unique,
} from './portal-helpers'

// Even a reused development database should only keep questions filed outside these tests.
const test = base.extend<{ createdDoubts: string[] }>({
  createdDoubts: async ({}, use) => {
    const ids: string[] = []
    try {
      await use(ids)
    } finally {
      for (const id of ids) await sql('DELETE FROM doubts WHERE id = $1', [id])
    }
  },
})

interface Doubt {
  id: string
  title: string
  status: string
  resolution: string | null
  projectId: string | null
  mine: boolean
}
interface Facility {
  id: string
  name: string
  isActive: boolean
}
interface Booking {
  id: string
  facilityId: string
  status: string
  mine: boolean
  canRelease: boolean
  userName: string
}
interface Message {
  id: string
  body: string
  userName: string
  userRole: string
  mine: boolean
}

/** A bookable date a few weeks ahead, inside the 90-day booking window. */
function futureDate(offsetDays = 3 + Math.floor(Math.random() * 60)) {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10)
}

async function newFacility(admin: APIRequestContext, name = `Test bench ${unique()}`) {
  const response = await admin.post('/api/facilities', {
    data: { name, capacity: '2 benches', equipment: 'Bench supply', location: 'Room 1' },
  })
  expect(response.ok()).toBe(true)
  return { id: (await data<{ id: string }>(response)).id, name }
}

/** Test facilities are closed afterwards so they leave the list other people see. */
async function closeFacility(admin: APIRequestContext, facility: { id: string; name: string }) {
  const response = await admin.put(`/api/facilities/${facility.id}`, {
    data: { name: facility.name, isActive: false },
  })
  expect(response.ok()).toBe(true)
}

const book = (
  context: APIRequestContext,
  facilityId: string,
  date: string,
  startTime: string,
  endTime: string,
  purpose = 'Sensor bracket assembly',
) =>
  context.post(`/api/facilities/${facilityId}/bookings`, {
    data: { date, startTime, endTime, purpose },
  })

const error = async (response: { json(): Promise<unknown> }) =>
  ((await response.json()) as { error: string }).error

test.describe('doubt desk', () => {
  test('a student files a doubt and a mentor resolves it with an answer', async ({
    page,
    createdDoubts,
  }) => {
    const student = await newStudent('Doubt Filer')
    const opening = await approvedOpening()
    const title = `Motor driver trips ${unique()}`
    const answer = `Add a flyback diode across the coil ${unique()}`

    await signIn(page, student.email, student.name)
    await page.goto('/portal/doubts')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Doubt desk')
    await page.getByRole('button', { name: 'New doubt' }).click()
    const form = page.getByRole('dialog', { name: 'New doubt' })
    await form.getByLabel('Category').selectOption('software')
    await form.getByLabel('Opening').selectOption(opening.id)
    await form.getByLabel('Title').fill(title)
    await form.getByLabel('Question').fill('The driver resets whenever the relay switches off.')
    const [filed] = await Promise.all([
      page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === '/api/doubts' &&
          response.request().method() === 'POST',
      ),
      form.getByRole('button', { name: 'File doubt' }).click(),
    ])
    createdDoubts.push((await data<{ id: string }>(filed)).id)
    await expect(form).toBeHidden()

    const row = page.getByRole('row').filter({ hasText: title })
    await expect(row).toContainText('Software')
    await expect(row).toContainText(opening.title)
    await expect(row).toContainText('Doubt Filer')
    await expect(row.getByText('Open', { exact: true })).toBeVisible()
    // A student cannot resolve, even their own doubt.
    await expect(row.getByRole('button', { name: `Resolve ${title}` })).toHaveCount(0)

    // The status filter lives in the URL.
    await page
      .getByRole('navigation', { name: 'Doubt status' })
      .getByRole('link', { name: /Resolved/ })
      .click()
    await expect(page).toHaveURL(/\/portal\/doubts\?status=resolved$/)
    await expect(page.getByRole('row').filter({ hasText: title })).toHaveCount(0)

    await signIn(page, FACULTY)
    await page.goto('/portal/doubts?status=open')
    await expect(page.getByRole('button', { name: 'New doubt' })).toHaveCount(0)
    await page.getByRole('button', { name: `Resolve ${title}` }).click()
    const resolve = page.getByRole('dialog', { name: `Resolve: ${title}` })
    await expect(resolve).toContainText('The driver resets whenever the relay switches off.')
    await resolve.getByLabel('Answer').fill(answer)
    await resolve.getByRole('button', { name: 'Resolve' }).click()
    await expect(resolve).toBeHidden()
    // Resolved doubts leave the open view.
    await expect(page.getByRole('row').filter({ hasText: title })).toHaveCount(0)

    await signIn(page, student.email, student.name)
    await page.goto('/portal/doubts?status=resolved')
    const resolved = page.getByRole('row').filter({ hasText: title })
    await expect(resolved.getByText('Resolved', { exact: true })).toBeVisible()
    await resolved.getByRole('button', { name: `View ${title}` }).click()
    const facts = page.getByRole('dialog', { name: title })
    await expect(facts).toContainText(answer)
    await expect(facts).toContainText('Test Faculty One')
  })

  test('a long title keeps the question, Close and resolution form within reach', async ({
    page,
    createdDoubts,
  }, testInfo) => {
    const student = await apiAs(STUDENT)
    const title = unique().padEnd(160, 'W')
    const body = 'The encoder reports this identifier: ' + 'Q'.repeat(150)
    const filed = await student.post('/api/doubts', { data: { category: 'hardware', title, body } })
    expect(filed.ok()).toBe(true)
    createdDoubts.push((await data<{ id: string }>(filed)).id)

    for (const [role, width, height] of [
      [ADMIN, 1920, 1032],
      [FACULTY, 390, 844],
      [ADMIN, 280, 520],
      [STUDENT, 390, 844],
    ] as const) {
      await page.setViewportSize({ width, height })
      await signIn(page, role)
      await page.goto('/portal/doubts')
      await settled(page)
      const opener = page.getByRole('button', { name: `View ${title}`, exact: true })
      await opener.click()
      const sheet = page.getByRole('dialog', { name: title, exact: true })
      const close = sheet.getByRole('button', { name: 'Close', exact: true })
      await expect(close).toBeInViewport()
      await expect
        .poll(() =>
          sheet.evaluate((dialog) => ({
            atLeft: dialog.scrollLeft === 0,
            fits: dialog.scrollWidth <= dialog.clientWidth + 1,
          })),
        )
        .toEqual({ atLeft: true, fits: true })
      const question = sheet.getByText(body, { exact: true })
      await question.scrollIntoViewIfNeeded()
      await expect(question).toBeInViewport()
      const resolve = sheet.getByRole('button', { name: 'Resolve', exact: true })
      if (role === STUDENT) {
        await expect(resolve).toHaveCount(0)
        await expect(sheet.getByText('Check the encoder cable.')).toBeVisible()
      } else {
        if (width === 1920)
          await page.screenshot({ path: testInfo.outputPath('long-question-sheet.png') })
        await resolve.click()
        const form = page.getByRole('dialog', { name: `Resolve: ${title}` })
        await expect(form.getByLabel('Answer')).toBeEditable()
        expect(await form.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
        if (width === 280) {
          await form.getByLabel('Answer').fill('Check the encoder cable.')
          await form.getByRole('button', { name: 'Resolve', exact: true }).click()
          await expect(form).toBeHidden()
          await expect(sheet.getByText('Check the encoder cable.')).toBeVisible()
          await expect(resolve).toHaveCount(0)
        } else {
          await page.keyboard.press('Escape')
          await expect(resolve).toBeFocused()
        }
      }
      await page.keyboard.press('Escape')
      await expect(sheet).toBeHidden()
      await expect(opener).toBeFocused()
    }
  })

  test('the API enforces who can file, see and resolve doubts', async ({ createdDoubts }) => {
    const owner = await newStudent('Doubt Owner')
    const other = await newStudent('Other Student')
    const faculty = await apiAs(FACULTY)
    const title = `Encoder count drifts ${unique()}`
    const valid = {
      category: 'hardware',
      title,
      body: 'The encoder loses counts above 2000 rpm.',
    }

    const anonymous = await fetch(`${API}/api/doubts`)
    expect(anonymous.status).toBe(401)
    // Only students file doubts.
    expect((await faculty.post('/api/doubts', { data: valid })).status()).toBe(403)

    for (const [invalid, message] of [
      [{ ...valid, category: 'gossip' }, /Category must be one of/],
      [{ ...valid, title: 'Hm' }, /Title must be at least 5 characters/],
      [{ ...valid, body: '' }, /Question is required/],
      [{ ...valid, body: 'x'.repeat(2001) }, /Question must be at most 2000 characters/],
      [{ ...valid, projectId: 'prj_missing' }, /Opening must be an approved opening/],
    ] as const) {
      const response = await owner.context.post('/api/doubts', { data: invalid })
      expect(response.status()).toBe(400)
      expect(await error(response)).toMatch(message)
    }

    const created = await owner.context.post('/api/doubts', { data: valid })
    expect(created.ok()).toBe(true)
    const { id } = await data<{ id: string }>(created)
    createdDoubts.push(id)

    const visibleTo = async (context: APIRequestContext, query = '') =>
      (await data<Doubt[]>(await context.get(`/api/doubts${query}`))).find((item) => item.id === id)
    // Open doubts are private to the student who filed them and to staff.
    expect(await visibleTo(owner.context)).toMatchObject({ status: 'open', mine: true })
    expect(await visibleTo(other.context)).toBeUndefined()
    expect(await visibleTo(faculty, '?status=open')).toMatchObject({ status: 'open', mine: false })
    expect(await visibleTo(faculty, '?status=resolved')).toBeUndefined()
    expect((await faculty.get('/api/doubts?status=lost')).status()).toBe(400)

    const answer = { resolution: 'Shield the encoder cable and add pull-ups.' }
    expect((await owner.context.post(`/api/doubts/${id}/resolve`, { data: answer })).status()).toBe(
      403,
    )
    const short = await faculty.post(`/api/doubts/${id}/resolve`, { data: { resolution: 'ok' } })
    expect(short.status()).toBe(400)
    expect((await faculty.post('/api/doubts/dbt_missing/resolve', { data: answer })).status()).toBe(
      404,
    )
    expect((await faculty.post(`/api/doubts/${id}/resolve`, { data: answer })).ok()).toBe(true)
    const again = await faculty.post(`/api/doubts/${id}/resolve`, { data: answer })
    expect(again.status()).toBe(409)
    expect(await error(again)).toBe('This doubt is already resolved.')

    // Once resolved, every student can read the question and its answer.
    expect(await visibleTo(other.context)).toMatchObject({
      status: 'resolved',
      resolution: answer.resolution,
      mine: false,
    })
    // The list never carries contact details.
    const raw = JSON.stringify(await (await other.context.get('/api/doubts')).json())
    expect(raw).not.toContain(owner.email)
  })
})

test.describe('facilities', () => {
  test('an admin adds a facility, a student books it and releases the booking', async ({
    page,
  }) => {
    const admin = await apiAs(ADMIN)
    const student = await newStudent('Bench Booker')
    const name = `Wind tunnel ${unique()}`
    const date = futureDate()

    await signIn(page, ADMIN)
    await page.goto('/portal/facilities')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Facilities')
    await page.getByRole('button', { name: 'New facility' }).click()
    const create = page.getByRole('dialog', { name: 'New facility' })
    await create.getByLabel('Name').fill(name)
    await create.getByLabel('Capacity').fill('1 team')
    await create.getByLabel('Location').fill('High-bay annex')
    await create.getByLabel('Equipment').fill('Open-circuit tunnel, pitot rake')
    await create.getByRole('button', { name: 'Create facility' }).click()
    await expect(create).toBeHidden()
    const facilityRow = page.getByRole('row').filter({ hasText: name })
    await expect(facilityRow).toContainText('High-bay annex')
    await expect(facilityRow).toContainText('Bookable')

    await signIn(page, student.email, student.name)
    await page.goto('/portal/facilities')
    await expect(page.getByRole('button', { name: 'New facility' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: `Edit ${name}` })).toHaveCount(0)
    await page.getByRole('button', { name: `Book ${name}` }).click()
    const booking = page.getByRole('dialog', { name: `Book ${name}` })
    await booking.getByLabel('Date').fill(date)
    await booking.getByLabel('Start time').fill('14:00')
    await booking.getByLabel('End time').fill('13:00')
    await expect(booking.getByText('End time must be after the start time.')).toBeVisible()
    await booking.getByLabel('End time').fill('16:00')
    await booking.getByLabel('Purpose').fill('Drag measurement for the rover shell')
    await booking.getByRole('button', { name: 'Book', exact: true }).click()
    await expect(booking).toBeHidden()

    const ledger = page.getByRole('region', { name: 'Bookings ledger' })
    const entry = ledger.getByRole('row').filter({ hasText: name })
    await expect(entry).toContainText('2:00 pm – 4:00 pm')
    await expect(entry).toContainText('Bench Booker')
    await expect(entry).toContainText('Drag measurement for the rover shell')
    await expect(entry).toContainText('Confirmed')

    // An overlapping request shows the server's refusal.
    await page.getByRole('button', { name: `Book ${name}` }).click()
    await booking.getByLabel('Date').fill(date)
    await booking.getByLabel('Start time').fill('15:00')
    await booking.getByLabel('End time').fill('17:00')
    await booking.getByLabel('Purpose').fill('A second run in the same window')
    await booking.getByRole('button', { name: 'Book', exact: true }).click()
    await expect(booking.getByRole('alert')).toHaveText(
      'This facility is already booked from 14:00 to 16:00 on that date.',
    )
    await booking.getByRole('button', { name: 'Cancel' }).click()

    // The ledger view lives in the URL.
    await page
      .getByRole('navigation', { name: 'Bookings shown' })
      .getByRole('link', { name: 'Mine' })
      .click()
    await expect(page).toHaveURL(/\/portal\/facilities\?bookings=mine$/)
    await expect(ledger.getByRole('row')).toHaveCount(2)
    await ledger.getByRole('button', { name: new RegExp(`^Release ${name}`) }).click()
    await expect(page.getByText('Booking released.')).toBeVisible()
    await expect(entry).toContainText('Released')
    await expect(entry.getByRole('button')).toHaveCount(0)

    const created = (await data<Facility[]>(await admin.get('/api/facilities'))).find(
      (item) => item.name === name,
    )
    expect(created).toBeDefined()
    if (created) await closeFacility(admin, created)
  })

  test('the API enforces facility management, booking input and release rules', async () => {
    const admin = await apiAs(ADMIN)
    const faculty = await apiAs(FACULTY)
    const booker = await newStudent('First Booker')
    const other = await newStudent('Second Booker')
    const facility = await newFacility(admin)
    const date = futureDate()

    // Only admins manage facilities.
    for (const context of [faculty, booker.context]) {
      expect(
        (await context.post('/api/facilities', { data: { name: 'Side room' } })).status(),
      ).toBe(403)
      expect(
        (await context.put(`/api/facilities/${facility.id}`, { data: { name: 'Mine' } })).status(),
      ).toBe(403)
    }
    expect((await admin.post('/api/facilities', { data: { name: 'ab' } })).status()).toBe(400)
    expect(
      (await admin.post('/api/facilities', { data: { name: 'Lab', isActive: 'yes' } })).status(),
    ).toBe(400)
    const duplicate = await admin.post('/api/facilities', {
      data: { name: facility.name.toUpperCase() },
    })
    expect(duplicate.status()).toBe(409)
    expect(await error(duplicate)).toBe('A facility with this name already exists.')
    expect(
      (
        await admin.put('/api/facilities/fac_missing', { data: { name: `Gone ${unique()}` } })
      ).status(),
    ).toBe(404)

    for (const [input, message] of [
      [{ date: '2020-01-01' }, /Date cannot be in the past/],
      [{ date: futureDate(200) }, /Date must be within the next 90 days/],
      [{ date: '2026-02-30' }, /Date is not a real calendar date/],
      [{ startTime: '9am' }, /Start time must be a time in HH:MM format/],
      [{ endTime: '25:00' }, /End time must be a time in HH:MM format/],
      [{ startTime: '12:00', endTime: '12:00' }, /End time must be after the start time/],
      [{ purpose: 'x' }, /Purpose must be at least 5 characters/],
    ] as const) {
      const response = await booker.context.post(`/api/facilities/${facility.id}/bookings`, {
        data: { date, startTime: '10:00', endTime: '12:00', purpose: 'Chassis welding', ...input },
      })
      expect(response.status()).toBe(400)
      expect(await error(response)).toMatch(message)
    }
    expect((await book(booker.context, 'fac_missing', date, '10:00', '12:00')).status()).toBe(404)

    const first = await book(booker.context, facility.id, date, '10:00', '12:00')
    expect(first.ok()).toBe(true)
    const { id } = await data<{ id: string }>(first)

    // Any overlap with a confirmed booking is refused, whoever asks.
    for (const [start, end] of [
      ['10:00', '12:00'],
      ['09:00', '10:01'],
      ['11:59', '13:00'],
      ['10:30', '11:30'],
      ['08:00', '18:00'],
    ]) {
      const clash = await book(other.context, facility.id, date, start, end)
      expect(clash.status(), `${start}-${end}`).toBe(409)
      expect(await error(clash)).toBe(
        'This facility is already booked from 10:00 to 12:00 on that date.',
      )
    }
    // Back-to-back ranges, another date and another facility do not overlap.
    expect((await book(other.context, facility.id, date, '12:00', '13:00')).ok()).toBe(true)
    expect((await book(other.context, facility.id, date, '09:00', '10:00')).ok()).toBe(true)
    expect((await book(other.context, facility.id, futureDate(70), '10:00', '12:00')).ok()).toBe(
      true,
    )
    const second = await newFacility(admin)
    expect((await book(other.context, second.id, date, '10:00', '12:00')).ok()).toBe(true)

    // The ledger shows names, never contact details, and who may release.
    const entry = async (context: APIRequestContext, scope: string) =>
      (await data<Booking[]>(await context.get(`/api/facility-bookings?scope=${scope}`))).find(
        (item) => item.id === id,
      )
    expect(await entry(booker.context, 'mine')).toMatchObject({
      mine: true,
      canRelease: true,
      userName: 'First Booker',
    })
    expect(await entry(other.context, 'upcoming')).toMatchObject({ mine: false, canRelease: false })
    expect(await entry(other.context, 'mine')).toBeUndefined()
    expect(await entry(admin, 'all')).toMatchObject({ mine: false, canRelease: true })
    expect((await admin.get('/api/facility-bookings?scope=week')).status()).toBe(400)
    const ledger = JSON.stringify(await (await other.context.get('/api/facility-bookings')).json())
    expect(ledger).not.toContain(booker.email)

    // Only the booker or an admin releases.
    const refused = await other.context.post(`/api/facility-bookings/${id}/release`)
    expect(refused.status()).toBe(403)
    expect((await faculty.post(`/api/facility-bookings/${id}/release`)).status()).toBe(403)
    expect((await admin.post('/api/facility-bookings/bkg_missing/release')).status()).toBe(404)
    expect((await admin.post(`/api/facility-bookings/${id}/release`)).ok()).toBe(true)
    const twice = await booker.context.post(`/api/facility-bookings/${id}/release`)
    expect(twice.status()).toBe(409)
    expect(await error(twice)).toBe('This booking is already released.')
    expect(await entry(booker.context, 'upcoming')).toBeUndefined()
    expect(await entry(booker.context, 'mine')).toMatchObject({
      status: 'released',
      canRelease: false,
    })
    // A released range can be booked again.
    expect((await book(other.context, facility.id, date, '10:00', '12:00')).ok()).toBe(true)

    // A closed facility takes no bookings and is hidden from everyone but admins.
    await closeFacility(admin, facility)
    await closeFacility(admin, second)
    const closed = await book(booker.context, facility.id, date, '15:00', '16:00')
    expect(closed.status()).toBe(409)
    expect(await error(closed)).toBe('This facility is not open for booking.')
    const seenBy = async (context: APIRequestContext) =>
      (await data<Facility[]>(await context.get('/api/facilities'))).find(
        (item) => item.id === facility.id,
      )
    expect(await seenBy(booker.context)).toBeUndefined()
    expect(await seenBy(admin)).toMatchObject({ isActive: false })
  })

  test('simultaneous overlapping requests for one facility confirm exactly one', async () => {
    const admin = await apiAs(ADMIN)
    const facility = await newFacility(admin)
    const date = futureDate()
    const people = await Promise.all(
      Array.from({ length: 8 }, (_, index) => newStudent(`Racer ${index + 1}`)),
    )
    // Every range contains 11:00–11:30, so each pair of requests overlaps.
    const responses = await Promise.all(
      people.map((person, index) =>
        book(
          person.context,
          facility.id,
          date,
          `10:${String(index * 5).padStart(2, '0')}`,
          '11:30',
        ),
      ),
    )
    const statuses = responses.map((response) => response.status())
    expect(statuses.filter((status) => status === 200)).toHaveLength(1)
    expect(statuses.filter((status) => status === 409)).toHaveLength(people.length - 1)

    const confirmed = (
      await data<Booking[]>(await admin.get('/api/facility-bookings?scope=all'))
    ).filter((item) => item.facilityId === facility.id && item.status === 'confirmed')
    expect(confirmed).toHaveLength(1)
    await closeFacility(admin, facility)
  })
})

test.describe('messages', () => {
  test('a message posted to the community channel appears last', async ({ page }) => {
    const student = await newStudent('Channel Poster')
    const earlier = `Earlier note ${unique()}`
    const body = `Spare LiPo bags are on shelf ${unique()}`
    expect(
      (await (await apiAs(FACULTY)).post('/api/messages', { data: { body: earlier } })).ok(),
    ).toBe(true)

    await signIn(page, student.email, student.name)
    await page.goto('/portal/community')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Community')
    const thread = page.getByRole('list', { name: 'General channel' })
    await expect(thread.getByRole('listitem').filter({ hasText: earlier })).toContainText(
      'Test Faculty One',
    )
    const send = page.getByRole('button', { name: 'Send' })
    await expect(send).toBeDisabled()
    const field = page.getByLabel('Message')
    await expect(field).toHaveAttribute('maxlength', '500')
    await field.fill(body)
    await expect(page.getByText(`${body.length} / 500`)).toBeVisible()
    await send.click()

    const sent = thread.getByRole('listitem').filter({ hasText: body })
    await expect(sent).toContainText('Channel Poster')
    await expect(sent.getByText('Student', { exact: true })).toBeVisible()
    await expect(field).toHaveValue('')
    // Newest last (other suites may post here too, so compare positions), and scrolled into view.
    const bodies = await thread.getByRole('listitem').allInnerTexts()
    const position = (text: string) => bodies.findIndex((item) => item.includes(text))
    expect(position(body)).toBeGreaterThan(position(earlier))
    await expect(sent).toBeInViewport()
  })

  test('the API limits message length and each opening thread to its members', async () => {
    const opening = await approvedOpening()
    const enrolled = await enrolledStudent(opening.id, opening.faculty, 'Thread Member')
    const coMentor = await apiAs(CO_MENTOR)
    const outsider = await newStudent('Thread Outsider')
    const applicant = await newStudent('Thread Applicant')
    expect(
      (
        await applicant.context.post(`/api/student/projects/${opening.id}/apply`, {
          data: { ...applicationProfile(applicant), answers: ['I would like to join.'] },
        })
      ).ok(),
    ).toBe(true)
    // A mentor who neither leads nor co-mentors the opening.
    const otherFacultyEmail = `e2e.fac.${unique()}@thapar.edu`
    expect(
      (
        await opening.admin.post('/api/admin/users', {
          data: { email: otherFacultyEmail, name: 'Unrelated Mentor', role: 'faculty' },
        })
      ).ok(),
    ).toBe(true)
    const otherFaculty = await apiAs(otherFacultyEmail)

    const path = `/api/messages?projectId=${opening.id}`
    const post = (
      context: APIRequestContext,
      body: string,
      projectId: string | null = opening.id,
    ) => context.post('/api/messages', { data: projectId ? { body, projectId } : { body } })

    expect((await fetch(`${API}/api/messages`)).status).toBe(401)
    expect((await fetch(`${API}${path}`)).status).toBe(401)

    // Not a member: the same 404 as a missing opening, for reading and for posting.
    for (const context of [outsider.context, applicant.context, otherFaculty]) {
      expect((await context.get(path)).status()).toBe(404)
      const refused = await post(context, 'Let me in')
      expect(refused.status()).toBe(404)
      expect(await error(refused)).toBe('Opening not found.')
    }
    expect((await opening.admin.get('/api/messages?projectId=prj_missing')).status()).toBe(404)

    for (const [body, message] of [
      ['', /Message is required/],
      ['   ', /Message is required/],
      ['x'.repeat(501), /Message must be at most 500 characters/],
    ] as const) {
      const response = await post(enrolled.context, body)
      expect(response.status()).toBe(400)
      expect(await error(response)).toMatch(message)
    }
    expect((await enrolled.context.post('/api/messages', { data: { body: 7 } })).status()).toBe(400)

    // Lead mentor, co-mentor, admin and the enrolled student share the thread, newest last.
    const tag = unique()
    expect((await post(opening.faculty, `Lead ${tag}`)).ok()).toBe(true)
    expect((await post(coMentor, `Co-mentor ${tag}`)).ok()).toBe(true)
    expect((await post(opening.admin, `Admin ${tag}`)).ok()).toBe(true)
    expect((await post(enrolled.context, 'y'.repeat(500))).ok()).toBe(true)
    expect((await post(enrolled.context, `Student ${tag}`)).ok()).toBe(true)

    const thread = await data<Message[]>(await enrolled.context.get(path))
    expect(thread.map((item) => item.body)).toEqual([
      `Lead ${tag}`,
      `Co-mentor ${tag}`,
      `Admin ${tag}`,
      'y'.repeat(500),
      `Student ${tag}`,
    ])
    expect(thread.map((item) => item.userRole)).toEqual([
      'faculty',
      'faculty',
      'admin',
      'student',
      'student',
    ])
    expect(thread[4]).toMatchObject({ userName: 'Thread Member', mine: true })
    expect(thread[0].mine).toBe(false)
    for (const context of [opening.faculty, coMentor, opening.admin])
      expect(await data<Message[]>(await context.get(path))).toHaveLength(5)
    expect(JSON.stringify(thread)).not.toContain('@thapar.edu')

    // Threads are separate: nothing leaks into the general channel or another opening.
    const general = await data<Message[]>(await outsider.context.get('/api/messages'))
    expect(general.some((item) => item.body.includes(tag))).toBe(false)
    const second = await approvedOpening()
    expect(
      await data<Message[]>(await second.faculty.get(`/api/messages?projectId=${second.id}`)),
    ).toEqual([])
    expect((await enrolled.context.get(`/api/messages?projectId=${second.id}`)).status()).toBe(404)

    // Anyone signed in may use the general channel.
    const hello = `General ${tag}`
    expect((await post(outsider.context, hello, null)).ok()).toBe(true)
    const after = await data<Message[]>(await enrolled.context.get('/api/messages'))
    expect(after[after.length - 1]).toMatchObject({ body: hello, userName: 'Thread Outsider' })
  })
})

test('support pages are responsive and accessible for each role', async ({
  page,
  createdDoubts,
}) => {
  test.slow()
  const admin = await apiAs(ADMIN)
  const student = await apiAs(STUDENT)
  const facility = await newFacility(admin)
  // Long unbroken values must wrap rather than widen the page.
  const long = `${unique()}${'W'.repeat(120)}`
  expect((await book(student, facility.id, futureDate(), '10:00', '11:00', long)).ok()).toBe(true)
  const doubt = await student.post('/api/doubts', {
    data: { category: 'process', title: long, body: `Question ${long}` },
  })
  expect(doubt.ok()).toBe(true)
  createdDoubts.push((await data<{ id: string }>(doubt)).id)
  expect((await student.post('/api/messages', { data: { body: long } })).ok()).toBe(true)

  for (const email of [STUDENT, ADMIN]) {
    await signIn(page, email)
    for (const [path, heading] of [
      ['/portal/doubts', 'Doubt desk'],
      ['/portal/facilities?bookings=all', 'Facilities'],
      ['/portal/community', 'Community'],
    ]) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
      await expect(page.getByText('Loading…')).toHaveCount(0)
      await expect(page.getByText(long).first()).toBeVisible()
      await expectResponsiveAndAccessible(page, `${path} as ${email}`)
    }
  }

  // Dialog forms stay inside a narrow screen and return focus when closed.
  await page.goto('/portal/facilities')
  await page.setViewportSize({ width: 280, height: 800 })
  const opener = page.getByRole('button', { name: `Edit ${facility.name}` })
  await opener.click()
  const dialog = page.getByRole('dialog', { name: `Edit ${facility.name}` })
  await expect(dialog.getByLabel('Name')).toHaveValue(facility.name)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(opener).toBeFocused()
  await closeFacility(admin, facility)
})
