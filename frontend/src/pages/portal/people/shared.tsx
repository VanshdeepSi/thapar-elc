import { useEffect, useId, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import './people.css'

/** Filters kept in the URL so a directory view survives reload, sharing and back. */
export function useFilters() {
  const [parameters, setParameters] = useSearchParams()
  const { pathname } = useLocation()
  function update(changes: Record<string, string>) {
    // A late, debounced update must not pull the reader back after they followed a link.
    if (window.location.pathname !== pathname) return
    // Read the live URL: router state can lag behind a filter changed a moment ago.
    const next = new URLSearchParams(window.location.search)
    if (!('page' in changes)) next.delete('page')
    for (const [key, value] of Object.entries(changes))
      if (value) next.set(key, value)
      else next.delete(key)
    setParameters(next, { replace: true })
  }
  return { parameters, update }
}

/** A search box that writes `?q=` shortly after typing stops. */
export function SearchField({ label }: { label: string }) {
  const { parameters, update } = useFilters()
  const id = useId()
  const query = parameters.get('q') ?? ''
  const [value, setValue] = useState(query)
  useEffect(() => {
    if (value === query) return
    const timer = setTimeout(() => update({ q: value.trim() }), 300)
    return () => clearTimeout(timer)
    // `update` only reads the current parameters.
  }, [value])
  return (
    <div className="field is-grow">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="search"
        value={value}
        maxLength={100}
        onChange={(event) => setValue(event.target.value)}
      />
    </div>
  )
}

export function SelectFilter({
  label,
  parameter,
  all,
  options,
}: {
  label: string
  parameter: string
  all: string
  options: readonly { value: string; label: string }[]
}) {
  const { parameters, update } = useFilters()
  const id = useId()
  const current = parameters.get(parameter) ?? ''
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={options.some((option) => option.value === current) ? current : ''}
        onChange={(event) => update({ [parameter]: event.target.value })}
      >
        <option value="">{all}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

/** The query string for a directory request built from the URL filters. */
export function directoryQuery(parameters: URLSearchParams, keys: readonly string[]) {
  const query = new URLSearchParams()
  for (const key of keys) {
    const value = parameters.get(key)
    if (value) query.set(key, value)
  }
  const text = query.toString()
  return text ? `?${text}` : ''
}

export const countLabel = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

export const ExternalLink = ({ href, label }: { href: string | null; label: string }) =>
  href ? (
    <a href={href} target="_blank" rel="noreferrer">
      {label}
    </a>
  ) : (
    '—'
  )
