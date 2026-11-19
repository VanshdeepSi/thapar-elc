import { Link } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { Loadable, PortalShell, Section, Stats, TableWrap } from '../components/PortalShell'
import { SearchField, SelectFilter, countLabel, directoryQuery, useFilters } from './shared'

interface FacultyRow {
  id: string
  name: string
  designation: string | null
  department: string | null
  openings: number
}

export default function FacultyPage() {
  const { parameters } = useFilters()
  const directory = useApi<{ faculty: FacultyRow[]; departments: string[] }>(
    `/api/people/faculty${directoryQuery(parameters, ['q', 'department'])}`,
  )
  const faculty = directory.data?.faculty ?? []
  return (
    <PortalShell
      title="Faculty"
      meta={directory.data && countLabel(faculty.length, 'member', 'members')}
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
        {faculty.length === 0 ? (
          <p className="portal-empty">No faculty.</p>
        ) : (
          <>
            <Stats
              items={[
                { label: 'Faculty in view', value: faculty.length, tally: true },
                {
                  label: 'Departments',
                  value: new Set(faculty.map((member) => member.department).filter(Boolean)).size,
                  tally: true,
                },
                {
                  label: 'With openings',
                  value: faculty.filter((member) => member.openings > 0).length,
                  tally: true,
                },
              ]}
            />
            <Section title="Faculty register">
              <div className="people-ledger people-faculty-ledger">
                <TableWrap label="Faculty">
                  <table className="portal-table">
                    <thead>
                      <tr>
                        <th scope="col">Name</th>
                        <th scope="col">Designation</th>
                        <th scope="col">Department</th>
                        <th scope="col" className="is-number">
                          Openings
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {faculty.map((member) => (
                        <tr key={member.id}>
                          <th scope="row">
                            <Link to={`/portal/faculty/${member.id}`}>{member.name}</Link>
                          </th>
                          <td>{member.designation ?? '—'}</td>
                          <td>{member.department ?? '—'}</td>
                          <td className="is-number">{member.openings}</td>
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
