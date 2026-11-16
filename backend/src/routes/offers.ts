import type { Database } from '../db.js'

/**
 * Offers lapse exactly 24 hours after they are sent. Rather than a scheduled job, every code
 * path that reads or answers offers calls this first, so an expired offer is never shown as
 * pending or accepted late. Applicants whose offer lapsed return to "screened".
 */
export async function expireOffers(db: Database): Promise<void> {
  await db.query(
    `WITH lapsed AS (
       UPDATE offers SET status = 'expired', responded_at = now()
        WHERE status = 'pending' AND expires_at <= now()
        RETURNING student_id, project_id)
     UPDATE enquiries e SET status = 'screened', updated_at = now()
       FROM lapsed
      WHERE e.student_id = lapsed.student_id AND e.project_id = lapsed.project_id
        AND e.status = 'offered'`,
  )
}
