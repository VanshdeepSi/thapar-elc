import {
  ADMIN,
  ANYONE,
  HttpError,
  MENTOR,
  STUDENT,
  audit,
  newId,
  readBody,
  route,
  text,
  type Body,
  type Context,
  type Route,
} from '../../http.js'
import { mentorScope } from '../faculty.js'
import { expireOffers } from '../offers.js'

// The "pipeline" module: applications by stage, deliverables, certification and the registries.
// See docs/plans/portal-redesign.md.

const isStaff = (ctx: Context) => ctx.user.role !== 'student'

/** One row per application. `$1` is the caller's id; visibility is added by the caller. */
const PIPELINE_SELECT = `
  SELECT e.id, e.status, e.created_at AS "appliedAt", p.lead_mentor_id AS "leadMentorId",
         json_build_object('id', p.id, 'number', p.project_number, 'title', p.title,
                           'department', p.department, 'kind', p.kind) AS opening,
         json_build_object('id', s.id, 'name', s.name, 'department', s.department) AS applicant,
         json_build_object('id', lead.id, 'name', lead.name) AS mentor,
         (SELECT json_build_object('id', o.id, 'status', o.status, 'expiresAt', o.expires_at)
            FROM offers o
           WHERE o.project_id = e.project_id AND o.student_id = e.student_id
           ORDER BY o.sent_at DESC LIMIT 1) AS offer,
         CASE WHEN d.id IS NULL THEN NULL
              ELSE json_build_object('posterUrl', d.poster_url, 'reportUrl', d.report_url,
                                     'repoUrl', d.repo_url, 'updatedAt', d.updated_at)
         END AS deliverables,
         CASE WHEN c.id IS NULL THEN NULL
              ELSE json_build_object('id', c.id, 'number', c.certificate_number,
                                     'status', c.status, 'issueDate', c.issue_date)
         END AS certificate
    FROM enquiries e
    JOIN projects p ON p.id = e.project_id
    JOIN users s ON s.id = e.student_id
    JOIN users lead ON lead.id = p.lead_mentor_id
    LEFT JOIN submissions d ON d.project_id = e.project_id AND d.student_id = e.student_id
    LEFT JOIN certificates c ON c.project_id = e.project_id AND c.student_id = e.student_id`

// GET /api/pipeline
async function pipeline(ctx: Context) {
  await expireOffers(ctx.db)
  const { id, role } = ctx.user
  const visible =
    role === 'admin'
      ? `$1 <> ''`
      : role === 'faculty'
        ? `(p.lead_mentor_id = $1 OR EXISTS (
             SELECT 1 FROM project_co_mentors m WHERE m.project_id = p.id AND m.mentor_id = $1))`
        : `e.student_id = $1`
  const rows = await ctx.db.query<Record<string, unknown> & { leadMentorId: string }>(
    `${PIPELINE_SELECT}
      WHERE ${visible}
      ORDER BY e.created_at DESC, e.id`,
    [id],
  )
  return {
    rows: rows.map(({ leadMentorId, ...row }) => ({
      ...row,
      // Certificates are issued by an admin only.
      canCertify: role === 'admin',
    })),
  }
}

/** An optional link: empty becomes null, anything else must be an https:// URL. */
function link(body: Body, key: string, label: string): string | null {
  const value = text(body, key, label, { max: 500 })
  if (!value) return null
  let parsed: URL | null = null
  try {
    parsed = new URL(value)
  } catch {
    parsed = null
  }
  if (!parsed || parsed.protocol !== 'https:' || !value.startsWith('https://'))
    throw new HttpError(400, `${label} must be an https:// link.`)
  return value
}

