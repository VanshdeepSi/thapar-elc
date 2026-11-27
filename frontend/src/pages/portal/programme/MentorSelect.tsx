import { useId } from 'react'
import useApi from '../../../hooks/useApi'

interface MentorOption {
  id: string
  name: string
  department: string | null
}

/** A faculty or admin account picker for team and event forms. */
export default function MentorSelect({
  label,
  value,
  onChange,
  onlyId,
}: {
  label: string
  value: string
  onChange: (id: string) => void
  /** Offer only this account (faculty may name only themselves). */
  onlyId?: string
}) {
  const id = useId()
  const { data, error } = useApi<{ mentors: MentorOption[] }>('/api/programme/mentors')
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={data ? value : ''}
        disabled={!data}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{data ? 'None' : error ? 'Unavailable' : 'Loading…'}</option>
        {data?.mentors
          .filter((mentor) => !onlyId || mentor.id === onlyId)
          .map((mentor) => (
            <option key={mentor.id} value={mentor.id}>
              {mentor.name}
            </option>
          ))}
      </select>
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error.message}
        </p>
      )}
    </div>
  )
}
