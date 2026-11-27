import {
  ADMIN,
  ANYONE,
  HttpError,
  MENTOR,
  audit,
  readBody,
  route,
  stringList,
  text,
  type Body,
  type Context,
  type Route,
} from '../../http.js'
import { mentorScope } from '../faculty.js'

// Routes for the "people" portal module: student and faculty directories and profiles.
// See docs/plans/portal-redesign.md. Roles, cycles and the audit log use /api/admin/*.

const escapeLike = (value: string) => value.replace(/[%_\\]/g, '\\$&')

const search = (ctx: Context) => (ctx.url.searchParams.get('q') ?? '').trim().slice(0, 100)

const department = (ctx: Context) =>
  (ctx.url.searchParams.get('department') ?? '').trim().slice(0, 120)

/** An optional `https://` link, or null when empty. */
function link(body: Body, key: string, label: string): string | null {
  const value = text(body, key, label, { max: 300 })
  if (!value) return null
  let parsed: URL | null = null
  try {
    parsed = new URL(value)
  } catch {
    parsed = null
  }
  if (!parsed || parsed.protocol !== 'https:' || /\s/.test(value))
    throw new HttpError(400, `${label} must be a link starting with https://.`)
  return value
}

// --- Students ---------------------------------------------------------------

// GET /api/people/students?q=&department=
async function listStudents(ctx: Context) {
  return {
    departments: (
      await ctx.db.query<{ department: string }>(
        `SELECT DISTINCT department FROM users
          WHERE role = 'student' AND department IS NOT NULL AND department <> ''
          ORDER BY department`,
      )
    ).map((row) => row.department),
    students: await ctx.db.query(
      `SELECT u.id, u.name, u.roll_number AS "rollNumber", u.department,
              u.year_of_study AS "yearOfStudy", u.cgpa::float8 AS cgpa,
              (SELECT json_build_object('id', p.id, 'title', p.title,
                                        'projectNumber', p.project_number)
                 FROM enquiries e JOIN projects p ON p.id = e.project_id
                WHERE e.student_id = u.id AND e.status = 'enrolled'
                  AND ${mentorScope(ctx.user, 3).sql}
                ORDER BY e.updated_at DESC LIMIT 1) AS opening,
              (SELECT json_build_object('number', c.certificate_number, 'status', c.status)
                 FROM certificates c JOIN projects p ON p.id = c.project_id
                WHERE c.student_id = u.id AND ${mentorScope(ctx.user, 3).sql}
                ORDER BY (c.status = 'revoked'), c.created_at DESC LIMIT 1) AS certificate
         FROM users u
        WHERE u.role = 'student'
          AND ($1 = '' OR u.name ILIKE '%' || $1 || '%' OR u.email ILIKE '%' || $1 || '%'
               OR u.roll_number ILIKE '%' || $1 || '%')
          AND ($2 = '' OR u.department = $2)
          AND ${facultyKnowsStudent(3)}
        ORDER BY u.name, u.id LIMIT 500`,
      [escapeLike(search(ctx)), department(ctx), mentorScope(ctx.user, 3).id],
    ),
  }
}

/**
 * Faculty see a student only through their own work: an application to an opening they lead or
 * co-mentor, or an application to a team they lead. `$param` is the faculty id ('' otherwise).
 */
function facultyKnowsStudent(param: number, student = 'u.id') {
  return `($${param} = '' OR EXISTS (
            SELECT 1 FROM enquiries ke JOIN projects p ON p.id = ke.project_id
             WHERE ke.student_id = ${student}
               AND (p.lead_mentor_id = $${param} OR EXISTS (
                     SELECT 1 FROM project_co_mentors kc
                      WHERE kc.project_id = p.id AND kc.mentor_id = $${param})))
          OR EXISTS (
            SELECT 1 FROM team_applications ka JOIN teams kt ON kt.id = ka.team_id
             WHERE ka.student_id = ${student} AND kt.lead_mentor_id = $${param}))`
}

/**
 * A student record is visible to that student, to admins and to faculty connected to the student
 * (see `facultyKnowsStudent`); never to another student.
 */
function requireStudentAccess(ctx: Context, id: string): void {
  if (ctx.user.role === 'student' && ctx.user.id !== id)
    throw new HttpError(403, 'You can view only your own profile.')
}

