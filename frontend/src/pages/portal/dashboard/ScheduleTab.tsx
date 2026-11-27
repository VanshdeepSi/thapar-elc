import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { api } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  Loadable,
  Notice,
  Segmented,
  ackFlash,
  useToast,
  Section,
  StatusBadge,
  TableWrap,
  formatDateTime,
  formatTime,
  useAction,
} from '../components/PortalShell'
import MeetingForm from './MeetingForm'
import ScheduleBlockForm from './ScheduleBlockForm'
import WeekGrid from './WeekGrid'
import DashboardReadouts from './DashboardReadouts'
import { hoursLabel } from './AttendanceTypes'
import {
  WEEKDAYS,
  type Meeting,
  type MeetingPerson,
  type MeetingStatus,
  type Timetable,
  type TimetableBlock,
} from './ScheduleTypes'

const MEETING_FILTERS = [
  { id: '', label: 'All' },
  { id: 'scheduled', label: 'Scheduled', tone: 'wait' },
  { id: 'completed', label: 'Completed', tone: 'ok' },
  { id: 'cancelled', label: 'Cancelled', tone: 'stop' },
] as const

function TimetableSection({ admin }: { admin: boolean }) {
  const [showWeek, setShowWeek] = useState(false)
  const week = useApi<Timetable>('/api/timetable')
  const [editing, setEditing] = useState<TimetableBlock | 'new' | null>(null)
  const { toast } = useToast()
  const { user } = useSession()
  const staff = user?.role !== 'student'
  const blocks = week.data?.blocks ?? []

  const duration = (time: string) => {
    const [hour, minute] = time.split(':').map(Number)
    return hour + minute / 60
  }
  return (
    <>
      {staff && !week.error && (
        <DashboardReadouts
          loading={week.loading}
          items={[
            { label: 'Weekly blocks', value: blocks.length },
            {
              label: 'Scheduled hours',
              value: hoursLabel(
                blocks.reduce(
                  (sum, block) => sum + duration(block.endTime) - duration(block.startTime),
                  0,
                ),
              ),
            },
            {
              label: 'Mentors',
              value: new Set(blocks.flatMap((block) => (block.mentorId ? [block.mentorId] : [])))
                .size,
            },
            {
              label: 'Active days',
              value: new Set(blocks.map((block) => block.weekday)).size,
            },
          ]}
        />
      )}
      <Section
        title="Timetable"
        meta={week.data?.cycle?.name}
        actions={
          admin && (
            <button
              type="button"
              className="portal-button is-primary"
              disabled={!week.data?.cycle}
              onClick={() => {
                setEditing('new')
              }}
            >
              Add block
            </button>
          )
        }
      >
        <Loadable loading={week.loading} error={week.error} onRetry={week.reload}>
          {blocks.length === 0 ? (
            <p className="portal-empty">No timetable blocks.</p>
          ) : (
            <>
              {staff && (
                <>
                  <div className="dashboard-phone-agenda">
                    <button
                      type="button"
                      className="portal-button is-small"
                      aria-expanded={showWeek}
                      aria-controls="staff-week"
                      onClick={() => setShowWeek(!showWeek)}
                    >
                      {showWeek ? 'Show day agenda' : 'Show weekly grid'}
                    </button>
                    {!showWeek &&
                      WEEKDAYS.map((day, index) => {
                        const sessions = blocks
                          .filter((block) => block.weekday === index + 1)
                          .sort((a, b) => a.startTime.localeCompare(b.startTime))
                        return sessions.length ? (
                          <section key={day} className="dashboard-agenda-day">
                            <h3>{day}</h3>
                            <ul>
                              {sessions.map((block) => (
                                <li key={block.id}>
                                  <span>
                                    {formatTime(block.startTime)} – {formatTime(block.endTime)}
                                  </span>
                                  <strong>{block.title}</strong>
                                  <span>
                                    {[block.location, block.mentorName, block.cohort]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </span>
                                  {admin && (
                                    <button
                                      type="button"
                                      className="portal-button is-small"
                                      aria-label={`Edit ${block.title}`}
                                      onClick={() => setEditing(block)}
                                    >
                                      Edit
                                    </button>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </section>
                        ) : null
                      })}
                  </div>
                  <div
                    id="staff-week"
                    className="dashboard-staff-week"
                    data-visible={showWeek || undefined}
                  >
                    <WeekGrid blocks={blocks} />
                  </div>
                </>
              )}
              <TableWrap label="Timetable">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th scope="col">Day</th>
                      <th scope="col">Time</th>
                      <th scope="col">Session</th>
                      <th scope="col">Location</th>
                      <th scope="col">Mentor</th>
                      <th scope="col">Cohort</th>
                      {admin && <th scope="col">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {blocks.map((block) => (
                      <tr key={block.id} data-block-id={block.id}>
                        <th scope="row">{WEEKDAYS[block.weekday - 1]}</th>
                        <td>
                          {formatTime(block.startTime)} – {formatTime(block.endTime)}
                        </td>
                        <td>{block.title}</td>
                        <td>{block.location || '—'}</td>
                        <td>{block.mentorName ?? '—'}</td>
                        <td>{block.cohort || '—'}</td>
                        {admin && (
                          <td className="is-actions">
                            <button
                              type="button"
                              className="portal-button is-small"
                              aria-label={`Edit ${block.title}`}
                              onClick={() => {
                                setEditing(block)
                              }}
                            >
                              Edit
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            </>
          )}
        </Loadable>
        <Dialog
          title={editing === 'new' ? 'Add block' : 'Edit block'}
          open={editing !== null}
          onClose={() => setEditing(null)}
        >
          {editing !== null && (
            <ScheduleBlockForm
              block={editing === 'new' ? undefined : editing}
              mentors={week.data?.mentors ?? []}
              onReload={week.reload}
              onSaved={(message) => {
                if (editing && editing !== 'new') {
                  ackFlash(document.querySelector<HTMLElement>(`[data-block-id="${editing.id}"]`))
                }
                setEditing(null)
                toast(message)
              }}
            />
          )}
        </Dialog>
      </Section>
    </>
  )
}

function MeetingsSection({ role }: { role: 'student' | 'faculty' | 'admin' }) {
  const list = useApi<{ meetings: Meeting[]; people: MeetingPerson[] }>('/api/meetings')
  const [parameters, setParameters] = useSearchParams()
  const [creating, setCreating] = useState(false)
  const { busy, message, run, clear } = useAction(list.reload)
  const [saved, setSaved] = useState('')
  const asStudent = role === 'student'
  const { toast } = useToast()

  const filter = parameters.get('meetings') ?? ''
  const meetings = list.data?.meetings ?? []
  const rows = meetings.filter((meeting) => !filter || meeting.status === filter)
  const people = list.data?.people ?? []

  function setFilter(value: string) {
    // Read the live URL: router state can lag behind a filter changed a moment ago.
    const next = new URLSearchParams(window.location.search)
    if (value) next.set('meetings', value)
    else next.delete('meetings')
    setParameters(next, { replace: true })
  }

  /** "Asha Rao and Dr Mehta on 12 Nov 2026, 3:00 pm": names the meeting for its buttons. */
  const subject = (meeting: Meeting) =>
    `${meeting.studentName} and ${meeting.facultyName} on ${formatDateTime(meeting.scheduledAt)}`

  async function change(
    meeting: Meeting,
    status: Exclude<MeetingStatus, 'scheduled'>,
    row: HTMLElement | null,
  ) {
    setSaved('')
    const changed = await run(
      () => api(`/api/meetings/${meeting.id}/status`, { method: 'POST', body: { status } }),
      asStudent
        ? status === 'completed'
          ? 'Meeting completed.'
          : 'Meeting cancelled.'
        : undefined,
    )
    if (changed && !asStudent) {
      ackFlash(row)
      toast(status === 'completed' ? 'Meeting completed.' : 'Meeting cancelled.')
    }
  }

  return (
    <Section
      title="Meetings"
      meta={list.data ? `${meetings.length} total` : undefined}
      actions={
        <button
          type="button"
          className="portal-button is-primary"
          disabled={people.length === 0}
          onClick={() => {
            clear()
            setSaved('')
            setCreating(true)
          }}
        >
          {asStudent ? 'Request meeting' : 'Schedule meeting'}
        </button>
      }
    >
      <ActionMessage message={message} />
      {saved && (
        <Notice tone="success">
          <p>{saved}</p>
        </Notice>
      )}
      <Loadable loading={list.loading} error={list.error} onRetry={list.reload}>
        <div className="portal-toolbar">
          {!asStudent ? (
            <Segmented label="Meeting status" parameter="meetings" options={MEETING_FILTERS} />
          ) : (
            <div className="portal-chips" role="group" aria-label="Meeting status">
              {MEETING_FILTERS.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  aria-pressed={filter === choice.id}
                  onClick={() => setFilter(choice.id)}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="portal-empty">No meetings.</p>
        ) : (
          <TableWrap label="Meetings">
            <table className="portal-table">
              <thead>
                <tr>
                  <th scope="col">Date and time</th>
                  {role !== 'faculty' && <th scope="col">Faculty</th>}
                  {!asStudent && <th scope="col">Student</th>}
                  <th scope="col">Opening</th>
                  <th scope="col">Agenda</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((meeting) => (
                  <tr key={meeting.id}>
                    <th scope="row">{formatDateTime(meeting.scheduledAt)}</th>
                    {role !== 'faculty' && <td>{meeting.facultyName}</td>}
                    {!asStudent && <td>{meeting.studentName}</td>}
                    <td>{meeting.projectTitle ?? '—'}</td>
                    <td>{meeting.agenda}</td>
                    <td>
                      <StatusBadge status={meeting.status} />
                    </td>
                    <td className="is-actions">
                      {meeting.status === 'scheduled' ? (
                        <>
                          <button
                            type="button"
                            className="portal-button is-small"
                            disabled={busy}
                            aria-label={`Complete meeting of ${subject(meeting)}`}
                            onClick={(event) =>
                              change(meeting, 'completed', event.currentTarget.closest('tr'))
                            }
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            className="portal-button is-small is-danger"
                            disabled={busy}
                            aria-label={`Cancel meeting of ${subject(meeting)}`}
                            onClick={(event) =>
                              change(meeting, 'cancelled', event.currentTarget.closest('tr'))
                            }
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Loadable>
      <Dialog
        title={asStudent ? 'Request meeting' : 'Schedule meeting'}
        open={creating}
        onClose={() => setCreating(false)}
      >
        <MeetingForm
          asStudent={asStudent}
          people={people}
          onReload={list.reload}
          onSaved={(text) => {
            setCreating(false)
            if (asStudent) setSaved(text)
            else toast(text)
          }}
        />
      </Dialog>
    </Section>
  )
}

/** The week's lab blocks, then the signed-in person's review meetings. */
export default function ScheduleTab() {
  const { user } = useSession()
  if (!user) return null
  return (
    <>
      {user.role !== 'student' && (
        <nav className="dashboard-schedule-jumps" aria-label="Schedule sections">
          <a className="portal-button" href="#schedule-meetings">
            Meetings
          </a>
          <a className="portal-button" href="#schedule-timetable">
            Timetable
          </a>
        </nav>
      )}
      <div id="schedule-timetable">
        <TimetableSection admin={user.role === 'admin'} />
      </div>
      <div id="schedule-meetings">
        <MeetingsSection role={user.role} />
      </div>
    </>
  )
}
