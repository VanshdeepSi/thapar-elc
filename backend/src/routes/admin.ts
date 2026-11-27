import {
  HttpError,
  integer,
  audit,
  date,
  newId,
  oneOf,
  readBody,
  text,
  thaparEmail,
  type Body,
  type Context,
} from '../http.js'
import { adminEmails } from '../session.js'
import { PROJECT_COLUMNS, PROJECT_FROM, activeCycle } from './faculty.js'
import { expireOffers } from './offers.js'

const CYCLE_COLUMNS = `
  id, name, start_date AS "startDate", end_date AS "endDate",
  faculty_proposals_deadline AS "facultyProposalsDeadline",
  student_enrolment_deadline AS "studentEnrolmentDeadline", is_active AS "isActive"`

const STATUSES = ['draft', 'submitted', 'changes_requested', 'approved', 'rejected'] as const
const ROLES = ['student', 'faculty', 'admin'] as const

// GET /api/admin/dashboard
export async function dashboard(ctx: Context) {
  await expireOffers(ctx.db)
  const cycle = await activeCycle(ctx)
  const [projects, users, activity] = [
    await ctx.db.query<{ status: string; count: number }>(
      `SELECT status, count(*)::int AS count FROM projects
        WHERE cycle_id = $1 AND status <> 'draft' GROUP BY status`,
      [cycle?.id ?? null],
    ),
    await ctx.db.query<{ role: string; count: number }>(
      `SELECT role, count(*)::int AS count FROM users GROUP BY role`,
    ),
    await ctx.db.one<{
      awaitingReview: number
      seatsTotal: number
      seatsOpen: number
      offersPending: number
      enrolled: number
    }>(
      `SELECT
         (SELECT count(*)::int FROM projects WHERE status = 'submitted') AS "awaitingReview",
         (SELECT coalesce(sum(seats_total), 0)::int FROM projects
           WHERE cycle_id = $1 AND status = 'approved') AS "seatsTotal",
         (SELECT coalesce(sum(seats_open), 0)::int FROM projects
           WHERE cycle_id = $1 AND status = 'approved') AS "seatsOpen",
         (SELECT count(*)::int FROM offers o JOIN projects p ON p.id = o.project_id
           WHERE p.cycle_id = $1 AND o.status = 'pending') AS "offersPending",
         (SELECT count(*)::int FROM enquiries e JOIN projects p ON p.id = e.project_id
           WHERE p.cycle_id = $1 AND e.status = 'enrolled') AS enrolled`,
      [cycle?.id ?? null],
    ),
  ]
  const proposalCounts = Object.fromEntries(projects.map((row) => [row.status, row.count]))
  const userCounts = Object.fromEntries(users.map((row) => [row.role, row.count]))
  return {
    cycle,
    proposals: Object.fromEntries(
      STATUSES.filter((status) => status !== 'draft').map((status) => [
        status,
        proposalCounts[status] ?? 0,
      ]),
    ),
    users: Object.fromEntries(ROLES.map((role) => [role, userCounts[role] ?? 0])),
    ...activity,
  }
}

// --- Cycles ---------------------------------------------------------------

function parseCycle(body: Body) {
  const cycle = {
    name: text(body, 'name', 'Name', { min: 3, max: 120 }),
    startDate: date(body, 'startDate', 'Start date', true),
    endDate: date(body, 'endDate', 'End date', true),
    facultyProposalsDeadline: date(body, 'facultyProposalsDeadline', 'Proposal deadline', false),
    studentEnrolmentDeadline: date(body, 'studentEnrolmentDeadline', 'Enrolment deadline', false),
  }
  if (cycle.endDate < cycle.startDate)
    throw new HttpError(400, 'End date must be on or after the start date.')
  for (const [label, value] of [
    ['Proposal deadline', cycle.facultyProposalsDeadline],
    ['Enrolment deadline', cycle.studentEnrolmentDeadline],
  ] as const)
    if (value && value > cycle.startDate)
      throw new HttpError(400, `${label} must be on or before the start date.`)
  return cycle
}

export async function listCycles(ctx: Context) {
  return {
    cycles: await ctx.db.query(
      `SELECT ${CYCLE_COLUMNS},
              (SELECT count(*)::int FROM projects p
                WHERE p.cycle_id = cycles.id AND p.status <> 'draft') AS "proposalCount"
         FROM cycles ORDER BY start_date DESC`,
    ),
  }
}

