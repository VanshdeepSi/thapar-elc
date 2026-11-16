import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import useApi from '../../../hooks/useApi'
import { api, type Cycle } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  Loadable,
  PortalShell,
  RequireRole,
  StatusBadge,
  TableWrap,
  formatDate,
  useAction,
} from '../components/PortalShell'
import { countLabel } from './shared'

type CycleRow = Cycle & { isActive: boolean; proposalCount: number }
type Values = Record<
  'name' | 'startDate' | 'endDate' | 'facultyProposalsDeadline' | 'studentEnrolmentDeadline',
  string
>

const blank: Values = {
  name: '',
  startDate: '',
  endDate: '',
  facultyProposalsDeadline: '',
  studentEnrolmentDeadline: '',
}

function CycleForm({ cycle, onSaved }: { cycle?: CycleRow; onSaved: (text: string) => void }) {
  const id = useId()
  const [values, setValues] = useState<Values>(
    cycle
      ? {
          name: cycle.name,
          startDate: cycle.startDate,
          endDate: cycle.endDate,
          facultyProposalsDeadline: cycle.facultyProposalsDeadline ?? '',
          studentEnrolmentDeadline: cycle.studentEnrolmentDeadline ?? '',
        }
      : blank,
  )
  const [error, setError] = useState('')
  const action = useAction()

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (values.name.trim().length < 3) return setError('Name must be at least 3 characters.')
    if (!values.startDate || !values.endDate) return setError('Start and end dates are required.')
    setError('')
    const saved = await action.run(() =>
      api(cycle ? `/api/admin/cycles/${cycle.id}` : '/api/admin/cycles', {
        method: cycle ? 'PUT' : 'POST',
        body: values,
      }),
    )
    if (saved) onSaved(`${values.name.trim()} ${cycle ? 'saved' : 'created'}.`)
  }

  const field = (key: keyof Values, label: string, type: 'text' | 'date' = 'date') => (
    <div className="field">
      <label htmlFor={`${id}-${key}`}>{label}</label>
      <input
        id={`${id}-${key}`}
        type={type}
        value={values[key]}
        maxLength={type === 'text' ? 120 : undefined}
        onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))}
      />
    </div>
  )

  return (
    <form className="portal-form" onSubmit={save} noValidate>
      {field('name', 'Name', 'text')}
      <div className="portal-form-row">
        {field('startDate', 'Start date')}
        {field('endDate', 'End date')}
      </div>
      <div className="portal-form-row">
        {field('facultyProposalsDeadline', 'Proposal deadline')}
        {field('studentEnrolmentDeadline', 'Enrolment deadline')}
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <ActionMessage message={action.message} />
      <button className="portal-button is-primary" type="submit" disabled={action.busy}>
        {cycle ? 'Save cycle' : 'Create cycle'}
      </button>
    </form>
  )
}

function Cycles() {
  const cycles = useApi<{ cycles: CycleRow[] }>('/api/admin/cycles')
  const action = useAction(cycles.reload)
  // 'new' opens the create form; a cycle opens its edit form.
  const [editing, setEditing] = useState<CycleRow | 'new' | null>(null)
  const [saved, setSaved] = useState<{ tone: 'success'; text: string } | null>(null)
  const rows = cycles.data?.cycles ?? []

  function setActive(cycle: CycleRow, active: boolean) {
    setSaved(null)
    void action.run(
      () =>
        api(`/api/admin/cycles/${cycle.id}/${active ? 'activate' : 'deactivate'}`, {
          method: 'POST',
        }),
      `${cycle.name}: ${active ? 'active' : 'closed'}.`,
    )
  }

  return (
    <PortalShell
      title="Cycles"
      meta={cycles.data && countLabel(rows.length, 'cycle', 'cycles')}
      actions={
        <button
          type="button"
          className="portal-button is-primary"
          onClick={() => setEditing('new')}
        >
          New cycle
        </button>
      }
    >
      <ActionMessage message={action.message ?? saved} />
      <Loadable loading={cycles.loading} error={cycles.error} onRetry={cycles.reload}>
        {rows.length === 0 ? (
          <p className="portal-empty">No cycles.</p>
        ) : (
          <TableWrap label="Cycles">
            <table className="portal-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Status</th>
                  <th scope="col">Start</th>
                  <th scope="col">End</th>
                  <th scope="col">Proposal deadline</th>
                  <th scope="col">Enrolment deadline</th>
                  <th scope="col" className="is-number">
                    Openings
                  </th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((cycle) => (
                  <tr key={cycle.id}>
                    <th scope="row">{cycle.name}</th>
                    <td>
                      <StatusBadge
                        status={cycle.isActive ? 'approved' : 'closed'}
                        label={cycle.isActive ? 'Active' : 'Inactive'}
                      />
                    </td>
                    <td>{formatDate(cycle.startDate)}</td>
                    <td>{formatDate(cycle.endDate)}</td>
                    <td>{formatDate(cycle.facultyProposalsDeadline)}</td>
                    <td>{formatDate(cycle.studentEnrolmentDeadline)}</td>
                    <td className="is-number">{cycle.proposalCount}</td>
                    <td className="is-actions">
                      <button
                        type="button"
                        className="portal-button is-small"
                        disabled={action.busy}
                        aria-label={`${cycle.isActive ? 'Close' : 'Activate'} ${cycle.name}`}
                        onClick={() => setActive(cycle, !cycle.isActive)}
                      >
                        {cycle.isActive ? 'Close' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        className="portal-button is-small is-quiet"
                        aria-label={`Edit ${cycle.name}`}
                        onClick={() => setEditing(cycle)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Loadable>
      <Dialog
        title={editing === 'new' || !editing ? 'New cycle' : `Edit ${editing.name}`}
        open={editing !== null}
        onClose={() => setEditing(null)}
      >
        <CycleForm
          cycle={editing === 'new' || !editing ? undefined : editing}
          onSaved={(text) => {
            setEditing(null)
            action.clear()
            setSaved({ tone: 'success', text })
            cycles.reload()
          }}
        />
      </Dialog>
    </PortalShell>
  )
}

export default function CyclesPage() {
  return (
    <RequireRole roles={['admin']}>
      <Cycles />
    </RequireRole>
  )
}
