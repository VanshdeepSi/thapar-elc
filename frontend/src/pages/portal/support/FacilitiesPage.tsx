import { useCallback, useId, useState } from 'react'
import type { FormEvent } from 'react'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { api } from '../../../utils/api'
import {
  ActionMessage,
  ackFlash,
  Dialog,
  Loadable,
  PortalShell,
  Section,
  StatusBadge,
  TableWrap,
  Tabs,
  formatDate,
  formatTime,
  useAction,
  useTab,
  useToast,
} from '../components/PortalShell'
import './support.css'
import useFormValidation from './useFormValidation'

interface Facility {
  id: string
  name: string
  capacity: string
  equipment: string
  location: string
  isActive: boolean
  upcomingBookings: number
}

interface Booking {
  id: string
  facilityId: string
  facilityName: string
  date: string
  startTime: string
  endTime: string
  purpose: string
  status: 'confirmed' | 'released'
  userId: string
  userName: string
  mine: boolean
  canRelease: boolean
}

const SCOPES = ['upcoming', 'mine', 'all'] as const

/** Today's date in the browser's time zone as 'YYYY-MM-DD'. */
function today() {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export default function FacilitiesPage() {
  const { user } = useSession()
  const isAdmin = user?.role === 'admin'
  const scope = useTab(SCOPES, 'bookings')
  const facilities = useApi<Facility[]>('/api/facilities')
  const bookings = useApi<Booking[]>(`/api/facility-bookings?scope=${scope}`)
  const reloadFacilities = facilities.reload
  const reloadBookings = bookings.reload
  const reloadAll = useCallback(() => {
    reloadFacilities()
    reloadBookings()
  }, [reloadFacilities, reloadBookings])
  const release = useAction(reloadAll)
  const [booking, setBooking] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  const list = facilities.data ?? []
  const find = (id: string | null) => list.find((item) => item.id === id) ?? null
  const toBook = find(booking)
  const toEdit = find(editing)

  return (
    <PortalShell
      title="Facilities"
      meta={
        facilities.data
          ? `${list.length} ${list.length === 1 ? 'facility' : 'facilities'}`
          : undefined
      }
      actions={
        isAdmin && (
          <button
            type="button"
            className="portal-button is-primary"
            onClick={() => setCreating(true)}
          >
            New facility
          </button>
        )
      }
    >
      <Loadable loading={facilities.loading} error={facilities.error} onRetry={facilities.reload}>
        {list.length ? (
          <TableWrap label="Facilities">
            <table className="portal-table support-facilities-ledger">
              <thead>
                <tr>
                  <th scope="col">Facility</th>
                  <th scope="col">Capacity</th>
                  <th scope="col">Equipment</th>
                  <th scope="col">Location</th>
                  <th scope="col" className="is-number">
                    Upcoming
                  </th>
                  {isAdmin && <th scope="col">Status</th>}
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((facility) => (
                  <tr key={facility.id} id={`support-facility-${facility.id}`}>
                    <th scope="row">{facility.name}</th>
                    <td>{facility.capacity || '—'}</td>
                    <td>{facility.equipment || '—'}</td>
                    <td>{facility.location || '—'}</td>
                    <td className="is-number">{facility.upcomingBookings}</td>
                    {isAdmin && (
                      <td>
                        <StatusBadge
                          status={facility.isActive ? 'confirmed' : 'closed'}
                          label={facility.isActive ? 'Bookable' : 'Closed'}
                        />
                      </td>
                    )}
                    <td className="is-actions">
                      <button
                        type="button"
                        className="portal-button is-small is-primary"
                        aria-label={`Book ${facility.name}`}
                        disabled={!facility.isActive}
                        onClick={() => setBooking(facility.id)}
                      >
                        Book
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          className="portal-button is-small"
                          aria-label={`Edit ${facility.name}`}
                          onClick={() => setEditing(facility.id)}
                        >
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        ) : (
          <p className="portal-empty">No facilities.</p>
        )}
      </Loadable>

      <Section
        title="Bookings"
        meta={
          bookings.data
            ? `${bookings.data.length} ${bookings.data.length === 1 ? 'booking' : 'bookings'}`
            : undefined
        }
      >
        <Tabs
          label="Bookings shown"
          parameter="bookings"
          active={scope}
          tabs={[
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'mine', label: 'Mine' },
            { id: 'all', label: 'All' },
          ]}
        />
        <ActionMessage message={release.message} />
        <Loadable loading={bookings.loading} error={bookings.error} onRetry={bookings.reload}>
          {bookings.data?.length ? (
            <TableWrap label="Bookings ledger">
              <table className="portal-table support-bookings-ledger">
                <thead>
                  <tr>
                    <th scope="col">Facility</th>
                    <th scope="col">Date</th>
                    <th scope="col">Time</th>
                    <th scope="col">Booked by</th>
                    <th scope="col">Purpose</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.data.map((item) => (
                    <tr key={item.id} id={`support-booking-${item.id}`}>
                      <th scope="row">{item.facilityName}</th>
                      <td>{formatDate(item.date)}</td>
                      <td>
                        {formatTime(item.startTime)} – {formatTime(item.endTime)}
                      </td>
                      <td>
                        {item.userName}
                        {item.mine && <small>You</small>}
                      </td>
                      <td>
                        <span className="support-clip">{item.purpose}</span>
                      </td>
                      <td>
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="is-actions">
                        {item.canRelease ? (
                          <button
                            type="button"
                            className="portal-button is-small is-danger"
                            aria-label={`Release ${item.facilityName}, ${formatDate(item.date)} ${formatTime(item.startTime)}, ${item.userName}`}
                            disabled={release.busy}
                            onClick={async () => {
                              const released = await release.run(
                                () =>
                                  api(`/api/facility-bookings/${item.id}/release`, {
                                    method: 'POST',
                                  }),
                                'Booking released.',
                              )
                              if (released)
                                ackFlash(document.getElementById(`support-booking-${item.id}`))
                            }}
                          >
                            Release
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          ) : (
            <p className="portal-empty">No bookings.</p>
          )}
        </Loadable>
      </Section>

      <Dialog
        title={toBook ? `Book ${toBook.name}` : 'Book'}
        open={Boolean(toBook)}
        onClose={() => setBooking(null)}
      >
        {toBook && (
          <BookingForm facility={toBook} onDone={reloadAll} onClose={() => setBooking(null)} />
        )}
      </Dialog>
      <Dialog title="New facility" open={creating} onClose={() => setCreating(false)}>
        <FacilityForm facility={null} onDone={reloadAll} onClose={() => setCreating(false)} />
      </Dialog>
      <Dialog
        title={toEdit ? `Edit ${toEdit.name}` : 'Edit'}
        open={Boolean(toEdit)}
        onClose={() => setEditing(null)}
      >
        {toEdit && (
          <FacilityForm facility={toEdit} onDone={reloadAll} onClose={() => setEditing(null)} />
        )}
      </Dialog>
    </PortalShell>
  )
}

function BookingForm({
  facility,
  onDone,
  onClose,
}: {
  facility: Facility
  onDone: () => void
  onClose: () => void
}) {
  const id = useId()
  const action = useAction(onDone)
  const { toast } = useToast()
  const [date, setDate] = useState(today)
  const [startTime, setStartTime] = useState('10:00')
  const [endTime, setEndTime] = useState('11:00')
  const [purpose, setPurpose] = useState('')
  const invalidRange = endTime <= startTime
  const validation = useFormValidation()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validation.validate(event.currentTarget)) return
    if (invalidRange) return
    const booked = await action.run(() =>
      api(`/api/facilities/${facility.id}/bookings`, {
        method: 'POST',
        body: { date, startTime, endTime, purpose },
      }),
    )
    if (booked) {
      toast('Booking confirmed.', { tone: 'success' })
      onClose()
    }
  }

  return (
    <form
      className="portal-form support-booking-form"
      onSubmit={submit}
      noValidate
      onChange={validation.clear}
    >
      {validation.message || <ActionMessage message={action.message} />}
      <dl className="portal-facts support-booking-context">
        <div>
          <dt>Capacity</dt>
          <dd>{facility.capacity || '—'}</dd>
        </div>
        <div>
          <dt>Location</dt>
          <dd>{facility.location || '—'}</dd>
        </div>
      </dl>
      <div className="field">
        <label htmlFor={`${id}-date`}>Date</label>
        <input
          id={`${id}-date`}
          {...validation.field(`${id}-date`)}
          type="date"
          required
          min={today()}
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </div>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor={`${id}-start`}>Start time</label>
          <input
            id={`${id}-start`}
            {...validation.field(`${id}-start`)}
            type="time"
            required
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-end`}>End time</label>
          <input
            id={`${id}-end`}
            {...validation.field(`${id}-end`)}
            type="time"
            required
            value={endTime}
            aria-invalid={invalidRange || validation.field(`${id}-end`)['aria-invalid']}
            aria-describedby={
              invalidRange ? `${id}-range` : validation.field(`${id}-end`)['aria-describedby']
            }
            onChange={(event) => setEndTime(event.target.value)}
          />
          {invalidRange && (
            <p className="field-error" id={`${id}-range`}>
              End time must be after the start time.
            </p>
          )}
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-purpose`}>Purpose</label>
        <textarea
          id={`${id}-purpose`}
          {...validation.field(`${id}-purpose`)}
          rows={3}
          required
          minLength={5}
          maxLength={300}
          value={purpose}
          onChange={(event) => setPurpose(event.target.value)}
        />
      </div>
      <div className="portal-actions">
        <button type="submit" className="portal-button is-primary" disabled={action.busy}>
          {action.busy ? 'Booking…' : 'Book'}
        </button>
        <button type="button" className="portal-button is-quiet" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function FacilityForm({
  facility,
  onDone,
  onClose,
}: {
  facility: Facility | null
  onDone: () => void
  onClose: () => void
}) {
  const id = useId()
  const action = useAction(onDone)
  const { toast } = useToast()
  const [name, setName] = useState(facility?.name ?? '')
  const [capacity, setCapacity] = useState(facility?.capacity ?? '')
  const [equipment, setEquipment] = useState(facility?.equipment ?? '')
  const [location, setLocation] = useState(facility?.location ?? '')
  const [isActive, setIsActive] = useState(facility?.isActive ?? true)
  const validation = useFormValidation()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validation.validate(event.currentTarget)) return
    const saved = await action.run(() =>
      api(facility ? `/api/facilities/${facility.id}` : '/api/facilities', {
        method: facility ? 'PUT' : 'POST',
        body: { name, capacity, equipment, location, isActive },
      }),
    )
    if (saved) {
      if (facility) ackFlash(document.getElementById(`support-facility-${facility.id}`))
      toast(facility ? 'Facility saved.' : 'Facility created.', { tone: 'success' })
      onClose()
    }
  }

  return (
    <form className="portal-form" onSubmit={submit} noValidate onChange={validation.clear}>
      {validation.message || <ActionMessage message={action.message} />}
      <div className="field">
        <label htmlFor={`${id}-name`}>Name</label>
        <input
          id={`${id}-name`}
          {...validation.field(`${id}-name`)}
          type="text"
          required
          minLength={3}
          maxLength={120}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor={`${id}-capacity`}>Capacity</label>
          <input
            id={`${id}-capacity`}
            type="text"
            maxLength={80}
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-location`}>Location</label>
          <input
            id={`${id}-location`}
            type="text"
            maxLength={120}
            value={location}
            onChange={(event) => setLocation(event.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-equipment`}>Equipment</label>
        <textarea
          id={`${id}-equipment`}
          rows={3}
          maxLength={400}
          value={equipment}
          onChange={(event) => setEquipment(event.target.value)}
        />
      </div>
      <label className="portal-check-line">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(event) => setIsActive(event.target.checked)}
        />
        Bookable
      </label>
      <div className="portal-actions">
        <button type="submit" className="portal-button is-primary" disabled={action.busy}>
          {action.busy ? 'Saving…' : facility ? 'Save' : 'Create facility'}
        </button>
        <button type="button" className="portal-button is-quiet" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  )
}
