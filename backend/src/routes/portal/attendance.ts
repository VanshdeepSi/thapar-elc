import {
  ADMIN,
  ANYONE,
  HttpError,
  MENTOR,
  audit,
  date,
  integer,
  newId,
  oneOf,
  readBody,
  route,
  text,
  type Body,
  type Context,
  type Route,
} from '../../http.js'

// Routes for the "attendance" portal module: the lab-hours log, the weekly timetable and
// review meetings. See docs/plans/portal-redesign.md.

/** True when `$n` leads or co-mentors project `p`. */
const mentors = (parameter: string) => `
  (p.lead_mentor_id = ${parameter}
   OR EXISTS (SELECT 1 FROM project_co_mentors m
               WHERE m.project_id = p.id AND m.mentor_id = ${parameter}))`

const isAdmin = (ctx: Context) => ctx.user.role === 'admin'

// ------------------------------------------------------------------------------
// Lab sessions
// ------------------------------------------------------------------------------

interface SessionInput {
  date: string
  hours: number
  status: 'present' | 'absent'
  notes: string
}

async function parseSession(ctx: Context, body: Body): Promise<SessionInput> {
  const sessionDate = date(body, 'date', 'Date', true)
  const status = oneOf(body, 'status', 'Status', ['present', 'absent'] as const)
  const notes = text(body, 'notes', 'Notes', { max: 500 })
  let hours = 0
  if (status === 'present') {
    const raw = body.hours
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0.25 || raw > 12)
      throw new HttpError(400, 'Hours must be a number from 0.25 to 12.')
    if (!Number.isInteger(raw * 4)) throw new HttpError(400, 'Hours must be in quarter hours.')
    hours = raw
  }
  // The centre works in India; a session cannot be logged before its day has begun there.
  const check = await ctx.db.one<{ future: boolean }>(
    `SELECT $1::date > (now() AT TIME ZONE 'Asia/Kolkata')::date AS future`,
    [sessionDate],
  )
  if (check?.future) throw new HttpError(400, 'Date cannot be in the future.')
  return { date: sessionDate, hours, status, notes }
}

/** The approved opening `id` if the caller mentors it (admins: any); 404 otherwise. */
async function mentoredProject(ctx: Context, id: unknown): Promise<{ id: string; title: string }> {
  const project =
    typeof id === 'string'
      ? await ctx.db.one<{ id: string; title: string }>(
          `SELECT p.id, p.title FROM projects p
            WHERE p.id = $1 AND p.status = 'approved' AND ($3 OR ${mentors('$2')})`,
          [id, ctx.user.id, isAdmin(ctx)],
        )
      : null
  if (!project) throw new HttpError(404, 'Opening not found.')
  return project
}

/** A logged session the caller may change (mentor of its opening, or an admin); 404 otherwise. */
async function editableSession(ctx: Context, id: string) {
  const session = await ctx.db.one<{ id: string; studentId: string; projectId: string }>(
    `SELECT l.id, l.student_id AS "studentId", l.project_id AS "projectId"
       FROM lab_sessions l JOIN projects p ON p.id = l.project_id
      WHERE l.id = $1 AND ($3 OR ${mentors('$2')})`,
    [id, ctx.user.id, isAdmin(ctx)],
  )
  if (!session) throw new HttpError(404, 'Lab session not found.')
  return session
}

// GET /api/attendance — student: own log; mentor: their openings; admin: everything
async function listSessions(ctx: Context) {
  const scope =
    ctx.user.role === 'student'
      ? 'l.student_id = $1'
      : isAdmin(ctx)
        ? '$1::text IS NOT NULL'
        : mentors('$1')
  return {
    sessions: await ctx.db.query(
      `SELECT l.id, l.session_date AS date, l.hours::float8 AS hours, l.status, l.notes,
              p.id AS "projectId", p.title AS "projectTitle",
              s.id AS "studentId", s.name AS "studentName", logger.name AS "loggedByName"
         FROM lab_sessions l
         JOIN projects p ON p.id = l.project_id
         JOIN users s ON s.id = l.student_id
         JOIN users logger ON logger.id = l.logged_by
        WHERE ${scope}
        ORDER BY l.session_date DESC, s.name, l.created_at DESC
        LIMIT 2000`,
      [ctx.user.id],
    ),
  }
}

