import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { api } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  Loadable,
  Notice,
  PortalShell,
  Section,
  StatusBadge,
  TableWrap,
  cgpaLabel,
  formatDate,
  useAction,
} from '../components/PortalShell'
import { ExternalLink } from './shared'

interface Student {
  id: string
  name: string
  email: string
  department: string | null
  rollNumber: string | null
  yearOfStudy: number | null
  cgpa: number | null
  bio: string
  skills: string[]
  resumeUrl: string | null
  githubUrl: string | null
  linkedinUrl: string | null
}

interface Application {
  id: string
  status: string
  createdAt: string
  projectId: string
  title: string
  projectNumber: string | null
  mentorName: string
  certificate: { number: string; status: string; issueDate: string } | null
}

function ProfileForm({ student, onSaved }: { student: Student; onSaved: () => void }) {
  const id = useId()
  const [values, setValues] = useState({
    department: student.department ?? '',
    rollNumber: student.rollNumber ?? '',
    yearOfStudy: student.yearOfStudy ? String(student.yearOfStudy) : '',
    bio: student.bio,
    skills: student.skills.join(', '),
    resumeUrl: student.resumeUrl ?? '',
    githubUrl: student.githubUrl ?? '',
    linkedinUrl: student.linkedinUrl ?? '',
  })
  const action = useAction()
  const set = (key: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }))

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const saved = await action.run(() =>
      api(`/api/people/students/${student.id}`, {
        method: 'PUT',
        body: {
          ...values,
          yearOfStudy: values.yearOfStudy ? Number(values.yearOfStudy) : null,
          skills: values.skills.split(','),
        },
      }),
    )
    if (saved) onSaved()
  }

  const input = (key: keyof typeof values, label: string, type: 'text' | 'url', max: number) => (
    <div className="field">
      <label htmlFor={`${id}-${key}`}>{label}</label>
      <input
        id={`${id}-${key}`}
        type={type}
        value={values[key]}
        maxLength={max}
        onChange={set(key)}
      />
    </div>
  )

  return (
    <form className="portal-form" onSubmit={save} noValidate>
      <div className="portal-form-row">
        {input('department', 'Department', 'text', 120)}
        {input('rollNumber', 'Roll no.', 'text', 20)}
        <div className="field">
          <label htmlFor={`${id}-year`}>Year</label>
          <select id={`${id}-year`} value={values.yearOfStudy} onChange={set('yearOfStudy')}>
            <option value="">—</option>
            {[1, 2, 3, 4, 5, 6].map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-bio`}>Bio</label>
        <textarea
          id={`${id}-bio`}
          rows={4}
          value={values.bio}
          maxLength={1000}
          onChange={set('bio')}
        />
      </div>
      {input('skills', 'Skills (comma separated)', 'text', 900)}
      {input('resumeUrl', 'Resume link', 'url', 300)}
      {input('githubUrl', 'GitHub link', 'url', 300)}
      {input('linkedinUrl', 'LinkedIn link', 'url', 300)}
      <ActionMessage message={action.message} />
      <button className="portal-button is-primary" type="submit" disabled={action.busy}>
        Save profile
      </button>
    </form>
  )
}

function CgpaForm({ student, onSaved }: { student: Student; onSaved: () => void }) {
  const id = useId()
  const [value, setValue] = useState(student.cgpa === null ? '' : String(student.cgpa))
  const [error, setError] = useState('')
  const action = useAction()

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cgpa = value.trim() === '' ? null : Number(value)
    if (cgpa !== null && !Number.isFinite(cgpa)) return setError('CGPA must be a number.')
    setError('')
    const saved = await action.run(() =>
      api(`/api/people/students/${student.id}/cgpa`, { method: 'PUT', body: { cgpa } }),
    )
    if (saved) onSaved()
  }

  return (
    <form className="portal-form" onSubmit={save} noValidate>
      <div className="field">
        <label htmlFor={id}>CGPA</label>
        <input
          id={id}
          inputMode="decimal"
          value={value}
          maxLength={5}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => setValue(event.target.value)}
        />
        {error && (
          <p className="field-error" id={`${id}-error`}>
            {error}
          </p>
        )}
      </div>
      <ActionMessage message={error ? { tone: 'error', text: error } : action.message} />
      <button className="portal-button is-primary" type="submit" disabled={action.busy}>
        Save CGPA
      </button>
    </form>
  )
}

export default function StudentPage() {
  const { id = '' } = useParams()
  const { user } = useSession()
  const profile = useApi<{ student: Student; applications: Application[] }>(
    `/api/people/students/${encodeURIComponent(id)}`,
  )
  const [dialog, setDialog] = useState<'profile' | 'cgpa' | null>(null)
  const [saved, setSaved] = useState('')
  const student = profile.data?.student
  const applications = profile.data?.applications ?? []
  const staff = user?.role !== 'student'
  const own = user?.id === id

  const done = (text: string) => () => {
    setDialog(null)
    setSaved(text)
    profile.reload()
  }

  return (
    <PortalShell
      title={student?.name ?? 'Student'}
      meta={student?.email}
      back={staff ? { to: '/portal/students', label: 'Students' } : undefined}
      actions={
        student && (
          <>
            {own && user?.role === 'student' && (
              <button
                type="button"
                className="portal-button is-primary"
                onClick={() => setDialog('profile')}
              >
                Edit profile
              </button>
            )}
            {user?.role === 'admin' && (
              <button
                type="button"
                className="portal-button"
                aria-label={`Edit CGPA of ${student.name}`}
                onClick={() => setDialog('cgpa')}
              >
                Edit CGPA
              </button>
            )}
          </>
        )
      }
    >
      <Loadable loading={profile.loading} error={profile.error} onRetry={profile.reload}>
        {student && (
          <>
            {saved && (
              <Notice tone="success">
                <p>{saved}</p>
              </Notice>
            )}
            <dl className="portal-card portal-facts people-dossier">
              <div>
                <dt>Roll no.</dt>
                <dd>{student.rollNumber ?? '—'}</dd>
              </div>
              <div>
                <dt>Department</dt>
                <dd>{student.department ?? '—'}</dd>
              </div>
              <div>
                <dt>Year</dt>
                <dd>{student.yearOfStudy ?? '—'}</dd>
              </div>
              <div>
                <dt>CGPA</dt>
                <dd>{cgpaLabel(student.cgpa)}</dd>
              </div>
              <div>
                <dt>Resume</dt>
                <dd>
                  <ExternalLink href={student.resumeUrl} label="Resume" />
                </dd>
              </div>
              <div>
                <dt>GitHub</dt>
                <dd>
                  <ExternalLink href={student.githubUrl} label={student.githubUrl ?? ''} />
                </dd>
              </div>
              <div>
                <dt>LinkedIn</dt>
                <dd>
                  <ExternalLink href={student.linkedinUrl} label={student.linkedinUrl ?? ''} />
                </dd>
              </div>
              <div className="is-wide">
                <dt>Skills</dt>
                <dd>
                  {student.skills.length ? (
                    <ul className="people-skills">
                      {student.skills.map((skill) => (
                        <li key={skill}>{skill}</li>
                      ))}
                    </ul>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div className="is-wide">
                <dt>Bio</dt>
                <dd className="portal-prose">{student.bio || '—'}</dd>
              </div>
            </dl>
            <Section title="Applications" meta={applications.length}>
              {applications.length === 0 ? (
                <p className="portal-empty">No applications.</p>
              ) : (
                <div className="people-ledger">
                  <TableWrap label="Applications">
                    <table className="portal-table">
                      <thead>
                        <tr>
                          <th scope="col">Opening</th>
                          <th scope="col">Mentor</th>
                          <th scope="col">Applied</th>
                          <th scope="col">Status</th>
                          <th scope="col">Certificate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {applications.map((application) => (
                          <tr key={application.id}>
                            <th scope="row">
                              <Link to={`/portal/openings/${application.projectId}`}>
                                {application.title}
                              </Link>
                              {application.projectNumber && (
                                <small>{application.projectNumber}</small>
                              )}
                            </th>
                            <td>{application.mentorName}</td>
                            <td>{formatDate(application.createdAt)}</td>
                            <td>
                              <StatusBadge
                                status={
                                  application.status === 'submitted'
                                    ? 'applied'
                                    : application.status
                                }
                              />
                            </td>
                            <td>
                              {application.certificate ? (
                                <>
                                  {application.certificate.number}{' '}
                                  {application.certificate.status === 'revoked' && (
                                    <StatusBadge status="revoked" />
                                  )}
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
                </div>
              )}
            </Section>
            <Dialog
              title="Edit profile"
              open={dialog === 'profile'}
              onClose={() => setDialog(null)}
            >
              <ProfileForm student={student} onSaved={done('Profile saved.')} />
            </Dialog>
            <Dialog title="Edit CGPA" open={dialog === 'cgpa'} onClose={() => setDialog(null)}>
              <CgpaForm student={student} onSaved={done('CGPA saved.')} />
            </Dialog>
          </>
        )}
      </Loadable>
    </PortalShell>
  )
}
