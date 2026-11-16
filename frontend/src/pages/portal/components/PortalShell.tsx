/**
 * The portal UI kit. Every signed-in page is built from these pieces so the workspace reads
 * as one application. Pages show data: no introductions, no helper paragraphs.
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Link, useSearchParams } from 'react-router-dom'
import useReducedMotion from '../../../hooks/useReducedMotion'
import { useSession } from '../../../hooks/useSession'
import { ApiError, type UserRole } from '../../../utils/api'

/** Renders children only for the listed roles. The API enforces the same rule. */
export function RequireRole({ roles, children }: { roles: UserRole[]; children: ReactNode }) {
  const { user } = useSession()
  // PortalLayout has already handled loading and signed-out visitors.
  if (!user) return null
  if (!roles.includes(user.role))
    return (
      <PortalShell title="No access">
        <Notice tone="error">
          <p>
            {user.email} is signed in as {user.role}.
          </p>
        </Notice>
      </PortalShell>
    )
  return children
}

/** One portal page: a compact heading row, then data. */
export function PortalShell({
  title,
  meta,
  actions,
  back,
  children,
}: {
  title: string
  /** Factual context for the heading, such as a count, project number or cycle. */
  meta?: ReactNode
  actions?: ReactNode
  back?: { to: string; label: string }
  children: ReactNode
}) {
  return (
    <main id="page-content" className="portal-main" tabIndex={-1}>
      <header className="portal-heading">
        <span className="portal-heading-glow" aria-hidden="true" />
        <div>
          {back && (
            <Link className="portal-back" to={back.to}>
              <span aria-hidden="true">←</span> {back.label}
            </Link>
          )}
          <h1>{title}</h1>
          {meta && <p className="portal-meta">{meta}</p>}
        </div>
        {actions && <div className="portal-actions">{actions}</div>}
      </header>
      {children}
    </main>
  )
}

/** A titled block inside a page, with optional actions on the right. */
export function Section({
  title,
  meta,
  actions,
  children,
}: {
  title: string
  meta?: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  const id = useId()
  return (
    <section className="portal-section" aria-labelledby={id}>
      <div className="portal-section-bar">
        <div>
          <h2 id={id}>{title}</h2>
          {meta && <p className="portal-meta">{meta}</p>}
        </div>
        {actions && <div className="portal-actions">{actions}</div>}
      </div>
      {children}
    </section>
  )
}

/**
 * In-page views kept in the URL (`?tab=`), so they survive reload, sharing and back.
 * Returns the active id; render the matching view yourself.
 */
export function useTab<T extends string>(ids: readonly T[], parameter = 'tab'): T {
  const [parameters] = useSearchParams()
  const requested = parameters.get(parameter) as T | null
  return requested && ids.includes(requested) ? requested : ids[0]
}

export function Tabs<T extends string>({
  label,
  tabs,
  active,
  parameter = 'tab',
}: {
  label: string
  tabs: readonly { id: T; label: string; count?: number }[]
  active: T
  parameter?: string
}) {
  const [parameters] = useSearchParams()
  const reduced = useReducedMotion()
  const layoutId = useId()
  return (
    <nav className="portal-tabs" aria-label={label}>
      {tabs.map((tab, index) => {
        const next = new URLSearchParams(parameters)
        if (index === 0) next.delete(parameter)
        else next.set(parameter, tab.id)
        const query = next.toString()
        return (
          <Link
            key={tab.id}
            to={query ? `?${query}` : '.'}
            replace
            aria-current={tab.id === active ? 'page' : undefined}
          >
            {tab.label}
            {tab.count !== undefined && <span>{tab.count}</span>}
            {tab.id === active && (
              <motion.i
                className="portal-tabs-line"
                layoutId={layoutId}
                transition={
                  reduced ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 40 }
                }
                aria-hidden="true"
              />
            )}
          </Link>
        )
      })}
    </nav>
  )
}

/** Counts up to a plain number when it first appears; anything else renders as given. */
function AnimatedValue({ value }: { value: ReactNode }) {
  const reduced = useReducedMotion()
  const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value : null
  const numeric = text !== null && /^\d+(\.\d+)?$/.test(text)
  const target = numeric ? Number(text) : 0
  const decimals = numeric ? (text.split('.')[1]?.length ?? 0) : 0
  const [shown, setShown] = useState(reduced || !numeric ? target : 0)
  useEffect(() => {
    if (!numeric || reduced) return setShown(target)
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 600, 1)
      setShown(target * (1 - (1 - progress) ** 3))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [numeric, reduced, target])
  if (!numeric) return value
  // The final frame is exactly the source value, so what is read matches the data.
  return shown === target ? text : shown.toFixed(decimals)
}

/** Lights the card under the pointer. Purely decorative. */
function trackPointer(event: PointerEvent<HTMLElement>) {
  const box = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--px', `${event.clientX - box.left}px`)
  event.currentTarget.style.setProperty('--py', `${event.clientY - box.top}px`)
}