// GET /api/attendance/roster — openings the caller can log for, with their enrolled students
async function roster(ctx: Context) {
  return {
    openings: await ctx.db.query(
      `SELECT p.id, p.title,
              COALESCE((SELECT json_agg(json_build_object('id', s.id, 'name', s.name))
                          FROM (SELECT s.id, s.name
                                  FROM enquiries e JOIN users s ON s.id = e.student_id
                                 WHERE e.project_id = p.id AND e.status = 'enrolled'
                                 ORDER BY s.name) s), '[]') AS students
         FROM projects p
        WHERE p.status = 'approved' AND ($2 OR ${mentors('$1')})
          AND EXISTS (SELECT 1 FROM enquiries e
                       WHERE e.project_id = p.id AND e.status = 'enrolled')
        ORDER BY p.title`,
      [ctx.user.id, isAdmin(ctx)],
    ),
  }
}

// POST /api/attendance
async function logSession(ctx: Context) {
  const body = await readBody(ctx.request)
  const project = await mentoredProject(ctx, body.projectId)
  const studentId = text(body, 'studentId', 'Student', { min: 1, max: 60 })
  const input = await parseSession(ctx, body)
  const enrolled = await ctx.db.one(
    `SELECT 1 FROM enquiries WHERE project_id = $1 AND student_id = $2 AND status = 'enrolled'`,
    [project.id, studentId],
  )
  if (!enrolled) throw new HttpError(409, 'This student is not enrolled on the opening.')
  const created = await ctx.db.one<{ id: string }>(
    `INSERT INTO lab_sessions (id, student_id, project_id, session_date, hours, status, notes,
                               logged_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (student_id, project_id, session_date) DO NOTHING
     RETURNING id`,
    [
      newId('lab'),
      studentId,
      project.id,
      input.date,
      input.hours,
      input.status,
      input.notes,
      ctx.user.id,
    ],
  )
  if (!created)
    throw new HttpError(409, 'A session is already logged for this student on that date.')
  if (isAdmin(ctx))
    await audit(ctx, 'attendance.log', 'lab_session', created.id, {
      studentId,
      projectId: project.id,
      date: input.date,
    })
  return created
}

// PUT /api/attendance/:id
async function updateSession(ctx: Context) {
  const body = await readBody(ctx.request)
  const session = await editableSession(ctx, ctx.params[0])
  const input = await parseSession(ctx, body)
  const updated = await ctx.db.query(
    `UPDATE lab_sessions SET session_date = $2, hours = $3, status = $4, notes = $5
      WHERE id = $1
        AND NOT EXISTS (SELECT 1 FROM lab_sessions o
                         WHERE o.student_id = $6 AND o.project_id = $7
                           AND o.session_date = $2 AND o.id <> $1)
      RETURNING id`,
    [
      session.id,
      input.date,
      input.hours,
      input.status,
      input.notes,
      session.studentId,
      session.projectId,
    ],
  )
  if (!updated.length)
    throw new HttpError(409, 'A session is already logged for this student on that date.')
  if (isAdmin(ctx))
    await audit(ctx, 'attendance.update', 'lab_session', session.id, { date: input.date })
  return { id: session.id }
}

// DELETE /api/attendance/:id
async function deleteSession(ctx: Context) {
  const session = await editableSession(ctx, ctx.params[0])
  await ctx.db.query('DELETE FROM lab_sessions WHERE id = $1', [session.id])
  if (isAdmin(ctx))
    await audit(ctx, 'attendance.delete', 'lab_session', session.id, {
      studentId: session.studentId,
      projectId: session.projectId,
    })
  return { deleted: true }
}

// ------------------------------------------------------------------------------
// Weekly timetable
// ------------------------------------------------------------------------------

function clock(body: Body, key: string, label: string): string {
  const value = body[key]
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value))
    throw new HttpError(400, `${label} must be a time in HH:MM format.`)
  return value
}

