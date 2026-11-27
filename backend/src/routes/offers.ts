import type { Database } from '../db.js'

/**
 * Offers lapse exactly 24 hours after they are sent. Rather than a scheduled job, every code
 * path that reads or answers offers calls this first, so an expired offer is never shown as
 * pending or accepted late. Applicants whose offer lapsed return to "screened".
 */
export async function expireOffers(db: Database): Promise<void> {
  // Most requests have nothing to expire. Avoid taking Turso's writer lock for a read-only page.
  if (
    !(await db.one("SELECT 1 FROM offers WHERE status = 'pending' AND expires_at <= now() LIMIT 1"))
  )
    return
  await db.tx(async () => {
    const lapsed = await db.query<{ student_id: string; project_id: string }>(
      `UPDATE offers SET status = 'expired', responded_at = now()
        WHERE status = 'pending' AND expires_at <= now()
        RETURNING student_id, project_id`,
    )
    for (const offer of lapsed)
      await db.query(
        `UPDATE enquiries SET status = 'screened', updated_at = now()
          WHERE student_id = $1 AND project_id = $2 AND status = 'offered'`,
        [offer.student_id, offer.project_id],
      )
  })
}
