import { HttpError, newId, oneOf, readBody, stringList, type Context } from '../http.js'
import { expireOffers } from './offers.js'

// GET /api/student/applications
export async function applications(ctx: Context) {
  await expireOffers(ctx.db)
  return {
    applications: await ctx.db.query(
      `SELECT e.id, e.status, e.created_at AS "createdAt",
              json_build_object('id', p.id, 'projectNumber', p.project_number, 'title', p.title,
                                'kind', p.kind, 'department', p.department,
                                'leadMentor', lead.name) AS project,
              e.screening_answers AS answers,
              (SELECT json_build_object('startTime', sl.start_time, 'mode', sl.mode,
                                        'locationOrUrl', sl.location_or_url,
                                        'durationMinutes', sl.duration_minutes)
                 FROM slots sl WHERE sl.id = e.slot_id) AS slot,
              (SELECT json_build_object('id', o.id, 'status', o.status, 'sentAt', o.sent_at,
                                        'expiresAt', o.expires_at)
                 FROM offers o
                WHERE o.project_id = e.project_id AND o.student_id = e.student_id
                ORDER BY o.sent_at DESC LIMIT 1) AS offer
         FROM enquiries e
         JOIN projects p ON p.id = e.project_id
         JOIN users lead ON lead.id = p.lead_mentor_id
        WHERE e.student_id = $1 ORDER BY e.created_at DESC`,
      [ctx.user.id],
    ),
  }
}

async function requireNotEnrolled(ctx: Context, cycleId: string): Promise<void> {
  const enrolled = await ctx.db.one(
    `SELECT 1 FROM enquiries e JOIN projects p ON p.id = e.project_id
      WHERE e.student_id = $1 AND e.status = 'enrolled' AND p.cycle_id = $2`,
    [ctx.user.id, cycleId],
  )
  if (enrolled) throw new HttpError(409, 'You are already enrolled in a project for this cycle.')
}

// POST /api/student/projects/:id/apply
export async function apply(ctx: Context) {
  const body = await readBody(ctx.request)
  const answers = stringList(body, 'answers', 'Answers', { maxItems: 8, maxLength: 1000 })
  const slotId = typeof body.slotId === 'string' && body.slotId ? body.slotId : null
  return ctx.db.tx(async () => {
    const project = await ctx.db.one<{
      cycleId: string
      seatsOpen: number
      questions: string[]
      open: boolean
      deadlinePassed: boolean
    }>(
      `SELECT p.cycle_id AS "cycleId", p.seats_open AS "seatsOpen",
              p.screening_questions AS questions,
              (c.is_active AND (c.student_enrolment_deadline IS NULL
                                OR c.student_enrolment_deadline >= CURRENT_DATE)) AS open,
              (p.application_deadline IS NOT NULL
               AND p.application_deadline < CURRENT_DATE) AS "deadlinePassed"
         FROM projects p JOIN cycles c ON c.id = p.cycle_id
        WHERE p.id = $1 AND p.status = 'approved'`,
      [ctx.params[0]],
    )
    if (!project) throw new HttpError(404, 'Project not found.')
    if (!project.open) throw new HttpError(409, 'Applications for this cycle are closed.')
    if (project.deadlinePassed)
      throw new HttpError(409, 'The application deadline for this opening has passed.')
    if (project.seatsOpen === 0) throw new HttpError(409, 'Every seat on this project is filled.')
    if (answers.length !== project.questions.length)
      throw new HttpError(400, `Answer all ${project.questions.length} screening questions.`)
    await requireNotEnrolled(ctx, project.cycleId)
    if (slotId) {
      const booked = await ctx.db.query(
        `UPDATE slots SET booked_count = booked_count + 1
          WHERE id = $1 AND project_id = $2 AND booked_count < capacity AND start_time > now()
          RETURNING id`,
        [slotId, ctx.params[0]],
      )
      if (!booked.length) throw new HttpError(409, 'That interview slot is full or unavailable.')
    }
    const enquiry = await ctx.db.one<{ id: string }>(
      `INSERT INTO enquiries (id, student_id, project_id, slot_id, screening_answers, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (student_id, project_id) DO NOTHING RETURNING id`,
      [
        newId('enq'),
        ctx.user.id,
        ctx.params[0],
        slotId,
        JSON.stringify(answers),
        slotId ? 'slot_booked' : 'submitted',
      ],
    )
    if (!enquiry) throw new HttpError(409, 'You have already applied to this project.')
    return { id: enquiry.id }
  })
}

// POST /api/student/offers/:id/respond
export async function respondToOffer(ctx: Context) {
  const body = await readBody(ctx.request)
  const decision = oneOf(body, 'decision', 'Decision', ['accept', 'decline'] as const)
  await expireOffers(ctx.db)
  return ctx.db.tx(async () => {
    const found = await ctx.db.one<{ projectId: string }>(
      `SELECT project_id AS "projectId" FROM offers WHERE id = $1 AND student_id = $2`,
      [ctx.params[0], ctx.user.id],
    )
    if (!found) throw new HttpError(404, 'Offer not found.')
    // Lock the project first (the same order as sendOffer) so seat changes are serialised.
    const project = await ctx.db.one<{ cycleId: string; seatsOpen: number }>(
      `SELECT cycle_id AS "cycleId", seats_open AS "seatsOpen" FROM projects
        WHERE id = $1 FOR UPDATE`,
      [found.projectId],
    )
    const offer = await ctx.db.one<{ status: string; live: boolean }>(
      `SELECT status, expires_at > now() AS live FROM offers WHERE id = $1 FOR UPDATE`,
      [ctx.params[0]],
    )
    if (!project || !offer) throw new HttpError(404, 'Offer not found.')
    if (offer.status !== 'pending' || !offer.live)
      throw new HttpError(409, 'This offer is no longer open. Offers expire after 24 hours.')

    if (decision === 'decline') {
      await ctx.db.query(
        `UPDATE offers SET status = 'declined', responded_at = now() WHERE id = $1`,
        [ctx.params[0]],
      )
      await ctx.db.query(
        `UPDATE enquiries SET status = 'closed', updated_at = now()
          WHERE student_id = $1 AND project_id = $2`,
        [ctx.user.id, found.projectId],
      )
      return { status: 'declined' }
    }

    await requireNotEnrolled(ctx, project.cycleId)
    if (project.seatsOpen < 1) throw new HttpError(409, 'Every seat on this project is filled.')
    await ctx.db.query(
      `UPDATE offers SET status = 'accepted', responded_at = now() WHERE id = $1`,
      [ctx.params[0]],
    )
    await ctx.db.query(
      `UPDATE projects SET seats_open = seats_open - 1, updated_at = now() WHERE id = $1`,
      [found.projectId],
    )
    // One project per student: enrol here, close every other application and offer.
    await ctx.db.query(
      `UPDATE enquiries SET updated_at = now(),
              status = CASE WHEN project_id = $2 THEN 'enrolled' ELSE 'closed' END
        WHERE student_id = $1 AND status NOT IN ('declined', 'closed')
          AND project_id IN (SELECT id FROM projects WHERE cycle_id = $3)`,
      [ctx.user.id, found.projectId, project.cycleId],
    )
    await ctx.db.query(
      `UPDATE offers SET status = 'declined', responded_at = now()
        WHERE student_id = $1 AND status = 'pending' AND id <> $2`,
      [ctx.user.id, ctx.params[0]],
    )
    return { status: 'accepted' }
  })
}
