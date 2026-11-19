/**
 * The portal UI kit. Every signed-in page is built from these pieces so the workspace reads
 * as one application. Pages show data: no introductions, no helper paragraphs.
 */
import { useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Link, useSearchParams } from 'react-router-dom'
import useReducedMotion from '../../../hooks/useReducedMotion'
import { useSession } from '../../../hooks/useSession'
import { ApiError, type UserRole } from '../../../utils/api'
import { PortalPageContext } from './PortalContext'
import { Readout, SkeletonRows, ToneDot, type StatusTone } from './PortalPrimitives'

export {
  Readout,
  Segmented,
  FlowSchematic,
  SkeletonRows,
  ToneDot,
  ackFlash,
  type StatusTone,
} from './PortalPrimitives'
export { useToast, Toaster, ToastProvider, type ToastOptions } from './PortalToast'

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

/** One numbered drawing sheet; optional cycle context must come from data the page already has. */
export function PortalShell({
  title,
  meta,
  actions,
  back,
  cycle,
  children,
}: {
  title: string
  /** Factual context for the heading, such as a count, project number or cycle. */
  meta?: ReactNode
  actions?: ReactNode
  back?: { to: string; label: string; state?: { list: string } }
  cycle?: { name: string; status: string }
  children: ReactNode
}) {
  const { user } = useSession()
  const page = useContext(PortalPageContext)
  const [showContext, setShowContext] = useState(false)
  const contextId = useId()
  const staff = user?.role === 'faculty' || user?.role === 'admin'
  return (
    <main id="page-content" className="portal-main" tabIndex={-1}>
      <header className="portal-heading">
        {!staff && <span className="portal-heading-glow" aria-hidden="true" />}
        <div className="portal-heading-title">
          {back && (
            <Link className="portal-back" to={back.to} state={back.state}>
              <span aria-hidden="true">←</span> {back.label}
            </Link>
          )}
          <h1>{title}</h1>
          {meta && <p className="portal-meta">{meta}</p>}
        </div>
        {staff && (
          <>
            <button
              className="portal-context-toggle portal-button is-small is-quiet"
              aria-controls={contextId}
              aria-expanded={showContext}
              onClick={() => setShowContext((value) => !value)}
            >
              Page details
            </button>
            <dl
              className="portal-title-block"
              aria-label="Sheet context"
              id={contextId}
              data-expanded={showContext || undefined}
            >
              {page && (
                <>
                  <div>
                    <dt>Sheet</dt>
                    <dd>{page.sheet}</dd>
                  </div>
                  <div>
                    <dt>Section</dt>
                    <dd>{page.section}</dd>
                  </div>
                </>
              )}
              {cycle && (
                <div className="portal-title-cycle">
                  <dt>Active cycle</dt>
                  <dd>
                    {cycle.name}
                    <span>{statusLabel(cycle.status)}</span>
                  </dd>
                </div>
              )}
              <div>
                <dt>Role</dt>
                <dd>{user?.role === 'admin' ? 'Admin' : 'Faculty'}</dd>
              </div>
            </dl>
          </>
        )}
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
  tabs: readonly { id: T; label: string; count?: number; tone?: StatusTone }[]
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
            {tab.tone && <ToneDot tone={tab.tone} />}
            {tab.label}
            {tab.count !== undefined && <span>{tab.count}</span>}
            {tab.id === active && (
              <motion.i
                className="portal-tabs-line"
                layoutId={layoutId}
                transition={{ duration: reduced ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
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
export function Stats({
  items,
}: {
  items: {
    label: string
    value: ReactNode
    note?: string
    tone?: 'default' | StatusTone
  }[]
}) {
  const { user } = useSession()
  const staff = user?.role === 'faculty' || user?.role === 'admin'
  return (
    <dl className="portal-stats" data-count={items.length}>
      {items.map((item) => (
        <div
          key={item.label}
          data-tone={item.tone}
          onPointerMove={staff ? undefined : trackPointer}
        >
          <dt>
            {staff && item.tone && item.tone !== 'default' && <ToneDot tone={item.tone} />}
            {item.label}
          </dt>
          <dd>
            {staff ? <Readout value={item.value} /> : <AnimatedValue value={item.value} />}
            {item.note && <small>{item.note}</small>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** A horizontally scrollable, keyboard-reachable wrapper for a `.portal-table`. */
export function TableWrap({
  label,
  children,
  numbered = true,
}: {
  label: string
  children: ReactNode
  numbered?: boolean
}) {
  return (
    <div
      className="portal-table-wrap"
      data-numbered={numbered || undefined}
      tabIndex={0}
      role="region"
      aria-label={label}
    >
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
  active: 'Active',
}

export const statusLabel = (status: string) => STATUS_LABEL[status] ?? status

const TONE: Record<string, StatusTone> = {
  approved: 'ok',
  enrolled: 'ok',
  accepted: 'ok',
  confirmed: 'ok',
  resolved: 'ok',
  completed: 'ok',
  present: 'ok',
  certified: 'ok',
  active: 'ok',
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

/** The colour tone of a status, or undefined for neutral states such as drafts. */
export const statusTone = (status: string): StatusTone | undefined => TONE[status]

/** The label carries the meaning; colour only reinforces it. */
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const tone = TONE[status] ?? 'idle'
  const { user } = useSession()
  const staff = user?.role === 'faculty' || user?.role === 'admin'
  const path =
    status === 'slot_booked' || status === 'scheduled'
      ? 'M3 5h10v8H3zM3 7h10M5 3v3M11 3v3M6 10l1 1 3-2'
      : tone === 'ok'
        ? 'm3 8 3 3 7-7'
        : tone === 'stop'
          ? 'M3.8 3.8l8.4 8.4M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0'
          : status === 'applied' || status === 'submitted'
            ? 'M4 2h5l3 3v9H4zM9 2v4h3M6 9h4M6 11h3'
            : tone === 'wait'
              ? 'M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0M8 4v4l3 2'
              : 'M4 4h8v8H4z'
  return (
    <span className="portal-badge" data-status={status} data-tone={tone}>
      {staff && (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d={path}
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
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
  rows = 4,
  children,
}: {
  loading: boolean
  error: ApiError | null
  onRetry: () => void
  rows?: number
  children: ReactNode
}) {
  const { user } = useSession()
  const staff = user?.role === 'faculty' || user?.role === 'admin'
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
        {staff ? (
          <SkeletonRows rows={rows} />
        ) : (
          [0, 1, 2, 3].map((row) => <i key={row} aria-hidden="true" />)
        )}
      </div>
    )
  return children
}

/** Shared modal contract; the sheet variant keeps every Dialog prop and focus guarantee. */
export interface DialogProps {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
  variant?: 'dialog' | 'sheet'
}

/** Native modal with focus containment, Escape, inert background and opener focus restoration. */
export function Dialog({ title, open, onClose, children, variant = 'dialog' }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (!open) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    element.showModal()
    return () => {
      element.close()
      if (opener?.isConnected && !opener.closest('[inert]')) opener.focus({ preventScroll: true })
    }
  }, [open])
  return (
    <dialog
      ref={dialog}
      className="portal-dialog"
      data-variant={variant}
      aria-labelledby={id}
      // Escape is routed through React state, so `open` never disagrees with the element
      // (the native close event arrives a task later and could race a reopen).
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClose={(event) => {
        // Ignore a queued close from a previous effect if the dialog has already reopened.
        if (!event.currentTarget.open && open) onClose()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return
        const controls = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(
            'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter(
          (control) =>
            control.tabIndex >= 0 &&
            control.getClientRects().length > 0 &&
            !control.closest('[inert]'),
        )
        const first = controls[0]
        const last = controls.at(-1)
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }}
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

/** A right-hand paper seam using native modal isolation, focus containment, Escape and focus return. */
export function Sheet(props: Omit<DialogProps, 'variant'>) {
  return <Dialog {...props} variant="sheet" />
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
