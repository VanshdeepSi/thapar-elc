import { useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { api } from '../../../utils/api'
import {
  ActionMessage,
  ackFlash,
  Dialog,
  formatDate,
  Loadable,
  PortalShell,
  Segmented,
  Stats,
  StatusBadge,
  TableWrap,
  useAction,
  useToast,
} from '../components/PortalShell'
import MentorSelect from './MentorSelect'
import useFormValidation from '../support/useFormValidation'
import './programme.css'

type ApplicationStatus = 'pending' | 'accepted' | 'rejected'

interface Team {
  id: string
  code: string
  name: string
  domain: string
  description: string
  leadMentorId: string | null
  leadMentorName: string | null
  seatsTotal: number
  seatsFilled: number
  applicantsTotal: number
  applicantsPending: number
  myApplication: ApplicationStatus | null
  canDecide: boolean
}

interface TeamApplication {
  id: string
  status: ApplicationStatus
  note: string
  createdAt: string
  studentId: string
  studentName: string
  studentEmail: string
  studentDepartment: string | null
}

type Open =
  | { view: 'create' }
  | { view: 'edit'; teamId: string }
  | { view: 'applicants'; teamId: string }
  | { view: 'apply'; teamId: string }
  | null

function TeamForm({
  team,
  onSaved,
  onChanged,
}: {
  team: Team | null
  onSaved: () => void
  onChanged: () => void
}) {
  const [code, setCode] = useState(team?.code ?? '')
  const [name, setName] = useState(team?.name ?? '')
  const [domain, setDomain] = useState(team?.domain ?? '')
  const [description, setDescription] = useState(team?.description ?? '')
  const [leadMentorId, setLeadMentorId] = useState(team?.leadMentorId ?? '')
  const [seatsTotal, setSeatsTotal] = useState(String(team?.seatsTotal ?? 10))
  const { busy, message, run } = useAction(onChanged)
  const { toast } = useToast()
  const validation = useFormValidation()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validation.validate(event.currentTarget)) return
    const body = { code, name, domain, description, leadMentorId, seatsTotal: Number(seatsTotal) }
    const saved = await run(() =>
      team
        ? api(`/api/teams/${team.id}`, { method: 'PUT', body })
        : api('/api/teams', { method: 'POST', body }),
    )
    if (saved) {
      if (team) ackFlash(document.getElementById(`programme-team-${team.id}`))
      toast(team ? 'Team saved.' : 'Team created.', { tone: 'success' })
      onSaved()
    }
  }

  return (
    <form
      className="portal-form programme-form"
      onSubmit={submit}
      noValidate
      onChange={validation.clear}
    >
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor="team-code">Code</label>
          <input
            id="team-code"
            {...validation.field('team-code')}
            value={code}
            required
            minLength={2}
            maxLength={24}
            onChange={(event) => setCode(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="team-name">Name</label>
          <input
            id="team-name"
            {...validation.field('team-name')}
            value={name}
            required
            minLength={2}
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="team-domain">Domain</label>
        <input
          id="team-domain"
          value={domain}
          maxLength={120}
          onChange={(event) => setDomain(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="team-description">Description</label>
        <textarea
          id="team-description"
          rows={3}
          value={description}
          maxLength={600}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>
      <div className="portal-form-row">
        <MentorSelect label="Lead mentor" value={leadMentorId} onChange={setLeadMentorId} />
        <div className="field">
          <label htmlFor="team-seats">Seats</label>
          <input
            id="team-seats"
            {...validation.field('team-seats')}
            type="number"
            min={1}
            max={200}
            step={1}
            required
            value={seatsTotal}
            onChange={(event) => setSeatsTotal(event.target.value)}
          />
        </div>
      </div>
      {validation.message || <ActionMessage message={message} />}
      <div className="portal-actions programme-form-actions">
        <button type="submit" className="portal-button is-primary" disabled={busy}>
          {team ? 'Save team' : 'Create team'}
        </button>
        <button type="button" className="portal-button is-quiet" onClick={onSaved}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function ApplyForm({
  team,
  onSaved,
  onChanged,
}: {
  team: Team
  onSaved: () => void
  onChanged: () => void
}) {
  const [note, setNote] = useState('')
  const { busy, message, run } = useAction(onChanged)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const saved = await run(() =>
      api(`/api/teams/${team.id}/apply`, { method: 'POST', body: { note } }),
    )
    if (saved) onSaved()
  }

  return (
    <form className="portal-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="team-apply-note">Note</label>
        <textarea
          id="team-apply-note"
          rows={4}
          value={note}
          maxLength={500}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>
      <ActionMessage message={message} />
      <button type="submit" className="portal-button is-primary" disabled={busy}>
        Submit application
      </button>
    </form>
  )
}

function Applicants({ team, onChanged }: { team: Team; onChanged: () => void }) {
  const { data, error, loading, reload } = useApi<{ applications: TeamApplication[] }>(
    `/api/teams/${team.id}/applications`,
  )
  const { busy, message, run } = useAction(() => {
    reload()
    onChanged()
  })
  const { toast } = useToast()
  const decide = async (application: TeamApplication, decision: 'accept' | 'reject') => {
    const saved = await run(() =>
      api(`/api/teams/${team.id}/applications/${application.id}/decide`, {
        method: 'POST',
        body: { decision },
      }),
    )
    if (saved) {
      ackFlash(document.getElementById(`programme-applicant-${application.id}`))
      toast(decision === 'accept' ? 'Applicant accepted.' : 'Applicant rejected.', {
        tone: 'success',
      })
    }
  }

  return (
    <>
      <p className="portal-meta">
        {team.seatsFilled} / {team.seatsTotal} seats filled
      </p>
      <ActionMessage message={message} />
      <Loadable loading={loading} error={error} onRetry={reload}>
        {data && data.applications.length === 0 && <p className="portal-empty">No applicants.</p>}
        {data && data.applications.length > 0 && (
          <TableWrap label={`${team.name} applicants`}>
            <table className="portal-table programme-applicants">
              <thead>
                <tr>
                  <th scope="col">Applicant</th>
                  <th scope="col">Department</th>
                  <th scope="col">Note</th>
                  <th scope="col">Applied</th>
                  <th scope="col">Status</th>
                  <th scope="col">Decision</th>
                </tr>
              </thead>
              <tbody>
                {data.applications.map((application) => (
                  <tr key={application.id} id={`programme-applicant-${application.id}`}>
                    <th scope="row">
                      {application.studentName}
                      <small>{application.studentEmail}</small>
                    </th>
                    <td>{application.studentDepartment ?? '—'}</td>
                    <td>{application.note || '—'}</td>
                    <td>{formatDate(application.createdAt)}</td>
                    <td>
                      <StatusBadge status={application.status} />
                    </td>
                    <td className="is-actions">
                      {application.status === 'pending' ? (
                        <>
                          <button
                            type="button"
                            className="portal-button is-small is-primary"
                            disabled={busy}
                            aria-label={`Accept ${application.studentName}`}
                            onClick={() => decide(application, 'accept')}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            className="portal-button is-small is-danger"
                            disabled={busy}
                            aria-label={`Reject ${application.studentName}`}
                            onClick={() => decide(application, 'reject')}
                          >
                            Reject
                          </button>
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
        )}
      </Loadable>
    </>
  )
}

export default function TeamsPage() {
  const { user } = useSession()
  const { data, error, loading, reload } = useApi<{ teams: Team[] }>('/api/teams')
  const [parameters, setParameters] = useSearchParams()
  const [open, setOpen] = useState<Open>(null)
  const close = () => setOpen(null)

  const role = user?.role
  const isStaff = role === 'admin' || role === 'faculty'
  const query = parameters.get('q') ?? ''
  const domain = parameters.get('domain') ?? ''
  const setParameter = (key: string, value: string) => {
    // Read the live URL: router state can lag behind a filter changed a moment ago.
    const next = new URLSearchParams(window.location.search)
    if (value) next.set(key, value)
    else next.delete(key)
    setParameters(next, { replace: true })
  }

  const teams = data?.teams ?? []
  const domains = [...new Set(teams.map((team) => team.domain).filter(Boolean))].sort()
  const needle = query.trim().toLowerCase()
  const visible = teams.filter(
    (team) =>
      (!domain || team.domain === domain) &&
      (!needle ||
        [team.code, team.name, team.domain, team.leadMentorName ?? ''].some((value) =>
          value.toLowerCase().includes(needle),
        )),
  )
  const selected = open && 'teamId' in open ? teams.find((team) => team.id === open.teamId) : null
  const seats = teams.reduce((sum, team) => sum + team.seatsTotal, 0)
  const filled = teams.reduce((sum, team) => sum + team.seatsFilled, 0)

  return (
    <PortalShell
      title="Teams"
      meta={data ? `${visible.length} of ${teams.length}` : undefined}
      actions={
        role === 'admin' ? (
          <button
            type="button"
            className="portal-button is-primary"
            onClick={() => setOpen({ view: 'create' })}
          >
            New team
          </button>
        ) : undefined
      }
    >
      <Loadable loading={loading} error={error} onRetry={reload}>
        <Stats
          items={[
            { label: 'Teams', value: teams.length },
            { label: 'Seats', value: seats },
            { label: 'Open seats', value: seats - filled },
            ...(isStaff
              ? [
                  {
                    label: 'Pending applicants',
                    value: teams.reduce((sum, team) => sum + team.applicantsPending, 0),
                    tone: 'wait' as const,
                  },
                ]
              : []),
          ]}
        />
        <div className="portal-toolbar programme-team-filters">
          <div className="field is-grow">
            <label htmlFor="teams-search">Search</label>
            <input
              id="teams-search"
              type="search"
              value={query}
              onChange={(event) => setParameter('q', event.target.value)}
            />
          </div>
          <div className="programme-domain-filter">
            <div className="programme-domain-buttons">
              <span className="programme-filter-label">Domain</span>
              <Segmented
                label="Domain"
                parameter="domain"
                options={[{ id: '', label: 'All' }, ...domains.map((id) => ({ id, label: id }))]}
              />
            </div>
            <label className="field programme-domain-select" htmlFor="teams-domain-filter">
              Domain
              <select
                id="teams-domain-filter"
                value={domain}
                onChange={(event) => setParameter('domain', event.target.value)}
              >
                <option value="">All domains</option>
                {domains.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {visible.length === 0 ? (
          <p className="portal-empty">No teams.</p>
        ) : (
          <TableWrap label="Teams">
            <table className="portal-table programme-teams">
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col">Team</th>
                  <th scope="col">Domain</th>
                  <th scope="col">Lead mentor</th>
                  <th scope="col" className="is-number">
                    Seats filled
                  </th>
                  {isStaff && (
                    <th scope="col" className="is-number">
                      Applicants
                    </th>
                  )}
                  {role === 'student' && <th scope="col">Application</th>}
                  {isStaff && <th scope="col">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {visible.map((team) => (
                  <tr key={team.id} id={`programme-team-${team.id}`}>
                    <td className="programme-code">{team.code}</td>
                    <th scope="row">
                      {team.name}
                      {team.description && <small>{team.description}</small>}
                    </th>
                    <td>{team.domain || '—'}</td>
                    <td>{team.leadMentorName ?? '—'}</td>
                    <td className="is-number">
                      {team.seatsFilled} / {team.seatsTotal}
                    </td>
                    {isStaff && (
                      <td className="is-number">
                        {team.applicantsTotal}
                        <small>{team.applicantsPending} pending</small>
                      </td>
                    )}
                    {role === 'student' && (
                      <td>
                        {team.myApplication ? (
                          <StatusBadge status={team.myApplication} />
                        ) : (
                          <button
                            type="button"
                            className="portal-button is-small"
                            aria-label={`Apply to ${team.name}`}
                            onClick={() => setOpen({ view: 'apply', teamId: team.id })}
                          >
                            Apply
                          </button>
                        )}
                      </td>
                    )}
                    {isStaff && (
                      <td className="is-actions">
                        {team.canDecide && (
                          <button
                            type="button"
                            className="portal-button is-small"
                            aria-label={`Applicants for ${team.name}`}
                            onClick={() => setOpen({ view: 'applicants', teamId: team.id })}
                          >
                            Applicants
                          </button>
                        )}
                        {role === 'admin' && (
                          <button
                            type="button"
                            className="portal-button is-small is-quiet"
                            aria-label={`Edit ${team.name}`}
                            onClick={() => setOpen({ view: 'edit', teamId: team.id })}
                          >
                            Edit
                          </button>
                        )}
                        {!team.canDecide && '—'}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Loadable>

      <Dialog title="New team" open={open?.view === 'create'} onClose={close}>
        <TeamForm team={null} onSaved={close} onChanged={reload} />
      </Dialog>
      <Dialog
        title={selected ? `Edit ${selected.name}` : 'Edit team'}
        open={open?.view === 'edit' && Boolean(selected)}
        onClose={close}
      >
        {selected && <TeamForm team={selected} onSaved={close} onChanged={reload} />}
      </Dialog>
      <Dialog
        title={selected ? `${selected.name} applicants` : 'Applicants'}
        open={open?.view === 'applicants' && Boolean(selected)}
        onClose={close}
      >
        {selected && <Applicants team={selected} onChanged={reload} />}
      </Dialog>
      <Dialog
        title={selected ? `Apply to ${selected.name}` : 'Apply'}
        open={open?.view === 'apply' && Boolean(selected)}
        onClose={close}
      >
        {selected && <ApplyForm team={selected} onSaved={close} onChanged={reload} />}
      </Dialog>
    </PortalShell>
  )
}
