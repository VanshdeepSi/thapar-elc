import { test, expect } from '@playwright/test'
import type { APIRequestContext } from '@playwright/test'
import {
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
  sql,
  unique,
} from './portal-helpers'

const PROFILE = {
  department: 'Mechanical Engineering',
  rollNumber: '102308999',
  yearOfStudy: 3,
  bio: 'Builds small robots.',
  skills: ['CAD', 'Python'],
  resumeUrl: 'https://example.org/resume.pdf',
  githubUrl: 'https://github.com/example',
  linkedinUrl: '',
}

const userId = async (context: APIRequestContext) =>
  (await data<{ user: { id: string } }>(await context.get('/api/auth/me'))).user.id

/** A throwaway faculty account, so the seeded mentors' profiles stay untouched. */
async function newFaculty(name: string, department = 'Civil Engineering') {
  const admin = await apiAs(ADMIN)
  const email = `e2e.fac.${unique()}@thapar.edu`
  const { id } = await data<{ id: string }>(
    await admin.post('/api/admin/users', { data: { email, name, role: 'faculty', department } }),
  )
  return { id, email, name, context: await apiAs(email, name) }
}

/** Local 'YYYY-MM-DDTHH:mm' for a datetime-local input, `days` from now. */
function localDateTime(days: number) {
  const when = new Date(Date.now() + days * 24 * 60 * 60 * 1000)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}T10:30`
}

test('staff browse the student directory with search and department filters in the URL', async ({
  page,
}) => {
  const tag = unique()
  const opening = await approvedOpening(2, `People opening ${tag}`)
  const enrolled = await enrolledStudent(opening.id, opening.faculty, `Directory Enrolled ${tag}`)
  const other = await newStudent(`Directory Other ${tag}`)
  expect(
    (await enrolled.context.put(`/api/people/students/${enrolled.id}`, { data: PROFILE })).ok(),
  ).toBe(true)
  const otherId = await userId(other.context)
  expect(
    (
      await other.context.put(`/api/people/students/${otherId}`, {
        data: { ...PROFILE, department: 'Electrical Engineering', rollNumber: '' },
      })
    ).ok(),
  ).toBe(true)
  expect(
    (
      await opening.admin.put(`/api/people/students/${enrolled.id}/cgpa`, { data: { cgpa: 8.5 } })
    ).ok(),
  ).toBe(true)
  // A certificate fixture: issuing belongs to the pipeline module.
  const number = `ELC-TEST-${tag.toUpperCase()}`
  await sql(
    `INSERT INTO certificates (id, certificate_number, student_id, project_id, issue_date,
                               qr_code_hash)
     VALUES ($1, $2, $3, $4, CURRENT_DATE, $5)`,
    [`crt_${tag}`, number, enrolled.id, opening.id, `hash_${tag}`],
  )

  // A professor sees only students connected to their own openings or teams.
  await signIn(page, FACULTY)
  await page.goto(`/portal/students?q=${tag}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Students')
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(2)
  await expect(
    page.getByRole('row', { name: new RegExp(`Directory Enrolled ${tag}`) }),
  ).toBeVisible()
  await expect(page.getByRole('row', { name: new RegExp(`Directory Other ${tag}`) })).toHaveCount(0)

  // An admin browses the whole directory.
  await page.context().clearCookies()
  await signIn(page, ADMIN)
  await page.goto('/portal/students')
  await page.getByLabel('Search').fill(tag)
  await expect(page).toHaveURL(new RegExp(`[?&]q=${tag}`))
  const table = page.getByRole('table')
  await expect(table.getByRole('row')).toHaveCount(3)
  const row = table.getByRole('row', { name: new RegExp(`Directory Enrolled ${tag}`) })
  await expect(row.getByRole('cell').nth(0)).toHaveText('102308999')
  await expect(row.getByRole('cell').nth(1)).toHaveText('Mechanical Engineering')
  await expect(row.getByRole('cell').nth(2)).toHaveText('3')
  await expect(row.getByRole('cell').nth(3)).toHaveText('8.50')
  await expect(row.getByRole('link', { name: new RegExp(opening.title) })).toHaveAttribute(
    'href',
    `/portal/openings/${opening.id}`,
  )
  await expect(row.getByRole('cell').nth(5)).toContainText(number)
  const otherRow = table.getByRole('row', { name: new RegExp(`Directory Other ${tag}`) })
  await expect(otherRow.getByRole('cell').nth(0)).toHaveText('—')
  await expect(otherRow.getByRole('cell').nth(4)).toHaveText('—')

  await page.getByLabel('Department').selectOption('Electrical Engineering')
  await expect(page).toHaveURL(/department=Electrical\+Engineering/)
  await expect(table.getByRole('row')).toHaveCount(2)
  await expect(otherRow).toBeVisible()
  await expect(page.getByText('1 student', { exact: true })).toBeVisible()

  // Filters survive a reload.
  await page.reload()
  await expect(page.getByLabel('Search')).toHaveValue(tag)
  await expect(page.getByLabel('Department')).toHaveValue('Electrical Engineering')
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(2)

  await page.getByLabel('Search').fill(`nobody-${tag}`)
  await expect(page.getByText('No students.')).toBeVisible()

  await page.context().clearCookies()
  await signIn(page, FACULTY)
  await page.goto('/portal/students')
  await page.getByLabel('Search').fill(`Directory Enrolled ${tag}`)
  await page.getByRole('link', { name: `Directory Enrolled ${tag}` }).click()
  await expect(page).toHaveURL(new RegExp(`/portal/students/${enrolled.id}$`))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Directory Enrolled ${tag}`)
  const applications = page.getByRole('table')
  await expect(applications.getByRole('row', { name: new RegExp(opening.title) })).toContainText(
    'Enrolled',
  )
  await expect(applications).toContainText(number)
  // A mentor reads the record but cannot change it.
  await expect(page.getByRole('button', { name: /Edit/ })).toHaveCount(0)
})

test('a student edits their own profile and an admin sets the CGPA', async ({ page }) => {
  const tag = unique()
  const name = `Profile Student ${tag}`
  const student = await newStudent(name)
  const id = await userId(student.context)

  await signIn(page, student.email, name)
  await page.goto('/portal/profile')
  await expect(page).toHaveURL(new RegExp(`/portal/students/${id}$`))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
  await expect(page.getByText('No applications.')).toBeVisible()
  await expect(page.getByRole('button', { name: /CGPA/ })).toHaveCount(0)

  await page.getByRole('button', { name: 'Edit profile' }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit profile' })
  await dialog.getByLabel('Department').fill('Computer Science and Engineering')
  await dialog.getByLabel('Roll no.').fill('102303777')
  await dialog.getByLabel('Year').selectOption('2')
  await dialog.getByLabel('Bio').fill(`Embedded systems ${tag}`)
  await dialog.getByLabel('Skills (comma separated)').fill('Python, KiCad , Python')
  await dialog.getByLabel('GitHub link').fill('http://github.com/insecure')
  await dialog.getByRole('button', { name: 'Save profile' }).click()
  // The server refuses a non-https link and the dialog stays open with its message.
  await expect(dialog.getByRole('alert')).toHaveText(
    'GitHub link must be a link starting with https://.',
  )
  await dialog.getByLabel('GitHub link').fill(`https://github.com/${tag}`)
  await dialog.getByLabel('Resume link').fill('https://example.org/cv.pdf')
  await dialog.getByRole('button', { name: 'Save profile' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('status').filter({ hasText: 'Profile saved.' })).toBeVisible()

  const facts = page.locator('dl.portal-facts')
  await expect(facts).toContainText('102303777')
  await expect(facts).toContainText('Computer Science and Engineering')
  await expect(facts).toContainText(`Embedded systems ${tag}`)
  await expect(facts.getByRole('listitem')).toHaveText(['Python', 'KiCad'])
  await expect(facts.getByRole('link', { name: `https://github.com/${tag}` })).toHaveAttribute(
    'href',
    `https://github.com/${tag}`,
  )
  await expect(facts.getByRole('link', { name: 'Resume' })).toHaveAttribute(
    'href',
    'https://example.org/cv.pdf',
  )
  await page.reload()
  await expect(page.locator('dl.portal-facts')).toContainText('102303777')

  // Another student's record is refused in the page as well as by the API.
  await page.goto('/portal/students/usr_dev_student1')
  await expect(page.getByRole('alert')).toHaveText('You can view only your own profile.')
  await page.goto('/portal/students')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No access')

  await signIn(page, ADMIN)
  await page.goto(`/portal/students/${id}`)
  await expect(page.getByRole('button', { name: 'Edit profile' })).toHaveCount(0)
  await page.getByRole('button', { name: `Edit CGPA of ${name}` }).click()
  const cgpa = page.getByRole('dialog', { name: 'Edit CGPA' })
  await cgpa.getByLabel('CGPA').fill('12')
  await cgpa.getByRole('button', { name: 'Save CGPA' }).click()
  await expect(cgpa.getByRole('alert')).toHaveText(
    'CGPA must be a number from 0 to 10 with at most two decimals.',
  )
  await cgpa.getByLabel('CGPA').fill('8.75')
  await cgpa.getByRole('button', { name: 'Save CGPA' }).click()
  await expect(cgpa).toBeHidden()
  await expect(page.locator('dl.portal-facts')).toContainText('8.75')

  const admin = await apiAs(ADMIN)
  const log = await data<{
    entries: { action: string; entityId: string; details: { from: unknown; to: unknown } }[]
  }>(await admin.get('/api/admin/audit'))
  expect(
    log.entries.find((entry) => entry.action === 'student.cgpa' && entry.entityId === id)?.details,
  ).toEqual({ from: null, to: 8.75 })
})