// PUT /api/pipeline/:enquiryId/deliverables
async function saveDeliverables(ctx: Context) {
  const body = await readBody(ctx.request)
  const posterUrl = link(body, 'posterUrl', 'Poster link')
  const reportUrl = link(body, 'reportUrl', 'Report link')
  const repoUrl = link(body, 'repoUrl', 'Repository link')
  return ctx.db.tx(async () => {
    const enquiry = await ctx.db.one<{ status: string; projectId: string }>(
      `SELECT status, project_id AS "projectId" FROM enquiries
        WHERE id = $1 AND student_id = $2 FOR UPDATE`,
      [ctx.params[0], ctx.user.id],
    )
    if (!enquiry) throw new HttpError(404, 'Application not found.')
    if (enquiry.status !== 'enrolled')
      throw new HttpError(409, 'Deliverables open once you are enrolled on this opening.')
    const certified = await ctx.db.one(
      `SELECT 1 FROM certificates
        WHERE project_id = $1 AND student_id = $2 AND status <> 'revoked'`,
      [enquiry.projectId, ctx.user.id],
    )
    if (certified) throw new HttpError(409, 'Deliverables are locked after certification.')
    await ctx.db.query(
      `INSERT INTO submissions (id, project_id, student_id, poster_url, report_url, repo_url)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (project_id, student_id) DO UPDATE
         SET poster_url = EXCLUDED.poster_url, report_url = EXCLUDED.report_url,
             repo_url = EXCLUDED.repo_url, updated_at = now()`,
      [newId('sub'), enquiry.projectId, ctx.user.id, posterUrl, reportUrl, repoUrl],
    )
    return { posterUrl, reportUrl, repoUrl }
  })
}

// No 0/O or 1/I/L, so a number read aloud or copied by hand stays unambiguous.
const NUMBER_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

function certificateNumber(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  const code = [...bytes].map((byte) => NUMBER_ALPHABET[byte % NUMBER_ALPHABET.length]).join('')
  return `ELC-${new Date().getUTCFullYear()}-${code}`
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

// POST /api/pipeline/:enquiryId/certify
async function certify(ctx: Context) {
  return ctx.db.tx(async () => {
    const enquiry = await ctx.db.one<{
      status: string
      studentId: string
      projectId: string
      leadMentorId: string
    }>(
      `SELECT e.status, e.student_id AS "studentId", e.project_id AS "projectId",
              p.lead_mentor_id AS "leadMentorId"
         FROM enquiries e JOIN projects p ON p.id = e.project_id
        WHERE e.id = $1 FOR UPDATE OF e`,
      [ctx.params[0]],
    )
    if (!enquiry) throw new HttpError(404, 'Application not found.')
    if (ctx.user.role !== 'admin') throw new HttpError(403, 'Only an admin can issue certificates.')
    if (enquiry.status !== 'enrolled')
      throw new HttpError(409, 'Only an enrolled student can be certified.')
    const deliverables = await ctx.db.one<{ posterUrl: string | null; reportUrl: string | null }>(
      `SELECT poster_url AS "posterUrl", report_url AS "reportUrl" FROM submissions
        WHERE project_id = $1 AND student_id = $2`,
      [enquiry.projectId, enquiry.studentId],
    )
    if (!deliverables?.posterUrl || !deliverables.reportUrl)
      throw new HttpError(409, 'A poster and a report are needed before certification.')
    const existing = await ctx.db.one<{ id: string; status: string }>(
      `SELECT id, status FROM certificates WHERE project_id = $1 AND student_id = $2 FOR UPDATE`,
      [enquiry.projectId, enquiry.studentId],
    )
    if (existing && existing.status !== 'revoked')
      throw new HttpError(409, 'This student is already certified.')

    // A revoked certificate is reissued in place under a new number; the old one stops verifying.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const number = certificateNumber()
      const hash = await sha256(number)
      const issued = await ctx.db.one<{ id: string; issueDate: string }>(
        existing
          ? `UPDATE certificates
                SET certificate_number = $2, qr_code_hash = $3, status = 'confirmed',
                    issue_date = CURRENT_DATE, issued_by = $4, revoked_at = NULL,
                    revoked_by = NULL, revoke_reason = NULL
              WHERE id = $1
                AND NOT EXISTS (SELECT 1 FROM certificates WHERE certificate_number = $2)
              RETURNING id, issue_date AS "issueDate"`
          : `INSERT INTO certificates
               (id, certificate_number, qr_code_hash, issued_by, student_id, project_id,
                issue_date, status)
             VALUES ($1, $2, $3, $4, $5, $6, CURRENT_DATE, 'confirmed')
             ON CONFLICT (certificate_number) DO NOTHING
             RETURNING id, issue_date AS "issueDate"`,
        existing
          ? [existing.id, number, hash, ctx.user.id]
          : [newId('crt'), number, hash, ctx.user.id, enquiry.studentId, enquiry.projectId],
      )
      if (!issued) continue
      await audit(ctx, 'certificate.issue', 'certificate', issued.id, {
        number,
        studentId: enquiry.studentId,
        projectId: enquiry.projectId,
        reissued: Boolean(existing),
      })
      return { id: issued.id, number, status: 'confirmed', issueDate: issued.issueDate }
    }
    throw new HttpError(503, 'A certificate number could not be issued. Try again.')
  })
}

