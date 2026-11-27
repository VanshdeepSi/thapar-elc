import { useContext, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import useFormDraft from '../../../hooks/useFormDraft'
import { api, type ProjectInput } from '../../../utils/api'
import {
  ActionMessage,
  Loadable,
  Notice,
  PortalShell,
  RequireRole,
  StatusBadge,
  formatDate,
  useAction,
} from '../components/PortalShell'
import { PortalPageContext } from '../components/PortalContext'
import { openingListPath } from './OpeningListLink'
import { KINDS, KIND_LABEL, type OpeningKind, type StaffDetail } from './types'
import './openings.css'

type MentorOption = { name: string; email: string; department: string | null }
type Errors = Partial<Record<'title' | 'seatsTotal', string>>

interface Values extends Omit<ProjectInput, 'seatsTotal'> {
  kind: OpeningKind
  reward: string
  applicationDeadline: string
}

const MAX_QUESTIONS = 8
const MAX_CO_MENTORS = 5
const empty: Values = {
  title: '',
  kind: 'project',
  description: '',
  department: '',
  prerequisites: '',
  reward: '',
  applicationDeadline: '',
  coMentorEmails: [],
  screeningInstructions: '',
  screeningQuestions: [],
}

function Editor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const list = openingListPath(location.state?.list, '/portal/openings?view=mine')
  const existing = useApi<StaffDetail>(id ? `/api/faculty/projects/${id}` : null)
  const mentors = useApi<{ mentors: MentorOption[] }>('/api/faculty/mentors')
  const action = useAction()
  const cycle = useContext(PortalPageContext)?.cycle
  const [values, setValues] = useState<Values>(empty)
  const [seats, setSeats] = useState('5')
  const [errors, setErrors] = useState<Errors>({})
  const [loaded, setLoaded] = useState(false)

  const project = existing.data?.project
  const original = (): { values: Values; seats: string } =>
    project
      ? {
          values: {
            title: project.title,
            kind: project.kind,
            description: project.description,
            department: project.department,
            prerequisites: project.prerequisites,
            reward: project.reward,
            applicationDeadline: project.applicationDeadline ?? '',
            coMentorEmails: project.coMentors.map((mentor) => mentor.email),
            screeningInstructions: project.screeningInstructions,
            screeningQuestions: project.screeningQuestions,
          },
          seats: String(project.seatsTotal),
        }
      : { values: empty, seats: '5' }
  // Unsaved edits survive an expired session or reload in this tab.
  const draft = useFormDraft(
    id ? `opening-edit:${id}` : 'opening-new',
    { values, seats },
    (saved) => {
      setValues(saved.values)
      setSeats(saved.seats)
    },
    !id || loaded,
  )
  useEffect(() => {
    if (!project) return
    const start = original()
    setLoaded(true)
    setValues(start.values)
    setSeats(start.seats)
    // `original` reads only `project`.
  }, [project])

  const set = <K extends keyof Values>(key: K, value: Values[K]) =>
    setValues((current) => ({ ...current, [key]: value }))
  const back = id ? `/portal/openings/${id}` : list
  let cycleNotice = ''
  if (cycle === null || (cycle && project && project.cycleId !== cycle.id))
    cycleNotice = 'The cycle for this opening is closed to submissions.'
  else if (cycle && !cycle.proposalsOpen)
    cycleNotice = `The proposal deadline for ${cycle.name} has passed.`
  const editable =
    !project ||
    (project.access === 'lead' && ['draft', 'changes_requested'].includes(project.status))

  const missing = [
    {
      field: 'title',
      label: 'Enter a title of at least 5 characters.',
      needed: values.title.trim().length < 5,
    },
    { field: 'department', label: 'Add a department.', needed: !values.department.trim() },
    {
      field: 'seatsTotal',
      label: 'Set 1 to 10 whole seats.',
      needed: !Number.isInteger(Number(seats)) || Number(seats) < 1 || Number(seats) > 10,
    },
    {
      field: 'description',
      label: 'Add a description of at least 40 characters.',
      needed: values.description.trim().length < 40,
    },
    {
      field: 'deadline',
      label: 'Choose a current or future deadline, or clear it.',
      needed: Boolean(
        values.applicationDeadline &&
        values.applicationDeadline < new Date().toISOString().slice(0, 10),
      ),
    },
  ].filter((item) => item.needed)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Errors = {}
    const seatCount = Number(seats)
    if (values.title.trim().length < 5) next.title = 'Title must be at least 5 characters.'
    if (!Number.isInteger(seatCount) || seatCount < 1 || seatCount > 10)
      next.seatsTotal = 'Seats must be a whole number from 1 to 10.'
    setErrors(next)
    action.clear()
    const first = Object.keys(next)[0]
    if (first) return document.getElementById(`opening-${first}`)?.focus()
    let savedId = ''
    const saved = await action.run(async () => {
      const result = await api<{ id: string }>(
        id ? `/api/faculty/projects/${id}` : '/api/faculty/projects',
        {
          method: id ? 'PUT' : 'POST',
          body: {
            ...values,
            applicationDeadline: values.applicationDeadline || null,
            seatsTotal: seatCount,
          },
        },
      )
      savedId = result.id
    })
    if (saved) {
      draft.clear()
      navigate(`/portal/openings/${savedId}`, { state: { saved: true, list } })
    }
  }

  return (
    <PortalShell
      title={id ? 'Edit opening' : 'New opening'}
      meta={project?.title}
      back={{ to: back, state: { list }, label: id ? 'Opening' : 'Openings' }}
    >
      <Loadable loading={existing.loading} error={existing.error} onRetry={existing.reload}>
        {!editable ? (
          <Notice tone="error">
            <p>This opening is locked.</p>
          </Notice>
        ) : (
          <form className="portal-form openings-editor" onSubmit={save} noValidate>
            {draft.restored && (
              <Notice tone="info">
                <p>Your unsaved changes from earlier were restored.</p>
                <button
                  type="button"
                  className="portal-button is-small"
                  onClick={() => {
                    const start = original()
                    setValues(start.values)
                    setSeats(start.seats)
                    draft.dismiss()
                  }}
                >
                  Discard them
                </button>
              </Notice>
            )}
            <div className="openings-draft-sections">
              <section className="openings-draft-section" aria-labelledby="opening-identity">
                <h2 id="opening-identity">
                  <span aria-hidden="true">01</span> Opening
                </h2>
                <div className="field">
                  <label htmlFor="opening-title">Title</label>
                  <input
                    id="opening-title"
                    value={values.title}
                    maxLength={160}
                    required
                    aria-invalid={Boolean(errors.title)}
                    aria-describedby={errors.title ? 'opening-title-error' : undefined}
                    onChange={(event) => set('title', event.target.value)}
                  />
                  {errors.title && (
                    <p className="field-error" id="opening-title-error">
                      {errors.title}
                    </p>
                  )}
                </div>
                <div className="portal-form-row">
                  <div className="field">
                    <label htmlFor="opening-kind">Kind</label>
                    <select
                      id="opening-kind"
                      value={values.kind}
                      onChange={(event) =>
                        set('kind', KINDS.find((kind) => kind === event.target.value) ?? 'project')
                      }
                    >
                      {KINDS.map((kind) => (
                        <option key={kind} value={kind}>
                          {KIND_LABEL[kind]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="opening-department">Department</label>
                    <input
                      id="opening-department"
                      value={values.department}
                      maxLength={120}
                      onChange={(event) => set('department', event.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="opening-seatsTotal">Seats</label>
                    <input
                      id="opening-seatsTotal"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={10}
                      value={seats}
                      required
                      aria-invalid={Boolean(errors.seatsTotal)}
                      aria-describedby={errors.seatsTotal ? 'opening-seats-error' : undefined}
                      onChange={(event) => setSeats(event.target.value)}
                    />
                    {errors.seatsTotal && (
                      <p className="field-error" id="opening-seats-error">
                        {errors.seatsTotal}
                      </p>
                    )}
                  </div>
                </div>
                <div className="portal-form-row">
                  <div className="field">
                    <label htmlFor="opening-reward">Reward</label>
                    <input
                      id="opening-reward"
                      value={values.reward}
                      maxLength={200}
                      onChange={(event) => set('reward', event.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="opening-deadline">Application deadline</label>
                    <input
                      id="opening-deadline"
                      type="date"
                      value={values.applicationDeadline}
                      onChange={(event) => set('applicationDeadline', event.target.value)}
                    />
                  </div>
                </div>
              </section>
              <section className="openings-draft-section" aria-labelledby="opening-scope">
                <h2 id="opening-scope">
                  <span aria-hidden="true">02</span> Scope
                </h2>
                <div className="field">
                  <label htmlFor="opening-description">Description</label>
                  <textarea
                    id="opening-description"
                    rows={6}
                    maxLength={4000}
                    value={values.description}
                    onChange={(event) => set('description', event.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="opening-prerequisites">Prerequisites</label>
                  <textarea
                    id="opening-prerequisites"
                    rows={2}
                    maxLength={1000}
                    value={values.prerequisites}
                    onChange={(event) => set('prerequisites', event.target.value)}
                  />
                </div>
              </section>
              <section className="openings-draft-section" aria-labelledby="opening-mentors">
                <h2 id="opening-mentors">
                  <span aria-hidden="true">03</span> Mentors
                </h2>
                <fieldset className="portal-fieldset">
                  <legend>
                    Co-mentors ({values.coMentorEmails.length} / {MAX_CO_MENTORS})
                  </legend>
                  <Loadable
                    loading={mentors.loading}
                    error={mentors.error}
                    onRetry={mentors.reload}
                    rows={2}
                  >
                    {mentors.data?.mentors.length === 0 ? (
                      <p className="portal-meta">No other faculty.</p>
                    ) : (
                      <ul className="portal-checks">
                        {mentors.data?.mentors.map((mentor) => {
                          const checked = values.coMentorEmails.includes(mentor.email)
                          return (
                            <li key={mentor.email}>
                              <label>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={
                                    !checked && values.coMentorEmails.length >= MAX_CO_MENTORS
                                  }
                                  onChange={() =>
                                    set(
                                      'coMentorEmails',
                                      checked
                                        ? values.coMentorEmails.filter(
                                            (email) => email !== mentor.email,
                                          )
                                        : [...values.coMentorEmails, mentor.email],
                                    )
                                  }
                                />
                                <span>
                                  {mentor.name}
                                  <small>{mentor.department ?? mentor.email}</small>
                                </span>
                              </label>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </Loadable>
                </fieldset>
              </section>
              <section className="openings-draft-section" aria-labelledby="opening-screening">
                <h2 id="opening-screening">
                  <span aria-hidden="true">04</span> Screening
                </h2>
                <fieldset className="portal-fieldset">
                  <legend>
                    Screening ({values.screeningQuestions.length} / {MAX_QUESTIONS})
                  </legend>
                  <div className="field">
                    <label htmlFor="opening-instructions">Instructions</label>
                    <textarea
                      id="opening-instructions"
                      rows={2}
                      maxLength={1000}
                      value={values.screeningInstructions}
                      onChange={(event) => set('screeningInstructions', event.target.value)}
                    />
                  </div>
                  {values.screeningQuestions.map((question, index) => (
                    <div className="openings-question" key={index}>
                      <div className="field">
                        <label htmlFor={`opening-question-${index}`}>Question {index + 1}</label>
                        <input
                          id={`opening-question-${index}`}
                          value={question}
                          maxLength={300}
                          onChange={(event) =>
                            set(
                              'screeningQuestions',
                              values.screeningQuestions.map((item, position) =>
                                position === index ? event.target.value : item,
                              ),
                            )
                          }
                        />
                      </div>
                      <button
                        type="button"
                        className="portal-button is-quiet"
                        aria-label={`Remove question ${index + 1}`}
                        onClick={() =>
                          set(
                            'screeningQuestions',
                            values.screeningQuestions.filter((_, position) => position !== index),
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  {values.screeningQuestions.length < MAX_QUESTIONS && (
                    <button
                      type="button"
                      className="portal-button is-small"
                      onClick={() => set('screeningQuestions', [...values.screeningQuestions, ''])}
                    >
                      Add question
                    </button>
                  )}
                </fieldset>
              </section>
            </div>
            <aside className="openings-summary" aria-label="Draft summary">
              <div className="openings-summary-details">
                <div className="openings-summary-heading">
                  <h2>Draft summary</h2>
                  <StatusBadge status={project?.status ?? 'draft'} />
                </div>
                <h3>{values.title || 'Untitled opening'}</h3>
                <dl>
                  <div>
                    <dt>Kind</dt>
                    <dd>{KIND_LABEL[values.kind]}</dd>
                  </div>
                  <div>
                    <dt>Department</dt>
                    <dd>{values.department || '—'}</dd>
                  </div>
                  <div>
                    <dt>Seats</dt>
                    <dd>{seats || '—'}</dd>
                  </div>
                  <div>
                    <dt>Deadline</dt>
                    <dd>{formatDate(values.applicationDeadline || null)}</dd>
                  </div>
                  <div>
                    <dt>Co-mentors</dt>
                    <dd>{values.coMentorEmails.length}</dd>
                  </div>
                  <div>
                    <dt>Questions</dt>
                    <dd>{values.screeningQuestions.length}</dd>
                  </div>
                </dl>
                <div className="openings-readiness">
                  <h3>Before submitting</h3>
                  {cycleNotice && <p>{cycleNotice}</p>}
                  {missing.length ? (
                    <ul>
                      {missing.map((item) => (
                        <li key={item.field}>
                          <a
                            href={`#opening-${item.field}`}
                            onClick={(event) => {
                              event.preventDefault()
                              document.getElementById(`opening-${item.field}`)?.focus()
                            }}
                          >
                            {item.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>Required fields complete.</p>
                  )}
                </div>
              </div>
              <div className="portal-actions openings-draft-actions">
                <ActionMessage message={action.message} />
                <button className="portal-button is-primary" type="submit" disabled={action.busy}>
                  Save draft
                </button>
                <Link className="portal-button is-quiet" to={back} state={{ list }}>
                  Cancel
                </Link>
              </div>
            </aside>
          </form>
        )}
      </Loadable>
    </PortalShell>
  )
}

export default function OpeningEditor() {
  return (
    <RequireRole roles={['faculty', 'admin']}>
      <Editor />
    </RequireRole>
  )
}
