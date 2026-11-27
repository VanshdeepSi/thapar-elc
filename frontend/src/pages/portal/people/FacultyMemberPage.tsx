import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { api, type UserRole } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  Loadable,
  Notice,
  PortalShell,
  Section,
  TableWrap,
  seatsLabel,
  useAction,
} from '../components/PortalShell'
import './people.css'

interface Member {
  id: string
  name: string
  email: string
  role: UserRole
  designation: string | null
  department: string | null
  bio: string
}

interface Opening {
  id: string
  projectNumber: string | null
  title: string
  kind: string
  department: string
  seatsTotal: number
  seatsOpen: number
  cycleName: string
  lead: boolean
}

const KIND: Record<string, string> = {
  project: 'Project',
  fellowship: 'Fellowship',
  hackathon: 'Hackathon',
  event: 'Event',
}

function ProfileForm({ member, onSaved }: { member: Member; onSaved: () => void }) {
  const id = useId()
  const [values, setValues] = useState({
    designation: member.designation ?? '',
    department: member.department ?? '',
    bio: member.bio,
  })
  const action = useAction()
  const set = (key: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }))

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const saved = await action.run(() =>
      api(`/api/people/faculty/${member.id}`, { method: 'PUT', body: values }),
    )
    if (saved) onSaved()
  }

  return (
    <form className="portal-form" onSubmit={save} noValidate>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor={`${id}-designation`}>Designation</label>
          <input
            id={`${id}-designation`}
            value={values.designation}
            maxLength={120}
            onChange={set('designation')}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-department`}>Department</label>
          <input
            id={`${id}-department`}
            value={values.department}
            maxLength={120}
            onChange={set('department')}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-bio`}>Bio</label>
        <textarea
          id={`${id}-bio`}
          rows={5}
          value={values.bio}
          maxLength={1000}
          onChange={set('bio')}
        />
      </div>
      <ActionMessage message={action.message} />
      <button className="portal-button is-primary" type="submit" disabled={action.busy}>
        Save profile
      </button>
    </form>
  )
}

/** Posts to the attendance module's `POST /api/meetings`. */
function MeetingForm({ member, onSaved }: { member: Member; onSaved: () => void }) {
  const id = useId()
  const [scheduledAt, setScheduledAt] = useState('')
  const [agenda, setAgenda] = useState('')
  const [error, setError] = useState('')
  const action = useAction()

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const when = new Date(scheduledAt)
    if (!scheduledAt || Number.isNaN(when.getTime())) return setError('Date and time is required.')
    if (when.getTime() <= Date.now()) return setError('Date and time must be in the future.')
    setError('')
    const saved = await action.run(() =>
      api('/api/meetings', {
        method: 'POST',
        body: { facultyId: member.id, scheduledAt: when.toISOString(), agenda: agenda.trim() },
      }),
    )
    if (saved) onSaved()
  }

  return (
    <form className="portal-form" onSubmit={save} noValidate>
      <div className="field">
        <label htmlFor={`${id}-when`}>Date and time</label>
        <input
          id={`${id}-when`}
          type="datetime-local"
          value={scheduledAt}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => setScheduledAt(event.target.value)}
        />
        {error && (
          <p className="field-error" id={`${id}-error`}>
            {error}
          </p>
        )}
      </div>
      <div className="field">
        <label htmlFor={`${id}-agenda`}>Agenda</label>
        <textarea
          id={`${id}-agenda`}
          rows={4}
          value={agenda}
          maxLength={500}
          onChange={(event) => setAgenda(event.target.value)}
        />
      </div>
      <ActionMessage message={error ? { tone: 'error', text: error } : action.message} />
      <button className="portal-button is-primary" type="submit" disabled={action.busy}>
        Request meeting
      </button>
    </form>
  )
}

export default function FacultyMemberPage() {
  const { id = '' } = useParams()
  const { user } = useSession()
  const profile = useApi<{ member: Member; openings: Opening[] }>(
    `/api/people/faculty/${encodeURIComponent(id)}`,
  )
  const [dialog, setDialog] = useState<'profile' | 'meeting' | null>(null)
  const [saved, setSaved] = useState('')
  const member = profile.data?.member
  const openings = profile.data?.openings ?? []

  const done = (text: string) => () => {
    setDialog(null)
    setSaved(text)
    profile.reload()
  }

  return (
    <PortalShell
      title={member?.name ?? 'Faculty'}
      meta={member && [member.designation, member.department].filter(Boolean).join(' · ')}
      back={{ to: '/portal/faculty', label: 'Faculty' }}
      actions={
        member && (
          <>
            {user?.id === member.id && (
              <button
                type="button"
                className="portal-button is-primary"
                onClick={() => setDialog('profile')}
              >
                Edit profile
              </button>
            )}
            {user?.role === 'student' && (
              <button
                type="button"
                className="portal-button is-primary"
                aria-label={`Request a meeting with ${member.name}`}
                onClick={() => setDialog('meeting')}
              >
                Request meeting
              </button>
            )}
          </>
        )
      }
    >
      <Loadable loading={profile.loading} error={profile.error} onRetry={profile.reload}>
        {member && (
          <>
            {saved && (
              <Notice tone="success">
                <p>{saved}</p>
              </Notice>
            )}
            <dl className="portal-card portal-facts people-dossier people-faculty-dossier">
              <div>
                <dt>Designation</dt>
                <dd>{member.designation ?? '—'}</dd>
              </div>
              <div>
                <dt>Department</dt>
                <dd>{member.department ?? '—'}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${member.email}`}>{member.email}</a>
                </dd>
              </div>
              <div className="is-wide">
                <dt>Bio</dt>
                <dd className="portal-prose">{member.bio || '—'}</dd>
              </div>
            </dl>
            <Section title="Openings" meta={openings.length}>
              {openings.length === 0 ? (
                <p className="portal-empty">No openings.</p>
              ) : (
                <div className="people-ledger">
                  <TableWrap label="Openings">
                    <table className="portal-table">
                      <thead>
                        <tr>
                          <th scope="col">Opening</th>
                          <th scope="col">Kind</th>
                          <th scope="col">Department</th>
                          <th scope="col">Cycle</th>
                          <th scope="col">Role</th>
                          <th scope="col">Seats</th>
                        </tr>
                      </thead>
                      <tbody>
                        {openings.map((opening) => (
                          <tr key={opening.id}>
                            <th scope="row">
                              <Link to={`/portal/openings/${opening.id}`}>{opening.title}</Link>
                              {opening.projectNumber && <small>{opening.projectNumber}</small>}
                            </th>
                            <td>{KIND[opening.kind] ?? opening.kind}</td>
                            <td>{opening.department || '—'}</td>
                            <td>{opening.cycleName}</td>
                            <td>{opening.lead ? 'Lead mentor' : 'Co-mentor'}</td>
                            <td>{seatsLabel(opening.seatsOpen, opening.seatsTotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                </div>
              )}
            </Section>
            <Dialog
              title="Edit profile"
              open={dialog === 'profile'}
              onClose={() => setDialog(null)}
            >
              <ProfileForm member={member} onSaved={done('Profile saved.')} />
            </Dialog>
            <Dialog
              title="Request meeting"
              open={dialog === 'meeting'}
              onClose={() => setDialog(null)}
            >
              <MeetingForm member={member} onSaved={done('Meeting requested.')} />
            </Dialog>
          </>
        )}
      </Loadable>
    </PortalShell>
  )
}
