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
import { SearchField, SelectFilter, countLabel, directoryQuery, useFilters } from './shared'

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
  const { parameters, update } = useFilters()
  const query = directoryQuery(parameters, ['q', 'action', 'page'])
  const audit = useApi<{
    entries: Entry[]
    actions: { value: string; label: string }[]
    total: number
    page: number
    pageSize: number
  }>(`/api/admin/audit${query}`)
  const visible = audit.data?.entries ?? []
  const { total = 0, page = 1, pageSize = 100, actions = [] } = audit.data ?? {}
  const start = (page - 1) * pageSize
  const labels = new Map(actions.map((option) => [option.value, option.label]))
  return (
    <PortalShell title="Audit log" meta={audit.data && countLabel(total, 'entry', 'entries')}>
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
                },
                {
                  label: 'Actions',
                  value: new Set(visible.map((entry) => entry.action)).size,
                },
              ]}
            />
            <Section
              title="Event ledger"
              meta={`${start + 1}–${start + visible.length} of ${total}`}
              actions={
                total > pageSize && (
                  <>
                    <button
                      className="portal-button is-small"
                      disabled={page === 1}
                      onClick={() => update({ page: String(page - 1) })}
                    >
                      Previous
                    </button>
                    <button
                      className="portal-button is-small"
                      disabled={start + visible.length >= total}
                      onClick={() => update({ page: String(page + 1) })}
                    >
                      Next
                    </button>
                  </>
                )
              }
            >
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
                            <strong>{labels.get(entry.action) ?? entry.action}</strong>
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
