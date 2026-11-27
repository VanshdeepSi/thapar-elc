import {
  ADMIN,
  ANYONE,
  audit,
  date,
  HttpError,
  integer,
  MENTOR,
  newId,
  oneOf,
  readBody,
  route,
  STUDENT,
  text,
  type Body,
  type Context,
  type Route,
} from '../../http.js'

// Routes for the "programme" portal module: year-round teams and events.
// See docs/plans/portal-redesign.md.

/** The centre's calendar day; events are dated in campus time, not the database's zone. */
const TODAY = `(now() AT TIME ZONE 'Asia/Kolkata')::date`

// ---------------------------------------------------------------------------------------------
// Teams
// ---------------------------------------------------------------------------------------------

interface TeamRow {
  id: string
  code: string
  name: string
  domain: string
  description: string
  leadMentorId: string | null
  leadMentorName: string | null
  seatsTotal: number
  seatsFilled: number
}

const TEAM_COLUMNS = `
  t.id, t.code, t.name, t.domain, t.description,
  t.lead_mentor_id AS "leadMentorId", lead.name AS "leadMentorName",
  t.seats_total AS "seatsTotal", t.seats_filled AS "seatsFilled"`

const canDecide = (ctx: Context, team: { leadMentorId: string | null }) =>
  ctx.user.role === 'admin' || team.leadMentorId === ctx.user.id

/** A faculty or admin account id, or null when the field is empty. */
async function mentorId(ctx: Context, body: Body, key: string, label: string) {
  const id = text(body, key, label, { max: 64 })
  if (!id) return null
  const mentor = await ctx.db.one(
    `SELECT id FROM users WHERE id = $1 AND role IN ('faculty', 'admin')`,
    [id],
  )
  if (!mentor) throw new HttpError(400, `${label} must be a faculty or admin account.`)
  return id
}

async function parseTeam(ctx: Context, body: Body) {
  const code = text(body, 'code', 'Code', { min: 2, max: 24 }).toUpperCase()
  if (!/^[A-Z0-9_-]+$/.test(code))
    throw new HttpError(400, 'Code may contain only letters, digits, hyphens and underscores.')
  return {
    code,
    name: text(body, 'name', 'Name', { min: 2, max: 120 }),
    domain: text(body, 'domain', 'Domain', { max: 120 }),
    description: text(body, 'description', 'Description', { max: 600 }),
    leadMentorId: await mentorId(ctx, body, 'leadMentorId', 'Lead mentor'),
    seatsTotal: integer(body, 'seatsTotal', 'Seats', 1, 200),
  }
}

async function listTeams(ctx: Context) {
  const teams = await ctx.db.query<
    TeamRow & {
      applicantsTotal: number
      applicantsPending: number
      myApplication: 'pending' | 'accepted' | 'rejected' | null
    }
  >(
    `SELECT ${TEAM_COLUMNS},
            (SELECT count(*)::int FROM team_applications a WHERE a.team_id = t.id)
              AS "applicantsTotal",
            (SELECT count(*)::int FROM team_applications a
              WHERE a.team_id = t.id AND a.status = 'pending') AS "applicantsPending",
            (SELECT a.status FROM team_applications a
              WHERE a.team_id = t.id AND a.student_id = $1) AS "myApplication"
       FROM teams t LEFT JOIN users lead ON lead.id = t.lead_mentor_id
      ORDER BY t.name`,
    [ctx.user.id],
  )
  return { teams: teams.map((team) => ({ ...team, canDecide: canDecide(ctx, team) })) }
}

async function listMentors(ctx: Context) {
  return {
    mentors: await ctx.db.query(
      `SELECT id, name, department FROM users WHERE role IN ('faculty', 'admin') ORDER BY name`,
    ),
  }
}

