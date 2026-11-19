import useApi from '../../../hooks/useApi'
import {
  Loadable,
  PortalShell,
  RequireRole,
  Section,
  Stats,
  TableWrap,
  formatDateTime,
} from '../components/PortalShell'
import { SearchField, SelectFilter, countLabel, useFilters } from './shared'

interface Entry {
  id: string
  action: string
  entityType: string
  entityId: string
  details: Record<string, unknown>
  createdAt: string
  actorName: string
  actorEmail: string
}

const ACTIONS: Record<string, string> = {
  'cycle.create': 'Cycle created',
  'cycle.update': 'Cycle edited',
  'cycle.activate': 'Cycle activated',
  'cycle.deactivate': 'Cycle closed',
  'project.approve': 'Opening approved',
  'project.request_changes': 'Opening returned',
  'project.reject': 'Opening rejected',
  'user.create': 'Account added',
  'user.role': 'Role changed',
  'student.cgpa': 'CGPA changed',
  'export.projects': 'Openings exported',
}

const shown = (value: unknown) => (value === null || value === undefined ? '—' : String(value))

function detail(entry: Entry) {
  const { details } = entry
  if (entry.action === 'user.role')
    return `${shown(details.email)}: ${shown(details.from)} → ${shown(details.to)}`
  if (entry.action === 'user.create') return `${shown(details.email)}: ${shown(details.role)}`
  if (entry.action === 'student.cgpa') return `${shown(details.from)} → ${shown(details.to)}`
  if (entry.action === 'project.approve') return shown(details.projectNumber ?? entry.entityId)
  for (const key of ['name', 'certificateNumber', 'number', 'title', 'note', 'reason']) {
    const value = details[key]
    if (typeof value === 'string' && value) return value
  }
  return entry.entityId
}

function Log() {
  const { parameters } = useFilters()
  const audit = useApi<{ entries: Entry[] }>('/api/admin/audit')
  const entries = audit.data?.entries ?? []
  const query = (parameters.get('q') ?? '').trim().toLocaleLowerCase()
  const action = parameters.get('action') ?? ''
  const visible = entries.filter((entry) => {
    if (action && entry.action !== action) return false
    if (!query) return true
    return [
      entry.actorName,
      entry.actorEmail,
      ACTIONS[entry.action] ?? entry.action,
      entry.action,
      entry.entityType,
      entry.entityId,
      detail(entry),
    ].some((value) => value.toLocaleLowerCase().includes(query))
  })
  const actions = [...new Set(entries.map((entry) => entry.action))]
    .sort((a, b) => (ACTIONS[a] ?? a).localeCompare(ACTIONS[b] ?? b))
    .map((value) => ({ value, label: ACTIONS[value] ?? value }))
  return (
    <PortalShell
      title="Audit log"
      meta={audit.data && countLabel(visible.length, 'entry', 'entries')}
    >
      <div className="portal-toolbar">
        <SearchField label="Search" />
        <SelectFilter label="Action" parameter="action" all="All actions" options={actions} />
      </div>
      <Loadable loading={audit.loading} error={audit.error} onRetry={audit.reload}>
        {visible.length === 0 ? (
          <p className="portal-empty">No entries.</p>
        ) : (
          <>
            <Stats
              items={[
                { label: 'Entries in view', value: visible.length },
                {
                  label: 'Actors',
                  value: new Set(visible.map((entry) => entry.actorEmail)).size,
                  tally: true,
                },
                {
                  label: 'Actions',
                  value: new Set(visible.map((entry) => entry.action)).size,
                  tally: true,
                },
              ]}
            />
            <Section title="Event ledger">
              <div className="people-ledger people-audit-ledger">
                <TableWrap label="Audit log">
                  <table className="portal-table">
                    <thead>
                      <tr>
                        <th scope="col">Time</th>
                        <th scope="col">Actor</th>
                        <th scope="col">Action</th>
                        <th scope="col">Record</th>
                        <th scope="col">Detail</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((entry) => (
                        <tr key={entry.id}>
                          <td>
                            <time dateTime={entry.createdAt}>
                              {formatDateTime(entry.createdAt)}
                            </time>
                          </td>
                          <td>
                            {entry.actorName}
                            <small>{entry.actorEmail}</small>
                          </td>
                          <td>
                            <strong>{ACTIONS[entry.action] ?? entry.action}</strong>
                            <small>{entry.action}</small>
                          </td>
                          <td>
                            {entry.entityType}
                            <small>{entry.entityId}</small>
                          </td>
                          <td>{detail(entry)}</td>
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

export default function AuditPage() {
  return (
    <RequireRole roles={['admin']}>
      <Log />
    </RequireRole>
  )
}
