import { useContext, useId, useState } from 'react'
import type { FormEvent } from 'react'
import useApi from '../../../hooks/useApi'
import { api, type Cycle } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  Loadable,
  PortalShell,
  RequireRole,
  Section,
  Stats,
  StatusBadge,
  TableWrap,
  formatDate,
  useAction,
} from '../components/PortalShell'
import { PortalPageContext } from '../components/PortalContext'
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
  const [errorField, setErrorField] = useState<keyof Values | null>(null)
  const action = useAction()

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    action.clear()
    if (values.name.trim().length < 3) {
      setErrorField('name')
      return setError('Name must be at least 3 characters.')
    }
    if (!values.startDate || !values.endDate) {
      setErrorField(!values.startDate ? 'startDate' : 'endDate')
      return setError('Start and end dates are required.')
    }
    if (values.endDate < values.startDate) {
      setErrorField('endDate')
      return setError('End date must be on or after the start date.')
    }
    setErrorField(null)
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
        aria-invalid={errorField === key}
        aria-describedby={errorField === key ? `${id}-error` : undefined}
        onChange={(event) => {
          setValues((current) => ({ ...current, [key]: event.target.value }))
          setErrorField(null)
          setError('')
        }}
      />
      {errorField === key && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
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
      <ActionMessage message={error ? { tone: 'error', text: error } : action.message} />
      <button className="portal-button is-primary" type="submit" disabled={action.busy}>
        {cycle ? 'Save cycle' : 'Create cycle'}
      </button>
    </form>
  )
}

function CycleDates({ cycle, today }: { cycle: CycleRow; today: string }) {
  const dates = [
    { label: 'Proposal deadline', date: cycle.facultyProposalsDeadline },
    { label: 'Enrolment deadline', date: cycle.studentEnrolmentDeadline },
    { label: 'Start', date: cycle.startDate },
    { label: 'End', date: cycle.endDate },
  ]
    .filter((item): item is { label: string; date: string } => Boolean(item.date))
    .sort((a, b) => a.date.localeCompare(b.date))
  const next = cycle.isActive && dates.find((item) => item.date >= today)?.date
  return (
    <dl className="people-cycle-dates">
      {dates.map(({ label, date }) => (
        <div key={label} data-next={date === next || undefined}>
          <dt>{label}</dt>
          <dd>
            <time dateTime={date}>{formatDate(date)}</time>
            {date === next && <small>Next milestone</small>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Cycles() {
  const cycles = useApi<{ cycles: CycleRow[] }>('/api/admin/cycles')
  const workspace = useContext(PortalPageContext)
  const action = useAction(cycles.reload)
  const [changing, setChanging] = useState<CycleRow | null>(null)
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  // 'new' opens the create form; a cycle opens its edit form.
  const [editing, setEditing] = useState<CycleRow | 'new' | null>(null)
  const [saved, setSaved] = useState<{ tone: 'success'; text: string } | null>(null)
  const rows = cycles.data?.cycles ?? []
  const active = rows.find((cycle) => cycle.isActive)

  async function setActive(cycle: CycleRow) {
    const active = !cycle.isActive
    setSaved(null)
    const saved = await action.run(
      () =>
        api(`/api/admin/cycles/${cycle.id}/${active ? 'activate' : 'deactivate'}`, {
          method: 'POST',
        }),
      `${cycle.name}: ${active ? 'active' : 'closed'}.`,
    )
    if (saved) {
      setChanging(null)
      workspace?.refreshWorkspace()
    }
  }

  return (
    <PortalShell
      title="Cycles"
      meta={cycles.data && countLabel(rows.length, 'cycle', 'cycles')}
      cycle={active ? { name: active.name, status: 'active' } : undefined}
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
          <>
            <Stats
              items={[
                { label: 'Cycles', value: rows.length },
                { label: 'Active', value: active ? 1 : 0, tone: 'ok' },
                {
                  label: 'Openings',
                  value: rows.reduce((total, cycle) => total + cycle.proposalCount, 0),
                },
              ]}
            />
            <Section title="Cycle timeline">
              <ol className="people-cycle-timeline">
                {rows.map((cycle) => (
                  <li key={cycle.id} data-active={cycle.isActive || undefined}>
                    <div className="people-cycle-heading">
                      <h3>{cycle.name}</h3>
                      <StatusBadge
                        status={cycle.isActive ? 'active' : 'closed'}
                        label={cycle.isActive ? 'Active' : 'Inactive'}
                      />
                    </div>
                    <CycleDates cycle={cycle} today={today} />
                  </li>
                ))}
              </ol>
            </Section>
            <Section title="Cycle ledger">
              <div className="people-ledger people-cycle-ledger">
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
                              aria-label={`${cycle.isActive ? 'Close cycle' : 'Activate'} ${cycle.name}`}
                              onClick={() => {
                                action.clear()
                                setChanging(cycle)
                              }}
                            >
                              {cycle.isActive ? 'Close cycle' : 'Activate'}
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
              </div>
            </Section>
          </>
        )}
      </Loadable>
      <Dialog
        title={changing?.isActive ? 'Close cycle' : 'Activate cycle'}
        open={Boolean(changing)}
        onClose={() => setChanging(null)}
      >
        {changing && (
          <>
            <h3>{changing.name}</h3>
            <p className="portal-prose">
              {changing.isActive
                ? 'Closing this cycle stops new openings and proposal submissions. There will be no active cycle.'
                : active
                  ? `Activating this cycle closes ${active.name} to new openings and proposal submissions.`
                  : 'New proposals will use this cycle and its deadlines.'}
            </p>
            <ActionMessage message={action.message?.tone === 'error' ? action.message : null} />
            <div className="portal-actions">
              <button className="portal-button" onClick={() => setChanging(null)}>
                Cancel
              </button>
              <button
                className="portal-button is-primary"
                disabled={action.busy}
                onClick={() => setActive(changing)}
              >
                {changing.isActive ? 'Confirm closure' : 'Confirm activation'}
              </button>
            </div>
          </>
        )}
      </Dialog>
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
            workspace?.refreshWorkspace()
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
