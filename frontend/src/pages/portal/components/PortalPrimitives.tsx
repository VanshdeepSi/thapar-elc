import { useId } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import useReducedMotion from '../../../hooks/useReducedMotion'

/** An exact value revealed through a 180ms mask; optional tallies represent integer counts. */
export function Readout({ value, tally = false }: { value: ReactNode; tally?: boolean }) {
  const key = typeof value === 'number' || typeof value === 'string' ? value : undefined
  const count = typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null
  return (
    <span className="portal-readout">
      <span className="portal-readout-mask">
        <span key={key} className="portal-readout-value">
          {value}
        </span>
      </span>
      {tally && count !== null && (
        <span className="portal-tally" data-bar={count > 12 || undefined} aria-hidden="true">
          {Array.from({ length: Math.min(count, 12) }, (_, index) => (
            <i key={index} />
          ))}
        </span>
      )}
    </span>
  )
}

/** Green for approved or complete, yellow for awaiting action, red for rejected or refused. */
export type StatusTone = 'ok' | 'wait' | 'stop'

/** A decorative colour key; the adjacent text always names the status. */
export function ToneDot({ tone }: { tone: StatusTone }) {
  return <i className="portal-tone-dot" data-tone={tone} aria-hidden="true" />
}

/** A URL-backed single-choice filter; the first option is default and other parameters survive. */
export function Segmented<T extends string>({
  label,
  parameter,
  options,
}: {
  label: string
  parameter: string
  options: readonly { id: T; label: string; count?: number; tone?: StatusTone }[]
}) {
  const [parameters, setParameters] = useSearchParams()
  const reduced = useReducedMotion()
  const layoutId = useId()
  const requested = parameters.get(parameter)
  const active = options.find((option) => option.id === requested)?.id ?? options[0]?.id
  return (
    <div className="portal-segmented" role="group" aria-label={label}>
      {options.map((option, index) => (
        <button
          type="button"
          key={option.id}
          aria-pressed={active === option.id}
          onClick={() => {
            const next = new URLSearchParams(window.location.search)
            if (index === 0) next.delete(parameter)
            else next.set(parameter, option.id)
            setParameters(next, { replace: true })
          }}
        >
          {active === option.id && (
            <motion.i
              className="portal-segmented-field"
              layoutId={layoutId}
              transition={{ duration: reduced ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden="true"
            />
          )}
          {option.tone && <ToneDot tone={option.tone} />}
          <span>{option.label}</span>
          {option.count !== undefined && (
            <span className="portal-segmented-count">{option.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}

/** Keyboard-operable stage nodes with real counts and connectors that draw once on mount. */
export function FlowSchematic<T extends string>({
  nodes,
  active,
  onSelect,
  label = 'Pipeline stages',
}: {
  nodes: readonly { id: T; label: string; count: number; tone?: StatusTone }[]
  active: T | null
  onSelect: (id: T) => void
  label?: string
}) {
  const id = useId()
  return (
    <div className="portal-flow" role="group" aria-label={label}>
      {nodes.map((node, index) => (
        <div className="portal-flow-station" key={node.id} data-tone={node.tone}>
          {index > 0 && (
            <svg
              className="portal-flow-connector"
              viewBox="0 0 100 8"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M0 4H100" pathLength="1" />
            </svg>
          )}
          <button
            type="button"
            aria-label={`Show ${node.label} stage`}
            aria-describedby={`${id}-${index}`}
            aria-pressed={active === node.id}
            onClick={() => onSelect(node.id)}
          >
            <span className="portal-flow-index" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className="portal-flow-label">
              {node.tone && <ToneDot tone={node.tone} />}
              {node.label}
            </span>
            <span id={`${id}-${index}`}>
              <Readout value={node.count} />
            </span>
          </button>
        </div>
      ))}
    </div>
  )
}

/** Ruled loading geometry; render inside a single labelled loading status. */
export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="portal-skeleton" aria-hidden="true">
      <div className="portal-skeleton-head">
        <i />
        <i />
        <i />
      </div>
      {Array.from({ length: Math.max(0, Math.floor(rows)) }, (_, row) => (
        <div className="portal-skeleton-row" key={row}>
          <i />
          <i />
          <i />
        </div>
      ))}
    </div>
  )
}

const acknowledgements = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>()

/** Flashes a saved row's green datum for 320ms; call only after the API confirms success. */
export function ackFlash(row: HTMLElement | null): void {
  if (!row) return
  const previous = acknowledgements.get(row)
  if (previous) clearTimeout(previous)
  // Alternate names to restart a second acknowledgement without forcing a layout read.
  row.dataset.ack = row.dataset.ack === 'saved' ? 'saved-again' : 'saved'
  acknowledgements.set(
    row,
    setTimeout(() => {
      delete row.dataset.ack
      acknowledgements.delete(row)
    }, 320),
  )
}
