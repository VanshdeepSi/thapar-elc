import { Link } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import {
  Loadable,
  PortalShell,
  RequireRole,
  Section,
  Stats,
  StatusBadge,
  TableWrap,
  cgpaLabel,
} from '../components/PortalShell'
import { SearchField, SelectFilter, countLabel, directoryQuery, useFilters } from './shared'

interface StudentRow {
  id: string
  name: string
  rollNumber: string | null
  department: string | null
  yearOfStudy: number | null
  cgpa: number | null
  opening: { id: string; title: string; projectNumber: string | null } | null
  certificate: { number: string; status: string } | null
}

function Directory() {
  const { parameters } = useFilters()
  const directory = useApi<{ students: StudentRow[]; departments: string[] }>(
    `/api/people/students${directoryQuery(parameters, ['q', 'department'])}`,
  )
  const students = directory.data?.students ?? []
  return (
    <PortalShell
      title="Students"
      meta={directory.data && countLabel(students.length, 'student', 'students')}
    >
      <div className="portal-toolbar">
        <SearchField label="Search" />
        <SelectFilter
          label="Department"
          parameter="department"
          all="All departments"
          options={(directory.data?.departments ?? []).map((name) => ({
            value: name,
            label: name,
          }))}
        />
      </div>
      <Loadable loading={directory.loading} error={directory.error} onRetry={directory.reload}>
        {students.length === 0 ? (
          <p className="portal-empty">No students.</p>
        ) : (
          <>
            <Stats
              items={[
                { label: 'Students in view', value: students.length, tally: true },
                {
                  label: 'With opening',
                  value: students.filter((student) => student.opening).length,
                  tally: true,
                },
                {
                  label: 'With certificate',
                  value: students.filter((student) => student.certificate).length,
                  tally: true,
                },
              ]}
            />
            <Section title="Student register">
              <div className="people-ledger people-student-ledger">
                <TableWrap label="Students">
                  <table className="portal-table">
                    <thead>
                      <tr>
                        <th scope="col">Name</th>
                        <th scope="col">Roll no.</th>
                        <th scope="col">Department</th>
                        <th scope="col" className="is-number">
                          Year
                        </th>
                        <th scope="col" className="is-number">
                          CGPA
                        </th>
                        <th scope="col">Opening</th>
                        <th scope="col">Certificate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((student) => (
                        <tr key={student.id}>
                          <th scope="row">
                            <Link to={`/portal/students/${student.id}`}>{student.name}</Link>
                          </th>
                          <td>{student.rollNumber ?? '—'}</td>
                          <td>{student.department ?? '—'}</td>
                          <td className="is-number">{student.yearOfStudy ?? '—'}</td>
                          <td className="is-number">{cgpaLabel(student.cgpa)}</td>
                          <td>
                            {student.opening ? (
                              <Link to={`/portal/openings/${student.opening.id}`}>
                                {student.opening.title}
                                {student.opening.projectNumber && (
                                  <small>{student.opening.projectNumber}</small>
                                )}
                              </Link>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td>
                            {student.certificate ? (
                              <>
                                {student.certificate.number}{' '}
                                {student.certificate.status === 'revoked' && (
                                  <StatusBadge status="revoked" />
                                )}
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              </div>
            </Section>
          </>
        )}
      </Loadable>
    </PortalShell>
  )
}

export default function StudentsPage() {
  return (
    <RequireRole roles={['faculty', 'admin']}>
      <Directory />
    </RequireRole>
  )
}
