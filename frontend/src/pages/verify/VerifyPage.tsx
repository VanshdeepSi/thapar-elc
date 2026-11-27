import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import PageFrame from '../../components/layout/PageFrame'
import useApi from '../../hooks/useApi'
import './verify.css'

type Verification =
  | {
      valid: true
      status: 'confirmed'
      certificateNumber: string
      studentName: string
      projectTitle: string
      projectNumber: string | null
      mentorName: string
      issueDate: string
    }
  | { valid: false; status: 'revoked'; certificateNumber: string; revokedAt: string | null }

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'long' })

/** Formats 'YYYY-MM-DD…' without shifting it across time zones. */
function formatDay(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return dateFormat.format(new Date(year, month - 1, day))
}

function NumberForm({ current }: { current: string }) {
  const navigate = useNavigate()
  const [value, setValue] = useState(current)
  const [error, setError] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    const number = value.trim().toUpperCase()
    if (number.length < 5 || number.length > 64)
      return setError('Enter the full certificate number, for example ELC-2026-AB12CD34.')
    navigate(`/verify/${encodeURIComponent(number)}`)
  }
  return (
    <form className="verify-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="verify-number">Certificate number</label>
        <input
          id="verify-number"
          name="number"
          value={value}
          maxLength={64}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'verify-number-error' : undefined}
          onChange={(event) => {
            setValue(event.target.value)
            setError('')
          }}
        />
        {error && (
          <p className="field-error" id="verify-number-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <button type="submit" className="button-link verify-submit">
        Verify
      </button>
    </form>
  )
}

function Result({ number }: { number: string }) {
  const check = useApi<Verification>(`/api/verify/${encodeURIComponent(number)}`)
  if (check.loading)
    return (
      <p className="verify-result" role="status">
        Checking {number}…
      </p>
    )
  if (check.error?.status === 404)
    return (
      <div className="verify-result" data-state="invalid" role="status">
        <h2>Certificate not found</h2>
        <dl>
          <div>
            <dt>Number</dt>
            <dd>{number}</dd>
          </div>
        </dl>
      </div>
    )
  if (check.error || !check.data)
    return (
      <div className="verify-result" data-state="invalid" role="alert">
        <h2>Verification unavailable</h2>
        <p>{check.error?.message}</p>
        <button type="button" className="verify-retry" onClick={check.reload}>
          Retry
        </button>
      </div>
    )
  const result = check.data
  if (!result.valid)
    return (
      <div className="verify-result" data-state="invalid" role="status">
        <h2>Certificate revoked</h2>
        <dl>
          <div>
            <dt>Number</dt>
            <dd>{result.certificateNumber}</dd>
          </div>
          {result.revokedAt && (
            <div>
              <dt>Revoked</dt>
              <dd>{formatDay(result.revokedAt)}</dd>
            </div>
          )}
        </dl>
      </div>
    )
  return (
    <div className="verify-result" data-state="valid" role="status">
      <h2>Valid certificate</h2>
      <dl>
        <div>
          <dt>Holder</dt>
          <dd>{result.studentName}</dd>
        </div>
        <div>
          <dt>Opening</dt>
          <dd>
            {result.projectTitle}
            {result.projectNumber && <small>{result.projectNumber}</small>}
          </dd>
        </div>
        <div>
          <dt>Mentor</dt>
          <dd>{result.mentorName}</dd>
        </div>
        <div>
          <dt>Issued</dt>
          <dd>{formatDay(result.issueDate)}</dd>
        </div>
        <div>
          <dt>Number</dt>
          <dd>{result.certificateNumber}</dd>
        </div>
      </dl>
    </div>
  )
}

/** The public certificate check: enter a number or follow `/verify/:number`. */
export default function VerifyPage() {
  const number = (useParams().number ?? '').trim().toUpperCase()
  return (
    <PageFrame
      name="Verify"
      title="Certificate verification"
      intro="Certificates issued by the Experiential Learning Centre, checked by number."
    >
      <section className="centre-section verify-panel" aria-label="Certificate check">
        <NumberForm key={number} current={number} />
        {number && <Result key={number} number={number} />}
      </section>
    </PageFrame>
  )
}
