import { useState } from 'react'
import type { FormEvent } from 'react'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { api } from '../../../utils/api'
import {
  ActionMessage,
  ackFlash,
  Dialog,
  formatDate,
  formatDateTime,
  formatTime,
  Loadable,
  PortalShell,
  Section,
  StatusBadge,
  TableWrap,
  Tabs,
  useAction,
  useTab,
  useToast,
} from '../components/PortalShell'
import MentorSelect from './MentorSelect'
import useFormValidation from '../support/useFormValidation'
import './programme.css'

const KINDS = [
  { id: 'workshop', label: 'Workshop' },
  { id: 'bootcamp', label: 'Bootcamp' },
  { id: 'demo_day', label: 'Demo day' },
  { id: 'other', label: 'Other' },
] as const

type EventKind = (typeof KINDS)[number]['id']

const PERIODS = ['upcoming', 'today', 'past'] as const
type Period = (typeof PERIODS)[number]

const PERIOD_LABEL: Record<Period, string> = { upcoming: 'Upcoming', today: 'Today', past: 'Past' }

interface ProgrammeEvent {
  id: string
  title: string
  kind: EventKind
  eventDate: string
  startTime: string
  endTime: string
  location: string
  mentorId: string | null
  mentorName: string | null
  period: Period
  registeredCount: number
  registered: boolean
  /** Admins manage every event; faculty only events they created or mentor. */
  canManage: boolean
}

interface RosterEntry {
  id: string
  name: string
  email: string
  role: string
  department: string | null
  registeredAt: string
}

type Open = { view: 'create' } | { view: 'edit' | 'roster'; eventId: string } | null

const kindLabel = (kind: EventKind) => KINDS.find((item) => item.id === kind)?.label ?? kind

