import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../../utils/api'
import { ActionMessage, useAction } from '../components/PortalShell'
import { WEEKDAYS, type TimetableBlock } from './ScheduleTypes'

/** Adds a weekly timetable block, or edits or removes `block`. Admins only. */
export default function ScheduleBlockForm({
  block,
  mentors,
  onSaved,
  onReload,
}: {
  block?: TimetableBlock
  mentors: { id: string; name: string }[]
  onSaved: (message: string) => void
  onReload: () => void
}) {
  const id = useId()
  const [weekday, setWeekday] = useState(block?.weekday ?? 1)
  const [startTime, setStartTime] = useState(block?.startTime ?? '')
  const [endTime, setEndTime] = useState(block?.endTime ?? '')
  const [title, setTitle] = useState(block?.title ?? '')
  const [location, setLocation] = useState(block?.location ?? '')
  const [mentorId, setMentorId] = useState(block?.mentorId ?? '')
  const [cohort, setCohort] = useState(block?.cohort ?? '')
  const { busy, message, run } = useAction(onReload)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = { weekday, startTime, endTime, title, location, mentorId, cohort }
    const saved = await run(() =>
      block
        ? api(`/api/timetable/${block.id}`, { method: 'PUT', body })
        : api('/api/timetable', { method: 'POST', body }),
    )
    if (saved) onSaved(block ? 'Block updated.' : 'Block added.')
  }

  async function remove() {
    if (!block) return
    const removed = await run(() => api(`/api/timetable/${block.id}`, { method: 'DELETE' }))
    if (removed) onSaved('Block deleted.')
  }

  return (
    <form className="portal-form" onSubmit={save}>
      <ActionMessage message={message} />
      <div className="field">
        <label htmlFor={`${id}-title`}>Title</label>
        <input
          id={`${id}-title`}
          required
          minLength={3}
          maxLength={160}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor={`${id}-day`}>Day</label>
          <select
            id={`${id}-day`}
            value={weekday}
            onChange={(event) => setWeekday(Number(event.target.value))}
          >
            {WEEKDAYS.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${id}-start`}>Start time</label>
          <input
            id={`${id}-start`}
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
            type="time"
            required
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
          />
        </div>
      </div>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor={`${id}-location`}>Location</label>
          <input
            id={`${id}-location`}
            maxLength={160}
            value={location}
            onChange={(event) => setLocation(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-cohort`}>Cohort</label>
          <input
            id={`${id}-cohort`}
            maxLength={120}
            value={cohort}
            onChange={(event) => setCohort(event.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-mentor`}>Mentor</label>
        <select
          id={`${id}-mentor`}
          value={mentorId}
          onChange={(event) => setMentorId(event.target.value)}
        >
          <option value="">None</option>
          {mentors.map((mentor) => (
            <option key={mentor.id} value={mentor.id}>
              {mentor.name}
            </option>
          ))}
        </select>
      </div>
      <div className="portal-actions">
        <button type="submit" className="portal-button is-primary" disabled={busy}>
          {block ? 'Save' : 'Add block'}
        </button>
        {block && (
          <button
            type="button"
            className="portal-button is-danger"
            disabled={busy}
            onClick={remove}
            aria-label={`Delete ${block.title}`}
          >
            Delete
          </button>
        )}
      </div>
    </form>
  )
}
