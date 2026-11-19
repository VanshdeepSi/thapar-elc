import { useState } from 'react'
import type { FormEvent } from 'react'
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
  const [answers, setAnswers] = useState<string[]>(() => questions.map(() => ''))
  const [slotId, setSlotId] = useState('')
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const missing = answers.findIndex((answer) => !answer.trim())
    if (missing >= 0) {
      setError(`Answer all ${questions.length} screening questions.`)
      document.getElementById(`apply-answer-${missing}`)?.focus()
      return
    }
    setError('')
    const applied = await action.run(() =>
      api(`/api/student/projects/${opening.id}/apply`, {
        method: 'POST',
        body: { answers, slotId: slotId || undefined },
      }),
    )
    if (applied) onApplied()
  }

  return (
    <form className="portal-form" onSubmit={submit} noValidate>
      {opening.screeningInstructions && (
        <p className="portal-prose">{opening.screeningInstructions}</p>
      )}
      {questions.map((question, index) => (
        <div className="field" key={index}>
          <label htmlFor={`apply-answer-${index}`}>{question}</label>
          <textarea
            id={`apply-answer-${index}`}
            rows={3}
            maxLength={1000}
            required
            value={answers[index]}
            aria-invalid={Boolean(error) && !answers[index].trim()}
            aria-describedby={error && !answers[index].trim() ? 'apply-error' : undefined}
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