async function createTeam(ctx: Context) {
  const input = await parseTeam(ctx, await readBody(ctx.request))
  if (await ctx.db.one('SELECT 1 FROM teams WHERE code = $1', [input.code]))
    throw new HttpError(409, `A team with the code ${input.code} already exists.`)
  const id = newId('team')
  await ctx.db.query(
    `INSERT INTO teams (id, code, name, domain, description, lead_mentor_id, seats_total)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      id,
      input.code,
      input.name,
      input.domain,
      input.description,
      input.leadMentorId,
      input.seatsTotal,
    ],
  )
  await audit(ctx, 'team.create', 'team', id, { code: input.code, seatsTotal: input.seatsTotal })
  return { id }
}

async function updateTeam(ctx: Context) {
  const id = ctx.params[0]
  const input = await parseTeam(ctx, await readBody(ctx.request))
  await ctx.db.tx(async () => {
    const team = await ctx.db.one<{ seatsFilled: number }>(
      `SELECT seats_filled AS "seatsFilled" FROM teams WHERE id = $1 FOR UPDATE`,
      [id],
    )
    if (!team) throw new HttpError(404, 'Team not found.')
    if (input.seatsTotal < team.seatsFilled)
      throw new HttpError(409, `Seats cannot be fewer than the ${team.seatsFilled} already filled.`)
    if (await ctx.db.one('SELECT 1 FROM teams WHERE code = $1 AND id <> $2', [input.code, id]))
      throw new HttpError(409, `A team with the code ${input.code} already exists.`)
    await ctx.db.query(
      `UPDATE teams SET code = $2, name = $3, domain = $4, description = $5,
                        lead_mentor_id = $6, seats_total = $7
        WHERE id = $1`,
      [
        id,
        input.code,
        input.name,
        input.domain,
        input.description,
        input.leadMentorId,
        input.seatsTotal,
      ],
    )
  })
  await audit(ctx, 'team.update', 'team', id, { code: input.code, seatsTotal: input.seatsTotal })
  return { id }
}

async function applyToTeam(ctx: Context) {
  const teamId = ctx.params[0]
  const note = text(await readBody(ctx.request), 'note', 'Note', { max: 500 })
  if (!(await ctx.db.one('SELECT 1 FROM teams WHERE id = $1', [teamId])))
    throw new HttpError(404, 'Team not found.')
  const id = newId('tap')
  const created = await ctx.db.one(
    `INSERT INTO team_applications (id, team_id, student_id, note) VALUES ($1, $2, $3, $4)
     ON CONFLICT (team_id, student_id) DO NOTHING RETURNING id`,
    [id, teamId, ctx.user.id, note],
  )
  if (!created) throw new HttpError(409, 'You have already applied to this team.')
  return { id, status: 'pending' }
}

async function loadTeam(ctx: Context, id: string, lock = false) {
  const team = await ctx.db.one<{
    id: string
    name: string
    leadMentorId: string | null
    seatsTotal: number
    seatsFilled: number
  }>(
    `SELECT id, name, lead_mentor_id AS "leadMentorId", seats_total AS "seatsTotal",
            seats_filled AS "seatsFilled"
       FROM teams WHERE id = $1 ${lock ? 'FOR UPDATE' : ''}`,
    [id],
  )
  if (!team) throw new HttpError(404, 'Team not found.')
  if (!canDecide(ctx, team))
    throw new HttpError(403, 'Only the lead mentor or an admin can review this team.')
  return team
}

async function teamApplications(ctx: Context) {
  const team = await loadTeam(ctx, ctx.params[0])
  return {
    applications: await ctx.db.query(
      `SELECT a.id, a.status, a.note, a.created_at AS "createdAt",
              u.id AS "studentId", u.name AS "studentName", u.email AS "studentEmail",
              u.department AS "studentDepartment"
         FROM team_applications a JOIN users u ON u.id = a.student_id
        WHERE a.team_id = $1
        ORDER BY a.created_at, a.id`,
      [team.id],
    ),
  }
}

async function decideApplication(ctx: Context) {
  const [teamId, applicationId] = ctx.params
  const decision = oneOf(await readBody(ctx.request), 'decision', 'Decision', [
    'accept',
    'reject',
  ] as const)
  const status = decision === 'accept' ? 'accepted' : 'rejected'
  await ctx.db.tx(async () => {
    // The team row is the lock that serialises seat counting.
    const team = await loadTeam(ctx, teamId, true)
    const application = await ctx.db.one<{ status: string }>(
      `SELECT status FROM team_applications WHERE id = $1 AND team_id = $2 FOR UPDATE`,
      [applicationId, team.id],
    )
    if (!application) throw new HttpError(404, 'Application not found.')
    if (application.status !== 'pending')
      throw new HttpError(409, `This application has already been ${application.status}.`)
    if (decision === 'accept') {
      if (team.seatsFilled >= team.seatsTotal)
        throw new HttpError(409, `${team.name} has no seats left.`)
      await ctx.db.query('UPDATE teams SET seats_filled = seats_filled + 1 WHERE id = $1', [
        team.id,
      ])
    }
    await ctx.db.query('UPDATE team_applications SET status = $2, decided_by = $3 WHERE id = $1', [
      applicationId,
      status,
      ctx.user.id,
    ])
  })
  await audit(ctx, `team.application.${decision}`, 'team_application', applicationId, { teamId })
  return { id: applicationId, status }
}

// ---------------------------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------------------------

const EVENT_KINDS = ['workshop', 'bootcamp', 'demo_day', 'other'] as const

/** A clock time as 'HH:MM'. */
function time(body: Body, key: string, label: string): string {
  const value = body[key]
  if (value === undefined || value === null || value === '')
    throw new HttpError(400, `${label} is required.`)
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value))
    throw new HttpError(400, `${label} must be a time in HH:MM format.`)
  return value
}

/** Admins manage every event; faculty only events they created or mentor. */
async function manageableEvent(ctx: Context, id: string) {
  const event = await ctx.db.one(
    `SELECT id FROM events
      WHERE id = $1 AND ($3 = 'admin' OR created_by = $2 OR mentor_id = $2)`,
    [id, ctx.user.id, ctx.user.role],
  )
  if (!event) throw new HttpError(404, 'Event not found.')
}

async function parseEvent(ctx: Context, body: Body) {
  const input = {
    title: text(body, 'title', 'Title', { min: 3, max: 160 }),
    kind: oneOf(body, 'kind', 'Kind', EVENT_KINDS),
    eventDate: date(body, 'eventDate', 'Date', true),
    startTime: time(body, 'startTime', 'Start time'),
    endTime: time(body, 'endTime', 'End time'),
    location: text(body, 'location', 'Location', { max: 160 }),
    mentorId: await mentorId(ctx, body, 'mentorId', 'Mentor'),
  }
  if (input.endTime <= input.startTime)
    throw new HttpError(400, 'End time must be after the start time.')
  if (ctx.user.role === 'faculty' && input.mentorId && input.mentorId !== ctx.user.id)
    throw new HttpError(403, 'Faculty can name only themselves as an event mentor.')
  return input
}

async function listEvents(ctx: Context) {
  return {
    events: await ctx.db.query(
      `SELECT e.id, e.title, e.kind, e.event_date AS "eventDate",
              to_char(e.start_time, 'HH24:MI') AS "startTime",
              to_char(e.end_time, 'HH24:MI') AS "endTime", e.location,
              e.mentor_id AS "mentorId", m.name AS "mentorName",
              CASE WHEN e.event_date > ${TODAY} THEN 'upcoming'
                   WHEN e.event_date = ${TODAY} THEN 'today'
                   ELSE 'past' END AS period,
              (SELECT count(*)::int FROM event_registrations r WHERE r.event_id = e.id)
                AS "registeredCount",
              EXISTS (SELECT 1 FROM event_registrations r
                       WHERE r.event_id = e.id AND r.user_id = $1) AS registered,
              ($2 = 'admin' OR ($2 = 'faculty' AND (e.created_by = $1 OR e.mentor_id = $1)))
                AS "canManage"
         FROM events e LEFT JOIN users m ON m.id = e.mentor_id
        ORDER BY e.event_date, e.start_time, e.title`,
      [ctx.user.id, ctx.user.role],
    ),
  }
}

async function createEvent(ctx: Context) {
  const input = await parseEvent(ctx, await readBody(ctx.request))
  const id = newId('evt')
  await ctx.db.query(
    `INSERT INTO events (id, title, kind, event_date, start_time, end_time, location,
                         mentor_id, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      id,
      input.title,
      input.kind,
      input.eventDate,
      input.startTime,
      input.endTime,
      input.location,
      input.mentorId,
      ctx.user.id,
    ],
  )
  if (ctx.user.role === 'admin') await audit(ctx, 'event.create', 'event', id, input)
  return { id }
}

