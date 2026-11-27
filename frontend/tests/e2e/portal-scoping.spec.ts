import { expect, test } from '@playwright/test'
import {
  ADMIN,
  CO_MENTOR,
  FACULTY,
  apiAs,
  applicationProfile,
  approvedOpening,
  data,
  enrolledStudent,
  newStudent,
  sql,
  unique,
} from './portal-helpers'

/** A faculty account with no openings of its own. */
async function outsideFaculty() {
  const admin = await apiAs(ADMIN)
  const email = `e2e.outside.${unique()}@thapar.edu`
  expect(
    (
      await admin.post('/api/admin/users', {
        data: { email, name: 'Outside Professor', role: 'faculty' },
      })
    ).ok(),
  ).toBe(true)
  return apiAs(email)
}

const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)

test.describe('a professor reaches only their own work', () => {
  test('events: only the creator, the named mentor or an admin edits or reads the roster', async () => {
    const lead = await apiAs(FACULTY)
    const outsider = await outsideFaculty()
    const admin = await apiAs(ADMIN)
    const me = await data<{ user: { id: string } }>(await lead.get('/api/auth/me'))
    const other = await data<{ user: { id: string } }>(
      await (await apiAs(CO_MENTOR)).get('/api/auth/me'),
    )
    const input = {
      title: `Scoped event ${unique()}`,
      kind: 'workshop',
      eventDate: tomorrow(),
      startTime: '10:00',
      endTime: '11:00',
      location: 'Room 104',
      mentorId: me.user.id,
    }
    // Faculty may name only themselves as the mentor.
    const named = await lead.post('/api/events', { data: { ...input, mentorId: other.user.id } })
    expect(named.status()).toBe(403)
    const { id } = await data<{ id: string }>(await lead.post('/api/events', { data: input }))

    expect((await outsider.put(`/api/events/${id}`, { data: input })).status()).toBe(404)
    expect((await outsider.get(`/api/events/${id}/roster`)).status()).toBe(404)
    expect(
      (await lead.put(`/api/events/${id}`, { data: { ...input, location: 'Lab' } })).ok(),
    ).toBe(true)
    expect((await lead.get(`/api/events/${id}/roster`)).ok()).toBe(true)
    expect((await admin.get(`/api/events/${id}/roster`)).ok()).toBe(true)

    const listed = async (context: typeof lead) =>
      (
        await data<{ events: { id: string; canManage: boolean }[] }>(
          await context.get('/api/events'),
        )
      ).events.find((event) => event.id === id)
    expect((await listed(lead))?.canManage).toBe(true)
    expect((await listed(outsider))?.canManage).toBe(false)
    expect((await listed(admin))?.canManage).toBe(true)
  })

  test('doubts: faculty see and answer general doubts and those about their openings', async () => {
    const opening = await approvedOpening(1)
    const outsider = await outsideFaculty()
    const asker = await newStudent('Doubt Asker')
    const reader = await newStudent('Doubt Reader')
    const file = async (projectId?: string) =>
      (
        await data<{ id: string }>(
          await asker.context.post('/api/doubts', {
            data: {
              category: 'hardware',
              title: `Scoped doubt ${unique()}`,
              body: 'Which sensor should I use for this build?',
              ...(projectId ? { projectId } : {}),
            },
          }),
        )
      ).id
    const aboutOpening = await file(opening.id)
    const general = await file()
    const ids = async (context: typeof outsider) =>
      (await data<{ id: string }[]>(await context.get('/api/doubts'))).map((doubt) => doubt.id)

    expect(await ids(opening.faculty)).toEqual(expect.arrayContaining([aboutOpening, general]))
    expect(await ids(outsider)).toContain(general)
    expect(await ids(outsider)).not.toContain(aboutOpening)
    const resolve = (context: typeof outsider, id: string) =>
      context.post(`/api/doubts/${id}/resolve`, { data: { resolution: 'Use an IR array.' } })
    expect((await resolve(outsider, aboutOpening)).status()).toBe(404)
    expect((await resolve(opening.faculty, aboutOpening)).ok()).toBe(true)

    // Other students read resolved doubts without learning who asked.
    const seen = (
      await data<{ id: string; studentName: string | null; studentId: string | null }[]>(
        await reader.context.get('/api/doubts'),
      )
    ).find((doubt) => doubt.id === aboutOpening)
    expect(seen).toMatchObject({ studentName: null, studentId: null })
    const own = (
      await data<{ id: string; studentName: string | null }[]>(
        await asker.context.get('/api/doubts'),
      )
    ).find((doubt) => doubt.id === aboutOpening)
    expect(own?.studentName).toBe('Doubt Asker')
  })

  test('certificates: faculty see only certificates for their openings', async () => {
    const opening = await approvedOpening(1)
    const student = await enrolledStudent(opening.id, opening.faculty, 'Scoped Holder')
    await student.context.put(`/api/pipeline/${student.enquiryId}/deliverables`, {
      data: {
        posterUrl: 'https://example.org/poster.pdf',
        reportUrl: 'https://example.org/report.pdf',
      },
    })
    const issued = await data<{ number: string }>(
      await opening.admin.post(`/api/pipeline/${student.enquiryId}/certify`),
    )
    const numbers = async (context: typeof opening.admin) =>
      (await data<{ rows: { number: string }[] }>(await context.get('/api/certificates'))).rows.map(
        (row) => row.number,
      )
    expect(await numbers(opening.faculty)).toContain(issued.number)
    expect(await numbers(opening.admin)).toContain(issued.number)
    expect(await numbers(await outsideFaculty())).not.toContain(issued.number)
  })
})

test('accepting an offer leaves pending offers in other cycles alone', async () => {
  const first = await approvedOpening(1)
  const second = await approvedOpening(1)
  const student = await newStudent('Two Cycle Applicant')
  const offers: string[] = []
  for (const opening of [first, second]) {
    const applied = await data<{ id: string }>(
      await student.context.post(`/api/student/projects/${opening.id}/apply`, {
        data: { ...applicationProfile(student), answers: ['I want to build things.'] },
      }),
    )
    const offer = await data<{ id: string }>(
      await opening.faculty.post(
        `/api/faculty/projects/${opening.id}/applicants/${applied.id}/offer`,
      ),
    )
    offers.push(offer.id)
  }
  // Move the second opening into a different (inactive) cycle.
  const cycleId = `cyc_${unique()}`
  await sql(
    `INSERT INTO cycles (id, name, start_date, end_date) VALUES ($1, $2, '2031-01-10', '2031-02-20')`,
    [cycleId, `Other cycle ${cycleId}`],
  )
  // Opening numbers are allocated per cycle; the moved opening gives its number up so the active
  // cycle's next number stays free for other tests sharing this database.
  await sql('UPDATE projects SET cycle_id = $1, project_number = NULL WHERE id = $2', [
    cycleId,
    second.id,
  ])

  expect(
    (
      await student.context.post(`/api/student/offers/${offers[0]}/respond`, {
        data: { decision: 'accept' },
      })
    ).ok(),
  ).toBe(true)
  const [other] = await sql('SELECT status FROM offers WHERE id = $1', [offers[1]])
  expect(other.status).toBe('pending')
})