async function parseBlock(ctx: Context, body: Body) {
  const weekday = integer(body, 'weekday', 'Day', 1, 7)
  const startTime = clock(body, 'startTime', 'Start time')
  const endTime = clock(body, 'endTime', 'End time')
  if (endTime <= startTime) throw new HttpError(400, 'End time must be after the start time.')
  const title = text(body, 'title', 'Title', { min: 3, max: 160 })
  const location = text(body, 'location', 'Location', { max: 160 })
  const cohort = text(body, 'cohort', 'Cohort', { max: 120 })
  const mentorId = text(body, 'mentorId', 'Mentor', { max: 60 }) || null
  if (mentorId) {
    const mentor = await ctx.db.one(
      `SELECT 1 FROM users WHERE id = $1 AND role IN ('faculty', 'admin')`,
      [mentorId],
    )
    if (!mentor) throw new HttpError(400, 'Mentor must be a faculty or admin account.')
  }
  return { weekday, startTime, endTime, title, location, cohort, mentorId }
}

async function activeCycle(ctx: Context) {
  return ctx.db.one<{ id: string; name: string }>(`SELECT id, name FROM cycles WHERE is_active`)
}

// GET /api/timetable — the active cycle's week
async function timetable(ctx: Context) {
  const cycle = await activeCycle(ctx)
  const blocks = cycle
    ? await ctx.db.query(
        `SELECT b.id, b.weekday, to_char(b.start_time, 'HH24:MI') AS "startTime",
                to_char(b.end_time, 'HH24:MI') AS "endTime", b.title, b.location, b.cohort,
                b.mentor_id AS "mentorId", u.name AS "mentorName"
           FROM timetable_blocks b LEFT JOIN users u ON u.id = b.mentor_id
          WHERE b.cycle_id = $1
          ORDER BY b.weekday, b.start_time, b.title`,
        [cycle.id],
      )
    : []
  // Only the people who manage blocks need the list of mentors to assign.
  const mentorOptions = isAdmin(ctx)
    ? await ctx.db.query(
        `SELECT id, name FROM users WHERE role IN ('faculty', 'admin') ORDER BY name`,
      )
    : []
  return { cycle, blocks, mentors: mentorOptions }
}

