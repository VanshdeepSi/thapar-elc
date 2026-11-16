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
  const [error, setError] = useState('')

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const startTime = new Date(start)
    if (!place.trim() || Number.isNaN(startTime.getTime()))
      return setError(`${mode === 'online' ? 'Meeting link' : 'Location'} and start are required.`)
    setError('')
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
    if (added) onSaved()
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
            value={place}
            maxLength={300}
            onChange={(event) => setPlace(event.target.value)}
          />
        </div>
      </div>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor="slot-start">Starts</label>
          <input
            id="slot-start"
            type="datetime-local"
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="slot-duration">Minutes</label>
          <input
            id="slot-duration"
            type="number"
            min={5}
            max={240}
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="slot-capacity">Capacity</label>
          <input
            id="slot-capacity"
            type="number"
            min={1}
            max={50}
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
          />
        </div>
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <ActionMessage message={action.message} />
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
