import { useState } from 'react'
import { api, type Applicant } from '../../../utils/api'
import {
  Sheet,
  ackFlash,
  Section,
  StatusBadge,
  TableWrap,
  cgpaLabel,
  formatDateTime,
  seatsLabel,
} from '../components/PortalShell'
import { applicationLabel, type StaffDetail } from './types'

type Run = (work: () => Promise<unknown>, done?: string) => Promise<boolean>

/** Applicants to an approved opening. Mentors act on them; admins only read. */
export default function OpeningApplicants({
  detail,
  run,
  busy,
}: {
  detail: StaffDetail
  run: Run
  busy: boolean
}) {
  const { project, applicants, slots } = detail
  const [answersOf, setAnswersOf] = useState<Applicant | null>(null)
  const mentor = project.access === 'lead' || project.access === 'co_mentor'
  const lead = project.access === 'lead'
  const base = `/api/faculty/projects/${project.id}`
  const pending = applicants.filter((applicant) => applicant.offer?.status === 'pending').length
  const canOffer = lead && pending < project.seatsOpen
  const post = (path: string, body?: unknown) => () => api(path, { method: 'POST', body })

  async function confirm(button: HTMLButtonElement, work: () => Promise<unknown>, done?: string) {
    const row = button.closest('tr')
    if (await run(work, done)) {
      if (row) ackFlash(row)
    }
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
                const open = ['submitted', 'slot_booked', 'screened'].includes(applicant.status)
                const action = `${base}/applicants/${applicant.id}`
                return (
                  <tr key={applicant.id}>
                    <th scope="row">
                      {student.name}
                      <small>
                        {[student.rollNumber, student.department, student.email]
                          .filter(Boolean)
                          .join(' · ')}
                      </small>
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
                      {applicant.answers.length > 0 && (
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
                          aria-label={`Screen ${student.name}`}
                          onClick={(event) =>
                            confirm(
                              event.currentTarget,
                              post(`${action}/status`, { status: 'screened' }),
                            )
                          }
                        >
                          Screen
                        </button>
                      )}
                      {open && canOffer && (
                        <button
                          type="button"
                          className="portal-button is-small is-primary"
                          disabled={busy}
                          aria-label={`Offer ${student.name}`}
                          onClick={(event) =>
                            confirm(
                              event.currentTarget,
                              post(`${action}/offer`),
                              `Offer sent to ${student.name}.`,
                            )
                          }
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
                            confirm(
                              event.currentTarget,
                              post(`${action}/status`, { status: 'declined' }),
                            )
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
                            confirm(
                              event.currentTarget,
                              post(`${action}/status`, { status: 'screened' }),
                            )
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
        <dl className="openings-answers">
          {answersOf?.answers.map((answer, index) => (
            <div key={index}>
              <dt>{project.screeningQuestions[index] ?? `Answer ${index + 1}`}</dt>
              <dd>{answer}</dd>
            </div>
          ))}
        </dl>
      </Sheet>
    </Section>
  )
}