// POST /api/timetable
async function createBlock(ctx: Context) {
  const input = await parseBlock(ctx, await readBody(ctx.request))
  const cycle = await activeCycle(ctx)
  if (!cycle) throw new HttpError(409, 'No cycle is active.')
  const id = newId('ttb')
  await ctx.db.query(
    `INSERT INTO timetable_blocks (id, cycle_id, weekday, start_time, end_time, title, location,
                                   mentor_id, cohort)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      id,
      cycle.id,
      input.weekday,
      input.startTime,
      input.endTime,
      input.title,
      input.location,
      input.mentorId,
      input.cohort,
    ],
  )
  await audit(ctx, 'timetable.create', 'timetable_block', id, { title: input.title })
  return { id }
}

// PUT /api/timetable/:id
async function updateBlock(ctx: Context) {
  const input = await parseBlock(ctx, await readBody(ctx.request))
  const updated = await ctx.db.query(
    `UPDATE timetable_blocks
        SET weekday = $2, start_time = $3, end_time = $4, title = $5, location = $6,
            mentor_id = $7, cohort = $8
      WHERE id = $1 RETURNING id`,
    [
      ctx.params[0],
      input.weekday,
      input.startTime,
      input.endTime,
      input.title,
      input.location,
      input.mentorId,
      input.cohort,
    ],
  )
  if (!updated.length) throw new HttpError(404, 'Timetable block not found.')
  await audit(ctx, 'timetable.update', 'timetable_block', ctx.params[0], { title: input.title })
  return { id: ctx.params[0] }
}

// DELETE /api/timetable/:id
async function deleteBlock(ctx: Context) {
  const deleted = await ctx.db.query<{ title: string }>(
    'DELETE FROM timetable_blocks WHERE id = $1 RETURNING title',
    [ctx.params[0]],
  )
  if (!deleted.length) throw new HttpError(404, 'Timetable block not found.')
  await audit(ctx, 'timetable.delete', 'timetable_block', ctx.params[0], {
    title: deleted[0].title,
  })
  return { deleted: true }
}

// ------------------------------------------------------------------------------
// Review meetings
// ------------------------------------------------------------------------------

/** Students a faculty mentor may invite: applicants and members of their openings. */
const MENTOR_STUDENTS = `
  SELECT e.student_id FROM enquiries e JOIN projects p ON p.id = e.project_id
   WHERE ${mentors('$1')}`

// GET /api/meetings — the caller's meetings (admins: all) and the people they can meet
async function listMeetings(ctx: Context) {
  const meetings = await ctx.db.query(
    `SELECT m.id, m.scheduled_at AS "scheduledAt", m.agenda, m.status,
            m.project_id AS "projectId", p.title AS "projectTitle",
            m.faculty_id AS "facultyId", f.name AS "facultyName",
            m.student_id AS "studentId", s.name AS "studentName",
            creator.name AS "createdByName", m.created_at AS "createdAt"
       FROM meetings m
       JOIN users f ON f.id = m.faculty_id
       JOIN users s ON s.id = m.student_id
       JOIN users creator ON creator.id = m.created_by
       LEFT JOIN projects p ON p.id = m.project_id
      WHERE $2 OR m.faculty_id = $1 OR m.student_id = $1
      ORDER BY (m.status = 'scheduled') DESC, m.scheduled_at DESC
      LIMIT 1000`,
    [ctx.user.id, isAdmin(ctx)],
  )
  // Whom the caller can meet, each with the openings the meeting can be about.
  const people =
    ctx.user.role === 'student'
      ? await ctx.db.query(
          `SELECT u.id, u.name,
                  COALESCE((SELECT json_agg(json_build_object('id', p.id, 'title', p.title))
                              FROM (SELECT p.id, p.title FROM projects p
                                     WHERE p.status = 'approved' AND ${mentors('u.id')}
                                     ORDER BY p.title) p), '[]')
                    AS openings
             FROM users u WHERE u.role = 'faculty' ORDER BY u.name`,
        )
      : await ctx.db.query(
          `SELECT u.id, u.name,
                  COALESCE((SELECT json_agg(json_build_object('id', p.id, 'title', p.title))
                              FROM (SELECT p.id, p.title
                                      FROM enquiries e JOIN projects p ON p.id = e.project_id
                                     WHERE e.student_id = u.id AND p.status = 'approved'
                                       AND ($2 OR ${mentors('$1')})
                                     ORDER BY p.title) p), '[]') AS openings
             FROM users u
            WHERE u.role = 'student' AND ($2 OR u.id IN (${MENTOR_STUDENTS}))
            ORDER BY u.name
            LIMIT 1000`,
          [ctx.user.id, isAdmin(ctx)],
        )
  return { meetings, people }
}

// POST /api/meetings { facultyId | studentId, scheduledAt, agenda, projectId? }
async function createMeeting(ctx: Context) {
  const body = await readBody(ctx.request)
  const asStudent = ctx.user.role === 'student'
  const otherId = text(
    body,
    asStudent ? 'facultyId' : 'studentId',
    asStudent ? 'Faculty member' : 'Student',
    { min: 1, max: 60 },
  )
  const agenda = text(body, 'agenda', 'Agenda', { min: 3, max: 500 })
  const scheduled = new Date(typeof body.scheduledAt === 'string' ? body.scheduledAt : '')
  if (Number.isNaN(scheduled.getTime())) throw new HttpError(400, 'Date and time are required.')
  if (scheduled.getTime() <= Date.now())
    throw new HttpError(400, 'Date and time must be in the future.')
  if (scheduled.getTime() > Date.now() + 366 * 24 * 60 * 60 * 1000)
    throw new HttpError(400, 'Date and time must be within a year.')

  if (asStudent) {
    const faculty = await ctx.db.one(
      `SELECT 1 FROM users WHERE id = $1 AND role IN ('faculty', 'admin')`,
      [otherId],
    )
    if (!faculty) throw new HttpError(404, 'Faculty member not found.')
  } else {
    // A mentor may invite the students of their own openings; an admin, any student.
    const student = await ctx.db.one(
      `SELECT 1 FROM users u
        WHERE u.id = $3 AND u.role = 'student' AND ($2 OR u.id IN (${MENTOR_STUDENTS}))`,
      [ctx.user.id, isAdmin(ctx), otherId],
    )
    if (!student) throw new HttpError(404, 'Student not found.')
  }
  const facultyId = asStudent ? otherId : ctx.user.id
  const studentId = asStudent ? ctx.user.id : otherId

  let projectId: string | null = null
  if (body.projectId !== undefined && body.projectId !== null && body.projectId !== '') {
    // The opening must be one the meeting's faculty member mentors (admins: any approved one).
    const project =
      typeof body.projectId === 'string'
        ? await ctx.db.one<{ id: string }>(
            `SELECT p.id FROM projects p
              WHERE p.id = $1 AND p.status = 'approved'
                AND (${mentors('$2')}
                     OR EXISTS (SELECT 1 FROM users a WHERE a.id = $2 AND a.role = 'admin'))`,
            [body.projectId, facultyId],
          )
        : null
    if (!project) throw new HttpError(404, 'Opening not found.')
    projectId = project.id
  }

  const id = newId('mtg')
  await ctx.db.query(
    `INSERT INTO meetings (id, project_id, faculty_id, student_id, scheduled_at, agenda,
                           created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [id, projectId, facultyId, studentId, scheduled.toISOString(), agenda, ctx.user.id],
  )
  return { id, status: 'scheduled' }
}

// POST /api/meetings/:id/status { status: completed | cancelled }
async function setMeetingStatus(ctx: Context) {
  const status = oneOf(await readBody(ctx.request), 'status', 'Status', [
    'completed',
    'cancelled',
  ] as const)
  const meeting = await ctx.db.one<{ id: string; status: string }>(
    `SELECT id, status FROM meetings
      WHERE id = $1 AND ($3 OR faculty_id = $2 OR student_id = $2)`,
    [ctx.params[0], ctx.user.id, isAdmin(ctx)],
  )
  // The same 404 for "missing" and "not yours" avoids confirming other people's meetings.
  if (!meeting) throw new HttpError(404, 'Meeting not found.')
  const updated = await ctx.db.query(
    `UPDATE meetings SET status = $2 WHERE id = $1 AND status = 'scheduled' RETURNING id`,
    [meeting.id, status],
  )
  if (!updated.length) throw new HttpError(409, `This meeting is already ${meeting.status}.`)
  if (isAdmin(ctx)) await audit(ctx, `meeting.${status}`, 'meeting', meeting.id)
  return { status }
}

const lab = { tag: 'Attendance' }
const week = { tag: 'Timetable' }
const meet = { tag: 'Meetings' }

export const routes: Route[] = [
  route('GET', '/api/attendance', ANYONE, listSessions, {
    summary: 'Lab sessions: your own log, your openings, or all (admin)',
    ...lab,
  }),
  route('GET', '/api/attendance/roster', MENTOR, roster, {
    summary: 'Openings you can log for, with their enrolled students',
    ...lab,
  }),
  route('POST', '/api/attendance', MENTOR, logSession, {
    summary: 'Log a lab session for an enrolled student',
    ...lab,
  }),
  route('PUT', '/api/attendance/:id', MENTOR, updateSession, {
    summary: 'Correct a logged lab session',
    ...lab,
  }),
  route('DELETE', '/api/attendance/:id', MENTOR, deleteSession, {
    summary: 'Remove a logged lab session',
    ...lab,
  }),

  route('GET', '/api/timetable', ANYONE, timetable, {
    summary: 'Weekly lab timetable for the active cycle',
    ...week,
  }),
  route('POST', '/api/timetable', ADMIN, createBlock, {
    summary: 'Add a weekly timetable block',
    ...week,
  }),
  route('PUT', '/api/timetable/:id', ADMIN, updateBlock, {
    summary: 'Edit a weekly timetable block',
    ...week,
  }),
  route('DELETE', '/api/timetable/:id', ADMIN, deleteBlock, {
    summary: 'Remove a weekly timetable block',
    ...week,
  }),

  route('GET', '/api/meetings', ANYONE, listMeetings, {
    summary: 'Your review meetings (all for admins) and the people you can meet',
    ...meet,
  }),
  route('POST', '/api/meetings', ANYONE, createMeeting, {
    summary: 'Schedule a review meeting (student: facultyId; mentor: studentId)',
    ...meet,
  }),
  route('POST', '/api/meetings/:id/status', ANYONE, setMeetingStatus, {
    summary: 'Mark a meeting completed or cancel it',
    ...meet,
  }),
]
