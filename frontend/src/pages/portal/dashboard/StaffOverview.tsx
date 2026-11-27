import { useContext, useMemo, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { PortalPageContext } from '../components/PortalContext'
import { ToneDot, formatDate, formatDateTime } from '../components/PortalShell'
import { cyclePhases, daysUntil, inDays } from '../components/cycle'
import type { Opening } from '../openings/types'
import { isCertified, isReady, type PipelineRow, type Stage } from './PipelineTab'

/** An approved opening with the seat counts both staff endpoints return. */
type SeatOpening = Opening & { offersPending: number }

const DAY = 86_400_000
const STAGE_NAMES = ['Applied', 'Interview', 'Offer', 'Enrolled', 'Certified'] as const

/** How far an application has got; a closed application only reached "Applied". */
function reached(row: PipelineRow): number {
  if (isCertified(row)) return 4
  if (row.status === 'enrolled') return 3
  if (row.status === 'offered' || row.status === 'declined') return 2
  if (row.status === 'slot_booked' || row.status === 'screened') return 1
  return 0
}

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

/** Lights the card under the pointer (adapted from React Bits "Spotlight Card"). */
function spotlight(event: PointerEvent<HTMLElement>) {
  const box = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--mx', `${event.clientX - box.left}px`)
  event.currentTarget.style.setProperty('--my', `${event.clientY - box.top}px`)
}

function Card({
  className,
  title,
  meta,
  actions,
  children,
  label,
}: {
  className: string
  title?: string
  meta?: ReactNode
  actions?: ReactNode
  children: ReactNode
  label?: string
}) {
  return (
    <section
      className={`overview-card ${className}`}
      aria-label={label ?? title}
      onPointerMove={spotlight}
    >
      {title && (
        <header className="overview-card-head">
          <h2>
            {title}
            {meta !== undefined && <small>{meta}</small>}
          </h2>
          {actions}
        </header>
      )}
      {children}
    </section>
  )
}

/** Daily new applications for the last 14 days, read from each application's date. */
function Trend({ rows }: { rows: PipelineRow[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const today = startOfDay(new Date())
  const days = Array.from({ length: 14 }, (_, index) => {
    const day = new Date(today.getTime() - (13 - index) * DAY)
    const next = day.getTime() + DAY
    const count = rows.filter((row) => {
      const at = new Date(row.appliedAt).getTime()
      return at >= day.getTime() && at < next
    }).length
    return { day, count }
  })
  const max = Math.max(1, ...days.map((item) => item.count))
  const width = 240
  const height = 44
  const point = (index: number) => [
    (index / (days.length - 1)) * width,
    height - 5 - (days[index].count / max) * (height - 12),
  ]
  const line = days
    .map(
      (_, index) =>
        `${index ? 'L' : 'M'}${point(index)
          .map((n) => n.toFixed(1))
          .join(' ')}`,
    )
    .join(' ')
  const total = days.reduce((sum, item) => sum + item.count, 0)
  const shown = hover ?? days.length - 1
  const [x, y] = point(shown)
  return (
    <div
      className="overview-trend"
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        const ratio = (event.clientX - box.left) / box.width
        setHover(Math.max(0, Math.min(days.length - 1, Math.round(ratio * (days.length - 1)))))
      }}
      onPointerLeave={() => setHover(null)}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`New applications per day over the last 14 days: ${total} in total`}
      >
        <path className="overview-trend-area" d={`${line} L${width} ${height} L0 ${height} Z`} />
        <path className="overview-trend-line" d={line} vectorEffect="non-scaling-stroke" />
      </svg>
      <span
        className="overview-trend-dot"
        style={{ left: `${(x / width) * 100}%`, top: `${y}px` }}
        aria-hidden="true"
      />
      {hover !== null && (
        <span className="overview-tip" style={{ left: `${(x / width) * 100}%` }} aria-hidden="true">
          <b>{formatDate(days[hover].day.toISOString().slice(0, 10))}</b> · {days[hover].count} new
        </span>
      )}
    </div>
  )
}

