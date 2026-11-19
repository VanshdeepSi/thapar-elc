import { Link } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { Loadable, Section, StatusBadge, TableWrap } from '../components/PortalShell'
import DashboardReadouts from './DashboardReadouts'
import { ExportLink, SearchField, matches, useUrlValue, verifyPath } from '../records/shared'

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

export default function CohortTab() {
  const { user } = useSession()
  const isStaff = Boolean(user) && user?.role !== 'student'
  const cohort = useApi<{ rows: CohortRow[] }>(isStaff ? '/api/cohort' : null)
  const [query] = useUrlValue('q')
  if (!isStaff) return <p className="portal-empty">Staff only.</p>

  const rows = cohort.data?.rows ?? []
  const shown = rows.filter((row) =>
    matches(query, [
      row.studentName,
      row.branch,
      row.openingTitle,
      row.openingNumber,
      row.mentorName,
      row.certificateNumber,
    ]),
  )
  return (
    <>
      {!cohort.error && (
        <DashboardReadouts
          loading={cohort.loading}
          items={[
            { label: 'Enrolled', value: shown.length, tally: true },
            {
              label: 'Openings',
              value: new Set(shown.map((row) => row.openingId)).size,
              tally: true,
            },
            {
              label: 'Certified',
              value: shown.filter((row) => row.certificateStatus === 'confirmed').length,
              tally: true,
              tone: 'ok',
            },
            {
              label: 'Pending certificate',
              value: shown.filter((row) => !row.certificateNumber).length,
              tone: 'wait',
            },
          ]}
        />
      )}
      <Section
        title="Cohort"
        meta={cohort.data && `${shown.length} of ${rows.length} enrolled`}
        actions={<ExportLink path="/api/cohort.csv" query={query} />}
      >
        <div className="portal-toolbar">
          <SearchField label="Search cohort" />
        </div>
        <Loadable loading={cohort.loading} error={cohort.error} onRetry={cohort.reload}>
          {shown.length === 0 ? (
            <p className="portal-empty">No enrolled students.</p>
          ) : (
            <TableWrap label="Cohort" numbered={false}>
              <table className="portal-table">
                <thead>
                  <tr>
                    <th scope="col" className="is-number">
                      No.
                    </th>
                    <th scope="col">Student</th>
                    <th scope="col">Branch</th>
                    <th scope="col">Opening</th>
                    <th scope="col">Mentor</th>
                    <th scope="col">Certificate</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((row, index) => (
                    <tr key={row.enquiryId}>
                      <td className="is-number">{String(index + 1).padStart(2, '0')}</td>
                      <th scope="row">
                        <Link to={`/portal/students/${row.studentId}`}>{row.studentName}</Link>
                      </th>
                      <td>{row.branch ?? '—'}</td>
                      <td>
                        <Link to={`/portal/openings/${row.openingId}`}>{row.openingTitle}</Link>
                        {row.openingNumber && <small>{row.openingNumber}</small>}
                      </td>
                      <td>{row.mentorName}</td>
                      <td>
                        {row.certificateNumber ? (
                          <>
                            <Link to={verifyPath(row.certificateNumber)}>
                              {row.certificateNumber}
                            </Link>
                            <small>
                              <StatusBadge status={row.certificateStatus ?? 'pending'} />
                            </small>
                          </>
                        ) : (
                          <StatusBadge status="pending" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Loadable>
      </Section>
    </>
  )
}
