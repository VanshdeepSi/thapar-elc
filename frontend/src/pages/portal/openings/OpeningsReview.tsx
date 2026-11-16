import { Link } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { apiUrl } from '../../../utils/api'
import {
  Loadable,
  PortalShell,
  RequireRole,
  StatusBadge,
  TableWrap,
  Tabs,
  formatDate,
  formatDateTime,
  useTab,
} from '../components/PortalShell'
import { KIND_LABEL, type Opening } from './types'

const FILTERS = ['submitted', 'changes_requested', 'approved', 'rejected', 'all'] as const

type Reviewed = Opening & { applicants: number; offersPending: number; enrolled: number }

function Queue() {
  const status = useTab(FILTERS, 'status')
  const queue = useApi<{ counts: Record<string, number>; projects: Reviewed[] }>(
    `/api/admin/projects${status === 'all' ? '' : `?status=${status}`}`,
  )
  const counts = queue.data?.counts
  const count = (key: string) => counts?.[key] ?? 0
  const openings = queue.data?.projects ?? []
  return (
    <PortalShell
      title="Review queue"
      actions={
        <a className="portal-button" href={apiUrl('/api/admin/exports/projects.csv')} download>
          Export CSV
        </a>
      }
    >
      <Tabs
        label="Review status"
        parameter="status"
        active={status}
        tabs={[
          { id: 'submitted', label: 'Awaiting review', count: counts && count('submitted') },
          {
            id: 'changes_requested',
            label: 'Changes requested',
            count: counts && count('changes_requested'),
          },
          { id: 'approved', label: 'Approved', count: counts && count('approved') },
          { id: 'rejected', label: 'Rejected', count: counts && count('rejected') },
          { id: 'all', label: 'All' },
        ]}
      />
      <Loadable loading={queue.loading} error={queue.error} onRetry={queue.reload}>
        {openings.length === 0 ? (
          <p className="portal-empty">No openings.</p>
        ) : (
          <TableWrap label="Review queue">
            <table className="portal-table">
              <thead>
                <tr>
                  <th scope="col">No.</th>
                  <th scope="col">Opening</th>
                  <th scope="col">Kind</th>
                  <th scope="col">Department</th>
                  <th scope="col">Seats</th>
                  <th scope="col">Deadline</th>
                  <th scope="col">Submitted</th>
                  <th scope="col">Status</th>
                  <th scope="col">Applicants</th>
                  <th scope="col">Enrolled</th>
                </tr>
              </thead>
              <tbody>
                {openings.map((opening) => (
                  <tr key={opening.id}>
                    <td>{opening.projectNumber ?? '—'}</td>
                    <th scope="row">
                      <Link to={`/portal/openings/${opening.id}`}>{opening.title}</Link>
                      <small>{opening.leadMentorName}</small>
                    </th>
                    <td>{KIND_LABEL[opening.kind]}</td>
                    <td>{opening.department || '—'}</td>
                    <td className="is-number">{opening.seatsTotal}</td>
                    <td>{formatDate(opening.applicationDeadline)}</td>
                    <td>{opening.submittedAt ? formatDateTime(opening.submittedAt) : '—'}</td>
                    <td>
                      <StatusBadge status={opening.status} />
                    </td>
                    <td className="is-number">{opening.applicants}</td>
                    <td className="is-number">{opening.enrolled}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Loadable>
    </PortalShell>
  )
}

export default function OpeningsReview() {
  return (
    <RequireRole roles={['admin']}>
      <Queue />
    </RequireRole>
  )
}
