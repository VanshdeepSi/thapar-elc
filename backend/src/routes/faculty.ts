import {
  HttpError,
  audit,
  date,
  integer,
  newId,
  oneOf,
  readBody,
  stringList,
  text,
  thaparEmail,
  type Body,
  type Context,
} from '../http.js'
import type { ProjectStatus } from '../types.js'
import { expireOffers } from './offers.js'
import { resumePdf } from '../resume.js'

export const OPENING_KINDS = ['project', 'fellowship', 'hackathon', 'event'] as const
export type OpeningKind = (typeof OPENING_KINDS)[number]

interface ProjectRow {
  id: string
  projectNumber: string | null
  cycleId: string
  cycleName: string
  title: string
  kind: OpeningKind
  reward: string
  applicationDeadline: string | null
  description: string
  department: string
  prerequisites: string
  seatsTotal: number
  seatsOpen: number
  status: ProjectStatus
  stipendFunded: boolean
  screeningInstructions: string
  screeningQuestions: string[]
  reviewNote: string | null
  reviewedAt: string | null
  submittedAt: string | null
  updatedAt: string
  leadMentorId: string
  leadMentorName: string
  leadMentorEmail: string
}

export const PROJECT_COLUMNS = `
  p.id, p.project_number AS "projectNumber", p.cycle_id AS "cycleId", c.name AS "cycleName",
  p.title, p.kind, p.reward, p.application_deadline AS "applicationDeadline",
  p.description, p.department, p.prerequisites,
  p.seats_total AS "seatsTotal", p.seats_open AS "seatsOpen", p.status,
  p.stipend_funded AS "stipendFunded", p.screening_instructions AS "screeningInstructions",
  p.screening_questions AS "screeningQuestions", p.review_note AS "reviewNote",
  p.reviewed_at AS "reviewedAt", p.submitted_at AS "submittedAt", p.updated_at AS "updatedAt",
  p.lead_mentor_id AS "leadMentorId", lead.name AS "leadMentorName",
  lead.email AS "leadMentorEmail"`

export const PROJECT_FROM = `
  FROM projects p
  JOIN cycles c ON c.id = p.cycle_id
  JOIN users lead ON lead.id = p.lead_mentor_id`

type Access = 'lead' | 'co_mentor'

/**
 * Faculty see only the openings they lead or co-mentor; every other role is unrestricted here.
 * Returns the SQL condition on `p` and the id to bind at `$<param>` ('' for no restriction).
 */
export function mentorScope(user: { id: string; role: string } | null, param: number) {
  return {
    sql: `($${param} = '' OR p.lead_mentor_id = $${param} OR EXISTS (
            SELECT 1 FROM project_co_mentors scoped
             WHERE scoped.project_id = p.id AND scoped.mentor_id = $${param}))`,
    id: user?.role === 'faculty' ? user.id : '',
  }
}

const PROJECT_WITH_ACCESS = `
  SELECT ${PROJECT_COLUMNS},
         EXISTS (SELECT 1 FROM project_co_mentors m
                  WHERE m.project_id = p.id AND m.mentor_id = $2) AS "isCoMentor"
  ${PROJECT_FROM}
  WHERE p.id = $1`

/** Loads a project the signed-in mentor leads or co-mentors; 404 otherwise. */
async function loadProject(
  ctx: Context,
  id: string,
  options: { lock?: boolean } = {},
): Promise<ProjectRow & { access: Access }> {
  const project = await ctx.db.one<ProjectRow & { isCoMentor: boolean }>(
    `${PROJECT_WITH_ACCESS} ${options.lock ? 'FOR UPDATE OF p' : ''}`,
    [id, ctx.user.id],
  )
  const access: Access | null =
    project?.leadMentorId === ctx.user.id ? 'lead' : project?.isCoMentor ? 'co_mentor' : null
  // The same 404 for "missing" and "not yours" avoids confirming other mentors' project ids.
  if (!project || !access) throw new HttpError(404, 'Project not found.')
  return { ...project, access }
}

function requireLead(project: { access: Access }): void {
  if (project.access !== 'lead')
    throw new HttpError(403, 'Only the lead mentor can do this for the project.')
}

