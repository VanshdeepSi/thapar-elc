import { HttpError, type Context } from '../http.js'
import { currentUser } from '../session.js'
import { OPENING_KINDS, activeCycle, mentorScope, type OpeningKind } from './faculty.js'

// GET /api/projects?department=&kind=&openOnly=true — the public directory of approved openings
// in the active cycle. No private data: only mentor names, never applicants or contact details.
// GET /api/projects?id= — one approved opening with its screening questions; signed-in callers
// also get the interview slots that can still be booked. Signed-in faculty see only the openings
// they lead or co-mentor.
export async function publicProjects(ctx: Context) {
  const cycle = await activeCycle(ctx)
  const department = (ctx.url.searchParams.get('department') ?? '').trim()
  const kind = ctx.url.searchParams.get('kind') ?? ''
  if (kind && !OPENING_KINDS.includes(kind as OpeningKind))
    throw new HttpError(400, 'Unknown kind filter.')
  const openOnly = ctx.url.searchParams.get('openOnly') === 'true'
  const id = ctx.url.searchParams.get('id') ?? ''
  const user = await currentUser(ctx.db, ctx.request)
  const scope = mentorScope(user, 6)
  const projects =
    cycle || id
      ? await ctx.db.query<{ id: string }>(
          `SELECT p.id, p.project_number AS "projectNumber", p.title, p.kind, p.reward,
                  p.application_deadline AS "applicationDeadline", p.description, p.department,
                  p.prerequisites, p.seats_total AS "seatsTotal", p.seats_open AS "seatsOpen",
                  p.stipend_funded AS "stipendFunded", c.name AS "cycleName",
                  lead.id AS "leadMentorId", lead.name AS "leadMentor",
                  ARRAY(SELECT u.name FROM project_co_mentors m JOIN users u ON u.id = m.mentor_id
                         WHERE m.project_id = p.id ORDER BY u.name) AS "coMentors",
                  (c.is_active AND p.seats_open > 0
                   AND (c.student_enrolment_deadline IS NULL
                        OR c.student_enrolment_deadline >= CURRENT_DATE)
                   AND (p.application_deadline IS NULL
                        OR p.application_deadline >= CURRENT_DATE)) AS "applicationsOpen"
                  ${id ? `, p.screening_instructions AS "screeningInstructions", p.screening_questions AS "screeningQuestions"` : ''}
             FROM projects p
             JOIN users lead ON lead.id = p.lead_mentor_id
             JOIN cycles c ON c.id = p.cycle_id
            WHERE p.status = 'approved'
              AND CASE WHEN $5 <> '' THEN p.id = $5 ELSE p.cycle_id = $1 END
              AND ($2 = '' OR lower(p.department) = lower($2))
              AND (NOT $3 OR p.seats_open > 0)
              AND ($4 = '' OR p.kind = $4)
              AND ${scope.sql}
            ORDER BY p.project_number`,
          [cycle?.id ?? null, department, openOnly, kind, id, scope.id],
        )
      : []
  const slots =
    id && projects.length && user
      ? await ctx.db.query(
          `SELECT id, mode, location_or_url AS "locationOrUrl", start_time AS "startTime",
                  duration_minutes AS "durationMinutes", capacity, booked_count AS "bookedCount"
             FROM slots
            WHERE project_id = $1 AND start_time > now() AND booked_count < capacity
            ORDER BY start_time`,
          [id],
        )
      : undefined
  return {
    cycle: cycle && { name: cycle.name, startDate: cycle.startDate, endDate: cycle.endDate },
    projects,
    total: projects.length,
    ...(slots ? { slots } : {}),
  }
}
