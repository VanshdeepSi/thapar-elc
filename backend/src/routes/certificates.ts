import { HttpError, type Context } from '../http.js'

// GET /api/verify/:certificateNumber — public, unauthenticated.
// Returns only the holder's name, opening, mentor and issue date; never CGPA, roll number,
// phone, hostel or email. A revoked certificate is reported as revoked without its holder.
export async function verifyCertificate(ctx: Context) {
  let number = ''
  try {
    number = decodeURIComponent(ctx.params[0]).trim().toUpperCase()
  } catch {
    // A malformed escape sequence cannot name a certificate.
  }
  const certificate =
    number.length >= 5 && number.length <= 64
      ? await ctx.db.one<{
          certificateNumber: string
          status: string
          studentName: string
          projectTitle: string
          projectNumber: string | null
          mentorName: string
          issueDate: string
          revokedAt: string | null
        }>(
          `SELECT c.certificate_number AS "certificateNumber", c.status, u.name AS "studentName",
                  p.title AS "projectTitle", p.project_number AS "projectNumber",
                  lead.name AS "mentorName", c.issue_date AS "issueDate",
                  c.revoked_at AS "revokedAt"
             FROM certificates c
             JOIN users u ON u.id = c.student_id
             JOIN projects p ON p.id = c.project_id
             JOIN users lead ON lead.id = p.lead_mentor_id
            WHERE upper(c.certificate_number) = $1 AND c.status IN ('confirmed', 'revoked')`,
          [number],
        )
      : null
  if (!certificate) throw new HttpError(404, 'Certificate not found.')
  if (certificate.status === 'revoked')
    return {
      valid: false,
      status: 'revoked',
      certificateNumber: certificate.certificateNumber,
      revokedAt: certificate.revokedAt,
    }
  const { revokedAt: _revokedAt, ...confirmed } = certificate
  return { valid: true, ...confirmed }
}