async function coMentors(ctx: Context, projectId: string) {
  return ctx.db.query<{ id: string; name: string; email: string }>(
    `SELECT u.id, u.name, u.email
       FROM project_co_mentors m JOIN users u ON u.id = m.mentor_id
      WHERE m.project_id = $1 ORDER BY u.name`,
    [projectId],
  )
}

interface ProjectInput {
  title: string
  kind: OpeningKind
  reward: string
  applicationDeadline: string | null
  description: string
  department: string
  prerequisites: string
  seatsTotal: number
  screeningInstructions: string
  screeningQuestions: string[]
  coMentorIds: string[]
}

async function parseProject(ctx: Context, body: Body): Promise<ProjectInput> {
  const emails = [
    ...new Set(
      stringList(body, 'coMentorEmails', 'Co-mentors', { maxItems: 5, maxLength: 254 }).map(
        (email) => thaparEmail(email, 'Each co-mentor email'),
      ),
    ),
  ]
  if (emails.includes(ctx.user.email))
    throw new HttpError(400, 'You are the lead mentor; do not list yourself as a co-mentor.')
  const mentors = emails.length
    ? await ctx.db.query<{ id: string; email: string }>(
        `SELECT id, email FROM users WHERE email = ANY($1) AND role IN ('faculty', 'admin')`,
        [emails],
      )
    : []
  const missing = emails.filter((email) => !mentors.some((mentor) => mentor.email === email))
  if (missing.length)
    throw new HttpError(
      400,
      `No faculty account exists for: ${missing.join(', ')}. Ask an ELC admin to add them first.`,
    )
  return {
    title: text(body, 'title', 'Title', { min: 5, max: 160 }),
    // Older clients do not send a kind; they post projects.
    kind:
      body.kind === undefined || body.kind === null
        ? 'project'
        : oneOf(body, 'kind', 'Kind', OPENING_KINDS),
    reward: text(body, 'reward', 'Reward', { max: 200 }),
    applicationDeadline: date(body, 'applicationDeadline', 'Application deadline', false),
    description: text(body, 'description', 'Description', { max: 4000 }),
    department: text(body, 'department', 'Department', { max: 120 }),
    prerequisites: text(body, 'prerequisites', 'Prerequisites', { max: 1000 }),
    seatsTotal: integer(body, 'seatsTotal', 'Seats', 1, 10),
    screeningInstructions: text(body, 'screeningInstructions', 'Screening instructions', {
      max: 1000,
    }),
    screeningQuestions: stringList(body, 'screeningQuestions', 'Screening questions', {
      maxItems: 8,
      maxLength: 300,
    }),
    coMentorIds: mentors.map((mentor) => mentor.id),
  }
}

async function replaceCoMentors(ctx: Context, projectId: string, ids: string[]): Promise<void> {
  await ctx.db.query('DELETE FROM project_co_mentors WHERE project_id = $1', [projectId])
  if (ids.length)
    await ctx.db.query(
      `INSERT INTO project_co_mentors (project_id, mentor_id)
       SELECT $1, unnest($2::text[])`,
      [projectId, ids],
    )
}

export async function activeCycle(ctx: Context) {
  return ctx.db.one<{
    id: string
    name: string
    startDate: string
    endDate: string
    facultyProposalsDeadline: string | null
    studentEnrolmentDeadline: string | null
    proposalsOpen: boolean
    enrolmentOpen: boolean
  }>(
    `SELECT id, name, start_date AS "startDate", end_date AS "endDate",
            faculty_proposals_deadline AS "facultyProposalsDeadline",
            student_enrolment_deadline AS "studentEnrolmentDeadline",
            (faculty_proposals_deadline IS NULL OR faculty_proposals_deadline >= CURRENT_DATE)
              AS "proposalsOpen",
            (student_enrolment_deadline IS NULL OR student_enrolment_deadline >= CURRENT_DATE)
              AS "enrolmentOpen"
       FROM cycles WHERE is_active`,
  )
}

