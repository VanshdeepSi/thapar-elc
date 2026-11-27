import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../../utils/api'
import { ActionMessage, useAction } from '../components/PortalShell'
import type { MeetingPerson } from './ScheduleTypes'

import { requiredErrors, useFormValidation } from './FormValidation'

/** The current minute as a `datetime-local` value. */
function localNow() {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return (
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` +
    `T${pad(now.getHours())}:${pad(now.getMinutes())}`
  )
}

/** Schedules a review meeting. A student picks a faculty member; a mentor picks a student. */
export default function MeetingForm({
  asStudent,
  people,
  onSaved,
  onReload,
}: {
  asStudent: boolean
  people: MeetingPerson[]
  onSaved: (message: string) => void
  onReload: () => void
}) {
  const id = useId()
  const validation = useFormValidation()
  const [personId, setPersonId] = useState(people[0]?.id ?? '')
  const [projectId, setProjectId] = useState('')
  const [when, setWhen] = useState('')
  const [agenda, setAgenda] = useState('')
  const { busy, message, run } = useAction(onReload)
  const openings = people.find((person) => person.id === personId)?.openings ?? []

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !validation.validate(event.currentTarget, {
        ...requiredErrors(event.currentTarget),
        when: !when
          ? 'Date and time are required.'
          : new Date(when).getTime() <= Date.now()
            ? 'Date and time must be in the future.'
            : '',
      })
    )
      return
    const scheduled = new Date(when)
    const saved = await run(() =>
      api('/api/meetings', {
        method: 'POST',
        body: {
          [asStudent ? 'facultyId' : 'studentId']: personId,
          scheduledAt: Number.isNaN(scheduled.getTime()) ? '' : scheduled.toISOString(),
          agenda,
          projectId: projectId || undefined,
        },
      }),
    )
    if (saved) onSaved('Meeting scheduled.')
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
      <div className="portal-form-row">
        <div className="field">
          <label htmlFor={`${id}-person`}>{asStudent ? 'Faculty' : 'Student'}</label>
          <select
            {...validation.props('personId')}
            id={`${id}-person`}
            required
            value={personId}
            onChange={(event) => {
              setPersonId(event.target.value)
              setProjectId('')
            }}
          >
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
          {validation.error('personId')}
        </div>
        <div className="field">
          <label htmlFor={`${id}-opening`}>Opening</label>
          <select
            {...validation.props('projectId')}
            id={`${id}-opening`}
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="">None</option>
            {openings.map((opening) => (
              <option key={opening.id} value={opening.id}>
                {opening.title}
              </option>
            ))}
          </select>
          {validation.error('projectId')}
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-when`}>Date and time</label>
        <input
          {...validation.props('when')}
          id={`${id}-when`}
          type="datetime-local"
          required
          min={localNow()}
          value={when}
          onChange={(event) => setWhen(event.target.value)}
        />
        {validation.error('when')}
      </div>
      <div className="field">
        <label htmlFor={`${id}-agenda`}>Agenda</label>
        <textarea
          {...validation.props('agenda')}
          id={`${id}-agenda`}
          rows={3}
          required
          minLength={3}
          maxLength={500}
          value={agenda}
          onChange={(event) => setAgenda(event.target.value)}
        />
        {validation.error('agenda')}
      </div>
      <div className="portal-actions">
        <button type="submit" className="portal-button is-primary" disabled={busy}>
          {asStudent ? 'Request meeting' : 'Schedule meeting'}
        </button>
      </div>
    </form>
  )
}
