import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../../utils/api'
import { ActionMessage, formatDate, useAction } from '../components/PortalShell'
import type { LabSession, RosterOpening } from './AttendanceTypes'
import { requiredErrors, useFormValidation } from './FormValidation'

const today = () => {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Logs a new lab session, or corrects or removes `session`. */
export default function AttendanceSessionForm({
  session,
  openings,
  onSaved,
  onReload,
}: {
  session?: LabSession
  openings: RosterOpening[]
  onSaved: (message: string) => void
  onReload: () => void
}) {
  const id = useId()
  const validation = useFormValidation()
  const [projectId, setProjectId] = useState(session?.projectId ?? openings[0]?.id ?? '')
  const students = openings.find((opening) => opening.id === projectId)?.students ?? []
  const [studentId, setStudentId] = useState(session?.studentId ?? students[0]?.id ?? '')
  const [date, setDate] = useState(session?.date ?? today())
  const [hours, setHours] = useState(session && session.hours > 0 ? String(session.hours) : '')
  const [status, setStatus] = useState<LabSession['status']>(session?.status ?? 'present')
  const [notes, setNotes] = useState(session?.notes ?? '')
  const { busy, message, run } = useAction(onReload)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !validation.validate(event.currentTarget, {
        ...requiredErrors(event.currentTarget),
        date: !date ? 'Date is required.' : date > today() ? 'Date cannot be in the future.' : '',
        hours:
          status === 'present' && (!hours || Number(hours) < 0.25 || Number(hours) > 12)
            ? 'Hours must be a number from 0.25 to 12.'
            : status === 'present' && !Number.isInteger(Number(hours) * 4)
              ? 'Hours must be in quarter hours.'
              : '',
      })
    )
      return
    const body = { date, status, notes, hours: status === 'present' ? Number(hours) : 0 }
    const saved = await run(() =>
      session
        ? api(`/api/attendance/${session.id}`, { method: 'PUT', body })
        : api('/api/attendance', { method: 'POST', body: { ...body, projectId, studentId } }),
    )
    if (saved) onSaved(session ? 'Session updated.' : 'Session logged.')
  }

  async function remove() {
    if (!session) return
    const removed = await run(() => api(`/api/attendance/${session.id}`, { method: 'DELETE' }))
    if (removed) onSaved('Session deleted.')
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
      {session ? (
        <dl className="portal-facts">
          <div>
            <dt>Student</dt>
            <dd>{session.studentName}</dd>
          </div>
          <div>
            <dt>Opening</dt>
            <dd>{session.projectTitle}</dd>
          </div>
        </dl>
      ) : (
        <div className="portal-form-row">
          <div className="field">
            <label htmlFor={`${id}-opening`}>Opening</label>
            <select
              {...validation.props('projectId')}
              id={`${id}-opening`}
              required
              value={projectId}
              onChange={(event) => {
                setProjectId(event.target.value)
                setStudentId(
                  openings.find((opening) => opening.id === event.target.value)?.students[0]?.id ??
                    '',
                )
              }}
            >
              {openings.map((opening) => (
                <option key={opening.id} value={opening.id}>
                  {opening.title}
                </option>
              ))}
            </select>
            {validation.error('projectId')}
          </div>
          <div className="field">
            <label htmlFor={`${id}-student`}>Student</label>
            <select
              {...validation.props('studentId')}
              id={`${id}-student`}
              required
              value={studentId}
              onChange={(event) => setStudentId(event.target.value)}
            >
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name}
                </option>
              ))}
            </select>
            {validation.error('studentId')}
          </div>
        </div>
      )}
      <div className="portal-form-row dashboard-form-time">
        <div className="field">
          <label htmlFor={`${id}-date`}>Date</label>
          <input
            {...validation.props('date')}
            id={`${id}-date`}
            type="date"
            required
            max={today()}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
          {validation.error('date')}
        </div>
        <div className="field">
          <label htmlFor={`${id}-status`}>Status</label>
          <select
            {...validation.props('status')}
            id={`${id}-status`}
            value={status}
            onChange={(event) => {
              validation.clear('hours')
              setStatus(event.target.value === 'absent' ? 'absent' : 'present')
            }}
          >
            <option value="present">Present</option>
            <option value="absent">Absent</option>
          </select>
          {validation.error('status')}
        </div>
        <div className="field">
          <label htmlFor={`${id}-hours`}>Hours</label>
          <input
            {...validation.props('hours')}
            id={`${id}-hours`}
            type="number"
            inputMode="decimal"
            min={0.25}
            max={12}
            step={0.25}
            required={status === 'present'}
            disabled={status === 'absent'}
            value={status === 'absent' ? '' : hours}
            onChange={(event) => setHours(event.target.value)}
          />
          {validation.error('hours')}
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-notes`}>Notes</label>
        <textarea
          {...validation.props('notes')}
          id={`${id}-notes`}
          rows={3}
          maxLength={500}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
        {validation.error('notes')}
      </div>
      <div className="portal-actions">
        <button type="submit" className="portal-button is-primary" disabled={busy}>
          {session ? 'Save' : 'Log session'}
        </button>
        {session && (
          <button
            type="button"
            className="portal-button is-danger"
            disabled={busy}
            onClick={remove}
            aria-label={`Delete session for ${session.studentName} on ${formatDate(session.date)}`}
          >
            Delete
          </button>
        )}
      </div>
    </form>
  )
}