// POST /api/certificates/:id/revoke
async function revoke(ctx: Context) {
  const body = await readBody(ctx.request)
  const reason = text(body, 'reason', 'Reason', { min: 5, max: 500 })
  return ctx.db.tx(async () => {
    const certificate = await ctx.db.one<{ status: string; number: string }>(
      `SELECT status, certificate_number AS number FROM certificates WHERE id = $1 FOR UPDATE`,
      [ctx.params[0]],
    )
    if (!certificate) throw new HttpError(404, 'Certificate not found.')
    if (certificate.status === 'revoked')
      throw new HttpError(409, 'This certificate is already revoked.')
    await ctx.db.query(
      `UPDATE certificates
          SET status = 'revoked', revoked_at = now(), revoked_by = $2, revoke_reason = $3
        WHERE id = $1`,
      [ctx.params[0], ctx.user.id, reason],
    )
    await audit(ctx, 'certificate.revoke', 'certificate', ctx.params[0], {
      number: certificate.number,
      reason,
    })
    return { id: ctx.params[0], status: 'revoked' }
  })
}

/** The words of `?q=` as LIKE patterns, every one of which must match; null when there are none. */
function searchTerms(ctx: Context): string[] | null {
  const words = (ctx.url.searchParams.get('q') ?? '')
    .slice(0, 100)
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`)
  return words.length ? words : null
}

function csvCell(value: unknown): string {
  let cell = value === null || value === undefined ? '' : String(value)
  // Neutralise spreadsheet formulas in user-entered text.
  if (/^[=+\-@\t\r]/.test(cell)) cell = `'${cell}`
  return /[",\n\r]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell
}

function csv(file: string, columns: [key: string, heading: string][], rows: object[]): Response {
  const lines = [
    columns.map(([, heading]) => heading).join(','),
    ...rows.map((row) =>
      columns.map(([key]) => csvCell((row as Record<string, unknown>)[key])).join(','),
    ),
  ]
  return new Response(`${lines.join('\r\n')}\r\n`, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${file}"`,
      'Cache-Control': 'no-store',
    },
  })
}

interface CohortRow {
  enquiryId: string
  studentId: string
  studentName: string
  branch: string | null
  openingId: string
  openingNumber: string | null
  openingTitle: string
  mentorName: string
  certificateNumber: string | null
  certificateStatus: string | null
  issueDate: string | null
}

function cohortRows(ctx: Context): Promise<CohortRow[]> {
  return ctx.db.query<CohortRow>(
    `SELECT e.id AS "enquiryId", s.id AS "studentId", s.name AS "studentName",
            s.department AS branch, p.id AS "openingId", p.project_number AS "openingNumber",
            p.title AS "openingTitle", lead.name AS "mentorName",
            c.certificate_number AS "certificateNumber", c.status AS "certificateStatus",
            c.issue_date AS "issueDate"
       FROM enquiries e
       JOIN projects p ON p.id = e.project_id
       JOIN users s ON s.id = e.student_id
       JOIN users lead ON lead.id = p.lead_mentor_id
       LEFT JOIN certificates c ON c.project_id = e.project_id AND c.student_id = e.student_id
      WHERE e.status = 'enrolled'
        AND ($1::text[] IS NULL OR concat_ws(' ', s.name, s.department, p.title, p.project_number,
                                           lead.name, c.certificate_number) ILIKE ALL ($1))
      ORDER BY s.department NULLS LAST, s.name, p.title, e.id`,
    [searchTerms(ctx)],
  )
}

// GET /api/cohort
async function cohort(ctx: Context) {
  return { rows: await cohortRows(ctx) }
}

