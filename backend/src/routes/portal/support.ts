import {
  ADMIN,
  ANYONE,
  HttpError,
  MENTOR,
  STUDENT,
  audit,
  date,
  newId,
  oneOf,
  readBody,
  route,
  text,
  type Body,
  type Context,
  type Route,
} from '../../http.js'
import { mentorScope } from '../faculty.js'

// Routes for the "support" portal module: doubt desk, facility bookings and messages.
// See docs/plans/portal-redesign.md.

const isStaff = (ctx: Context) => ctx.user.role !== 'student'
const isAdmin = (ctx: Context) => ctx.user.role === 'admin'

/* Doubt desk */

const DOUBT_CATEGORIES = ['hardware', 'software', 'process', 'other'] as const
const DOUBT_STATUSES = ['open', 'resolved'] as const

/** Students see other students' resolved doubts without who asked them ($4 is the role). */
const DOUBT_SELECT = `
  SELECT d.id, d.category, d.title, d.body, d.status, d.resolution,
         d.resolved_at AS "resolvedAt", d.created_at AS "createdAt",
         CASE WHEN $4 = 'student' AND d.student_id <> $1 THEN NULL ELSE d.student_id END
           AS "studentId",
         CASE WHEN $4 = 'student' AND d.student_id <> $1 THEN NULL ELSE s.name END
           AS "studentName",
         d.project_id AS "projectId", p.title AS "projectTitle",
         r.name AS "resolvedByName", d.student_id = $1 AS mine
    FROM doubts d
    JOIN users s ON s.id = d.student_id
    LEFT JOIN projects p ON p.id = d.project_id
    LEFT JOIN users r ON r.id = d.resolved_by`

// GET /api/doubts?status= — admins see every doubt; faculty see general doubts and those about
// openings they lead or co-mentor; a student sees their own and other resolved ones (anonymous).
async function listDoubts(ctx: Context) {
  const status = ctx.url.searchParams.get('status') ?? ''
  if (status && !DOUBT_STATUSES.some((item) => item === status))
    throw new HttpError(400, `Status must be one of: ${DOUBT_STATUSES.join(', ')}.`)
  return ctx.db.query(
    `${DOUBT_SELECT}
      WHERE ($2 OR d.student_id = $1 OR d.status = 'resolved')
        AND ($3 = '' OR d.status = $3)
        AND (d.project_id IS NULL OR ${mentorScope(ctx.user, 5).sql})
      ORDER BY d.created_at DESC, d.id
      LIMIT 500`,
    [ctx.user.id, isStaff(ctx), status, ctx.user.role, mentorScope(ctx.user, 5).id],
  )
}