/** A row of headline numbers. */
export function Stats({ items }: { items: { label: string; value: ReactNode; note?: string }[] }) {
  return (
    <dl className="portal-stats">
      {items.map((item) => (
        <div key={item.label} onPointerMove={trackPointer}>
          <dt>{item.label}</dt>
          <dd>
            <AnimatedValue value={item.value} />
            {item.note && <small>{item.note}</small>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** A horizontally scrollable, keyboard-reachable wrapper for a `.portal-table`. */
export function TableWrap({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="portal-table-wrap" tabIndex={0} role="region" aria-label={label}>
      {children}
    </div>
  )
}

const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  submitted: 'Awaiting review',
  changes_requested: 'Changes requested',
  approved: 'Approved',
  rejected: 'Rejected',
  applied: 'Applied',
  slot_booked: 'Interview booked',
  screened: 'Screened',
  offered: 'Offer sent',
  enrolled: 'Enrolled',
  declined: 'Declined',
  closed: 'Closed',
  pending: 'Pending',
  accepted: 'Accepted',
  expired: 'Expired',
  withdrawn: 'Withdrawn',
  confirmed: 'Confirmed',
  released: 'Released',
  revoked: 'Revoked',
  open: 'Open',
  resolved: 'Resolved',
  scheduled: 'Scheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
  present: 'Present',
  absent: 'Absent',
  certified: 'Certified',
}

export const statusLabel = (status: string) => STATUS_LABEL[status] ?? status

const TONE: Record<string, 'ok' | 'wait' | 'stop'> = {
  approved: 'ok',
  enrolled: 'ok',
  accepted: 'ok',
  confirmed: 'ok',
  resolved: 'ok',
  completed: 'ok',
  present: 'ok',
  certified: 'ok',
  submitted: 'wait',
  changes_requested: 'wait',
  applied: 'wait',
  slot_booked: 'wait',
  screened: 'wait',
  offered: 'wait',
  pending: 'wait',
  open: 'wait',
  scheduled: 'wait',
  rejected: 'stop',
  declined: 'stop',
  revoked: 'stop',
  absent: 'stop',
  cancelled: 'stop',
}

/** The label carries the meaning; colour only reinforces it. */
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <span className="portal-badge" data-tone={TONE[status] ?? 'idle'}>
      {label ?? statusLabel(status)}
    </span>
  )
}

export function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'success' | 'error'
  children: ReactNode
}) {
  return (
    <div className="portal-notice" data-tone={tone} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  )
}

/** Shared loading and failure states for a block of data. */
export function Loadable({
  loading,
  error,
  onRetry,
  children,
}: {
  loading: boolean
  error: ApiError | null
  onRetry: () => void
  children: ReactNode
}) {
  if (error)
    return (
      <Notice tone="error">
        <p>{error.message}</p>
        {error.status !== 403 && error.status !== 404 && (
          <button type="button" className="portal-button is-small" onClick={onRetry}>
            Retry
          </button>
        )}
      </Notice>
    )
  if (loading)
    return (
      <div className="portal-loading" role="status">
        <span className="portal-sr">Loading…</span>
        {[0, 1, 2, 3].map((row) => (
          <i key={row} aria-hidden="true" />
        ))}
      </div>
    )
  return children
}

/**
 * A modal built on the native `<dialog>`: focus is contained, Escape closes it and focus
 * returns to the control that opened it. Children mount only while it is open.
 */
export function Dialog({
  title,
  open,
  onClose,
  children,
}: {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])
  return (
    <dialog
      ref={dialog}
      className="portal-dialog"
      aria-labelledby={id}
      // Escape is routed through React state, so `open` never disagrees with the element
      // (the native close event arrives a task later and could race a reopen).
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose()
      }}
    >
      {open && (
        <div className="portal-dialog-body">
          <header>
            <h2 id={id}>{title}</h2>
            <button type="button" className="portal-button is-small is-quiet" onClick={onClose}>
              Close
            </button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  )
}

/**
 * Runs a mutating API call with one shared busy flag and result message.
 * `run` resolves true on success; show `message` with <ActionMessage />.
 */
export function useAction(onDone?: () => void) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const run = useCallback(
    async (work: () => Promise<unknown>, done?: string) => {
      setBusy(true)
      setMessage(null)
      try {
        await work()
        if (done) setMessage({ tone: 'success', text: done })
        return true
      } catch (error) {
        setMessage({
          tone: 'error',
          text: error instanceof ApiError ? error.message : 'That did not work. Try again.',
        })
        return false
      } finally {
        setBusy(false)
        // Reload on failure too: someone else may have changed the record.
        onDone?.()
      }
    },
    [onDone],
  )
  return { busy, message, run, clear: () => setMessage(null) }
}

export function ActionMessage({
  message,
}: {
  message: { tone: 'success' | 'error'; text: string } | null
}) {
  return message ? (
    <Notice tone={message.tone}>
      <p>{message.text}</p>
    </Notice>
  ) : null
}

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' })
const dateTimeFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

/** Formats 'YYYY-MM-DD' without shifting it across time zones. */
export function formatDate(value: string | null) {
  if (!value) return '—'
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return dateFormat.format(new Date(year, month - 1, day))
}

export const formatDateTime = (value: string) => dateTimeFormat.format(new Date(value))

/** Formats a 'HH:MM[:SS]' time as '2:30 pm'. */
export function formatTime(value: string) {
  const [hour, minute] = value.split(':').map(Number)
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`
}

export const seatsLabel = (open: number, total: number) => `${open} / ${total} open`

export const cgpaLabel = (cgpa: number | null) => (cgpa === null ? '—' : cgpa.toFixed(2))
