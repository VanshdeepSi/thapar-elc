import { useContext, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../../utils/api'
import { PortalPageContext } from '../components/PortalContext'
import { Section } from '../components/PortalShell'

export type Decision = 'approve' | 'request_changes' | 'reject'
type Run = (work: () => Promise<unknown>, done?: string) => Promise<boolean>

const DECISIONS: { value: Decision; label: string; done: string }[] = [
  { value: 'approve', label: 'Approve', done: 'Approved.' },
  { value: 'request_changes', label: 'Return for changes', done: 'Returned for changes.' },
  { value: 'reject', label: 'Reject', done: 'Rejected.' },
]

/** The admin's decision on an opening that awaits review. */
export interface DecisionRecord {
  decision: Decision
  note: string
  funded: boolean
}

export default function OpeningReview({
  id,
  run,
  busy,
  onRecorded,
}: {
  id: string
  run: Run
  busy: boolean
  onRecorded?: (record: DecisionRecord) => void
}) {
  const page = useContext(PortalPageContext)
  const [decision, setDecision] = useState<Decision>('approve')
  const [note, setNote] = useState('')
  const [funded, setFunded] = useState(false)
  const [error, setError] = useState('')
  const noteRequired = decision !== 'approve'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (noteRequired && note.trim().length < 10) {
      setError('Note to the mentor must be at least 10 characters.')
      document.getElementById('review-note')?.focus()
      return
    }
    setError('')
    const saved = await run(
      () =>
        api(`/api/admin/projects/${id}/review`, {
          method: 'POST',
          body: { decision, note, stipendFunded: funded },
        }),
      DECISIONS.find((option) => option.value === decision)?.done,
    )
    if (saved) {
      page?.refreshWorkspace()
      onRecorded?.({ decision, note: note.trim(), funded })
    }
  }

  return (
    <Section title="Review">
      <form className="portal-form openings-review-form" onSubmit={submit} noValidate>
        <fieldset className="portal-fieldset openings-decisions">
          <legend>Decision</legend>
          <ul className="portal-checks">
            {DECISIONS.map((option) => (
              <li key={option.value}>
                <label>
                  <input
                    type="radio"
                    name="decision"
                    value={option.value}
                    checked={decision === option.value}
                    onChange={() => {
                      setDecision(option.value)
                      setError('')
                    }}
                  />
                  <span>{option.label}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        {decision === 'approve' && (
          <label className="portal-check-line">
            <input
              type="checkbox"
              checked={funded}
              onChange={(event) => setFunded(event.target.checked)}
            />
            <span>Stipend funded</span>
          </label>
        )}
        <div className="field">
          <label htmlFor="review-note">Note to the mentor</label>
          <textarea
            id="review-note"
            rows={4}
            maxLength={2000}
            value={note}
            required={noteRequired}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'review-error' : undefined}
            onChange={(event) => setNote(event.target.value)}
          />
          {error && (
            <p className="field-error" id="review-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <button className="portal-button is-primary" type="submit" disabled={busy}>
          Record decision
        </button>
      </form>
    </Section>
  )
}