// GET /api/faculty/overview
export async function overview(ctx: Context) {
  await expireOffers(ctx.db)
  const projects = await ctx.db.query(
    `SELECT ${PROJECT_COLUMNS},
            CASE WHEN p.lead_mentor_id = $1 THEN 'lead' ELSE 'co_mentor' END AS access,
            (SELECT count(*)::int FROM enquiries e
              WHERE e.project_id = p.id AND e.status IN ('submitted', 'slot_booked', 'screened'))
              AS "applicantsOpen",
            (SELECT count(*)::int FROM offers o
              WHERE o.project_id = p.id AND o.status = 'pending') AS "offersPending"
     ${PROJECT_FROM}
     WHERE p.lead_mentor_id = $1
        OR EXISTS (SELECT 1 FROM project_co_mentors m
                    WHERE m.project_id = p.id AND m.mentor_id = $1)
     ORDER BY c.start_date DESC, p.updated_at DESC`,
    [ctx.user.id],
  )
  return { cycle: await activeCycle(ctx), projects }
}

// GET /api/faculty/applicants — every applicant across the projects you lead or co-mentor
export async function applicants(ctx: Context) {
  await expireOffers(ctx.db)
  return {
    applicants: await ctx.db.query(
      `SELECT e.id, e.status, e.created_at AS "createdAt", p.id AS "projectId",
              p.title AS "projectTitle", p.project_number AS "projectNumber",
              s.name, s.email, s.department, s.roll_number AS "rollNumber",
              s.cgpa::float8 AS cgpa,
              (SELECT json_build_object('status', o.status, 'expiresAt', o.expires_at)
                 FROM offers o
                WHERE o.project_id = e.project_id AND o.student_id = e.student_id
                ORDER BY o.sent_at DESC LIMIT 1) AS offer
         FROM enquiries e
         JOIN projects p ON p.id = e.project_id
         JOIN users s ON s.id = e.student_id
        WHERE p.lead_mentor_id = $1
           OR EXISTS (SELECT 1 FROM project_co_mentors m
                       WHERE m.project_id = p.id AND m.mentor_id = $1)
        ORDER BY e.created_at DESC`,
      [ctx.user.id],
    ),
  }
}

// POST /api/faculty/projects
export async function createProject(ctx: Context) {
  const input = await parseProject(ctx, await readBody(ctx.request))
  const cycle = await activeCycle(ctx)
  if (!cycle) throw new HttpError(409, 'No internship cycle is open for proposals yet.')
  const id = newId('prj')
  await ctx.db.tx(async () => {
    await ctx.db.query(
      `INSERT INTO projects (id, cycle_id, title, description, department, prerequisites,
                             lead_mentor_id, seats_total, seats_open, screening_instructions,
                             screening_questions, kind, reward, application_deadline)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, $9, $10, $11, $12, $13)`,
      [
        id,
        cycle.id,
        input.title,
        input.description,
        input.department,
        input.prerequisites,
        ctx.user.id,
        input.seatsTotal,
        input.screeningInstructions,
        JSON.stringify(input.screeningQuestions),
        input.kind,
        input.reward,
        input.applicationDeadline,
      ],
    )
    await replaceCoMentors(ctx, id, input.coMentorIds)
  })
  return { id }
}

// GET /api/faculty/projects/:id
// Lead and co-mentors get everything; an admin reads any submitted opening ('admin'). Other
// faculty get a 404: a professor sees only the openings they lead or co-mentor.
export async function projectDetail(ctx: Context) {
  await expireOffers(ctx.db)
  const found = await ctx.db.one<ProjectRow & { isCoMentor: boolean }>(PROJECT_WITH_ACCESS, [
    ctx.params[0],
    ctx.user.id,
  ])
  const access =
    found?.leadMentorId === ctx.user.id
      ? 'lead'
      : found?.isCoMentor
        ? 'co_mentor'
        : ctx.user.role === 'admin' && found && found.status !== 'draft'
          ? 'admin'
          : null
  if (!found || !access) throw new HttpError(404, 'Project not found.')
  const { isCoMentor: _isCoMentor, ...project } = found
  const mentors = await coMentors(ctx, project.id)
  const reviewer = await ctx.db.one<{ name: string }>(
    `SELECT u.name FROM projects p JOIN users u ON u.id = p.reviewed_by WHERE p.id = $1`,
    [project.id],
  )
  const [slots, applicants] = [
    await ctx.db.query(
      `SELECT id, mode, location_or_url AS "locationOrUrl", start_time AS "startTime",
              duration_minutes AS "durationMinutes", capacity, booked_count AS "bookedCount"
         FROM slots WHERE project_id = $1 ORDER BY start_time`,
      [project.id],
    ),
    await ctx.db.query(
      `SELECT e.id, e.status, e.created_at AS "createdAt",
              e.screening_answers AS answers, e.slot_id AS "slotId",
              e.applicant_name AS "applicantName",
              e.applicant_email AS "applicantEmail",
              json_build_object('id', s.id, 'name', s.name, 'email', s.email,
                                'department', s.department, 'rollNumber', s.roll_number,
                                'cgpa', s.cgpa::float8) AS student,
              (SELECT json_build_object('id', o.id, 'status', o.status, 'sentAt', o.sent_at,
                                        'expiresAt', o.expires_at)
                 FROM offers o
                WHERE o.project_id = e.project_id AND o.student_id = e.student_id
                ORDER BY o.sent_at DESC LIMIT 1) AS offer
         FROM enquiries e JOIN users s ON s.id = e.student_id
        WHERE e.project_id = $1
        ORDER BY e.created_at`,
      [project.id],
    ),
  ]
  return {
    project: { ...project, reviewedByName: reviewer?.name ?? null, access, coMentors: mentors },
    slots,
    applicants,
  }
}

