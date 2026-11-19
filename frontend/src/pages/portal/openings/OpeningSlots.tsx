import { useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  Section,
  TableWrap,
  formatDateTime,
  useAction,
  useToast,
} from '../components/PortalShell'
import { modeLabel, type StaffDetail } from './types'

type Run = (work: () => Promise<unknown>, done?: string) => Promise<boolean>

function SlotForm({ base, onSaved }: { base: string; onSaved: () => void }) {
  const action = useAction()
  const [mode, setMode] = useState<'offline' | 'online'>('offline')
  const [place, setPlace] = useState('')
  const [start, setStart] = useState('')
  const [duration, setDuration] = useState('15')
  const [capacity, setCapacity] = useState('1')
  const [errors, setErrors] = useState<
    Partial<Record<'place' | 'start' | 'duration' | 'capacity', string>>
  >({})
  const { toast } = useToast()

  const summary =
    errors.place && errors.start
      ? ['Location and start are required.', errors.duration, errors.capacity]
          .filter(Boolean)
          .join(' ')
      : Object.values(errors).join(' ')

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const startTime = new Date(start)
    const next: typeof errors = {}
    if (!place.trim())
      next.place = `${mode === 'online' ? 'Meeting link' : 'Location'} is required.`
    if (Number.isNaN(startTime.getTime())) next.start = 'Start date and time are required.'
    if (!Number.isInteger(Number(duration)) || Number(duration) < 5 || Number(duration) > 240)
      next.duration = 'Minutes must be a whole number from 5 to 240.'
    if (!Number.isInteger(Number(capacity)) || Number(capacity) < 1 || Number(capacity) > 50)
      next.capacity = 'Capacity must be a whole number from 1 to 50.'
    setErrors(next)
    action.clear()
    const first = Object.keys(next)[0]
    if (first) return document.getElementById(`slot-${first}`)?.focus()
    const added = await action.run(() =>
      api(base, {
        method: 'POST',
        body: {
          mode,
          locationOrUrl: place.trim(),
          startTime: startTime.toISOString(),
          durationMinutes: Number(duration),
          capacity: Number(capacity),
        },
      }),
    )
    if (added) {
      toast('Interview slot saved.', { tone: 'success' })
      onSaved()
    }
  }

  return (
    <form className="portal-form" onSubmit={add} noValidate>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor="slot-mode">Mode</label>
          <select
            id="slot-mode"
            value={mode}
            onChange={(event) => setMode(event.target.value === 'online' ? 'online' : 'offline')}
          >
            <option value="offline">In person</option>
            <option value="online">Online</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="slot-place">{mode === 'online' ? 'Meeting link' : 'Location'}</label>
          <input
            id="slot-place"
            required
            aria-invalid={Boolean(errors.place)}
            aria-describedby={errors.place ? 'slot-place-error' : undefined}
            value={place}
            maxLength={300}
            onChange={(event) => setPlace(event.target.value)}
          />
          {errors.place && (
            <p className="field-error" id="slot-place-error">
              {errors.place}
            </p>
          )}
        </div>
      </div>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor="slot-start">Starts</label>
          <input
            id="slot-start"
            required
            aria-invalid={Boolean(errors.start)}
            aria-describedby={errors.start ? 'slot-start-error' : undefined}
            type="datetime-local"
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
          {errors.start && (
            <p className="field-error" id="slot-start-error">
              {errors.start}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="slot-duration">Minutes</label>
          <input
            id="slot-duration"
            required
            aria-invalid={Boolean(errors.duration)}
            aria-describedby={errors.duration ? 'slot-duration-error' : undefined}
            type="number"
            min={5}
            max={240}
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
          />
          {errors.duration && (
            <p className="field-error" id="slot-duration-error">
              {errors.duration}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="slot-capacity">Capacity</label>
          <input
            id="slot-capacity"
            required
            aria-invalid={Boolean(errors.capacity)}
            aria-describedby={errors.capacity ? 'slot-capacity-error' : undefined}
            type="number"
            min={1}
            max={50}
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
          />
          {errors.capacity && (
            <p className="field-error" id="slot-capacity-error">
              {errors.capacity}
            </p>
          )}
        </div>
      </div>
      <ActionMessage message={summary ? { tone: 'error', text: summary } : action.message} />
      <button className="portal-button is-primary" type="submit" disabled={action.busy}>
        Save slot
      </button>
    </form>
  )
}

/** Interview slots for an approved opening. Only slots without bookings can be removed. */
export default function OpeningSlots({
  detail,
  run,
  busy,
  reload,
}: {
  detail: StaffDetail
  run: Run
  busy: boolean
  reload: () => void
}) {
  const [adding, setAdding] = useState(false)
  const { project, slots } = detail
  const mentor = project.access === 'lead' || project.access === 'co_mentor'
  const base = `/api/faculty/projects/${project.id}/slots`
  return (
    <Section
      title="Interview slots"
      meta={`${slots.length} ${slots.length === 1 ? 'slot' : 'slots'}`}
      actions={
        mentor && (
          <button type="button" className="portal-button is-small" onClick={() => setAdding(true)}>
            Add slot
          </button>
        )
      }
    >
      {slots.length === 0 ? (
        <p className="portal-empty">No slots.</p>
      ) : (
        <TableWrap label="Interview slots">
          <table className="portal-table">
            <thead>
              <tr>
                <th scope="col">Starts</th>
                <th scope="col">Mode</th>
                <th scope="col">Place</th>
                <th scope="col">Minutes</th>
                <th scope="col">Booked</th>
                {mentor && <th scope="col">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {slots.map((slot) => (
                <tr key={slot.id}>
                  <th scope="row">{formatDateTime(slot.startTime)}</th>
                  <td>{modeLabel(slot.mode)}</td>
                  <td>{slot.locationOrUrl}</td>
                  <td className="is-number">{slot.durationMinutes}</td>
                  <td className="is-number">
                    {slot.bookedCount} / {slot.capacity}
                  </td>
                  {mentor && (
                    <td className="is-actions">
                      {slot.bookedCount === 0 && (
                        <button
                          type="button"
                          className="portal-button is-small is-danger"
                          disabled={busy}
                          aria-label={`Remove slot on ${formatDateTime(slot.startTime)}`}
                          onClick={() => run(() => api(`${base}/${slot.id}`, { method: 'DELETE' }))}
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      <Dialog title="Interview slot" open={adding} onClose={() => setAdding(false)}>
        <SlotForm
          base={base}
          onSaved={() => {
            setAdding(false)
            reload()
          }}
        />
      </Dialog>
    </Section>
  )
}