// POST /api/doubts — a student files a doubt, optionally against an approved opening.
async function createDoubt(ctx: Context) {
  const body = await readBody(ctx.request)
  const category = oneOf(body, 'category', 'Category', DOUBT_CATEGORIES)
  const title = text(body, 'title', 'Title', { min: 5, max: 160 })
  const question = text(body, 'body', 'Question', { min: 10, max: 2000 })
  const projectId = text(body, 'projectId', 'Opening', { max: 64 }) || null
  if (projectId) {
    const project = await ctx.db.one(
      `SELECT 1 FROM projects WHERE id = $1 AND status = 'approved'`,
      [projectId],
    )
    if (!project) throw new HttpError(400, 'Opening must be an approved opening.')
  }
  const id = newId('dbt')
  await ctx.db.query(
    `INSERT INTO doubts (id, student_id, project_id, category, title, body)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, ctx.user.id, projectId, category, title, question],
  )
  return { id }
}

// POST /api/doubts/:id/resolve — staff answer an open doubt.
async function resolveDoubt(ctx: Context) {
  const [id] = ctx.params
  const body = await readBody(ctx.request)
  const resolution = text(body, 'resolution', 'Answer', { min: 5, max: 2000 })
  return ctx.db.tx(async () => {
    // Faculty answer general doubts and those about their own openings.
    const doubt = await ctx.db.one<{ status: string }>(
      `SELECT d.status FROM doubts d LEFT JOIN projects p ON p.id = d.project_id
        WHERE d.id = $1 AND (d.project_id IS NULL OR ${mentorScope(ctx.user, 2).sql})
        FOR UPDATE OF d`,
      [id, mentorScope(ctx.user, 2).id],
    )
    if (!doubt) throw new HttpError(404, 'Doubt not found.')
    if (doubt.status !== 'open') throw new HttpError(409, 'This doubt is already resolved.')
    await ctx.db.query(
      `UPDATE doubts SET status = 'resolved', resolution = $2, resolved_by = $3, resolved_at = now()
        WHERE id = $1`,
      [id, resolution, ctx.user.id],
    )
    return { id, status: 'resolved' }
  })
}

/* Facilities */

interface FacilityInput {
  name: string
  capacity: string
  equipment: string
  location: string
  isActive: boolean
}

function parseFacility(body: Body): FacilityInput {
  const isActive = body.isActive ?? true
  if (typeof isActive !== 'boolean') throw new HttpError(400, 'Active must be true or false.')
  return {
    name: text(body, 'name', 'Name', { min: 3, max: 120 }),
    capacity: text(body, 'capacity', 'Capacity', { max: 80 }),
    equipment: text(body, 'equipment', 'Equipment', { max: 400 }),
    location: text(body, 'location', 'Location', { max: 120 }),
    isActive,
  }
}

async function requireFreeName(ctx: Context, name: string, exceptId: string) {
  const taken = await ctx.db.one(
    `SELECT 1 FROM facilities WHERE lower(name) = lower($1) AND id <> $2`,
    [name, exceptId],
  )
  if (taken) throw new HttpError(409, 'A facility with this name already exists.')
}

// GET /api/facilities — active facilities; admins also see inactive ones.
async function listFacilities(ctx: Context) {
  return ctx.db.query(
    `SELECT f.id, f.name, f.capacity, f.equipment, f.location, f.is_active AS "isActive",
            (SELECT count(*)::int FROM facility_bookings b
              WHERE b.facility_id = f.id AND b.status = 'confirmed'
                AND b.booking_date >= (now() AT TIME ZONE 'Asia/Kolkata')::date) AS "upcomingBookings"
       FROM facilities f
      WHERE f.is_active OR $1
      ORDER BY f.name`,
    [isAdmin(ctx)],
  )
}

// POST /api/facilities
async function createFacility(ctx: Context) {
  const input = parseFacility(await readBody(ctx.request))
  await requireFreeName(ctx, input.name, '')
  const id = newId('fac')
  await ctx.db.query(
    `INSERT INTO facilities (id, name, capacity, equipment, location, is_active)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, input.name, input.capacity, input.equipment, input.location, input.isActive],
  )
  await audit(ctx, 'facility.create', 'facility', id, { name: input.name })
  return { id }
}

// PUT /api/facilities/:id
async function updateFacility(ctx: Context) {
  const [id] = ctx.params
  const input = parseFacility(await readBody(ctx.request))
  await requireFreeName(ctx, input.name, id)
  const updated = await ctx.db.one(
    `UPDATE facilities SET name = $2, capacity = $3, equipment = $4, location = $5, is_active = $6
      WHERE id = $1 RETURNING id`,
    [id, input.name, input.capacity, input.equipment, input.location, input.isActive],
  )
  if (!updated) throw new HttpError(404, 'Facility not found.')
  await audit(ctx, 'facility.update', 'facility', id, { ...input })
  return { id }
}

const BOOKING_SCOPES = ['upcoming', 'mine', 'all'] as const
const MAX_DAYS_AHEAD = 90

// GET /api/facility-bookings?scope=upcoming|mine|all — the ledger. Names only, no contact details.
async function listBookings(ctx: Context) {
  const scope = ctx.url.searchParams.get('scope') ?? 'upcoming'
  if (!BOOKING_SCOPES.some((item) => item === scope))
    throw new HttpError(400, `Scope must be one of: ${BOOKING_SCOPES.join(', ')}.`)
  return ctx.db.query(
    `SELECT b.id, b.facility_id AS "facilityId", f.name AS "facilityName",
            b.booking_date AS date, to_char(b.start_time, 'HH24:MI') AS "startTime",
            to_char(b.end_time, 'HH24:MI') AS "endTime", b.purpose, b.status,
            b.created_at AS "createdAt", b.user_id AS "userId", u.name AS "userName",
            b.user_id = $1 AS mine,
            b.status = 'confirmed' AND (b.user_id = $1 OR $2) AS "canRelease"
       FROM facility_bookings b
       JOIN facilities f ON f.id = b.facility_id
       JOIN users u ON u.id = b.user_id
      WHERE CASE $3
              WHEN 'upcoming' THEN b.status = 'confirmed'
                               AND b.booking_date >= (now() AT TIME ZONE 'Asia/Kolkata')::date
              WHEN 'mine' THEN b.user_id = $1
              ELSE TRUE
            END
      ORDER BY b.booking_date ${scope === 'upcoming' ? 'ASC' : 'DESC'}, b.start_time, b.id
      LIMIT 500`,
    [ctx.user.id, isAdmin(ctx), scope],
  )
}