// The opening and application must match in the same query that selects the private fields.
async function applicantRecord<T>(ctx: Context, columns: string): Promise<T> {
  const [projectId, enquiryId] = ctx.params
  const record = await ctx.db.one<T>(
    `SELECT ${columns} FROM enquiries e JOIN projects p ON p.id = e.project_id
      WHERE p.id = $1 AND e.id = $2
        AND (p.lead_mentor_id = $3 OR EXISTS (
          SELECT 1 FROM project_co_mentors m WHERE m.project_id = p.id AND m.mentor_id = $3)
          OR ($4 AND p.status <> 'draft'))`,
    [projectId, enquiryId, ctx.user.id, ctx.user.role === 'admin'],
  )
  if (!record) throw new HttpError(404, 'Application not found.')
  return record
}

export function applicantProfile(ctx: Context) {
  return applicantRecord(
    ctx,
    `e.applicant_phone AS "applicantPhone", e.applicant_skills AS "applicantSkills",
    e.github_url AS "githubUrl", e.linkedin_url AS "linkedinUrl", e.project_details AS "projectDetails",
    e.resume_filename AS "resumeFilename"`,
  )
}

export async function downloadResume(ctx: Context): Promise<Response> {
  const record = await applicantRecord<{ data: string; filename: string }>(
    ctx,
    'e.resume_data AS data, e.resume_filename AS filename',
  )
  const pdf = resumePdf(record.data)
  if (!pdf) throw new HttpError(404, 'Resume not found.')
  await audit(ctx, 'application.resume_download', 'enquiry', ctx.params[1], {
    projectId: ctx.params[0],
  })
  const basename = record.filename.replace(/\.pdf$/i, '').replace(/[^a-zA-Z0-9 _-]/g, '_')
  return new Response(pdf, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${basename.slice(0, 120) || 'resume'}.pdf"`,
    },
  })
}

// PUT /api/faculty/projects/:id
export async function updateProject(ctx: Context) {
  const input = await parseProject(ctx, await readBody(ctx.request))
  await ctx.db.tx(async () => {
    const project = await loadProject(ctx, ctx.params[0], { lock: true })
    requireLead(project)
    if (!['draft', 'changes_requested'].includes(project.status))
      throw new HttpError(409, 'Only drafts and proposals returned for changes can be edited.')
    await ctx.db.query(
      `UPDATE projects SET title = $2, description = $3, department = $4, prerequisites = $5,
              seats_total = $6, seats_open = $6, screening_instructions = $7,
              screening_questions = $8, kind = $9, reward = $10, application_deadline = $11,
              updated_at = now()
        WHERE id = $1`,
      [
        project.id,
        input.title,
        input.description,
        input.department,
        input.prerequisites,
        input.seatsTotal,
        input.screeningInstructions,
        JSON.stringify(input.screeningQuestions),
        input.kind,
        input.reward,
        input.applicationDeadline,
      ],
    )
    await replaceCoMentors(ctx, project.id, input.coMentorIds)
  })
  return { id: ctx.params[0] }
}

