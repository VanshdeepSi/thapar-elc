import useApi from '../../../hooks/useApi'
import {
  Loadable,
  PortalShell,
  RequireRole,
  TableWrap,
  formatDateTime,
} from '../components/PortalShell'
import { countLabel } from './shared'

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
  const audit = useApi<{ entries: Entry[] }>('/api/admin/audit')
  const entries = audit.data?.entries ?? []
  return (
    <PortalShell
      title="Audit log"
      meta={audit.data && countLabel(entries.length, 'entry', 'entries')}
    >
      <Loadable loading={audit.loading} error={audit.error} onRetry={audit.reload}>
        {entries.length === 0 ? (
          <p className="portal-empty">No entries.</p>
        ) : (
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
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{formatDateTime(entry.createdAt)}</td>
                    <td>
                      {entry.actorName}
                      <small>{entry.actorEmail}</small>
                    </td>
                    <td>{ACTIONS[entry.action] ?? entry.action}</td>
                    <td>{entry.entityType}</td>
                    <td>{detail(entry)}</td>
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

export default function AuditPage() {
  return (
    <RequireRole roles={['admin']}>
      <Log />
    </RequireRole>
  )
}