function time(body: Body, key: string, label: string): string {
  const value = body[key]
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value))
    throw new HttpError(400, `${label} must be a time in HH:MM format.`)
  return value
}

// POST /api/facilities/:id/bookings — refused with 409 when the range overlaps a confirmed booking.
async function createBooking(ctx: Context) {
  const [facilityId] = ctx.params
  const body = await readBody(ctx.request)
  const day = date(body, 'date', 'Date', true)
  const startTime = time(body, 'startTime', 'Start time')
  const endTime = time(body, 'endTime', 'End time')
  if (endTime <= startTime) throw new HttpError(400, 'End time must be after the start time.')
  const purpose = text(body, 'purpose', 'Purpose', { min: 5, max: 300 })
  const window = await ctx.db.one<{ past: boolean; far: boolean }>(
    `SELECT $1::date < today AS past, $1::date > today + $2::int AS far
       FROM (SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS today) t`,
    [day, MAX_DAYS_AHEAD],
  )
  if (window?.past) throw new HttpError(400, 'Date cannot be in the past.')
  if (window?.far) throw new HttpError(400, `Date must be within the next ${MAX_DAYS_AHEAD} days.`)

  return ctx.db.tx(async () => {
    // Locking the facility row serialises bookings for it, so two overlapping requests
    // cannot both pass the overlap check.
    const facility = await ctx.db.one<{ isActive: boolean }>(
      `SELECT is_active AS "isActive" FROM facilities WHERE id = $1 FOR UPDATE`,
      [facilityId],
    )
    if (!facility) throw new HttpError(404, 'Facility not found.')
    if (!facility.isActive) throw new HttpError(409, 'This facility is not open for booking.')
    const clash = await ctx.db.one<{ startTime: string; endTime: string }>(
      `SELECT to_char(start_time, 'HH24:MI') AS "startTime", to_char(end_time, 'HH24:MI') AS "endTime"
         FROM facility_bookings
        WHERE facility_id = $1 AND booking_date = $2 AND status = 'confirmed'
          AND start_time < $4::time AND end_time > $3::time
        ORDER BY start_time LIMIT 1`,
      [facilityId, day, startTime, endTime],
    )
    if (clash)
      throw new HttpError(
        409,
        `This facility is already booked from ${clash.startTime} to ${clash.endTime} on that date.`,
      )
    const id = newId('bkg')
    await ctx.db.query(
      `INSERT INTO facility_bookings (id, facility_id, user_id, booking_date, start_time, end_time, purpose)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, facilityId, ctx.user.id, day, startTime, endTime, purpose],
    )
    return { id, status: 'confirmed' }
  })
}

// POST /api/facility-bookings/:id/release — the booker or an admin.
async function releaseBooking(ctx: Context) {
  const [id] = ctx.params
  return ctx.db.tx(async () => {
    const booking = await ctx.db.one<{ userId: string; status: string; facilityId: string }>(
      `SELECT user_id AS "userId", status, facility_id AS "facilityId"
         FROM facility_bookings WHERE id = $1 FOR UPDATE`,
      [id],
    )
    if (!booking) throw new HttpError(404, 'Booking not found.')
    const own = booking.userId === ctx.user.id
    if (!own && !isAdmin(ctx))
      throw new HttpError(403, 'Only the person who booked or an admin can release this booking.')
    if (booking.status !== 'confirmed')
      throw new HttpError(409, 'This booking is already released.')
    await ctx.db.query(`UPDATE facility_bookings SET status = 'released' WHERE id = $1`, [id])
    if (!own)
      await audit(ctx, 'booking.release', 'facility_booking', id, {
        facilityId: booking.facilityId,
        bookedBy: booking.userId,
      })
    return { id, status: 'released' }
  })
}

/* Messages */

const MESSAGE_MAX = 500
const THREAD_LIMIT = 200

/**
 * The thread for one opening is limited to its mentors, enrolled students and admins.
 * "Missing" and "not yours" give the same 404, so ids of other people's drafts are not confirmed.
 */
async function requireThreadAccess(ctx: Context, projectId: string): Promise<void> {
  const access = await ctx.db.one<{ allowed: boolean }>(
    `SELECT ($3
             OR p.lead_mentor_id = $2
             OR EXISTS (SELECT 1 FROM project_co_mentors m
                         WHERE m.project_id = p.id AND m.mentor_id = $2)
             OR EXISTS (SELECT 1 FROM enquiries e
                         WHERE e.project_id = p.id AND e.student_id = $2
                           AND e.status = 'enrolled')) AS allowed
       FROM projects p WHERE p.id = $1`,
    [projectId, ctx.user.id, isAdmin(ctx)],
  )
  if (!access?.allowed) throw new HttpError(404, 'Opening not found.')
}

// GET /api/messages?projectId= — the general channel, or one opening's thread. Newest last.
async function listMessages(ctx: Context) {
  const projectId = ctx.url.searchParams.get('projectId') || null
  if (projectId) await requireThreadAccess(ctx, projectId)
  const messages = await ctx.db.query(
    `SELECT m.id, m.body, m.created_at AS "createdAt", m.user_id AS "userId",
            u.name AS "userName", u.role AS "userRole", m.user_id = $1 AS mine
       FROM messages m JOIN users u ON u.id = m.user_id
      WHERE m.project_id IS NOT DISTINCT FROM $2
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT ${THREAD_LIMIT}`,
    [ctx.user.id, projectId],
  )
  return messages.reverse()
}

// POST /api/messages { body, projectId? }
async function postMessage(ctx: Context) {
  const body = await readBody(ctx.request)
  const message = text(body, 'body', 'Message', { min: 1, max: MESSAGE_MAX })
  const projectId = text(body, 'projectId', 'Opening', { max: 64 }) || null
  if (projectId) await requireThreadAccess(ctx, projectId)
  const id = newId('msg')
  await ctx.db.query(
    `INSERT INTO messages (id, project_id, user_id, body) VALUES ($1, $2, $3, $4)`,
    [id, projectId, ctx.user.id, message],
  )
  return { id }
}

export const routes: Route[] = [
  route('GET', '/api/doubts', ANYONE, listDoubts, {
    summary: 'Doubts: all for staff; own and resolved for a student (?status=open|resolved)',
    tag: 'Support',
  }),
  route('POST', '/api/doubts', STUDENT, createDoubt, {
    summary: 'File a doubt (category, title, body, optional projectId)',
    tag: 'Support',
  }),
  route('POST', '/api/doubts/:id/resolve', MENTOR, resolveDoubt, {
    summary: 'Resolve an open doubt with a written answer',
    tag: 'Support',
  }),
  route('GET', '/api/facilities', ANYONE, listFacilities, {
    summary: 'Facilities (admins also see inactive ones)',
    tag: 'Support',
  }),
  route('POST', '/api/facilities', ADMIN, createFacility, {
    summary: 'Create a facility',
    tag: 'Support',
  }),
  route('PUT', '/api/facilities/:id', ADMIN, updateFacility, {
    summary: 'Edit a facility or change whether it can be booked',
    tag: 'Support',
  }),
  route('POST', '/api/facilities/:id/bookings', ANYONE, createBooking, {
    summary: 'Book a facility for a date and time range; 409 when it overlaps a confirmed booking',
    tag: 'Support',
  }),
  route('GET', '/api/facility-bookings', ANYONE, listBookings, {
    summary: 'Bookings ledger (?scope=upcoming|mine|all)',
    tag: 'Support',
  }),
  route('POST', '/api/facility-bookings/:id/release', ANYONE, releaseBooking, {
    summary: 'Release a confirmed booking (the booker or an admin)',
    tag: 'Support',
  }),
  route('GET', '/api/messages', ANYONE, listMessages, {
    summary: 'Messages in the general channel, or one opening thread with ?projectId=',
    tag: 'Support',
  }),
  route('POST', '/api/messages', ANYONE, postMessage, {
    summary: 'Post a message (500 characters) to the general channel or an opening thread',
    tag: 'Support',
  }),
]