async function updateEvent(ctx: Context) {
  const id = ctx.params[0]
  await manageableEvent(ctx, id)
  const input = await parseEvent(ctx, await readBody(ctx.request))
  const updated = await ctx.db.one(
    `UPDATE events SET title = $2, kind = $3, event_date = $4, start_time = $5, end_time = $6,
                       location = $7, mentor_id = $8
      WHERE id = $1 RETURNING id`,
    [
      id,
      input.title,
      input.kind,
      input.eventDate,
      input.startTime,
      input.endTime,
      input.location,
      input.mentorId,
    ],
  )
  if (!updated) throw new HttpError(404, 'Event not found.')
  await audit(ctx, 'event.update', 'event', id, input)
  return { id }
}

async function registerForEvent(ctx: Context) {
  const id = ctx.params[0]
  const event = await ctx.db.one<{ past: boolean }>(
    `SELECT event_date < ${TODAY} AS past FROM events WHERE id = $1`,
    [id],
  )
  if (!event) throw new HttpError(404, 'Event not found.')
  if (event.past) throw new HttpError(409, 'This event has already taken place.')
  const created = await ctx.db.one(
    `INSERT INTO event_registrations (event_id, user_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING RETURNING event_id`,
    [id, ctx.user.id],
  )
  if (!created) throw new HttpError(409, 'You are already registered for this event.')
  return { id, registered: true }
}