// DELETE /api/faculty/projects/:id
export async function deleteProject(ctx: Context) {
  const project = await loadProject(ctx, ctx.params[0])
  requireLead(project)
  const deleted = await ctx.db.query(
    `DELETE FROM projects WHERE id = $1 AND status = 'draft' RETURNING id`,
    [project.id],
  )
  if (!deleted.length) throw new HttpError(409, 'Only drafts can be deleted.')
  return { deleted: true }
}

// POST /api/faculty/projects/:id/submit
export async function submitProject(ctx: Context) {
  const project = await loadProject(ctx, ctx.params[0])
  requireLead(project)
  if (!['draft', 'changes_requested'].includes(project.status))
    throw new HttpError(409, 'This proposal has already been submitted.')
  if (project.description.length < 40)
    throw new HttpError(400, 'Add a description of at least 40 characters before submitting.')
  if (!project.department) throw new HttpError(400, 'Add a department before submitting.')
  const lapsed = await ctx.db.one(
    'SELECT 1 FROM projects WHERE id = $1 AND application_deadline < CURRENT_DATE',
    [project.id],
  )
  if (lapsed)
    throw new HttpError(400, 'Set an application deadline that has not passed before submitting.')
  const cycle = await activeCycle(ctx)
  if (!cycle || cycle.id !== project.cycleId)
    throw new HttpError(409, 'The internship cycle for this proposal is no longer open.')
  if (!cycle.proposalsOpen)
    throw new HttpError(409, 'The proposal deadline for this cycle has passed.')
  const updated = await ctx.db.query(
    `UPDATE projects SET status = 'submitted', submitted_at = now(), updated_at = now()
      WHERE id = $1 AND status IN ('draft', 'changes_requested') RETURNING id`,
    [project.id],
  )
  if (!updated.length) throw new HttpError(409, 'This proposal has already been submitted.')
  return { status: 'submitted' }
}

// POST /api/faculty/projects/:id/withdraw
export async function withdrawProject(ctx: Context) {
  const project = await loadProject(ctx, ctx.params[0])
  requireLead(project)
  const updated = await ctx.db.query(
    `UPDATE projects SET status = 'draft', submitted_at = NULL, updated_at = now()
      WHERE id = $1 AND status = 'submitted' RETURNING id`,
    [project.id],
  )
  if (!updated.length)
    throw new HttpError(409, 'Only a proposal that is awaiting review can be withdrawn.')
  return { status: 'draft' }
}

function requireApproved(project: ProjectRow): void {
  if (project.status !== 'approved')
    throw new HttpError(409, 'This is available once the project has been approved.')
}