function EventForm({
  event,
  onSaved,
  onChanged,
}: {
  event: ProgrammeEvent | null
  onSaved: () => void
  onChanged: () => void
}) {
  const { user } = useSession()
  const [title, setTitle] = useState(event?.title ?? '')
  const [kind, setKind] = useState<string>(event?.kind ?? 'workshop')
  const [eventDate, setEventDate] = useState(event?.eventDate ?? '')
  const [startTime, setStartTime] = useState(event?.startTime ?? '')
  const [endTime, setEndTime] = useState(event?.endTime ?? '')
  const [location, setLocation] = useState(event?.location ?? '')
  const [mentorId, setMentorId] = useState(event?.mentorId ?? '')
  const { busy, message, run } = useAction(onChanged)
  const { toast } = useToast()
  const validation = useFormValidation()
  const [submitted, setSubmitted] = useState(false)
  const invalidRange = Boolean(startTime && endTime && endTime <= startTime)

  const submit = async (submitted: FormEvent<HTMLFormElement>) => {
    submitted.preventDefault()
    if (!validation.validate(submitted.currentTarget)) return
    setSubmitted(true)
    if (invalidRange) {
      submitted.currentTarget.querySelector<HTMLInputElement>('#event-end')?.focus()
      return
    }
    const body = { title, kind, eventDate, startTime, endTime, location, mentorId }
    const saved = await run(() =>
      event
        ? api(`/api/events/${event.id}`, { method: 'PUT', body })
        : api('/api/events', { method: 'POST', body }),
    )
    if (saved) {
      if (event) ackFlash(document.getElementById(`programme-event-${event.id}`))
      toast(event ? 'Event saved.' : 'Event created.', { tone: 'success' })
      onSaved()
    }
  }

  return (
    <form
      className="portal-form programme-form"
      onSubmit={submit}
      noValidate
      onChange={validation.clear}
    >
      <div className="field">
        <label htmlFor="event-title">Title</label>
        <input
          id="event-title"
          {...validation.field('event-title')}
          value={title}
          required
          minLength={3}
          maxLength={160}
          onChange={(change) => setTitle(change.target.value)}
        />
      </div>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor="event-kind">Kind</label>
          <select id="event-kind" value={kind} onChange={(change) => setKind(change.target.value)}>
            {KINDS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="event-date">Date</label>
          <input
            id="event-date"
            {...validation.field('event-date')}
            type="date"
            required
            value={eventDate}
            onChange={(change) => setEventDate(change.target.value)}
          />
        </div>
      </div>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor="event-start">Start time</label>
          <input
            id="event-start"
            {...validation.field('event-start')}
            type="time"
            required
            value={startTime}
            onChange={(change) => setStartTime(change.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="event-end">End time</label>
          <input
            id="event-end"
            {...validation.field('event-end')}
            type="time"
            required
            value={endTime}
            aria-invalid={invalidRange || validation.field('event-end')['aria-invalid']}
            aria-describedby={
              invalidRange ? 'event-range-error' : validation.field('event-end')['aria-describedby']
            }
            onChange={(change) => setEndTime(change.target.value)}
          />
          {invalidRange && (
            <p
              id="event-range-error"
              className="field-error"
              role={submitted ? 'alert' : undefined}
            >
              End time must be after the start time.
            </p>
          )}
        </div>
      </div>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor="event-location">Location</label>
          <input
            id="event-location"
            value={location}
            maxLength={160}
            onChange={(change) => setLocation(change.target.value)}
          />
        </div>
        <MentorSelect
          label="Mentor"
          value={mentorId}
          onChange={setMentorId}
          onlyId={user?.role === 'faculty' ? user.id : undefined}
        />
      </div>
      {validation.message || <ActionMessage message={message} />}
      <div className="portal-actions programme-form-actions">
        <button type="submit" className="portal-button is-primary" disabled={busy}>
          {event ? 'Save event' : 'Create event'}
        </button>
        <button type="button" className="portal-button is-quiet" onClick={onSaved}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function Roster({ event }: { event: ProgrammeEvent }) {
  const { data, error, loading, reload } = useApi<{ roster: RosterEntry[] }>(
    `/api/events/${event.id}/roster`,
  )
  return (
    <>
      <p className="portal-meta">
        {formatDate(event.eventDate)}, {formatTime(event.startTime)} to {formatTime(event.endTime)}
      </p>
      <Loadable loading={loading} error={error} onRetry={reload}>
        {data && data.roster.length === 0 && <p className="portal-empty">No registrations.</p>}
        {data && data.roster.length > 0 && (
          <TableWrap label={`${event.title} roster`}>
            <table className="portal-table programme-roster">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Role</th>
                  <th scope="col">Department</th>
                  <th scope="col">Registered</th>
                </tr>
              </thead>
              <tbody>
                {data.roster.map((entry) => (
                  <tr key={entry.id}>
                    <th scope="row">
                      {entry.name}
                      <small>{entry.email}</small>
                    </th>
                    <td>{entry.role}</td>
                    <td>{entry.department ?? '—'}</td>
                    <td>{formatDateTime(entry.registeredAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Loadable>
    </>
  )
}

export default function EventsPage() {
  const { user } = useSession()
  const { data, error, loading, reload } = useApi<{ events: ProgrammeEvent[] }>('/api/events')
  const period = useTab(PERIODS, 'when')
  const [open, setOpen] = useState<Open>(null)
  const close = () => setOpen(null)
  const { busy, message, run } = useAction(reload)

  const isStaff = user?.role === 'admin' || user?.role === 'faculty'
  const events = data?.events ?? []
  const visible = events.filter((event) => event.period === period)
  // The API lists oldest first; the past reads better newest first.
  if (period === 'past') visible.reverse()
  const selected =
    open && 'eventId' in open ? events.find((item) => item.id === open.eventId) : null

  const setRegistration = (event: ProgrammeEvent) =>
    run(() =>
      api(`/api/events/${event.id}/register`, { method: event.registered ? 'DELETE' : 'POST' }),
    )

  return (
    <PortalShell
      title="Events"
      actions={
        isStaff ? (
          <button
            type="button"
            className="portal-button is-primary"
            onClick={() => setOpen({ view: 'create' })}
          >
            New event
          </button>
        ) : undefined
      }
    >
      <Section
        title="Event register"
        meta={data ? `${visible.length} / ${events.length}` : undefined}
      >
        <Tabs
          label="Event period"
          parameter="when"
          active={period}
          tabs={PERIODS.map((id) => ({
            id,
            label: PERIOD_LABEL[id],
            count: data ? events.filter((event) => event.period === id).length : undefined,
          }))}
        />
        <ActionMessage message={message} />
        <Loadable loading={loading} error={error} onRetry={reload}>
          {visible.length === 0 ? (
            <p className="portal-empty">No events.</p>
          ) : (
            <TableWrap label={`${PERIOD_LABEL[period]} events`}>
              <table className="portal-table programme-events">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Time</th>
                    <th scope="col">Event</th>
                    <th scope="col">Kind</th>
                    <th scope="col">Location</th>
                    <th scope="col">Mentor</th>
                    <th scope="col" className="is-number">
                      Registered
                    </th>
                    <th scope="col">Registration</th>
                    {isStaff && <th scope="col">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((event) => (
                    <tr key={event.id} id={`programme-event-${event.id}`}>
                      <td className="programme-date">{formatDate(event.eventDate)}</td>
                      <td className="programme-time">
                        {formatTime(event.startTime)} to {formatTime(event.endTime)}
                      </td>
                      <th scope="row">{event.title}</th>
                      <td>{kindLabel(event.kind)}</td>
                      <td>{event.location || '—'}</td>
                      <td>{event.mentorName ?? '—'}</td>
                      <td className="is-number">{event.registeredCount}</td>
                      <td className="is-actions">
                        {event.registered && <StatusBadge status="confirmed" label="Registered" />}
                        {event.period !== 'past' && (
                          <button
                            type="button"
                            className={`portal-button is-small${event.registered ? ' is-quiet' : ''}`}
                            disabled={busy}
                            aria-label={
                              event.registered
                                ? `Cancel registration for ${event.title}`
                                : `Register for ${event.title}`
                            }
                            onClick={() => setRegistration(event)}
                          >
                            {event.registered ? 'Cancel' : 'Register'}
                          </button>
                        )}
                        {event.period === 'past' && !event.registered && '—'}
                      </td>
                      {isStaff && (
                        <td className="is-actions">
                          {!event.canManage && '—'}
                          {event.canManage && (
                            <>
                              <button
                                type="button"
                                className="portal-button is-small"
                                aria-label={`Roster for ${event.title}`}
                                onClick={() => setOpen({ view: 'roster', eventId: event.id })}
                              >
                                Roster
                              </button>
                              <button
                                type="button"
                                className="portal-button is-small is-quiet"
                                aria-label={`Edit ${event.title}`}
                                onClick={() => setOpen({ view: 'edit', eventId: event.id })}
                              >
                                Edit
                              </button>
                            </>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Loadable>
      </Section>

      <Dialog title="New event" open={open?.view === 'create'} onClose={close}>
        <EventForm event={null} onSaved={close} onChanged={reload} />
      </Dialog>
      <Dialog
        title={selected ? `Edit ${selected.title}` : 'Edit event'}
        open={open?.view === 'edit' && Boolean(selected)}
        onClose={close}
      >
        {selected && <EventForm event={selected} onSaved={close} onChanged={reload} />}
      </Dialog>
      <Dialog
        title={selected ? `${selected.title} roster` : 'Roster'}
        open={open?.view === 'roster' && Boolean(selected)}
        onClose={close}
      >
        {selected && <Roster event={selected} />}
      </Dialog>
    </PortalShell>
  )
}
