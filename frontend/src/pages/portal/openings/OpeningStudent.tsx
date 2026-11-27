import { useState } from 'react'
import useFormDraft from '../../../hooks/useFormDraft'
import type { ChangeEvent, FormEvent } from 'react'
import useApi from '../../../hooks/useApi'
import { api, type Slot } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  Loadable,
  Notice,
  PortalShell,
  Section,
  StatusBadge,
  formatDateTime,
  useAction,
} from '../components/PortalShell'
import ProjectMessages from '../support/ProjectMessages'
import OpeningFacts from './OpeningFacts'
import {
  KIND_LABEL,
  applicationLabel,
  modeLabel,
  type Application,
  type ListedOpening,
  type Listing,
} from './types'

const MAX_RESUME_SIZE = 3 * 1024 * 1024 // 3 MB

function ApplyForm({
  opening,
  slots,
  onApplied,
}: {
  opening: ListedOpening
  slots: Slot[]
  onApplied: () => void
}) {
  const action = useAction()
  const questions = opening.screeningQuestions ?? []

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [skills, setSkills] = useState('')
  const [githubId, setGithubId] = useState('')
  const [linkedinId, setLinkedinId] = useState('')
  const [projects, setProjects] = useState('')
  const [resumeFile, setResumeFile] = useState<{ name: string; data: string } | null>(null)

  const [answers, setAnswers] = useState<string[]>(() => questions.map(() => ''))
  const [slotId, setSlotId] = useState('')
  const [error, setError] = useState('')
  // Typed answers survive an expired session or reload in this tab; the resume file does not.
  const draft = useFormDraft(
    `apply:${opening.id}`,
    { name, phone, email, skills, githubId, linkedinId, projects, answers, slotId },
    (saved) => {
      setName(saved.name)
      setPhone(saved.phone)
      setEmail(saved.email)
      setSkills(saved.skills)
      setGithubId(saved.githubId)
      setLinkedinId(saved.linkedinId)
      setProjects(saved.projects)
      if (saved.answers.length === questions.length) setAnswers(saved.answers)
      setSlotId(saved.slotId)
    },
  )

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    if (!file) {
      setResumeFile(null)
      return
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Resume must be a PDF file (.pdf).')
      event.target.value = ''
      setResumeFile(null)
      return
    }
    if (file.size > MAX_RESUME_SIZE) {
      setError('Resume size must be 3 MB or less.')
      event.target.value = ''
      setResumeFile(null)
      return
    }
    setError('')
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setResumeFile({ name: file.name, data: reader.result })
      }
    }
    reader.readAsDataURL(file)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!name.trim()) return setError('Full Name is required.')
    if (!/^\+?[0-9\s-]{10,15}$/.test(phone.trim()))
      return setError('Enter a valid 10-digit phone number.')
    if (!email.trim().toLowerCase().endsWith('@thapar.edu'))
      return setError('Please enter your official @thapar.edu email ID.')
    if (!skills.trim()) return setError('Skills are required.')
    if (!githubId.trim()) return setError('GitHub ID or profile link is required.')
    if (!linkedinId.trim()) return setError('LinkedIn ID or profile link is required.')

    const missing = answers.findIndex((answer) => !answer.trim())
    if (missing >= 0) {
      setError(`Answer all ${questions.length} screening questions.`)
      document.getElementById(`apply-answer-${missing}`)?.focus()
      return
    }

    if (!resumeFile) {
      return setError('Please upload your Resume in PDF format (Max 3 MB).')
    }

    setError('')
    const applied = await action.run(() =>
      api(`/api/student/projects/${opening.id}/apply`, {
        method: 'POST',
        body: {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim().toLowerCase(),
          skills: skills.trim(),
          githubId: githubId.trim(),
          linkedinId: linkedinId.trim(),
          projects: projects.trim(),
          resumeFilename: resumeFile.name,
          resumeData: resumeFile.data,
          answers,
          slotId: slotId || undefined,
        },
      }),
    )
    if (applied) {
      draft.clear()
      onApplied()
    }
  }

  return (
    <form className="portal-form" onSubmit={submit} noValidate>
      {draft.restored && (
        <Notice tone="info">
          <p>
            Your answers from earlier were restored. Attach your resume again before submitting.
          </p>
        </Notice>
      )}
      {opening.screeningInstructions && (
        <p className="portal-prose">{opening.screeningInstructions}</p>
      )}

      <div className="field">
        <label htmlFor="apply-name">Full Name *</label>
        <input
          id="apply-name"
          type="text"
          required
          placeholder="e.g. Sanwra Watts"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="apply-phone">Phone Number *</label>
        <input
          id="apply-phone"
          type="tel"
          required
          placeholder="e.g. 9876543210"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="apply-email">Thapar Email ID *</label>
        <input
          id="apply-email"
          type="email"
          required
          placeholder="yourname@thapar.edu"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="apply-skills">Skills *</label>
        <input
          id="apply-skills"
          type="text"
          required
          placeholder="e.g. React, Node.js, Python, Embedded C"
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="apply-github">GitHub ID / Profile URL *</label>
        <input
          id="apply-github"
          type="text"
          required
          placeholder="e.g. github.com/username or username"
          value={githubId}
          onChange={(e) => setGithubId(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="apply-linkedin">LinkedIn ID / Profile URL *</label>
        <input
          id="apply-linkedin"
          type="text"
          required
          placeholder="e.g. linkedin.com/in/username"
          value={linkedinId}
          onChange={(e) => setLinkedinId(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="apply-projects">Projects (if any)</label>
        <textarea
          id="apply-projects"
          rows={3}
          maxLength={2000}
          placeholder="Briefly describe any relevant projects or links (Optional)"
          value={projects}
          onChange={(e) => setProjects(e.target.value)}
        />
      </div>

      {questions.map((question, index) => (
        <div className="field" key={index}>
          <label htmlFor={`apply-answer-${index}`}>{question} *</label>
          <textarea
            id={`apply-answer-${index}`}
            rows={3}
            maxLength={1000}
            required
            value={answers[index] ?? ''}
            aria-invalid={Boolean(error) && !(answers[index] ?? '').trim()}
            aria-describedby={error && !(answers[index] ?? '').trim() ? 'apply-error' : undefined}
            onChange={(event) =>
              setAnswers(
                answers.map((answer, position) =>
                  position === index ? event.target.value : answer,
                ),
              )
            }
          />
        </div>
      ))}

      {slots.length > 0 && (
        <div className="field">
          <label htmlFor="apply-slot">Interview slot</label>
          <select
            id="apply-slot"
            value={slotId}
            onChange={(event) => setSlotId(event.target.value)}
          >
            <option value="">None</option>
            {slots.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {formatDateTime(slot.startTime)} · {modeLabel(slot.mode)} · {slot.durationMinutes}{' '}
                min
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="field">
        <label htmlFor="apply-resume">Resume (PDF only, Max 3 MB) *</label>
        <input
          id="apply-resume"
          type="file"
          accept="application/pdf,.pdf"
          required
          onChange={handleFileChange}
        />
        {resumeFile && <small>Selected: {resumeFile.name}</small>}
      </div>

      {error && (
        <p className="field-error" role="alert" id="apply-error">
          {error}
        </p>
      )}
      {!error && <ActionMessage message={action.message} />}
      <button className="portal-button is-primary" type="submit" disabled={action.busy}>
        Submit application
      </button>
    </form>
  )
}

/** The student's view of an approved opening: facts, their application and any offer. */
export default function OpeningStudent({
  id,
  back,
}: {
  id: string
  back: { to: string; label: string }
}) {
  const listing = useApi<Listing>(`/api/projects?id=${encodeURIComponent(id)}`)
  const applied = useApi<{ applications: Application[] }>('/api/student/applications')
  const reload = () => {
    listing.reload()
    applied.reload()
  }
  const action = useAction(reload)
  const [applying, setApplying] = useState(false)
  const opening = listing.data?.projects[0]
  const application = applied.data?.applications.find((item) => item.project.id === id)
  const offer = application?.offer
  const respond = (decision: 'accept' | 'decline') => () =>
    api(`/api/student/offers/${offer?.id}/respond`, { method: 'POST', body: { decision } })

  return (
    <PortalShell
      title={opening?.title ?? 'Opening'}
      meta={
        opening &&
        [opening.projectNumber, KIND_LABEL[opening.kind], opening.cycleName]
          .filter(Boolean)
          .join(' · ')
      }
      back={back}
    >
      <Loadable
        loading={listing.loading || applied.loading}
        error={listing.error ?? applied.error}
        onRetry={reload}
      >
        {!opening ? (
          <Notice tone="error">
            <p>Opening not found.</p>
          </Notice>
        ) : (
          <>
            <ActionMessage message={action.message} />
            <Section title="Details">
              <div className="portal-card">
                <OpeningFacts
                  opening={{
                    ...opening,
                    approved: true,
                    leadMentorName: opening.leadMentor,
                    screeningInstructions: opening.screeningInstructions ?? '',
                    screeningQuestions: opening.screeningQuestions ?? [],
                  }}
                />
              </div>
            </Section>
            <Section
              title="Application"
              actions={
                offer?.status === 'pending' ? (
                  <>
                    <button
                      type="button"
                      className="portal-button is-primary"
                      disabled={action.busy}
                      onClick={() => action.run(respond('accept'), 'Offer accepted.')}
                    >
                      Accept offer
                    </button>
                    <button
                      type="button"
                      className="portal-button is-danger"
                      disabled={action.busy}
                      onClick={() => action.run(respond('decline'), 'Offer declined.')}
                    >
                      Decline offer
                    </button>
                  </>
                ) : (
                  !application &&
                  opening.applicationsOpen && (
                    <button
                      type="button"
                      className="portal-button is-primary"
                      onClick={() => setApplying(true)}
                    >
                      Apply
                    </button>
                  )
                )
              }
            >
              {!application ? (
                <p className="portal-empty">
                  {opening.applicationsOpen ? 'Not applied.' : 'Applications closed.'}
                </p>
              ) : (
                <div className="portal-card">
                  <dl className="portal-facts">
                    <div>
                      <dt>Status</dt>
                      <dd>
                        <StatusBadge
                          status={application.status}
                          label={applicationLabel(application.status)}
                        />
                      </dd>
                    </div>
                    <div>
                      <dt>Applied</dt>
                      <dd>{formatDateTime(application.createdAt)}</dd>
                    </div>
                    <div>
                      <dt>Interview</dt>
                      <dd>
                        {application.slot ? (
                          <>
                            {formatDateTime(application.slot.startTime)}
                            <small>
                              {modeLabel(application.slot.mode)} · {application.slot.locationOrUrl}{' '}
                              · {application.slot.durationMinutes} min
                            </small>
                          </>
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>Offer</dt>
                      <dd>
                        {offer ? (
                          <>
                            <StatusBadge status={offer.status} />
                            {offer.status === 'pending' && (
                              <small>Expires {formatDateTime(offer.expiresAt)}</small>
                            )}
                          </>
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}
            </Section>
            {application?.status === 'enrolled' && <ProjectMessages projectId={id} />}
            <Dialog title="Application" open={applying} onClose={() => setApplying(false)}>
              <ApplyForm
                opening={opening}
                slots={listing.data?.slots ?? []}
                onApplied={() => {
                  setApplying(false)
                  reload()
                }}
              />
            </Dialog>
          </>
        )}
      </Loadable>
    </PortalShell>
  )
}