// GET /api/people/students/:id
async function studentProfile(ctx: Context) {
  const id = ctx.params[0]
  requireStudentAccess(ctx, id)
  const student = await ctx.db.one(
    `SELECT id, name, email, department, roll_number AS "rollNumber",
            year_of_study AS "yearOfStudy", cgpa::float8 AS cgpa, bio, skills,
            resume_url AS "resumeUrl", github_url AS "githubUrl", linkedin_url AS "linkedinUrl"
       FROM users u WHERE u.id = $1 AND u.role = 'student' AND ${facultyKnowsStudent(2)}`,
    [id, mentorScope(ctx.user, 2).id],
  )
  if (!student) throw new HttpError(404, 'Student not found.')
  const applications = await ctx.db.query(
    `SELECT e.id, e.status, e.created_at AS "createdAt", p.id AS "projectId", p.title,
            p.project_number AS "projectNumber", lead.name AS "mentorName",
            (SELECT json_build_object('number', c.certificate_number, 'status', c.status,
                                      'issueDate', c.issue_date)
               FROM certificates c
              WHERE c.student_id = e.student_id AND c.project_id = e.project_id
              LIMIT 1) AS certificate
       FROM enquiries e
       JOIN projects p ON p.id = e.project_id
       JOIN users lead ON lead.id = p.lead_mentor_id
      WHERE e.student_id = $1 AND ${mentorScope(ctx.user, 2).sql}
      ORDER BY (e.status = 'enrolled') DESC, e.created_at DESC`,
    [id, mentorScope(ctx.user, 2).id],
  )
  return { student, applications }
}

// PUT /api/people/students/:id — the student's own details. CGPA is set by an admin only.
async function updateStudent(ctx: Context) {
  const id = ctx.params[0]
  if (ctx.user.id !== id) throw new HttpError(403, 'You can edit only your own profile.')
  if (ctx.user.role !== 'student') throw new HttpError(404, 'Student not found.')
  const body = await readBody(ctx.request)
  if (body.cgpa !== undefined) throw new HttpError(403, 'Only an admin can change CGPA.')
  const rollNumber = text(body, 'rollNumber', 'Roll no.', { max: 20 })
  if (rollNumber && !/^[A-Za-z0-9-]{4,20}$/.test(rollNumber))
    throw new HttpError(400, 'Roll no. must be 4 to 20 letters, digits or hyphens.')
  const year = body.yearOfStudy ?? null
  if (
    year !== null &&
    (typeof year !== 'number' || !Number.isInteger(year) || year < 1 || year > 6)
  )
    throw new HttpError(400, 'Year must be a whole number from 1 to 6.')
  await ctx.db.query(
    `UPDATE users SET department = NULLIF($2, ''), roll_number = NULLIF($3, ''),
            year_of_study = $4, bio = $5, skills = $6, resume_url = $7, github_url = $8,
            linkedin_url = $9, updated_at = now()
      WHERE id = $1`,
    [
      id,
      text(body, 'department', 'Department', { max: 120 }),
      rollNumber,
      year,
      text(body, 'bio', 'Bio', { max: 1000 }),
      JSON.stringify([
        ...new Set(stringList(body, 'skills', 'Skills', { maxItems: 20, maxLength: 40 })),
      ]),
      link(body, 'resumeUrl', 'Resume link'),
      link(body, 'githubUrl', 'GitHub link'),
      link(body, 'linkedinUrl', 'LinkedIn link'),
    ],
  )
  return { id }
}

// PUT /api/people/students/:id/cgpa
async function updateCgpa(ctx: Context) {
  const id = ctx.params[0]
  const body = await readBody(ctx.request)
  const cgpa = body.cgpa ?? null
  if (
    cgpa !== null &&
    (typeof cgpa !== 'number' ||
      !Number.isFinite(cgpa) ||
      cgpa < 0 ||
      cgpa > 10 ||
      Math.abs(cgpa * 100 - Math.round(cgpa * 100)) > 1e-6)
  )
    throw new HttpError(400, 'CGPA must be a number from 0 to 10 with at most two decimals.')
  return ctx.db.tx(async () => {
    const student = await ctx.db.one<{ cgpa: number | null }>(
      `SELECT cgpa::float8 AS cgpa FROM users WHERE id = $1 AND role = 'student' FOR UPDATE`,
      [id],
    )
    if (!student) throw new HttpError(404, 'Student not found.')
    await ctx.db.query('UPDATE users SET cgpa = $2, updated_at = now() WHERE id = $1', [id, cgpa])
    await audit(ctx, 'student.cgpa', 'user', id, { from: student.cgpa, to: cgpa })
    return { cgpa }
  })
}

