import { useId, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import {
  Dialog,
  Loadable,
  Segmented,
  ackFlash,
  useToast,
  Section,
  StatusBadge,
  TableWrap,
  formatDate,
} from '../components/PortalShell'
import AttendanceSessionForm from './AttendanceSessionForm'
import DashboardReadouts from './DashboardReadouts'
import { hoursLabel, type LabSession, type RosterOpening } from './AttendanceTypes'

const PRESENCE = [
  { id: '', label: 'All' },
  { id: 'present', label: 'Present', tone: 'ok' },
  { id: 'absent', label: 'Absent', tone: 'stop' },
] as const

/** Lab hours: totals for the rows in view, then the log. Staff log and correct sessions. */
export default function AttendanceTab() {
  const id = useId()
  const { user } = useSession()
  const staff = user?.role === 'faculty' || user?.role === 'admin'
  const log = useApi<{ sessions: LabSession[] }>('/api/attendance')
  const roster = useApi<{ openings: RosterOpening[] }>(staff ? '/api/attendance/roster' : null)
  const [parameters, setParameters] = useSearchParams()
  const [editing, setEditing] = useState<LabSession | 'new' | null>(null)
  const { toast } = useToast()

  const opening = parameters.get('opening') ?? ''
  const presence = parameters.get('presence') ?? ''
  const find = parameters.get('find') ?? ''

  function setFilter(key: string, value: string) {
    // Read the live URL: router state can lag behind a filter changed a moment ago.
    const next = new URLSearchParams(window.location.search)
    if (value) next.set(key, value)
    else next.delete(key)
    setParameters(next, { replace: true })
  }

  function reload() {
    log.reload()
    roster.reload()
  }

  const sessions = log.data?.sessions ?? []
  const openings = [
    ...new Map(sessions.map((session) => [session.projectId, session.projectTitle])),
  ].sort((a, b) => a[1].localeCompare(b[1]))
  const needle = find.trim().toLowerCase()
  const rows = sessions.filter(
    (session) =>
      (!opening || session.projectId === opening) &&
      (!presence || session.status === presence) &&
      (!needle ||
        session.studentName.toLowerCase().includes(needle) ||
        session.notes.toLowerCase().includes(needle)),
  )
  const present = rows.filter((session) => session.status === 'present').length
  const hours = rows.reduce((total, session) => total + session.hours, 0)
  const canLog = (roster.data?.openings.length ?? 0) > 0

  return (
    <>
      {!log.error && (
        <DashboardReadouts
          loading={log.loading}
          items={[
            { label: 'Hours', value: hoursLabel(hours) },
            { label: 'Sessions', value: rows.length },
            {
              label: 'Attendance rate',
              value: rows.length ? `${Math.round((present / rows.length) * 100)}%` : '—',
              note: log.loading
                ? ''
                : rows.length
                  ? `${present} / ${rows.length} present`
                  : undefined,
            },
          ]}
        />
      )}
      {staff && (
        <Loadable loading={false} error={roster.error} onRetry={roster.reload}>
          {null}
        </Loadable>
      )}
      <Section
        title="Lab log"
        actions={
          staff && (
            <button
              type="button"
              className="portal-button is-primary"
              disabled={!canLog}
              aria-describedby={roster.data && !canLog ? `roster-${id}` : undefined}
              onClick={() => {
                setEditing('new')
              }}
            >
              Log session
            </button>
          )
        }
      >
        {staff && roster.data && !canLog && (
          <p id={`roster-${id}`}>
            No enrolled students to log attendance for.{' '}
            <Link
              to={
                user?.role === 'admin' ? '/portal/openings?view=all' : '/portal/openings?view=mine'
              }
            >
              View openings
            </Link>
          </p>
        )}
        <div className="portal-toolbar">
          <div className="field is-grow">
            <label htmlFor={`${id}-find`}>Search</label>
            <input
              id={`${id}-find`}
              type="search"
              value={find}
              onChange={(event) => setFilter('find', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor={`${id}-opening`}>Opening</label>
            <select
              id={`${id}-opening`}
              value={opening}
              onChange={(event) => setFilter('opening', event.target.value)}
            >
              <option value="">All openings</option>
              {openings.map(([projectId, title]) => (
                <option key={projectId} value={projectId}>
                  {title}
                </option>
              ))}
            </select>
          </div>
          {staff ? (
            <Segmented label="Status" parameter="presence" options={PRESENCE} />
          ) : (
            <div className="portal-chips" role="group" aria-label="Status">
              {PRESENCE.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  aria-pressed={presence === choice.id}
                  onClick={() => setFilter('presence', choice.id)}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <Loadable loading={log.loading} error={log.error} onRetry={log.reload}>
          {rows.length === 0 ? (
            <p className="portal-empty">No lab sessions.</p>
          ) : (
            <TableWrap label="Lab log">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    {staff && <th scope="col">Student</th>}
                    <th scope="col">Opening</th>
                    <th scope="col" className="is-number">
                      Hours
                    </th>
                    <th scope="col">Status</th>
                    <th scope="col">Notes</th>
                    <th scope="col">Logged by</th>
                    {staff && <th scope="col">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((session) => (
                    <tr key={session.id} data-session-id={session.id}>
                      <th scope="row">{formatDate(session.date)}</th>
                      {staff && <td>{session.studentName}</td>}
                      <td>{session.projectTitle}</td>
                      <td className="is-number">{hoursLabel(session.hours)}</td>
                      <td>
                        <StatusBadge status={session.status} />
                      </td>
                      <td>{session.notes || '—'}</td>
                      <td>{session.loggedByName}</td>
                      {staff && (
                        <td className="is-actions">
                          <button
                            type="button"
                            className="portal-button is-small"
                            aria-label={`Edit session for ${session.studentName} on ${formatDate(session.date)}`}
                            onClick={() => {
                              setEditing(session)
                            }}
                          >
                            Edit
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Loadable>
      </Section>
      <Dialog
        title={editing === 'new' ? 'Log session' : 'Edit session'}
        open={editing !== null}
        onClose={() => setEditing(null)}
      >
        {editing !== null && (
          <AttendanceSessionForm
            session={editing === 'new' ? undefined : editing}
            openings={roster.data?.openings ?? []}
            onReload={reload}
            onSaved={(message) => {
              if (editing && editing !== 'new') {
                ackFlash(document.querySelector<HTMLElement>(`[data-session-id="${editing.id}"]`))
              }
              setEditing(null)
              toast(message)
            }}
          />
        )}
      </Dialog>
    </>
  )
}
