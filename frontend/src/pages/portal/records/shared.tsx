import { useId } from 'react'
import { useSearchParams } from 'react-router-dom'
import { apiUrl } from '../../../utils/api'
import type { StatusTone } from '../components/PortalShell'

/** Shared pieces of the pipeline module: URL-held filters and the registry export link. */

/** Reads and writes one URL parameter, replacing history so typing does not fill it. */
export function useUrlValue(parameter: string): [string, (value: string) => void] {
  const [parameters, setParameters] = useSearchParams()
  const set = (value: string) => {
    // Read the live URL: router state can lag behind a filter changed a moment ago.
    const next = new URLSearchParams(window.location.search)
    if (value) next.set(parameter, value)
    else next.delete(parameter)
    setParameters(next, { replace: true })
  }
  return [parameters.get(parameter) ?? '', set]
}

/** A search box bound to `?q=`. The rows are already loaded, so it filters as you type. */
export function SearchField({ label }: { label: string }) {
  const id = useId()
  const [query, setQuery] = useUrlValue('q')
  return (
    <div className="field is-grow">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="search"
        value={query}
        maxLength={100}
        onChange={(event) => setQuery(event.target.value)}
      />
    </div>
  )
}

/** A single-choice filter held in the URL; the first option is the default. */
export function ChipFilter<T extends string>({
  label,
  parameter,
  options,
}: {
  label: string
  parameter: string
  /** `tone` is accepted for parity with Segmented; chips name their status in text only. */
  options: readonly { id: T; label: string; count?: number; tone?: StatusTone }[]
}) {
  const [value, setValue] = useUrlValue(parameter)
  const active = options.some((option) => option.id === value) ? value : options[0].id
  return (
    <div className="portal-chips" role="group" aria-label={label}>
      {options.map((option, index) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={option.id === active}
          onClick={() => setValue(index === 0 ? '' : option.id)}
        >
          {option.label}
          {option.count !== undefined && ` ${option.count}`}
        </button>
      ))}
    </div>
  )
}

/** True when every word of `query` appears somewhere in `fields`. */
export function matches(query: string, fields: readonly (string | null)[]) {
  const haystack = fields.filter(Boolean).join(' ').toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}

export function ExportLink({ path, query }: { path: string; query: string }) {
  const search = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''
  return (
    <a className="portal-button is-small" href={apiUrl(`${path}${search}`)} download>
      Export CSV
    </a>
  )
}

export const verifyPath = (number: string) => `/verify/${encodeURIComponent(number)}`

/** A certificate number in a ledger cell; a revoked number is struck through with a quiet note. */
export function CertificateNumber({ number, status }: { number: string; status: string }) {
  if (status !== 'revoked') return <span className="portal-certificate-number">{number}</span>
  return (
    <>
      <s className="portal-certificate-number is-revoked">{number}</s>
      <small className="portal-certificate-revoked">Revoked</small>
    </>
  )
}