test('the API protects student records', async () => {
  const student = await newStudent(`Guarded Student ${unique()}`)
  const id = await userId(student.context)
  const intruder = await newStudent('Other Student')
  const faculty = await apiAs(FACULTY)
  const admin = await apiAs(ADMIN)
  const path = `/api/people/students/${id}`
  const put = (context: APIRequestContext, body: object, to = path) =>
    context.put(to, { data: body })

  expect((await fetch(`${API}/api/people/students`)).status).toBe(401)
  expect((await fetch(`${API}${path}`)).status).toBe(401)
  expect((await student.context.get('/api/people/students')).status()).toBe(403)

  // Another student can neither read nor write the record.
  expect((await intruder.context.get(path)).status()).toBe(403)
  expect((await put(intruder.context, PROFILE)).status()).toBe(403)
  // A professor with no link to the student cannot read it; nobody but the student edits it.
  expect((await faculty.get(path)).status()).toBe(404)
  expect((await put(faculty, PROFILE)).status()).toBe(403)
  expect((await put(admin, PROFILE)).status()).toBe(403)

  // CGPA is an admin-only field.
  const sneaky = await put(student.context, { ...PROFILE, cgpa: 10 })
  expect(sneaky.status()).toBe(403)
  expect(((await sneaky.json()) as { error: string }).error).toBe('Only an admin can change CGPA.')
  expect((await put(student.context, { cgpa: 10 }, `${path}/cgpa`)).status()).toBe(403)
  expect((await put(faculty, { cgpa: 10 }, `${path}/cgpa`)).status()).toBe(403)
  for (const cgpa of [11, -1, 8.123, '9'])
    expect((await put(admin, { cgpa }, `${path}/cgpa`)).status(), `cgpa ${cgpa}`).toBe(400)
  expect((await put(admin, { cgpa: 9 }, '/api/people/students/usr_missing/cgpa')).status()).toBe(
    404,
  )
  // A mentor account is not a student record.
  expect(
    (await put(admin, { cgpa: 9 }, '/api/people/students/usr_dev_faculty1/cgpa')).status(),
  ).toBe(404)

  for (const [label, body] of [
    ['year', { ...PROFILE, yearOfStudy: 9 }],
    ['year type', { ...PROFILE, yearOfStudy: '3' }],
    ['roll number', { ...PROFILE, rollNumber: 'no spaces!' }],
    ['http link', { ...PROFILE, resumeUrl: 'http://example.org/cv.pdf' }],
    ['script link', { ...PROFILE, linkedinUrl: 'javascript:alert(1)' }],
    ['skills type', { ...PROFILE, skills: 'CAD' }],
    ['skills count', { ...PROFILE, skills: Array.from({ length: 21 }, (_, n) => `skill ${n}`) }],
    ['bio length', { ...PROFILE, bio: 'x'.repeat(1001) }],
  ] as const)
    expect((await put(student.context, body)).status(), label).toBe(400)

  expect((await put(student.context, PROFILE)).ok()).toBe(true)
  expect((await put(admin, { cgpa: 7.25 }, `${path}/cgpa`)).ok()).toBe(true)
  const own = await data<{ student: Record<string, unknown> }>(await student.context.get(path))
  expect(own.student).toMatchObject({ ...PROFILE, linkedinUrl: null, cgpa: 7.25 })
  // Fields no profile needs never leave the database.
  expect(Object.keys(own.student)).not.toEqual(expect.arrayContaining(['phone']))
  expect(Object.keys(own.student)).not.toEqual(expect.arrayContaining(['hostel']))
  const seen = await data<{ student: { cgpa: number } }>(await admin.get(path))
  expect(seen.student.cgpa).toBe(7.25)

  expect((await faculty.get('/api/people/students/usr_missing')).status()).toBe(404)
  expect((await faculty.get('/api/people/students/usr_dev_faculty2')).status()).toBe(404)
  expect((await faculty.get('/api/people/students?department=Nowhere')).ok()).toBe(true)
})