// GET /api/cohort.csv
async function cohortCsv(ctx: Context): Promise<Response> {
  const rows = await cohortRows(ctx)
  await audit(ctx, 'export.cohort', 'export', 'cohort.csv', { rows: rows.length })
  return csv(
    'elc-cohort.csv',
    [
      ['serial', 'serial'],
      ['studentName', 'student'],
      ['branch', 'branch'],
      ['openingTitle', 'opening'],
      ['openingNumber', 'opening_number'],
      ['mentorName', 'mentor'],
      ['certificateNumber', 'certificate_number'],
      ['certificateStatus', 'certificate_status'],
      ['issueDate', 'issue_date'],
    ],
    rows.map((row, index) => ({ serial: index + 1, ...row })),
  )
}

interface CertificateRow {
  id: string
  number: string
  status: string
  issueDate: string
  holderId: string
  holderName: string
  openingId: string
  openingNumber: string | null
  openingTitle: string
  mentorName: string
  issuedByName: string | null
  revokedAt: string | null
  revokeReason: string | null
}

function certificateRows(ctx: Context): Promise<CertificateRow[]> {
  return ctx.db.query<CertificateRow>(
    `SELECT c.id, c.certificate_number AS number, c.status, c.issue_date AS "issueDate",
            s.id AS "holderId", s.name AS "holderName", p.id AS "openingId",
            p.project_number AS "openingNumber", p.title AS "openingTitle",
            lead.name AS "mentorName", issuer.name AS "issuedByName",
            c.revoked_at AS "revokedAt", c.revoke_reason AS "revokeReason"
       FROM certificates c
       JOIN users s ON s.id = c.student_id
       JOIN projects p ON p.id = c.project_id
       JOIN users lead ON lead.id = p.lead_mentor_id
       LEFT JOIN users issuer ON issuer.id = c.issued_by
      WHERE ($1::text IS NULL OR c.student_id = $1)
        AND ($2::text[] IS NULL OR concat_ws(' ', c.certificate_number, s.name, p.title,
                                           p.project_number, lead.name) ILIKE ALL ($2))
        AND ${mentorScope(ctx.user, 3).sql}
      ORDER BY c.issue_date DESC, c.created_at DESC, c.id`,
    [isStaff(ctx) ? null : ctx.user.id, searchTerms(ctx), mentorScope(ctx.user, 3).id],
  )
}

// GET /api/certificates
async function certificates(ctx: Context) {
  return { rows: await certificateRows(ctx) }
}

// GET /api/certificates.csv
async function certificatesCsv(ctx: Context): Promise<Response> {
  const rows = await certificateRows(ctx)
  await audit(ctx, 'export.certificates', 'export', 'certificates.csv', { rows: rows.length })
  return csv(
    'elc-certificates.csv',
    [
      ['number', 'certificate_number'],
      ['status', 'status'],
      ['issueDate', 'issue_date'],
      ['holderName', 'holder'],
      ['openingTitle', 'opening'],
      ['openingNumber', 'opening_number'],
      ['mentorName', 'mentor'],
      ['issuedByName', 'issued_by'],
      ['revokeReason', 'revoke_reason'],
    ],
    rows,
  )
}

const tag = 'Pipeline'

export const routes: Route[] = [
  route('GET', '/api/pipeline', ANYONE, pipeline, {
    summary: 'Applications the caller may see, with stage, deliverables and certificate',
    tag,
  }),
  route('PUT', '/api/pipeline/:enquiryId/deliverables', STUDENT, saveDeliverables, {
    summary: 'Save poster, report and repository links (the enrolled student)',
    tag,
  }),
  route('POST', '/api/pipeline/:enquiryId/certify', ADMIN, certify, {
    summary: 'Issue a certificate to an enrolled student (admin only)',
    tag,
  }),
  route('GET', '/api/cohort', MENTOR, cohort, { summary: 'Enrolled students registry', tag }),
  route('GET', '/api/cohort.csv', MENTOR, cohortCsv, {
    summary: 'Enrolled students registry as CSV',
    tag,
  }),
  route('GET', '/api/certificates', ANYONE, certificates, {
    summary: 'Certificates: own for students, all for staff',
    tag,
  }),
  route('GET', '/api/certificates.csv', MENTOR, certificatesCsv, {
    summary: 'Certificates registry as CSV',
    tag,
  }),
  route('POST', '/api/certificates/:id/revoke', ADMIN, revoke, {
    summary: 'Revoke a certificate with a reason',
    tag,
  }),
]