// POST /api/faculty/projects/:id/slots
export async function createSlot(ctx: Context) {
  const body = await readBody(ctx.request)
  const project = await loadProject(ctx, ctx.params[0])
  requireApproved(project)
  const mode = oneOf(body, 'mode', 'Mode', ['online', 'offline'] as const)
  const location = text(body, 'locationOrUrl', mode === 'online' ? 'Meeting link' : 'Location', {
    min: 3,
    max: 300,
  })
  if (mode === 'online' && !/^https:\/\/\S+$/.test(location))
    throw new HttpError(400, 'Meeting link must be an https:// address.')
  const start = new Date(typeof body.startTime === 'string' ? body.startTime : '')
  if (Number.isNaN(start.getTime())) throw new HttpError(400, 'Start time is required.')
  if (start.getTime() <= Date.now()) throw new HttpError(400, 'Start time must be in the future.')
  const id = newId('slt')
  await ctx.db.query(
    `INSERT INTO slots (id, project_id, mode, location_or_url, start_time, duration_minutes, capacity)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      id,
      project.id,
      mode,
      location,
      start.toISOString(),
      integer(body, 'durationMinutes', 'Duration', 5, 240),
      integer(body, 'capacity', 'Capacity', 1, 50),
    ],
  )
  return { id }
}

// DELETE /api/faculty/projects/:id/slots/:slotId
export async function deleteSlot(ctx: Context) {
  const project = await loadProject(ctx, ctx.params[0])
  const deleted = await ctx.db.query(
    `DELETE FROM slots WHERE id = $1 AND project_id = $2 AND booked_count = 0 RETURNING id`,
    [ctx.params[1], project.id],
  )
  if (!deleted.length)
    throw new HttpError(409, 'This slot has bookings or no longer exists, so it was not removed.')
  return { deleted: true }
}

// POST /api/faculty/projects/:id/applicants/:enquiryId/status
export async function setApplicantStatus(ctx: Context) {
  const body = await readBody(ctx.request)
  const status = oneOf(body, 'status', 'Status', ['screened', 'declined'] as const)
  const project = await loadProject(ctx, ctx.params[0])
  requireApproved(project)
  const updated = await ctx.db.query(
    `UPDATE enquiries SET status = $3, updated_at = now()
      WHERE id = $1 AND project_id = $2
        AND status IN ('submitted', 'slot_booked', 'screened', 'declined') RETURNING id`,
    [ctx.params[1], project.id, status],
  )
  if (!updated.length)
    throw new HttpError(
      409,
      'This applicant can no longer be changed (offered, enrolled or closed).',
    )
  return { status }
}

// POST /api/faculty/projects/:id/applicants/:enquiryId/offer
export async function sendOffer(ctx: Context) {
  await expireOffers(ctx.db)
  return ctx.db.tx(async () => {
    // Locking the project row serialises offers and acceptances for its seats.
    const project = await loadProject(ctx, ctx.params[0], { lock: true })
    requireLead(project)
    requireApproved(project)
    const enquiry = await ctx.db.one<{ id: string; studentId: string; status: string }>(
      `SELECT id, student_id AS "studentId", status FROM enquiries
        WHERE id = $1 AND project_id = $2 FOR UPDATE`,
      [ctx.params[1], project.id],
    )
    if (!enquiry) throw new HttpError(404, 'Applicant not found.')
    if (!['submitted', 'slot_booked', 'screened'].includes(enquiry.status))
      throw new HttpError(409, 'An offer cannot be sent to this applicant in their current state.')
    const enrolled = await ctx.db.one(
      `SELECT 1 FROM enquiries e JOIN projects p ON p.id = e.project_id
        WHERE e.student_id = $1 AND e.status = 'enrolled' AND p.cycle_id = $2`,
      [enquiry.studentId, project.cycleId],
    )
    if (enrolled) throw new HttpError(409, 'This student has already enrolled in another project.')
    const pending = await ctx.db.one<{ count: number }>(
      `SELECT count(*)::int AS count FROM offers WHERE project_id = $1 AND status = 'pending'`,
      [project.id],
    )
    if ((pending?.count ?? 0) >= project.seatsOpen)
      throw new HttpError(
        409,
        project.seatsOpen === 0
          ? 'Every seat on this project is filled.'
          : 'Every open seat already has a pending offer. Wait for a reply or withdraw one.',
      )
    const offer = await ctx.db.one<{ id: string; expiresAt: string }>(
      `INSERT INTO offers (id, student_id, project_id, sent_by, sent_at, expires_at)
       VALUES ($1, $2, $3, $4, now(), now() + interval '24 hours')
       RETURNING id, expires_at AS "expiresAt"`,
      [newId('off'), enquiry.studentId, project.id, ctx.user.id],
    )
    await ctx.db.query(
      `UPDATE enquiries SET status = 'offered', updated_at = now() WHERE id = $1`,
      [enquiry.id],
    )
    return offer
  })
}

// POST /api/faculty/projects/:id/offers/:offerId/withdraw
export async function withdrawOffer(ctx: Context) {
  return ctx.db.tx(async () => {
    const project = await loadProject(ctx, ctx.params[0], { lock: true })
    requireLead(project)
    const offer = await ctx.db.one<{ studentId: string }>(
      `UPDATE offers SET status = 'withdrawn', responded_at = now()
        WHERE id = $1 AND project_id = $2 AND status = 'pending'
        RETURNING student_id AS "studentId"`,
      [ctx.params[1], project.id],
    )
    if (!offer) throw new HttpError(409, 'Only a pending offer can be withdrawn.')
    await ctx.db.query(
      `UPDATE enquiries SET status = 'screened', updated_at = now()
        WHERE project_id = $1 AND student_id = $2 AND status = 'offered'`,
      [project.id, offer.studentId],
    )
    return { status: 'withdrawn' }
  })
}

// GET /api/faculty/mentors — accounts that can be credited as co-mentors
export async function mentors(ctx: Context) {
  return {
    mentors: await ctx.db.query(
      `SELECT name, email, department FROM users
        WHERE role IN ('faculty', 'admin') AND id <> $1 ORDER BY name`,
      [ctx.user.id],
    ),
  }
}