test('everyone browses the faculty directory and a mentor edits their own profile', async ({
  page,
}) => {
  const tag = unique()
  const name = `Mentor ${tag}`
  const mentor = await newFaculty(name)

  await signIn(page, mentor.email, name)
  await page.goto('/portal/profile')
  await expect(page).toHaveURL(new RegExp(`/portal/faculty/${mentor.id}$`))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
  await expect(page.getByText('No openings.')).toBeVisible()
  await expect(page.getByRole('button', { name: /meeting/i })).toHaveCount(0)

  await page.getByRole('button', { name: 'Edit profile' }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit profile' })
  await expect(dialog.getByLabel('Department')).toHaveValue('Civil Engineering')
  await dialog.getByLabel('Designation').fill(`Associate Professor ${tag}`)
  await dialog.getByLabel('Department').fill('Chemical Engineering')
  await dialog.getByLabel('Bio').fill(`Works on process control ${tag}`)
  await dialog.getByRole('button', { name: 'Save profile' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('status').filter({ hasText: 'Profile saved.' })).toBeVisible()
  const facts = page.locator('dl.portal-facts')
  await expect(facts).toContainText(`Associate Professor ${tag}`)
  await expect(facts).toContainText('Chemical Engineering')
  await expect(facts).toContainText(`Works on process control ${tag}`)
  await expect(facts.getByRole('link', { name: mentor.email })).toHaveAttribute(
    'href',
    `mailto:${mentor.email}`,
  )

  // A mentor cannot edit a colleague's profile.
  await page.goto('/portal/faculty/usr_dev_faculty2')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Test Faculty Two')
  await expect(page.getByRole('button', { name: 'Edit profile' })).toHaveCount(0)

  // The directory is open to students and keeps its filters in the URL.
  const student = await newStudent(`Directory Reader ${tag}`)
  await signIn(page, student.email, student.name)
  await page.goto('/portal/faculty')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Faculty')
  await page.getByLabel('Search').fill(tag)
  await expect(page).toHaveURL(new RegExp(`[?&]q=${tag}`))
  const table = page.getByRole('table')
  await expect(table.getByRole('row')).toHaveCount(2)
  const row = table.getByRole('row', { name: new RegExp(name) })
  await expect(row.getByRole('cell').nth(0)).toHaveText(`Associate Professor ${tag}`)
  await expect(row.getByRole('cell').nth(1)).toHaveText('Chemical Engineering')
  await expect(row.getByRole('cell').nth(2)).toHaveText('0')
  await page.getByLabel('Department').selectOption('Chemical Engineering')
  await expect(page).toHaveURL(/department=Chemical\+Engineering/)
  await expect(row).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Search')).toHaveValue(tag)
  await expect(page.getByLabel('Department')).toHaveValue('Chemical Engineering')
  await page.getByLabel('Search').fill(`nobody-${tag}`)
  await expect(page.getByText('No faculty.')).toBeVisible()
})

test('a faculty profile lists approved openings only and takes a meeting request', async ({
  page,
}) => {
  const tag = unique()
  const opening = await approvedOpening(2, `Profile opening ${tag}`)
  const lead = await userId(opening.faculty)
  const coMentor = await userId(await apiAs(CO_MENTOR))
  const draftTitle = `Private draft ${tag}`
  expect(
    (
      await opening.faculty.post('/api/faculty/projects', {
        data: { title: draftTitle, seatsTotal: 2 },
      })
    ).ok(),
  ).toBe(true)

  const directory = await data<{ faculty: { id: string; openings: number }[] }>(
    await opening.faculty.get('/api/people/faculty?q=Test Faculty'),
  )
  const before = directory.faculty.find((member) => member.id === lead)?.openings ?? 0
  expect(before).toBeGreaterThanOrEqual(1)
  const profile = await data<{ openings: { id: string; title: string; lead: boolean }[] }>(
    await opening.faculty.get(`/api/people/faculty/${lead}`),
  )
  expect(profile.openings.find((item) => item.id === opening.id)?.lead).toBe(true)
  expect(profile.openings.map((item) => item.title)).not.toContain(draftTitle)
  const second = await data<{ openings: { id: string; lead: boolean }[] }>(
    await opening.faculty.get(`/api/people/faculty/${coMentor}`),
  )
  expect(second.openings.find((item) => item.id === opening.id)?.lead).toBe(false)

  // A mentor with one approved opening, so the request below lands on a throwaway account.
  const mentor = await newFaculty(`Meeting Mentor ${tag}`)
  const own = await data<{ id: string }>(
    await mentor.context.post('/api/faculty/projects', {
      data: {
        title: `Mentor opening ${tag}`,
        description: 'Students build and test a small prototype over eight weeks in the studios.',
        department: 'Civil Engineering',
        seatsTotal: 3,
      },
    }),
  )
  expect((await mentor.context.post(`/api/faculty/projects/${own.id}/submit`)).ok()).toBe(true)
  expect(
    (
      await opening.admin.post(`/api/admin/projects/${own.id}/review`, {
        data: { decision: 'approve' },
      })
    ).ok(),
  ).toBe(true)

  const student = await newStudent(`Meeting Student ${tag}`)
  await signIn(page, student.email, student.name)
  await page.goto(`/portal/faculty/${mentor.id}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(mentor.name)
  const openings = page.getByRole('table')
  await expect(openings.getByRole('row')).toHaveCount(2)
  const row = openings.getByRole('row', { name: new RegExp(`Mentor opening ${tag}`) })
  await expect(row).toContainText('Lead mentor')
  await expect(row).toContainText('3 / 3 open')
  await expect(row.getByRole('link')).toHaveAttribute('href', `/portal/openings/${own.id}`)
  await expect(page.getByRole('button', { name: 'Edit profile' })).toHaveCount(0)

  await page.getByRole('button', { name: `Request a meeting with ${mentor.name}` }).click()
  const dialog = page.getByRole('dialog', { name: 'Request meeting' })
  await dialog.getByRole('button', { name: 'Request meeting' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Date and time is required.')
  await dialog.getByLabel('Date and time').fill(localDateTime(-1))
  await dialog.getByRole('button', { name: 'Request meeting' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Date and time must be in the future.')
  await dialog.getByLabel('Date and time').fill(localDateTime(3))
  await dialog.getByLabel('Agenda').fill(`Discuss the prototype ${tag}`)
  await dialog.getByRole('button', { name: 'Request meeting' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('status').filter({ hasText: 'Meeting requested.' })).toBeVisible()

  // The attendance module owns the meeting; it must now exist for both participants.
  const meetings = await data<{
    meetings: { agenda: string; facultyId: string; status: string }[]
  }>(await mentor.context.get('/api/meetings'))
  expect(meetings.meetings).toContainEqual(
    expect.objectContaining({
      agenda: `Discuss the prototype ${tag}`,
      facultyId: mentor.id,
      status: 'scheduled',
    }),
  )
})

test('the API protects faculty profiles', async () => {
  const mentor = await newFaculty(`Guarded Mentor ${unique()}`)
  const colleague = await apiAs(FACULTY)
  const admin = await apiAs(ADMIN)
  const student = await newStudent('Faculty Reader')
  const path = `/api/people/faculty/${mentor.id}`
  const body = { designation: 'Professor', department: 'Civil Engineering', bio: 'Structures.' }

  expect((await fetch(`${API}/api/people/faculty`)).status).toBe(401)
  expect((await fetch(`${API}${path}`)).status).toBe(401)
  expect((await student.context.put(path, { data: body })).status()).toBe(403)
  expect((await colleague.put(path, { data: body })).status()).toBe(403)
  expect((await admin.put(path, { data: body })).status()).toBe(403)
  for (const [label, invalid] of [
    ['designation length', { ...body, designation: 'x'.repeat(121) }],
    ['department type', { ...body, department: 7 }],
    ['bio length', { ...body, bio: 'x'.repeat(1001) }],
  ] as const)
    expect((await mentor.context.put(path, { data: invalid })).status(), label).toBe(400)
  expect((await mentor.context.put(path, { data: body })).ok()).toBe(true)

  const seen = await data<{ member: Record<string, unknown> }>(await student.context.get(path))
  expect(seen.member).toMatchObject({ ...body, name: mentor.name, role: 'faculty' })
  expect((await student.context.get('/api/people/faculty/usr_missing')).status()).toBe(404)
  // A student account has no faculty profile, so the route cannot be used to read one.
  expect((await colleague.get('/api/people/faculty/usr_dev_student1')).status()).toBe(404)
  const directory = await data<{ faculty: Record<string, unknown>[] }>(
    await student.context.get('/api/people/faculty'),
  )
  expect(directory.faculty.length).toBeGreaterThan(0)
  expect(
    directory.faculty.every((member) => !('cgpa' in member) && !('rollNumber' in member)),
  ).toBe(true)
})

test('admins add accounts and change roles through the API, and the audit log records it', async ({
  page,
}) => {
  // Account management has no portal page; the admin API remains the supported path.
  const tag = unique()
  const name = `Roles Person ${tag}`
  const email = `e2e.role.${tag}@thapar.edu`
  const admin = await apiAs(ADMIN)

  const missing = await admin.post('/api/admin/users', { data: { email, role: 'student' } })
  expect(missing.status()).toBe(400)
  const outside = await admin.post('/api/admin/users', {
    data: { name, email: 'person@gmail.com', role: 'student' },
  })
  expect(outside.status()).toBe(400)
  const existing = await admin.post('/api/admin/users', {
    data: { name, email: FACULTY, role: 'student' },
  })
  expect(existing.status()).toBe(409)

  const created = await admin.post('/api/admin/users', {
    data: { name, email, department: 'Civil Engineering', role: 'student' },
  })
  expect(created.ok()).toBe(true)
  const { id } = await data<{ id: string }>(created)

  const faculty = await apiAs(FACULTY)
  expect(
    (await faculty.put(`/api/admin/users/${id}`, { data: { role: 'faculty' } })).status(),
  ).toBe(403)
  expect((await admin.put(`/api/admin/users/${id}`, { data: { role: 'faculty' } })).ok()).toBe(true)

  // An admin cannot change their own role.
  const self = await data<{ user: { id: string } }>(await admin.get('/api/auth/me'))
  const own = await admin.put(`/api/admin/users/${self.user.id}`, { data: { role: 'student' } })
  expect(own.status()).toBe(409)

  // The new role applies at first sign-in.
  const person = await apiAs(email)
  const me = await data<{ user: { id: string; role: string } }>(await person.get('/api/auth/me'))
  expect(me.user.role).toBe('faculty')

  await signIn(page, ADMIN)
  await page.goto('/portal/audit')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Audit log')
  const log = page.getByRole('region', { name: 'Audit log' })
  const added = log.getByRole('row').filter({ hasText: 'Account added' }).filter({ hasText: email })
  await expect(added).toContainText('Test Admin')
  await expect(
    log.getByRole('row').filter({ hasText: `${email}: student → faculty` }),
  ).toContainText('Role changed')
})

test('audit searches and pages across the complete history', async ({ page }) => {
  const tag = unique()
  const kind = `test.audit.${tag}`
  const records = Array.from({ length: 101 }, (_, index) => {
    const offset = index * 2
    return `($${offset + 1}, 'usr_dev_admin', $203, 'cycle', $${offset + 2}, '2020-01-01')`
  })
  const values = Array.from({ length: 101 }, (_, index) => [
    `${tag}-${String(index).padStart(3, '0')}`,
    `record-${tag}-${index}`,
  ]).flat()
  try {
    await sql(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, created_at) VALUES ${records.join(',')}`,
      [...values, kind],
    )
    await signIn(page, ADMIN)
    await page.goto(`/portal/audit?action=${kind}`)
    await expect(page.getByText('1–100 of 101')).toBeVisible()
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(page.getByText('101–101 of 101')).toBeVisible()
    await expect(page.getByRole('table')).toContainText(`record-${tag}-0`)
    await page.getByLabel('Search', { exact: true }).fill(`record-${tag}-0`)
    await expect(page.getByText('1–1 of 1')).toBeVisible()
    await expect(page.getByRole('table')).toContainText(`record-${tag}-0`)
    const admin = await apiAs(ADMIN)
    expect((await admin.get('/api/admin/audit?page=0')).status()).toBe(400)
    expect((await (await apiAs(FACULTY)).get(`/api/admin/audit?action=${kind}`)).status()).toBe(403)
  } finally {
    await sql('DELETE FROM audit_logs WHERE action = $1', [kind])
  }
})

test('the API restricts roles, cycles and the audit log to admins', async () => {
  const admin = await apiAs(ADMIN)
  const faculty = await apiAs(FACULTY)
  const student = await newStudent('Not An Admin')
  const adminId = await userId(admin)
  const cycle = {
    name: `Refusal cycle ${unique()}`,
    startDate: '2031-06-01',
    endDate: '2031-07-31',
  }

  for (const path of ['/api/admin/users', '/api/admin/cycles', '/api/admin/audit']) {
    expect((await fetch(`${API}${path}`)).status, path).toBe(401)
    expect((await faculty.get(path)).status(), path).toBe(403)
    expect((await student.context.get(path)).status(), path).toBe(403)
  }
  expect((await faculty.post('/api/admin/cycles', { data: cycle })).status()).toBe(403)
  expect(
    (
      await faculty.post('/api/admin/users', {
        data: { email: `e2e.${unique()}@thapar.edu`, name: 'Nobody', role: 'admin' },
      })
    ).status(),
  ).toBe(403)
  expect(
    (await faculty.put(`/api/admin/users/${adminId}`, { data: { role: 'student' } })).status(),
  ).toBe(403)

  // Invalid input and wrong state.
  expect((await admin.get('/api/admin/users?role=owner')).status()).toBe(400)
  expect(
    (
      await admin.post('/api/admin/users', {
        data: { email: 'someone@gmail.com', name: 'Outside', role: 'faculty' },
      })
    ).status(),
  ).toBe(400)
  expect(
    (await admin.put(`/api/admin/users/${adminId}`, { data: { role: 'owner' } })).status(),
  ).toBe(400)
  expect(
    (await admin.put(`/api/admin/users/${adminId}`, { data: { role: 'student' } })).status(),
  ).toBe(409)
  expect(
    (await admin.put('/api/admin/users/usr_missing', { data: { role: 'student' } })).status(),
  ).toBe(404)
  for (const [label, invalid] of [
    ['name', { ...cycle, name: 'ab' }],
    ['end before start', { ...cycle, endDate: '2031-05-01' }],
    ['unreal date', { ...cycle, startDate: '2031-02-30' }],
    ['late deadline', { ...cycle, facultyProposalsDeadline: '2031-06-02' }],
  ] as const)
    expect((await admin.post('/api/admin/cycles', { data: invalid })).status(), label).toBe(400)
  expect((await admin.put('/api/admin/cycles/cyc_missing', { data: cycle })).status()).toBe(404)
  // Cycle names are unique.
  expect((await admin.post('/api/admin/cycles', { data: cycle })).ok()).toBe(true)
  expect((await admin.post('/api/admin/cycles', { data: cycle })).status()).toBe(409)
})

test('admins create and edit cycles', async ({ page }) => {
  const tag = unique()
  const name = `Winter cycle ${tag}`

  await signIn(page, ADMIN)
  await page.goto('/portal/cycles')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cycles')
  const table = page.getByRole('table')
  const seeded = table.getByRole('row', { name: /Test Summer Internship/ })
  await expect(seeded).toContainText('Active')
  await expect(
    seeded.getByRole('button', { name: 'Close cycle Test Summer Internship' }),
  ).toBeEnabled()

  await page.getByRole('button', { name: 'New cycle' }).click()
  const create = page.getByRole('dialog', { name: 'New cycle' })
  await create.getByRole('button', { name: 'Create cycle' }).click()
  await expect(create.getByRole('alert')).toHaveText('Name must be at least 3 characters.')
  await create.getByLabel('Name').fill(name)
  await create.getByRole('button', { name: 'Create cycle' }).click()
  await expect(create.getByRole('alert')).toHaveText('Start and end dates are required.')
  await create.getByLabel('Start date').fill('2032-01-10')
  await create.getByLabel('End date').fill('2032-01-05')
  await create.getByRole('button', { name: 'Create cycle' }).click()
  await expect(create.getByRole('alert')).toHaveText('End date must be on or after the start date.')
  await create.getByLabel('End date').fill('2032-02-20')
  await create.getByLabel('Proposal deadline').fill('2031-12-01')
  await create.getByRole('button', { name: 'Create cycle' }).click()
  await expect(create).toBeHidden()
  await expect(page.getByText(`${name} created.`)).toBeVisible()

  const row = table.getByRole('row', { name: new RegExp(name) })
  await expect(row).toContainText('Inactive')
  await expect(row).toContainText('10 Jan 2032')
  await expect(row).toContainText('20 Feb 2032')
  await expect(row).toContainText('1 Dec 2031')
  await expect(row.getByRole('button', { name: `Activate ${name}` })).toBeEnabled()

  await row.getByRole('button', { name: `Edit ${name}` }).click()
  const edit = page.getByRole('dialog', { name: `Edit ${name}` })
  await expect(edit.getByLabel('Start date')).toHaveValue('2032-01-10')
  await edit.getByLabel('Name').fill(`${name} revised`)
  await edit.getByLabel('Enrolment deadline').fill('2032-01-02')
  await edit.getByRole('button', { name: 'Save cycle' }).click()
  await expect(edit).toBeHidden()
  await expect(page.getByText(`${name} revised saved.`)).toBeVisible()
  const revised = table.getByRole('row', { name: new RegExp(`${name} revised`) })
  await expect(revised).toContainText('2 Jan 2032')
  await expect(revised).toContainText('Inactive')
  // Creating and editing never changes which cycle is active.
  await expect(seeded).toContainText('Active')
})

test('people pages are responsive and accessible', async ({ page }) => {
  test.slow()
  await signIn(page, ADMIN)
  for (const [name, path, ready] of [
    ['students', '/portal/students?q=Test+Student', 'Test Student One'],
    ['student profile', '/portal/students/usr_dev_student1', 'Applications'],
    ['faculty', '/portal/faculty?q=Test+Faculty', 'Test Faculty One'],
    ['faculty profile', '/portal/faculty/usr_dev_faculty1', 'Openings'],
    ['cycles', '/portal/cycles', 'Test Summer Internship'],
    ['audit', '/portal/audit', 'Actor'],
  ] as const) {
    await page.goto(path)
    await expect(
      page.locator('#page-content').getByText(ready, { exact: true }).first(),
    ).toBeVisible()
    await expectResponsiveAndAccessible(page, name)
  }

  // Dialogs: the cycle form as an admin, the meeting form as a student.
  await page.goto('/portal/cycles')
  await page.getByRole('button', { name: 'New cycle' }).click()
  await expect(page.getByRole('dialog', { name: 'New cycle' })).toBeVisible()
  await expectResponsiveAndAccessible(page, 'cycle dialog')
  // Escape closes the dialog and returns focus to the control that opened it.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('button', { name: 'New cycle' })).toBeFocused()

  const student = await newStudent('Sweep Student')
  await signIn(page, student.email, student.name)
  await page.goto('/portal/profile')
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await expect(page.getByRole('dialog', { name: 'Edit profile' })).toBeVisible()
  await expectResponsiveAndAccessible(page, 'profile dialog')
  await page.goto('/portal/faculty/usr_dev_faculty1')
  await page.getByRole('button', { name: 'Request a meeting with Test Faculty One' }).click()
  await expect(page.getByRole('dialog', { name: 'Request meeting' })).toBeVisible()
  await expectResponsiveAndAccessible(page, 'meeting dialog')
})
