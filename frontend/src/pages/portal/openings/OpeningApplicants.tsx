import { useEffect, useState } from 'react'
import useApi from '../../../hooks/useApi'
import { api, apiUrl, type Applicant } from '../../../utils/api'
import {
  Sheet,
  Loadable,
  Dialog,
  ActionMessage,
  type useAction,
  ackFlash,
  Section,
  StatusBadge,
  TableWrap,
  cgpaLabel,
  formatDateTime,
  seatsLabel,
} from '../components/PortalShell'
import { applicationLabel, type StaffDetail } from './types'

interface ApplicantProfile {
  applicantPhone?: string
  applicantSkills?: string
  githubUrl?: string
  linkedinUrl?: string
  projectDetails?: string
  resumeFilename?: string
}

const expiryFormat = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
})

function OfferExpiry() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <small>
      Estimated expiry if sent now: {expiryFormat.format(now + 24 * 60 * 60 * 1000)} IST
    </small>
  )
}

/** Applicants to an approved opening. Mentors act on them; admins only read. */
export default function OpeningApplicants({
  detail,
  action,
}: {
  detail: StaffDetail
  action: ReturnType<typeof useAction>
}) {
  const { run, busy } = action
  const [reviewId, setReviewId] = useState<string | null>(null)
  const [offerId, setOfferId] = useState<string | null>(null)
  const { project, applicants, slots } = detail
  const [answersOf, setAnswersOf] = useState<Applicant | null>(null)
  const reviewing = applicants.find((person) => person.id === reviewId)
  const offering = applicants.find((person) => person.id === offerId)
  const interview = slots.find((slot) => slot.id === reviewing?.slotId)
  const mentor = project.access === 'lead' || project.access === 'co_mentor'
  const lead = project.access === 'lead'
  const base = `/api/faculty/projects/${project.id}`
  const profile = useApi<ApplicantProfile>(reviewing ? `${base}/applicants/${reviewing.id}` : null)
  const pending = applicants.filter((applicant) => applicant.offer?.status === 'pending').length
  const canOffer = lead && pending < project.seatsOpen
  const post = (path: string, body?: unknown) => () => api(path, { method: 'POST', body })

  async function confirm(button: HTMLButtonElement, work: () => Promise<unknown>, done?: string) {
    const row = button.closest('tr')
    if (await run(work, done)) {
      if (row) ackFlash(row)
    }
  }

  function controls(applicant: Applicant, inSheet = false) {
    const { student, offer } = applicant
    const open = ['submitted', 'slot_booked', 'screened'].includes(applicant.status)
    const path = `${base}/applicants/${applicant.id}`
    return (
      <>
        {!inSheet && applicant.answers.length > 0 && (
          <button
            type="button"
            className="portal-button is-small is-quiet"
            aria-label={`Answers from ${student.name}`}
            onClick={() => setAnswersOf(applicant)}
          >
            Answers
          </button>
        )}
        {mentor && open && applicant.status !== 'screened' && (
          <button
            type="button"
            className="portal-button is-small"
            disabled={busy}
            aria-label={`Mark screened: ${student.name}`}
            onClick={(event) =>
              confirm(event.currentTarget, post(`${path}/status`, { status: 'screened' }))
            }
          >
            Mark screened
          </button>
        )}
        {open && canOffer && (
          <button
            type="button"
            className="portal-button is-small is-primary"
            disabled={busy}
            aria-label={`Offer ${student.name}`}
            onClick={() => {
              action.clear()
              setOfferId(applicant.id)
            }}
          >
            Offer
          </button>
        )}
        {mentor && open && (
          <button
            type="button"
            className="portal-button is-small is-danger"
            disabled={busy}
            aria-label={`Decline ${student.name}`}
            onClick={(event) =>
              confirm(event.currentTarget, post(`${path}/status`, { status: 'declined' }))
            }
          >
            Decline
          </button>
        )}
        {mentor && applicant.status === 'declined' && (
          <button
            type="button"
            className="portal-button is-small"
            disabled={busy}
            aria-label={`Reconsider ${student.name}`}
            onClick={(event) =>
              confirm(event.currentTarget, post(`${path}/status`, { status: 'screened' }))
            }
          >
            Reconsider
          </button>
        )}
        {lead && offer?.status === 'pending' && (
          <button
            type="button"
            className="portal-button is-small"
            disabled={busy}
            aria-label={`Withdraw offer to ${student.name}`}
            onClick={(event) =>
              confirm(
                event.currentTarget,
                post(`${base}/offers/${offer.id}/withdraw`),
                `Offer to ${student.name} withdrawn.`,
              )
            }
          >
            Withdraw offer
          </button>
        )}
      </>
    )
  }

  function answers(person: Applicant) {
    return (
      <dl className="openings-answers">
        {person.answers.map((answer, index) => (
          <div key={index}>
            <dt>{project.screeningQuestions[index] ?? `Answer ${index + 1}`}</dt>
            <dd>{answer}</dd>
          </div>
        ))}
      </dl>
    )
  }

  return (
    <Section
      title="Applicants"
      meta={`${applicants.length} applied · ${seatsLabel(project.seatsOpen, project.seatsTotal)} · ${pending} ${pending === 1 ? 'offer' : 'offers'} pending`}
    >
      {applicants.length === 0 ? (
        <p className="portal-empty">No applicants.</p>
      ) : (
        <TableWrap label="Applicants">
          <table className="portal-table">
            <thead>
              <tr>
                <th scope="col">Applicant</th>
                <th scope="col">CGPA</th>
                <th scope="col">Applied</th>
                <th scope="col">Interview</th>
                <th scope="col">Status</th>
                <th scope="col">Offer</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {applicants.map((applicant) => {
                const { student, offer } = applicant
                const slot = slots.find((item) => item.id === applicant.slotId)
                return (
                  <tr key={applicant.id}>
                    <th scope="row">
                      {applicant.applicantName || student.name}
                      <small>
                        {[
                          student.rollNumber,
                          student.department,
                          applicant.applicantEmail || student.email,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </small>
                      <span className="openings-mobile-status">
                        <StatusBadge
                          status={applicant.status}
                          label={applicationLabel(applicant.status)}
                        />
                      </span>
                    </th>
                    <td className="is-number">{cgpaLabel(student.cgpa)}</td>
                    <td>{formatDateTime(applicant.createdAt)}</td>
                    <td>{slot ? formatDateTime(slot.startTime) : '—'}</td>
                    <td>
                      <StatusBadge
                        status={applicant.status}
                        label={applicationLabel(applicant.status)}
                      />
                    </td>
                    <td>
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
                    </td>
                    <td className="is-actions">
                      <span className="openings-applicant-desktop-actions">
                        {controls(applicant)}
                      </span>
                      <button
                        className="portal-button is-small openings-applicant-review"
                        aria-label={`Review applicant ${student.name}`}
                        onClick={() => {
                          action.clear()
                          setReviewId(applicant.id)
                        }}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </TableWrap>
      )}
      <Sheet
        title={answersOf ? `Answers from ${answersOf.student.name}` : 'Answers'}
        open={answersOf !== null}
        onClose={() => setAnswersOf(null)}
      >
        {answersOf && answers(answersOf)}
      </Sheet>
      <Sheet
        title={reviewing?.applicantName || reviewing?.student.name || 'Review applicant'}
        open={Boolean(reviewing)}
        onClose={() => setReviewId(null)}
      >
        {reviewing && (
          <Loadable loading={profile.loading} error={profile.error} onRetry={profile.reload}>
            <p className="portal-meta">{project.title}</p>
            <dl className="portal-facts">
              <div>
                <dt>Status</dt>
                <dd>
                  <StatusBadge
                    status={reviewing.status}
                    label={applicationLabel(reviewing.status)}
                  />
                </dd>
              </div>
              <div>
                <dt>Full Name</dt>
                <dd>{reviewing.applicantName || reviewing.student.name}</dd>
              </div>
              <div>
                <dt>Phone Number</dt>
                <dd>{profile.data?.applicantPhone || '—'}</dd>
              </div>
              <div>
                <dt>Thapar Email</dt>
                <dd>{reviewing.applicantEmail || reviewing.student.email}</dd>
              </div>
              <div>
                <dt>CGPA</dt>
                <dd>{cgpaLabel(reviewing.student.cgpa)}</dd>
              </div>
              <div>
                <dt>Skills</dt>
                <dd>{profile.data?.applicantSkills || '—'}</dd>
              </div>
              <div>
                <dt>GitHub</dt>
                <dd>{profile.data?.githubUrl || '—'}</dd>
              </div>
              <div>
                <dt>LinkedIn</dt>
                <dd>{profile.data?.linkedinUrl || '—'}</dd>
              </div>
              {profile.data?.projectDetails && (
                <div>
                  <dt>Projects</dt>
                  <dd style={{ whiteSpace: 'pre-wrap' }}>{profile.data?.projectDetails}</dd>
                </div>
              )}
              <div>
                <dt>Resume (PDF)</dt>
                <dd>
                  {profile.data?.resumeFilename ? (
                    <a
                      href={apiUrl(`${base}/applicants/${reviewing.id}/resume`)}
                      download
                      className="portal-button is-small is-primary"
                    >
                      Download Resume ({profile.data?.resumeFilename})
                    </a>
                  ) : (
                    'No resume attached'
                  )}
                </dd>
              </div>
              <div>
                <dt>Applied</dt>
                <dd>{formatDateTime(reviewing.createdAt)}</dd>
              </div>
              <div>
                <dt>Interview</dt>
                <dd>{interview ? formatDateTime(interview.startTime) : '—'}</dd>
              </div>
              {reviewing.offer && (
                <div>
                  <dt>Offer</dt>
                  <dd>
                    <StatusBadge status={reviewing.offer.status} />
                    {reviewing.offer.status === 'pending' && (
                      <small>Expires {formatDateTime(reviewing.offer.expiresAt)}</small>
                    )}
                  </dd>
                </div>
              )}
            </dl>
            {answers(reviewing)}
            <ActionMessage message={action.message} />
            <div className="portal-actions">{controls(reviewing, true)}</div>
          </Loadable>
        )}
      </Sheet>
      <Dialog title="Send 24-hour offer" open={Boolean(offering)} onClose={() => setOfferId(null)}>
        {offering && (
          <>
            <dl className="portal-facts">
              <div>
                <dt>Applicant</dt>
                <dd>{offering.student.name}</dd>
              </div>
              <div>
                <dt>Opening</dt>
                <dd>{project.title}</dd>
              </div>
              <div>
                <dt>Expires</dt>
                <dd>
                  24 hours after sending
                  <OfferExpiry />
                </dd>
              </div>
            </dl>
            <ActionMessage message={action.message?.tone === 'error' ? action.message : null} />
            <div className="portal-actions">
              <button className="portal-button" onClick={() => setOfferId(null)}>
                Cancel
              </button>
              <button
                className="portal-button is-primary"
                disabled={busy || !canOffer}
                onClick={async () => {
                  const sent = await run(
                    post(`${base}/applicants/${offering.id}/offer`),
                    `Offer sent to ${offering.student.name}.`,
                  )
                  if (sent) setOfferId(null)
                }}
              >
                Send 24-hour offer
              </button>
            </div>
          </>
        )}
      </Dialog>
    </Section>
  )
}