function Timeline() {
  const cycle = useContext(PortalPageContext)?.cycle
  if (!cycle) return null
  const phases = cyclePhases(cycle)
  const deadlines = [
    { label: 'Proposals close', date: cycle.facultyProposalsDeadline },
    { label: 'Enrolment closes', date: cycle.studentEnrolmentDeadline },
  ].filter((item): item is { label: string; date: string } =>
    Boolean(item.date && daysUntil(item.date) >= 0),
  )
  return (
    <Card
      className="overview-timeline"
      title="Cycle"
      meta={cycle.name}
      actions={
        deadlines.length > 0 && (
          <p className="overview-countdowns">
            {deadlines.map((item, index) => (
              <span key={item.label} className="overview-chip">
                <ToneDot tone={index === 0 ? 'wait' : 'ok'} />
                {item.label} <b>{inDays(daysUntil(item.date))}</b>
              </span>
            ))}
          </p>
        )
      }
    >
      <ol className="overview-phases">
        {phases.map((phase) => (
          <li
            key={phase.label}
            data-state={phase.state}
            style={{ '--done': `${Math.round((phase.progress ?? 0) * 100)}%` } as never}
          >
            <span className="overview-phase-bar" aria-hidden="true" />
            <b>
              {phase.label}
              {phase.state === 'now' && <span className="overview-now">Now</span>}
            </b>
            <small>
              {phase.from ? `${formatDate(phase.from)} – ` : 'Until '}
              {formatDate(phase.to)}
            </small>
          </li>
        ))}
      </ol>
    </Card>
  )
}

interface Action {
  key: string
  tone: 'wait' | 'info' | 'ok'
  icon: ReactNode
  title: string
  detail: string
  when?: string
  action: ReactNode
}

const glyph = (path: string) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d={path}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)
const ICONS = {
  review: glyph('M5 4h10l4 4v12H5zM15 4v4h4M8.5 13l2 2 4-4'),
  screen: glyph('M4 5h16v11H4zM9 20h6M12 16v4'),
  calendar: glyph('M4 6h16v14H4zM4 10h16M8.5 3.5v4M15.5 3.5v4'),
  clock: glyph('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2'),
  award: glyph('M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM8.5 13l-1.5 7.5 5-2.5 5 2.5-1.5-7.5'),
  file: glyph('M6 3.5h8l4 4V20.5H6zM14 3.5v4h4'),
  check: glyph('M5 12.5l4.5 4.5L19 7.5'),
  send: glyph('M4 12 20 4l-6 16-3-7-7-1Z'),
}