// --- Faculty ----------------------------------------------------------------

/** Approved openings a mentor leads or co-mentors. */
const MENTORS_OPENING = `
  p.status = 'approved'
  AND (p.lead_mentor_id = u.id
       OR EXISTS (SELECT 1 FROM project_co_mentors m
                   WHERE m.project_id = p.id AND m.mentor_id = u.id))`

// GET /api/people/faculty?q=&department=
async function listFaculty(ctx: Context) {
  return {
    departments: (
      await ctx.db.query<{ department: string }>(
        `SELECT DISTINCT department FROM users
          WHERE role IN ('faculty', 'admin') AND department IS NOT NULL AND department <> ''
          ORDER BY department`,
      )
    ).map((row) => row.department),
    faculty: await ctx.db.query(
      `SELECT u.id, u.name, u.designation, u.department,
              (SELECT count(*)::int FROM projects p
                WHERE ${MENTORS_OPENING} AND ${mentorScope(ctx.user, 3).sql}) AS openings
         FROM users u
        WHERE u.role IN ('faculty', 'admin')
          AND ($1 = '' OR u.name ILIKE '%' || $1 || '%' OR u.designation ILIKE '%' || $1 || '%')
          AND ($2 = '' OR u.department = $2)
        ORDER BY u.name, u.id LIMIT 500`,
      [escapeLike(search(ctx)), department(ctx), mentorScope(ctx.user, 3).id],
    ),
  }
}

// GET /api/people/faculty/:id
async function facultyProfile(ctx: Context) {
  const member = await ctx.db.one(
    `SELECT id, name, email, role, designation, department, bio
       FROM users WHERE id = $1 AND role IN ('faculty', 'admin')`,
    [ctx.params[0]],
  )
  if (!member) throw new HttpError(404, 'Faculty member not found.')
  const openings = await ctx.db.query(
    `SELECT p.id, p.project_number AS "projectNumber", p.title, p.kind, p.department,
            p.seats_total AS "seatsTotal", p.seats_open AS "seatsOpen", c.name AS "cycleName",
            (p.lead_mentor_id = u.id) AS lead
       FROM projects p
       JOIN cycles c ON c.id = p.cycle_id
       JOIN users u ON u.id = $1
      WHERE ${MENTORS_OPENING} AND ${mentorScope(ctx.user, 2).sql}
      ORDER BY c.start_date DESC, p.project_number NULLS LAST, p.title`,
    [ctx.params[0], mentorScope(ctx.user, 2).id],
  )
  return { member, openings }
}

// PUT /api/people/faculty/:id — a mentor's own designation, department and bio
async function updateFaculty(ctx: Context) {
  if (ctx.user.id !== ctx.params[0]) throw new HttpError(403, 'You can edit only your own profile.')
  const body = await readBody(ctx.request)
  await ctx.db.query(
    `UPDATE users SET designation = NULLIF($2, ''), department = NULLIF($3, ''), bio = $4,
            updated_at = now()
      WHERE id = $1`,
    [
      ctx.user.id,
      text(body, 'designation', 'Designation', { max: 120 }),
      text(body, 'department', 'Department', { max: 120 }),
      text(body, 'bio', 'Bio', { max: 1000 }),
    ],
  )
  return { id: ctx.user.id }
}

const tag = 'People'

export const routes: Route[] = [
  route('GET', '/api/people/students', MENTOR, listStudents, {
    summary: 'Student directory with enrolled opening and certificate (staff)',
    tag,
  }),
  route('GET', '/api/people/students/:id', ANYONE, studentProfile, {
    summary: 'Student profile (the student or staff)',
    tag,
  }),
  route('PUT', '/api/people/students/:id', ANYONE, updateStudent, {
    summary: "Update the signed-in student's own profile",
    tag,
  }),
  route('PUT', '/api/people/students/:id/cgpa', ADMIN, updateCgpa, {
    summary: "Set a student's CGPA (admin)",
    tag,
  }),
  route('GET', '/api/people/faculty', ANYONE, listFaculty, {
    summary: 'Faculty directory with approved openings count',
    tag,
  }),
  route('GET', '/api/people/faculty/:id', ANYONE, facultyProfile, {
    summary: 'Faculty profile with approved openings',
    tag,
  }),
  route('PUT', '/api/people/faculty/:id', MENTOR, updateFaculty, {
    summary: "Update the signed-in mentor's own profile",
    tag,
  }),
]
