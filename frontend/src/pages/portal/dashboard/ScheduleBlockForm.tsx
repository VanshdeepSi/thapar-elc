import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../../utils/api'
import { ActionMessage, useAction } from '../components/PortalShell'
import { WEEKDAYS, type TimetableBlock } from './ScheduleTypes'

import { requiredErrors, useFormValidation } from './FormValidation'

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
  const validation = useFormValidation()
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
    if (
      !validation.validate(event.currentTarget, {
        ...requiredErrors(event.currentTarget),
        endTime: !endTime
          ? 'End time is required.'
          : startTime && endTime <= startTime
            ? 'End time must be after the start time.'
            : '',
      })
    )
      return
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
    <form
      className="portal-form dashboard-form"
      onSubmit={save}
      noValidate
      onInput={(event) => {
        const target = event.target
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLSelectElement ||
          target instanceof HTMLTextAreaElement
        )
          validation.clear(target.name)
      }}
    >
      <ActionMessage message={validation.message ?? message} />
      <div className="field">
        <label htmlFor={`${id}-title`}>Title</label>
        <input
          {...validation.props('title')}
          id={`${id}-title`}
          required
          minLength={3}
          maxLength={160}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        {validation.error('title')}
      </div>
      <div className="portal-form-row dashboard-form-time">
        <div className="field">
          <label htmlFor={`${id}-day`}>Day</label>
          <select
            {...validation.props('weekday')}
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
          {validation.error('weekday')}
        </div>
        <div className="field">
          <label htmlFor={`${id}-start`}>Start time</label>
          <input
            {...validation.props('startTime')}
            id={`${id}-start`}
            type="time"
            required
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
          />
          {validation.error('startTime')}
        </div>
        <div className="field">
          <label htmlFor={`${id}-end`}>End time</label>
          <input
            {...validation.props('endTime')}
            id={`${id}-end`}
            type="time"
            required
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
          />
          {validation.error('endTime')}
        </div>
      </div>
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor={`${id}-location`}>Location</label>
          <input
            {...validation.props('location')}
            id={`${id}-location`}
            maxLength={160}
            value={location}
            onChange={(event) => setLocation(event.target.value)}
          />
          {validation.error('location')}
        </div>
        <div className="field">
          <label htmlFor={`${id}-cohort`}>Cohort</label>
          <input
            {...validation.props('cohort')}
            id={`${id}-cohort`}
            maxLength={120}
            value={cohort}
            onChange={(event) => setCohort(event.target.value)}
          />
          {validation.error('cohort')}
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-mentor`}>Mentor</label>
        <select
          {...validation.props('mentorId')}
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
        {validation.error('mentorId')}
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