function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`
}

/** Group open work by opening, so each line is one place to go. */
function byOpening(rows: PipelineRow[]) {
  const groups = new Map<string, PipelineRow[]>()
  for (const row of rows) groups.set(row.opening.id, [...(groups.get(row.opening.id) ?? []), row])
  return [...groups.values()]
}

function ActionQueue({
  rows,
  review,
  onStage,
}: {
  rows: PipelineRow[]
  review: SeatOpening[]
  onStage: (stage: Stage) => void
}) {
  const items: Action[] = []
  if (review.length)
    items.push({
      key: 'review',
      tone: 'wait',
      icon: ICONS.review,
      title:
        review.length === 1
          ? `Review proposal: ${review[0].title}`
          : `Review ${plural(review.length, 'proposal')}`,
      detail:
        review.length === 1
          ? [review[0].leadMentorName, review[0].department].filter(Boolean).join(' · ')
          : review
              .slice(0, 2)
              .map((opening) => opening.title)
              .join(' · '),
      when: review[0].submittedAt ? `Submitted ${formatDate(review[0].submittedAt)}` : undefined,
      action: (
        <Link className="portal-button is-small" to="/portal/openings/review">
          Review
        </Link>
      ),
    })
  for (const group of byOpening(rows.filter((row) => row.status === 'submitted')))
    items.push({
      key: `screen-${group[0].opening.id}`,
      tone: 'wait',
      icon: ICONS.screen,
      title: `Screen ${plural(group.length, 'application')}`,
      detail: `${group[0].opening.title} · ${group[0].mentor.name}`,
      when: `Since ${formatDate(group.map((row) => row.appliedAt).sort()[0])}`,
      action: (
        <Link
          className="portal-button is-small"
          to={`/portal/openings/${group[0].opening.id}`}
          aria-label={`Screen applications for ${group[0].opening.title}`}
        >
          Screen
        </Link>
      ),
    })
  for (const group of byOpening(rows.filter((row) => row.status === 'slot_booked')))
    items.push({
      key: `interview-${group[0].opening.id}`,
      tone: 'info',
      icon: ICONS.calendar,
      title:
        group.length === 1
          ? `Interview booked: ${group[0].applicant.name}`
          : `${plural(group.length, 'interview')} booked`,
      detail: group[0].opening.title,
      action: (
        <Link
          className="portal-button is-small"
          to={`/portal/openings/${group[0].opening.id}`}
          aria-label={`Open interviews for ${group[0].opening.title}`}
        >
          Open
        </Link>
      ),
    })
  for (const row of rows
    .filter((item) => item.status === 'offered' && item.offer?.status === 'pending')
    .sort((a, b) => (a.offer?.expiresAt ?? '').localeCompare(b.offer?.expiresAt ?? '')))
    items.push({
      key: `offer-${row.id}`,
      tone: 'wait',
      icon: ICONS.clock,
      title: `Offer awaiting ${row.applicant.name}`,
      detail: row.opening.title,
      when: row.offer ? `Expires ${formatDateTime(row.offer.expiresAt)}` : undefined,
      action: (
        <Link
          className="portal-button is-small"
          to={`/portal/openings/${row.opening.id}`}
          aria-label={`Open the offer to ${row.applicant.name}`}
        >
          Open
        </Link>
      ),
    })
  const ready = rows.filter(isReady)
  if (ready.length)
    items.push({
      key: 'ready',
      tone: 'ok',
      icon: ICONS.award,
      title: `${plural(ready.length, 'certificate')} ready to issue`,
      detail: 'Enrolled with poster and report filed',
      action: (
        <button
          type="button"
          className="portal-button is-small"
          onClick={() => onStage('ready')}
          aria-label="Show applications ready to certify"
        >
          Certify
        </button>
      ),
    })
  const shown = items.slice(0, 6)
  return (
    <Card
      className="overview-queue"
      title="Needs your action"
      meta={items.length}
      label="Needs your action"
    >
      {shown.length ? (
        <ul className="overview-queue-list">
          {shown.map((item, index) => (
            <li key={item.key} style={{ '--i': index } as never}>
              <span className="overview-queue-icon" data-tone={item.tone}>
                {item.icon}
              </span>
              <div>
                <b>{item.title}</b>
                <small>{item.detail}</small>
              </div>
              <div className="overview-queue-act">
                {item.when && <span>{item.when}</span>}
                {item.action}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="overview-empty">{ICONS.check} Nothing needs your action.</p>
      )}
    </Card>
  )
}

function Funnel({ rows }: { rows: PipelineRow[] }) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const total = rows.length
  const counts = STAGE_NAMES.map((_, index) => rows.filter((row) => reached(row) >= index).length)
  const share = (value: number) => (total ? Math.round((value / total) * 100) : 0)
  return (
    <Card
      className="overview-funnel"
      title="Stage reached"
      actions={
        <div className="overview-seg" role="group" aria-label="Stage reached view">
          {(['chart', 'table'] as const).map((id) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
              {id === 'chart' ? 'Chart' : 'Table'}
            </button>
          ))}
        </div>
      }
    >
      {view === 'chart' ? (
        <ul className="overview-bars">
          {STAGE_NAMES.map((name, index) => (
            <li
              key={name}
              data-tip={`${name}: ${counts[index]} of ${total} (${share(counts[index])}%)`}
            >
              <span className="overview-bar-name">{name}</span>
              <span className="overview-bar-track" aria-hidden="true">
                {counts[index] > 0 && (
                  <i
                    style={
                      {
                        width: `${(counts[index] / Math.max(total, 1)) * 100}%`,
                        background: `var(--p-r${index + 1})`,
                        '--i': index,
                      } as never
                    }
                  />
                )}
              </span>
              <span className="overview-bar-figure">
                {counts[index]}
                <small>{share(counts[index])}%</small>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <table className="overview-mini">
          <thead>
            <tr>
              <th scope="col">Stage reached</th>
              <th scope="col">Applications</th>
              <th scope="col">Of all</th>
            </tr>
          </thead>
          <tbody>
            {STAGE_NAMES.map((name, index) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{counts[index]}</td>
                <td>{share(counts[index])}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="overview-foot">Darker bars are later stages.</p>
    </Card>
  )
}

function SeatList({ openings }: { openings: SeatOpening[] }) {
  const shown = [...openings].sort((a, b) => a.seatsOpen - b.seatsOpen).slice(0, 6)
  return (
    <Card
      className="overview-seats"
      title="Seats by opening"
      meta={openings.length || undefined}
      actions={
        <p className="overview-legend" aria-hidden="true">
          <span>
            <i data-kind="enrolled" />
            Enrolled
          </span>
          <span>
            <i data-kind="held" />
            Held by offer
          </span>
          <span>
            <i />
            Open
          </span>
        </p>
      }
    >
      {shown.length ? (
        <ul className="overview-seat-list">
          {shown.map((opening) => {
            const enrolled = Math.max(0, opening.seatsTotal - opening.seatsOpen)
            const held = Math.min(opening.offersPending, opening.seatsOpen)
            const free = Math.max(0, opening.seatsOpen - held)
            return (
              <li key={opening.id}>
                <Link to={`/portal/openings/${opening.id}`}>
                  <span className="overview-seat-name">
                    <b>{opening.title}</b>
                    <small>
                      {[opening.projectNumber, opening.leadMentorName].filter(Boolean).join(' · ')}
                    </small>
                  </span>
                  <span
                    className="overview-seat-track"
                    data-continuous={opening.seatsTotal > 12 || undefined}
                    aria-hidden="true"
                  >
                    {opening.seatsTotal > 12 ? (
                      <>
                        <i
                          data-kind="enrolled"
                          style={{ width: `${(enrolled / opening.seatsTotal) * 100}%` }}
                        />
                        <i
                          data-kind="held"
                          style={{ width: `${(held / opening.seatsTotal) * 100}%` }}
                        />
                      </>
                    ) : (
                      Array.from({ length: opening.seatsTotal }, (_, index) => (
                        <i
                          key={index}
                          data-kind={
                            index < enrolled
                              ? 'enrolled'
                              : index < enrolled + held
                                ? 'held'
                                : undefined
                          }
                          style={{ '--i': index } as never}
                        />
                      ))
                    )}
                  </span>
                  <span className="portal-sr">
                    {`: ${enrolled} enrolled, ${held} held by offers, `}
                  </span>
                  <span className="overview-seat-figure">
                    {free === 0 ? (
                      <span className="portal-badge" data-tone="ok">
                        Full
                      </span>
                    ) : (
                      <>
                        <b>{free}</b> of {opening.seatsTotal} open
                      </>
                    )}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="overview-empty">No approved openings in this cycle.</p>
      )}
    </Card>
  )
}

const ACTIVITY: Record<PipelineRow['status'], { label: string; tone: string; icon: ReactNode }> = {
  submitted: { label: 'applied', tone: '', icon: ICONS.file },
  slot_booked: { label: 'booked an interview', tone: 'wait', icon: ICONS.calendar },
  screened: { label: 'was screened', tone: 'wait', icon: ICONS.screen },
  offered: { label: 'has an offer', tone: 'wait', icon: ICONS.send },
  enrolled: { label: 'enrolled', tone: 'ok', icon: ICONS.check },
  declined: { label: 'declined an offer', tone: '', icon: ICONS.file },
  closed: { label: 'application closed', tone: '', icon: ICONS.file },
}

function Latest({ rows }: { rows: PipelineRow[] }) {
  const latest = [...rows].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)).slice(0, 5)
  return (
    <Card className="overview-latest" title="Latest applications">
      {latest.length ? (
        <ol className="overview-feed">
          {latest.map((row, index) => {
            const status = ACTIVITY[row.status]
            return (
              <li key={row.id} style={{ '--i': index } as never}>
                <span className="overview-feed-icon" data-tone={status.tone}>
                  {status.icon}
                </span>
                <p>
                  <b>{row.applicant.name}</b> {status.label}
                  <small>
                    {row.opening.title} · applied {formatDateTime(row.appliedAt)}
                  </small>
                </p>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="overview-empty">No applications yet.</p>
      )}
    </Card>
  )
}

/**
 * The staff dashboard's overview: cycle phases, headline counts, the work waiting on the
 * signed-in person and where seats stand. Every figure is derived from loaded records.
 */
export default function StaffOverview({
  rows,
  onStage,
}: {
  rows: PipelineRow[]
  onStage: (stage: Stage) => void
}) {
  const { user } = useSession()
  const cycle = useContext(PortalPageContext)?.cycle
  const admin = user?.role === 'admin'
  const adminOpenings = useApi<{ projects: SeatOpening[] }>(admin ? '/api/admin/projects' : null)
  const facultyOpenings = useApi<{ projects: SeatOpening[] }>(
    admin ? null : '/api/faculty/overview',
  )
  const projects = (admin ? adminOpenings : facultyOpenings).data?.projects ?? []
  const approved = useMemo(
    () =>
      projects.filter(
        (opening) => opening.status === 'approved' && (!cycle || opening.cycleId === cycle.id),
      ),
    [projects, cycle],
  )
  const review = admin ? projects.filter((opening) => opening.status === 'submitted') : []

  const screening = rows.filter((row) => ['submitted', 'slot_booked'].includes(row.status))
  const oldest = screening.map((row) => row.appliedAt).sort()[0]
  const weekAgo = Date.now() - 7 * DAY
  const thisWeek = rows.filter((row) => new Date(row.appliedAt).getTime() >= weekAgo).length
  const seatsTotal = approved.reduce((sum, opening) => sum + opening.seatsTotal, 0)
  const enrolledSeats = approved.reduce(
    (sum, opening) => sum + Math.max(0, opening.seatsTotal - opening.seatsOpen),
    0,
  )
  const heldSeats = approved.reduce(
    (sum, opening) => sum + Math.min(opening.offersPending, opening.seatsOpen),
    0,
  )
  const taken = enrolledSeats + heldSeats
  const enrolled = rows.filter((row) => row.status === 'enrolled')
  const certified = rows.filter(isCertified).length
  const ready = rows.filter(isReady).length
  // Faculty cannot certify; they see how many enrolled students have both documents filed.
  const filed = enrolled.filter(
    (row) => !isCertified(row) && row.deliverables?.posterUrl && row.deliverables.reportUrl,
  ).length

  return (
    <div className="overview">
      <Timeline />
      <Card className="overview-kpi" label="Applications">
        <p className="overview-kpi-top">
          <span className="overview-kpi-label">Applications</span>
          <span className="overview-delta" data-tone={thisWeek ? 'ok' : undefined}>
            +{thisWeek} in 7 days
          </span>
        </p>
        <p className="overview-kpi-value">{rows.length}</p>
        <Trend rows={rows} />
      </Card>
      <Card className="overview-kpi" label="Needs screening">
        <p className="overview-kpi-top">
          <span className="overview-kpi-label">
            <ToneDot tone="wait" />
            Needs screening
          </span>
          {oldest && (
            <span className="overview-delta" data-tone="wait">
              {(() => {
                const age = -daysUntil(oldest.slice(0, 10))
                return age <= 0 ? 'Oldest from today' : `Oldest ${plural(age, 'day')}`
              })()}
            </span>
          )}
        </p>
        <p className="overview-kpi-value" data-tone="wait">
          {screening.length}
        </p>
        <p className="overview-kpi-note">
          {rows.filter((row) => row.status === 'submitted').length} applied ·{' '}
          {rows.filter((row) => row.status === 'slot_booked').length} interview booked
        </p>
      </Card>
      <Card className="overview-kpi" label="Seats taken">
        <p className="overview-kpi-top">
          <span className="overview-kpi-label">Seats taken</span>
          {seatsTotal > 0 && (
            <span className="overview-delta">{Math.round((taken / seatsTotal) * 100)}%</span>
          )}
        </p>
        <p className="overview-kpi-value">
          {taken}
          <small>of {seatsTotal}</small>
        </p>
        <span className="overview-meter" aria-hidden="true">
          <i style={{ width: `${seatsTotal ? (taken / seatsTotal) * 100 : 0}%` }} />
        </span>
        <p className="overview-kpi-note">
          {enrolledSeats} enrolled · {heldSeats} held by offers
        </p>
      </Card>
      <Card className="overview-kpi" label="Enrolled">
        <p className="overview-kpi-top">
          <span className="overview-kpi-label">
            <ToneDot tone="ok" />
            Enrolled
          </span>
          <span className="overview-delta">{certified} certified</span>
        </p>
        <p className="overview-kpi-value" data-tone="ok">
          {enrolled.length}
        </p>
        <p className="overview-kpi-note">
          {admin ? `${ready} ready to certify` : `${filed} with poster and report filed`}
        </p>
      </Card>
      <ActionQueue rows={rows} review={review} onStage={onStage} />
      <Funnel rows={rows} />
      <SeatList openings={approved} />
      <Latest rows={rows} />
    </div>
  )
}