async function cancelRegistration(ctx: Context) {
  const id = ctx.params[0]
  const event = await ctx.db.one<{ past: boolean }>(
    `SELECT event_date < ${TODAY} AS past FROM events WHERE id = $1`,
    [id],
  )
  if (!event) throw new HttpError(404, 'Event not found.')
  if (event.past) throw new HttpError(409, 'This event has already taken place.')
  const removed = await ctx.db.one(
    'DELETE FROM event_registrations WHERE event_id = $1 AND user_id = $2 RETURNING event_id',
    [id, ctx.user.id],
  )
  if (!removed) throw new HttpError(409, 'You are not registered for this event.')
  return { id, registered: false }
}

async function eventRoster(ctx: Context) {
  const id = ctx.params[0]
  await manageableEvent(ctx, id)
  return {
    roster: await ctx.db.query(
      `SELECT u.id, u.name, u.email, u.role, u.department, r.created_at AS "registeredAt"
         FROM event_registrations r JOIN users u ON u.id = r.user_id
        WHERE r.event_id = $1
        ORDER BY r.created_at, u.name`,
      [id],
    ),
  }
}

export const routes: Route[] = [
  route('GET', '/api/teams', ANYONE, listTeams, {
    summary: 'Teams with seats, applicant counts and your own application',
    tag: 'Programme',
  }),
  route('POST', '/api/teams', ADMIN, createTeam, { summary: 'Create a team', tag: 'Programme' }),
  route('PUT', '/api/teams/:id', ADMIN, updateTeam, { summary: 'Edit a team', tag: 'Programme' }),
  route('POST', '/api/teams/:id/apply', STUDENT, applyToTeam, {
    summary: 'Apply to a team (once per team)',
    tag: 'Programme',
  }),
  route('GET', '/api/teams/:id/applications', MENTOR, teamApplications, {
    summary: 'Applicants to a team (lead mentor or admin)',
    tag: 'Programme',
  }),
  route('POST', '/api/teams/:id/applications/:applicationId/decide', MENTOR, decideApplication, {
    summary: 'Accept or reject a team applicant (lead mentor or admin)',
    tag: 'Programme',
  }),
  route('GET', '/api/programme/mentors', MENTOR, listMentors, {
    summary: 'Faculty and admin accounts that can be named as a mentor',
    tag: 'Programme',
  }),
  route('GET', '/api/events', ANYONE, listEvents, {
    summary: 'Events with registration counts and your own registration',
    tag: 'Programme',
  }),
  route('POST', '/api/events', MENTOR, createEvent, {
    summary: 'Create an event',
    tag: 'Programme',
  }),
  route('PUT', '/api/events/:id', MENTOR, updateEvent, {
    summary: 'Edit an event',
    tag: 'Programme',
  }),
  route('POST', '/api/events/:id/register', ANYONE, registerForEvent, {
    summary: 'Register for an event',
    tag: 'Programme',
  }),
  route('DELETE', '/api/events/:id/register', ANYONE, cancelRegistration, {
    summary: 'Cancel your registration for an event',
    tag: 'Programme',
  }),
  route('GET', '/api/events/:id/roster', MENTOR, eventRoster, {
    summary: 'People registered for an event (staff)',
    tag: 'Programme',
  }),
]
