import { AnimatePresence, motion } from 'framer-motion'
import OpeningListLink from './OpeningListLink'
import useReducedMotion from '../../../hooks/useReducedMotion'
import { StatusBadge, TableWrap, formatDate } from '../components/PortalShell'
import { KIND_LABEL, type Opening } from './types'

export type ReviewedOpening = Opening & {
  applicants: number
  offersPending: number
  enrolled: number
}

export default function OpeningLedger({
  openings,
  label,
  onPreview,
}: {
  openings: ReviewedOpening[]
  label: string
  onPreview: (id: string) => void
}) {
  const reduced = useReducedMotion()
  return (
    <AnimatePresence mode="wait" initial={false}>
      {openings.length === 0 ? (
        <motion.p
          key="empty"
          className="portal-empty"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduced ? 0 : 0.14 }}
        >
          No openings.
        </motion.p>
      ) : (
        <motion.div
          key="ledger"
          className="openings-ledger openings-review-ledger"
          exit={{ opacity: 0, x: reduced ? 0 : 16 }}
          transition={{ duration: reduced ? 0 : 0.22 }}
        >
          <TableWrap label={label}>
            <table className="portal-table">
              <thead>
                <tr>
                  <th scope="col">Opening</th>
                  <th scope="col">Kind / Department</th>
                  <th scope="col">Seats</th>
                  <th scope="col">Deadline / Submitted</th>
                  <th scope="col">Status</th>
                  <th scope="col">Applicants</th>
                  <th scope="col">Enrolled</th>
                  <th scope="col">Review</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {openings.map((opening) => (
                    <motion.tr
                      key={opening.id}
                      exit={{ opacity: 0, x: reduced ? 0 : 16 }}
                      transition={{ duration: reduced ? 0 : 0.22 }}
                    >
                      <th scope="row">
                        {opening.projectNumber && (
                          <span className="openings-record-code">{opening.projectNumber}</span>
                        )}
                        <OpeningListLink to={`/portal/openings/${opening.id}`}>
                          {opening.title}
                        </OpeningListLink>
                        <small>{opening.leadMentorName}</small>
                        <span className="openings-mobile-status">
                          <StatusBadge status={opening.status} />
                        </span>
                      </th>
                      <td>
                        {KIND_LABEL[opening.kind]}
                        <small>{opening.department || '—'}</small>
                      </td>
                      <td className="is-number">{opening.seatsTotal}</td>
                      <td>
                        {formatDate(opening.applicationDeadline)}
                        <small>{formatDate(opening.submittedAt)}</small>
                      </td>
                      <td>
                        <StatusBadge status={opening.status} />
                      </td>
                      <td className="is-number">{opening.applicants}</td>
                      <td className="is-number">{opening.enrolled}</td>
                      <td>
                        <button
                          type="button"
                          className="portal-button is-small"
                          aria-label={`Preview ${opening.title}`}
                          onClick={() => onPreview(opening.id)}
                        >
                          Preview
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </TableWrap>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
