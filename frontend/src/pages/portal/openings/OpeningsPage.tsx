import { Link, useSearchParams } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import {
  Loadable,
  PortalShell,
  StatusBadge,
  TableWrap,
  Tabs,
  formatDate,
  formatDateTime,
  seatsLabel,
  useTab,
} from '../components/PortalShell'
import {
  KINDS,
  KIND_LABEL,
  applicationLabel,
  isKind,
  type Application,
  type Listing,
  type MyOpening,
} from './types'
import './openings.css'

const VIEWS = ['all', 'mine'] as const

interface Filters {
  search: string
  department: string
  kind: string
}

function matches(
  opening: { title: string; department: string; kind: string; projectNumber: string | null },
  mentor: string,
  filters: Filters,
) {
  const search = filters.search.trim().toLowerCase()
  return (
    (!filters.kind || opening.kind === filters.kind) &&
    (!filters.department || opening.department === filters.department) &&
    (!search ||
      [opening.title, opening.department, opening.projectNumber ?? '', mentor].some((value) =>
        value.toLowerCase().includes(search),
      ))
  )
}

/** Search, department and kind, all kept in the URL. */
function Toolbar({ filters, departments }: { filters: Filters; departments: string[] }) {
  const [, setParameters] = useSearchParams()
  const set = (key: string, value: string) => {
    // Read the live URL: router state can lag behind a filter changed a moment ago.
    const next = new URLSearchParams(window.location.search)
    if (value) next.set(key, value)
    else next.delete(key)
    setParameters(next, { replace: true })
  }
  // A department in the URL stays selectable even when no listed opening has it.
  const options = [...new Set([...departments, filters.department].filter(Boolean))].sort()
  return (
    <div className="portal-toolbar" role="search">
      <div className="field is-grow">
        <label htmlFor="openings-search">Search</label>
        <input
          id="openings-search"
          type="search"
          value={filters.search}
          maxLength={100}
          onChange={(event) => set('q', event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="openings-department">Department</label>
        <select
          id="openings-department"
          value={filters.department}
          onChange={(event) => set('department', event.target.value)}
        >
          <option value="">All</option>
          {options.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="openings-kind">Kind</label>
        <select
          id="openings-kind"
          value={filters.kind}
          onChange={(event) => set('kind', event.target.value)}
        >
          <option value="">All</option>
          {KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {KIND_LABEL[kind]}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

const departmentsOf = (openings: { department: string }[]) =>
  [...new Set(openings.map((opening) => opening.department).filter(Boolean))].sort()

const countLabel = (count: number) => `${count} ${count === 1 ? 'opening' : 'openings'}`

function Approved({ filters, student }: { filters: Filters; student: boolean }) {
  const listing = useApi<Listing>('/api/projects')
  const applied = useApi<{ applications: Application[] }>(
    student ? '/api/student/applications' : null,
  )
  const all = listing.data?.projects ?? []
  const openings = all.filter((opening) => matches(opening, opening.leadMentor, filters))
  const application = (id: string) =>
    applied.data?.applications.find((item) => item.project.id === id)
  return (
    <Loadable
      loading={listing.loading || applied.loading}
      error={listing.error ?? applied.error}
      onRetry={() => {
        listing.reload()
        applied.reload()
      }}
    >
      <Toolbar filters={filters} departments={departmentsOf(all)} />
      <p className="portal-meta openings-count" role="status">
        {countLabel(openings.length)}
        {listing.data?.cycle && ` · ${listing.data.cycle.name}`}
      </p>
      {openings.length === 0 ? (
        <p className="portal-empty">No openings.</p>
      ) : (
        <TableWrap label="Openings">
          <table className="portal-table">
            <thead>
              <tr>
                <th scope="col">No.</th>
                <th scope="col">Opening</th>
                <th scope="col">Kind</th>
                <th scope="col">Department</th>
                <th scope="col">Seats</th>
                <th scope="col">Deadline</th>
                <th scope="col">Reward</th>
                {student && <th scope="col">Application</th>}
              </tr>
            </thead>
            <tbody>
              {openings.map((opening) => {
                const mine = application(opening.id)
                return (
                  <tr key={opening.id}>
                    <td>{opening.projectNumber ?? '—'}</td>
                    <th scope="row">
                      <Link to={`/portal/openings/${opening.id}`}>{opening.title}</Link>
                      <small>{opening.leadMentor}</small>
                    </th>
                    <td>{KIND_LABEL[opening.kind]}</td>
                    <td>{opening.department || '—'}</td>
                    <td className="is-number">
                      {seatsLabel(opening.seatsOpen, opening.seatsTotal)}
                    </td>
                    <td>{formatDate(opening.applicationDeadline)}</td>
                    <td>{opening.reward || '—'}</td>
                    {student && (
                      <td>
                        {mine ? (
                          <StatusBadge status={mine.status} label={applicationLabel(mine.status)} />
                        ) : opening.applicationsOpen ? (
                          '—'
                        ) : (
                          <StatusBadge status="closed" />
                        )}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </TableWrap>
      )}
    </Loadable>
  )
}

function Mine({ filters }: { filters: Filters }) {
  const overview = useApi<{ projects: MyOpening[] }>('/api/faculty/overview')
  const all = overview.data?.projects ?? []
  const openings = all.filter((opening) => matches(opening, opening.leadMentorName, filters))
  return (
    <Loadable loading={overview.loading} error={overview.error} onRetry={overview.reload}>
      <Toolbar filters={filters} departments={departmentsOf(all)} />
      <p className="portal-meta openings-count" role="status">
        {countLabel(openings.length)}
      </p>
      {openings.length === 0 ? (
        <p className="portal-empty">No openings.</p>
      ) : (
        <TableWrap label="My openings">
          <table className="portal-table">
            <thead>
              <tr>
                <th scope="col">No.</th>
                <th scope="col">Opening</th>
                <th scope="col">Kind</th>
                <th scope="col">Status</th>
                <th scope="col">Role</th>
                <th scope="col">Seats</th>
                <th scope="col">Applicants</th>
                <th scope="col">Offers pending</th>
                <th scope="col">Updated</th>
              </tr>
            </thead>
            <tbody>
              {openings.map((opening) => (
                <tr key={opening.id}>
                  <td>{opening.projectNumber ?? '—'}</td>
                  <th scope="row">
                    <Link to={`/portal/openings/${opening.id}`}>{opening.title}</Link>
                    <small>{opening.cycleName}</small>
                  </th>
                  <td>{KIND_LABEL[opening.kind]}</td>
                  <td>
                    <StatusBadge status={opening.status} />
                  </td>
                  <td>{opening.access === 'lead' ? 'Lead' : 'Co-mentor'}</td>
                  <td className="is-number">
                    {opening.status === 'approved'
                      ? seatsLabel(opening.seatsOpen, opening.seatsTotal)
                      : opening.seatsTotal}
                  </td>
                  <td className="is-number">{opening.applicantsOpen}</td>
                  <td className="is-number">{opening.offersPending}</td>
                  <td>{formatDateTime(opening.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </Loadable>
  )
}

export default function OpeningsPage() {
  const { user } = useSession()
  const [parameters] = useSearchParams()
  const requested = useTab(VIEWS, 'view')
  if (!user) return null
  const staff = user.role !== 'student'
  const view = staff ? requested : 'all'
  const kind = parameters.get('kind') ?? ''
  const filters: Filters = {
    search: parameters.get('q') ?? '',
    department: parameters.get('department') ?? '',
    kind: isKind(kind) ? kind : '',
  }
  return (
    <PortalShell
      title="Openings"
      actions={
        staff && (
          <Link className="portal-button is-primary" to="/portal/openings/new">
            New opening
          </Link>
        )
      }
    >
      {staff && (
        <Tabs
          label="Openings views"
          parameter="view"
          active={view}
          tabs={[
            { id: 'all', label: 'Approved' },
            { id: 'mine', label: 'Mine' },
          ]}
        />
      )}
      {view === 'mine' ? (
        <Mine filters={filters} />
      ) : (
        <Approved filters={filters} student={!staff} />
      )}
    </PortalShell>
  )
}