export async function createCycle(ctx: Context) {
  const cycle = parseCycle(await readBody(ctx.request))
  const id = newId('cyc')
  await ctx.db.query(
    `INSERT INTO cycles (id, name, start_date, end_date, faculty_proposals_deadline,
                         student_enrolment_deadline)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      id,
      cycle.name,
      cycle.startDate,
      cycle.endDate,
      cycle.facultyProposalsDeadline,
      cycle.studentEnrolmentDeadline,
    ],
  )
  await audit(ctx, 'cycle.create', 'cycle', id, { name: cycle.name })
  return { id }
}

export async function updateCycle(ctx: Context) {
  const cycle = parseCycle(await readBody(ctx.request))
  const updated = await ctx.db.query(
    `UPDATE cycles SET name = $2, start_date = $3, end_date = $4,
            faculty_proposals_deadline = $5, student_enrolment_deadline = $6
      WHERE id = $1 RETURNING id`,
    [
      ctx.params[0],
      cycle.name,
      cycle.startDate,
      cycle.endDate,
      cycle.facultyProposalsDeadline,
      cycle.studentEnrolmentDeadline,
    ],
  )
  if (!updated.length) throw new HttpError(404, 'Cycle not found.')
  await audit(ctx, 'cycle.update', 'cycle', ctx.params[0], cycle)
  return { id: ctx.params[0] }
}

// POST /api/admin/cycles/:id/activate  and  /deactivate
export function setCycleActive(active: boolean) {
  return async (ctx: Context) => {
    await ctx.db.tx(async () => {
      const cycle = await ctx.db.one('SELECT id FROM cycles WHERE id = $1 FOR UPDATE', [
        ctx.params[0],
      ])
      if (!cycle) throw new HttpError(404, 'Cycle not found.')
      // Clear first: the partial unique index allows only one active cycle.
      await ctx.db.query(
        'UPDATE cycles SET is_active = FALSE WHERE is_active AND ($2 OR id = $1)',
        [ctx.params[0], active],
      )
      if (active)
        await ctx.db.query('UPDATE cycles SET is_active = TRUE WHERE id = $1', [ctx.params[0]])
      await audit(ctx, active ? 'cycle.activate' : 'cycle.deactivate', 'cycle', ctx.params[0])
    })
    return { isActive: active }
  }
}

// --- Proposals --------------------------------------------------------------

// GET /api/admin/projects?status=&cycleId=
export async function listProjects(ctx: Context) {
  await expireOffers(ctx.db)
  const status = ctx.url.searchParams.get('status')
  if (status && !STATUSES.includes(status as (typeof STATUSES)[number]))
    throw new HttpError(400, 'Unknown status filter.')
  const cycleId = ctx.url.searchParams.get('cycleId') || null
  const counts = await ctx.db.query<{ status: string; count: number }>(
    `SELECT status, count(*)::int AS count FROM projects
      WHERE status <> 'draft' AND ($1::text IS NULL OR cycle_id = $1) GROUP BY status`,
    [cycleId],
  )
  return {
    counts: Object.fromEntries(counts.map((row) => [row.status, row.count])),
    projects: await ctx.db.query(
      `SELECT ${PROJECT_COLUMNS},
              (SELECT count(*)::int FROM enquiries e WHERE e.project_id = p.id) AS applicants,
              (SELECT count(*)::int FROM offers o
                WHERE o.project_id = p.id AND o.status = 'pending') AS "offersPending",
              (SELECT count(*)::int FROM enquiries e
                WHERE e.project_id = p.id AND e.status = 'enrolled') AS enrolled
       ${PROJECT_FROM}
        WHERE p.status <> 'draft'
          AND ($1::text IS NULL OR p.status = $1)
          AND ($2::text IS NULL OR p.cycle_id = $2)
        ORDER BY (p.status = 'submitted') DESC, p.project_number NULLS LAST,
                 p.submitted_at DESC NULLS LAST`,
      [status || null, cycleId],
    ),
  }
}

// GET /api/admin/projects/:id
export async function projectDetail(ctx: Context) {
  await expireOffers(ctx.db)
  // Drafts are private to their mentor until submitted.
  const project = await ctx.db.one(
    `SELECT ${PROJECT_COLUMNS}, reviewer.name AS "reviewedByName"
     ${PROJECT_FROM} LEFT JOIN users reviewer ON reviewer.id = p.reviewed_by
      WHERE p.id = $1 AND p.status <> 'draft'`,
    [ctx.params[0]],
  )
  if (!project) throw new HttpError(404, 'Project not found.')
  const coMentors = await ctx.db.query(
    `SELECT u.id, u.name, u.email FROM project_co_mentors m JOIN users u ON u.id = m.mentor_id
      WHERE m.project_id = $1 ORDER BY u.name`,
    [ctx.params[0]],
  )
  const applicants = await ctx.db.query(
    `SELECT e.id, e.status, e.created_at AS "createdAt", s.name, s.email,
            s.department, s.roll_number AS "rollNumber", s.cgpa::float8 AS cgpa,
            (SELECT o.status FROM offers o
              WHERE o.project_id = e.project_id AND o.student_id = e.student_id
              ORDER BY o.sent_at DESC LIMIT 1) AS "offerStatus"
       FROM enquiries e JOIN users s ON s.id = e.student_id
      WHERE e.project_id = $1 ORDER BY (e.status = 'enrolled') DESC, e.created_at`,
    [ctx.params[0]],
  )
  return { project: { ...project, coMentors }, applicants }
}

// GET /api/admin/students?q=
export async function listStudents(ctx: Context) {
  await expireOffers(ctx.db)
  const search = (ctx.url.searchParams.get('q') ?? '').trim().slice(0, 100)
  return {
    students: await ctx.db.query(
      `SELECT u.id, u.name, u.email, u.department, u.roll_number AS "rollNumber",
              u.cgpa::float8 AS cgpa,
              (SELECT count(*)::int FROM enquiries e WHERE e.student_id = u.id) AS applications,
              (SELECT count(*)::int FROM offers o
                WHERE o.student_id = u.id AND o.status = 'pending') AS "offersPending",
              (SELECT json_build_object('id', p.id, 'title', p.title,
                                        'projectNumber', p.project_number)
                 FROM enquiries e JOIN projects p ON p.id = e.project_id
                WHERE e.student_id = u.id AND e.status = 'enrolled'
                ORDER BY e.updated_at DESC LIMIT 1) AS enrolled
         FROM users u
        WHERE u.role = 'student'
          AND ($1 = '' OR u.name ILIKE '%' || $1 || '%' OR u.email ILIKE '%' || $1 || '%'
               OR u.roll_number ILIKE '%' || $1 || '%')
        ORDER BY u.name LIMIT 500`,
      [search.replace(/[%_\\]/g, '\\$&')],
    ),
  }
}

// POST /api/admin/projects/:id/review
export async function reviewProject(ctx: Context) {
  const body = await readBody(ctx.request)
  const decision = oneOf(body, 'decision', 'Decision', [
    'approve',
    'request_changes',
    'reject',
  ] as const)
  const note = text(body, 'note', 'Note to the mentor', {
    min: decision === 'approve' ? 0 : 10,
    max: 2000,
  })
  const stipendFunded = body.stipendFunded === true
  return ctx.db.tx(async () => {
    const project = await ctx.db.one<{ status: string; cycleId: string; year: number }>(
      `SELECT p.status, p.cycle_id AS "cycleId", extract(year FROM c.start_date)::int AS year
         FROM projects p JOIN cycles c ON c.id = p.cycle_id
        WHERE p.id = $1 FOR UPDATE OF p`,
      [ctx.params[0]],
    )
    if (!project || project.status === 'draft') throw new HttpError(404, 'Proposal not found.')
    if (project.status !== 'submitted')
      throw new HttpError(409, 'This proposal is not awaiting review.')
    const status =
      decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'changes_requested'
    let projectNumber: string | null = null
    if (decision === 'approve') {
      // Serialise numbering per cycle so two approvals cannot take the same number.
      await ctx.db.query('SELECT id FROM cycles WHERE id = $1 FOR UPDATE', [project.cycleId])
      const prefix = `ELC-${project.year}-`
      const last = await ctx.db.one<{ max: number | null }>(
        `SELECT max(substring(project_number FROM '[0-9]+$')::int) AS max
           FROM projects WHERE cycle_id = $1 AND project_number LIKE $2`,
        [project.cycleId, `${prefix}%`],
      )
      projectNumber = `${prefix}${String((last?.max ?? 0) + 1).padStart(2, '0')}`
    }
    await ctx.db.query(
      `UPDATE projects SET status = $2, review_note = $3, reviewed_by = $4, reviewed_at = now(),
              stipend_funded = $5, project_number = COALESCE($6, project_number),
              seats_open = seats_total, updated_at = now()
        WHERE id = $1`,
      [
        ctx.params[0],
        status,
        note || null,
        ctx.user.id,
        decision === 'approve' && stipendFunded,
        projectNumber,
      ],
    )
    await audit(ctx, `project.${decision}`, 'project', ctx.params[0], {
      note,
      projectNumber,
      stipendFunded: decision === 'approve' && stipendFunded,
    })
    return { status, projectNumber }
  })
}

// --- People -----------------------------------------------------------------

const USER_COLUMNS = `id, email, name, role, department, last_login_at AS "lastLoginAt"`

// GET /api/admin/users?role=&q=
export async function listUsers(ctx: Context) {
  const role = ctx.url.searchParams.get('role')
  if (role && !ROLES.includes(role as (typeof ROLES)[number]))
    throw new HttpError(400, 'Unknown role filter.')
  const search = (ctx.url.searchParams.get('q') ?? '').trim().slice(0, 100)
  return {
    users: await ctx.db.query(
      `SELECT ${USER_COLUMNS} FROM users
        WHERE ($1::text IS NULL OR role = $1)
          AND ($2 = '' OR name ILIKE '%' || $2 || '%' OR email ILIKE '%' || $2 || '%')
        ORDER BY (role = 'admin') DESC, (role = 'faculty') DESC, name
        LIMIT 200`,
      [role || null, search.replace(/[%_\\]/g, '\\$&')],
    ),
    configuredAdmins: adminEmails(ctx.env),
  }
}

// POST /api/admin/users — pre-register an account so its role applies at first sign-in
export async function createUser(ctx: Context) {
  const body = await readBody(ctx.request)
  const email = thaparEmail(body.email)
  const role = oneOf(body, 'role', 'Role', ROLES)
  const user = await ctx.db.one<{ id: string }>(
    `INSERT INTO users (id, email, name, role, department)
     VALUES ($1, $2, $3, $4, NULLIF($5, ''))
     ON CONFLICT (email) DO NOTHING RETURNING id`,
    [
      newId('usr'),
      email,
      text(body, 'name', 'Name', { min: 2, max: 120 }),
      role,
      text(body, 'department', 'Department', { max: 120 }),
    ],
  )
  if (!user)
    throw new HttpError(409, 'An account with this email already exists. Change its role instead.')
  await audit(ctx, 'user.create', 'user', user.id, { email, role })
  return { id: user.id }
}

// PUT /api/admin/users/:id
export async function updateUser(ctx: Context) {
  const body = await readBody(ctx.request)
  const role = oneOf(body, 'role', 'Role', ROLES)
  return ctx.db.tx(async () => {
    const target = await ctx.db.one<{ email: string; role: string }>(
      'SELECT email, role FROM users WHERE id = $1 FOR UPDATE',
      [ctx.params[0]],
    )
    if (!target) throw new HttpError(404, 'Account not found.')
    if (role !== target.role) {
      if (ctx.params[0] === ctx.user.id)
        throw new HttpError(409, 'You cannot change your own role. Ask another admin.')
      if (adminEmails(ctx.env).includes(target.email))
        throw new HttpError(
          409,
          'This admin is set in the deployment configuration (ADMIN_EMAILS) and cannot be changed here.',
        )
    }
    await ctx.db.query(`UPDATE users SET role = $2, updated_at = now() WHERE id = $1`, [
      ctx.params[0],
      role,
    ])
    if (role !== target.role) {
      await ctx.db.query('DELETE FROM sessions WHERE user_id = $1', [ctx.params[0]])
      await audit(ctx, 'user.role', 'user', ctx.params[0], {
        email: target.email,
        from: target.role,
        to: role,
      })
    }
    return { role }
  })
}

// --- Audit log and export ---------------------------------------------------

const ACTIONS: Record<string, string> = {
  'cycle.create': 'Cycle created',
  'cycle.update': 'Cycle edited',
  'cycle.activate': 'Cycle activated',
  'cycle.deactivate': 'Cycle closed',
  'project.approve': 'Opening approved',
  'project.request_changes': 'Opening returned',
  'project.reject': 'Opening rejected',
  'user.create': 'Account added',
  'user.role': 'Role changed',
  'student.cgpa': 'CGPA changed',
  'export.projects': 'Openings exported',
  'application.resume_download': 'Applicant résumé downloaded',
}

export async function auditLog(ctx: Context) {
  const input = Object.fromEntries(ctx.url.searchParams)
  const query = text(input, 'q', 'Search', { max: 100 }).toLowerCase()
  const action = text(input, 'action', 'Action', { max: 100 })
  const requested = integer({ page: Number(input.page ?? 1) }, 'page', 'Page', 1, 2_147_483_647)
  const pageSize = 100
  const conditions: string[] = []
  const params: unknown[] = []
  if (action) {
    params.push(action)
    conditions.push('a.action = $1')
  }
  if (query) {
    params.push('%' + query.replace(/[%_\\]/g, '\\$&') + '%')
    const needle = '$' + params.length
    const fields = [
      'u.name',
      'u.email',
      'a.action',
      'a.entity_type',
      'a.entity_id',
      'CAST(a.details AS TEXT)',
      "coalesce(a.details ->> 'from', '—') || ' → ' || coalesce(a.details ->> 'to', '—')",
      "(a.details ->> 'email') || ': ' || (a.details ->> 'from') || ' → ' || (a.details ->> 'to')",
      "(a.details ->> 'email') || ': ' || (a.details ->> 'role')",
    ]
    const matches = fields.map((field) => `lower(${field}) LIKE ${needle} ESCAPE '\\'`)
    params.push(Object.keys(ACTIONS).filter((key) => ACTIONS[key].toLowerCase().includes(query)))
    matches.push(`a.action = ANY($${params.length})`)
    conditions.push(`(${matches.join(' OR ')})`)
  }
  const source =
    'FROM audit_logs a JOIN users u ON u.id = a.actor_id' +
    (conditions.length ? ' WHERE ' + conditions.join(' AND ') : '')
  const total =
    (await ctx.db.one<{ total: number }>(`SELECT count(*)::int AS total ${source}`, params))
      ?.total ?? 0
  const page = Math.min(requested, Math.max(1, Math.ceil(total / pageSize)))
  const entries = await ctx.db.query(
    `SELECT a.id, a.action, a.entity_type AS "entityType", a.entity_id AS "entityId",
            a.details, a.created_at AS "createdAt", u.name AS "actorName", u.email AS "actorEmail"
       ${source} ORDER BY a.created_at DESC, a.id DESC LIMIT ${pageSize} OFFSET $${params.length + 1}`,
    [...params, (page - 1) * pageSize],
  )
  const kinds = await ctx.db.query<{ action: string }>('SELECT DISTINCT action FROM audit_logs')
  const actions = kinds
    .map(({ action }) => ({ value: action, label: ACTIONS[action] ?? action }))
    .sort((a, b) => a.label.localeCompare(b.label))
  return { entries, total, page, pageSize, actions }
}

function csvCell(value: unknown): string {
  let cell = value === null || value === undefined ? '' : String(value)
  // Neutralise spreadsheet formulas in user-entered text.
  if (/^[=+\-@\t\r]/.test(cell)) cell = `'${cell}`
  return /[",\n\r]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell
}

// GET /api/admin/exports/projects.csv
export async function exportProjects(ctx: Context): Promise<Response> {
  const rows = await ctx.db.query<Record<string, unknown>>(
    `SELECT c.name AS cycle, p.project_number, p.title, p.kind, p.department, p.status,
            lead.name AS lead_mentor, lead.email AS lead_mentor_email,
            p.seats_total, p.seats_open, p.stipend_funded, p.reward, p.application_deadline,
            to_char(p.submitted_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS submitted_on
     ${PROJECT_FROM}
      WHERE p.status <> 'draft'
      ORDER BY c.start_date DESC, p.project_number NULLS LAST, p.title`,
  )
  const columns = [
    'cycle',
    'project_number',
    'title',
    'kind',
    'department',
    'status',
    'lead_mentor',
    'lead_mentor_email',
    'seats_total',
    'seats_open',
    'stipend_funded',
    'reward',
    'application_deadline',
    'submitted_on',
  ]
  const lines = [
    columns.join(','),
    ...rows.map((row) => columns.map((c) => csvCell(row[c])).join(',')),
  ]
  await audit(ctx, 'export.projects', 'export', 'projects.csv', { rows: rows.length })
  return new Response(`${lines.join('\r\n')}\r\n`, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="elc-projects.csv"',
    },
  })
}
