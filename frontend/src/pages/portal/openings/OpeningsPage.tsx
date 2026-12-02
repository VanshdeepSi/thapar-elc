import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import OpeningListLink from './OpeningListLink'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import {
  Loadable,
  PortalShell,
  StatusBadge,
  Stats,
  TableWrap,
  Tabs,
  formatDate,
  formatDateTime,
  seatsLabel,
  useTab,
} from '../components/PortalShell'
import {
  KINDS,
  KIND_LABEL,
  applicationLabel,
  isKind,
  type Application,
  type Listing,
  type MyOpening,
} from './types'
import './openings.css'
import OpeningLedger, { type ReviewedOpening } from './OpeningLedger'
import OpeningPreview from './OpeningPreview'
import DecisionReceipt from './DecisionReceipt'
import type { DecisionRecord } from './OpeningReview'

const VIEWS = ['all', 'mine', 'registry'] as const

interface Filters {
  search: string
  department: string
  kind: string
}

function matches(
  opening: { title: string; department: string; kind: string; projectNumber: string | null },
  mentor: string,
  filters: Filters,
) {
  const search = filters.search.trim().toLowerCase()
  return (
    (!filters.kind || opening.kind === filters.kind) &&
    (!filters.department || opening.department === filters.department) &&
    (!search ||
      [opening.title, opening.department, opening.projectNumber ?? '', mentor].some((value) =>
        value.toLowerCase().includes(search),
      ))
  )
}

/** Search, department and kind, all kept in the URL. */
function Toolbar({ filters, departments }: { filters: Filters; departments: string[] }) {
  const [, setParameters] = useSearchParams()
  const set = (key: string, value: string) => {
    // Read the live URL: router state can lag behind a filter changed a moment ago.
    const next = new URLSearchParams(window.location.search)
    if (value) next.set(key, value)
    else next.delete(key)
    setParameters(next, { replace: true })
  }
  // A department in the URL stays selectable even when no listed opening has it.
  const options = [...new Set([...departments, filters.department].filter(Boolean))].sort()
  return (
    <div className="portal-toolbar" role="search">
      <div className="field is-grow">
        <label htmlFor="openings-search">Search</label>
        <input
          id="openings-search"
          type="search"
          value={filters.search}
          maxLength={100}
          onChange={(event) => set('q', event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="openings-department">Department</label>
        <select
          id="openings-department"
          value={filters.department}
          onChange={(event) => set('department', event.target.value)}
        >
          <option value="">All</option>
          {options.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="openings-kind">Kind</label>
        <select
          id="openings-kind"
          value={filters.kind}
          onChange={(event) => set('kind', event.target.value)}
        >
          <option value="">All</option>
          {KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {KIND_LABEL[kind]}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

/** Seats as blocks (or one bar past 12): taken seats filled, open seats empty. */
export function SeatBar({ open, total }: { open: number; total: number }) {
  const taken = Math.max(0, total - open)
  if (total <= 0) return null
  return (
    <span
      className="openings-seat-bar"
      data-continuous={total > 12 || undefined}
      aria-hidden="true"
    >
      {total > 12 ? (
        <i data-taken style={{ width: `${(taken / total) * 100}%` }} />
      ) : (
        Array.from({ length: total }, (_, index) => (
          <i key={index} data-taken={index < taken || undefined} />
        ))
      )}
    </span>
  )
}

/** Proposals waiting for an admin decision, with the existing preview and review flow. */
function ReviewCallout({ onDecided }: { onDecided: () => void }) {
  const queue = useApi<{ projects: ReviewedOpening[] }>('/api/admin/projects?status=submitted')
  const [preview, setPreview] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<{
    record: DecisionRecord
    title: string
    id: string
  } | null>(null)
  const waiting = queue.data?.projects ?? []
  const first = waiting[0]
  return (
    <>
      {receipt && <DecisionReceipt {...receipt} />}
      {first && (
        <section className="openings-callout" aria-label="Awaiting review">
          <span className="openings-callout-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 4h10l4 4v12H5zM15 4v4h4M8.5 13l2 2 4-4"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div className="openings-callout-text">
            <p className="openings-callout-kicker">
              {waiting.length === 1 ? '1 proposal' : `${waiting.length} proposals`} awaiting review
            </p>
            <b>{first.title}</b>
            <small>
              {[
                first.leadMentorName,
                first.department,
                `${first.seatsTotal} ${first.seatsTotal === 1 ? 'seat' : 'seats'}`,
                first.submittedAt && `submitted ${formatDate(first.submittedAt)}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </small>
          </div>
          <div className="portal-actions">
            {waiting.length > 1 && (
              <OpeningListLink className="portal-button is-small" to="/portal/openings/review">
                Review queue
              </OpeningListLink>
            )}
            <button
              type="button"
              className="portal-button is-small is-primary"
              aria-label={`Review ${first.title}`}
              onClick={() => setPreview(first.id)}
            >
              Review
            </button>
          </div>
        </section>
      )}
      {preview && (
        <OpeningPreview
          key={preview}
          id={preview}
          onClose={() => setPreview(null)}
          reload={() => {
            queue.reload()
            onDecided()
          }}
          onRecorded={(record, title) => {
            setReceipt({ record, title, id: preview })
            setPreview(null)
          }}
        />
      )}
    </>
  )
}

const departmentsOf = (openings: { department: string }[]) =>
  [...new Set(openings.map((opening) => opening.department).filter(Boolean))].sort()

const countLabel = (count: number) => `${count} ${count === 1 ? 'opening' : 'openings'}`

function Approved({
  filters,
  student,
  admin,
}: {
  filters: Filters
  student: boolean
  admin: boolean
}) {
  const listing = useApi<Listing>('/api/projects')
  const [preview, setPreview] = useState<string | null>(null)
  const applied = useApi<{ applications: Application[] }>(
    student ? '/api/student/applications' : null,
  )
  const all = listing.data?.projects ?? []
  const openings = all.filter((opening) => matches(opening, opening.leadMentor, filters))
  const application = (id: string) =>
    applied.data?.applications.find((item) => item.project.id === id)
  return (
    <Loadable
      loading={listing.loading || applied.loading}
      error={listing.error ?? applied.error}
      onRetry={() => {
        listing.reload()
        applied.reload()
      }}
    >
      {admin && <ReviewCallout onDecided={listing.reload} />}
      {!student && (
        <Stats
          items={[
            { label: 'Approved openings', value: all.length, tone: 'ok' },
            {
              label: 'Open seats',
              value: all.reduce((sum, opening) => sum + opening.seatsOpen, 0),
            },
            { label: 'Departments', value: departmentsOf(all).length },
            {
              label: 'Accepting applications',
              value: all.filter((opening) => opening.applicationsOpen).length,
            },
          ]}
        />
      )}
      <Toolbar filters={filters} departments={departmentsOf(all)} />
      <p className="portal-meta openings-count" role="status">
        {countLabel(openings.length)}
        {listing.data?.cycle && ` · ${listing.data.cycle.name}`}
      </p>
      {openings.length === 0 ? (
        <p className="portal-empty">No openings.</p>
      ) : (
        <TableWrap label="Openings">
          <table className="portal-table">
            <thead>
              <tr>
                {student && <th scope="col">No.</th>}
                <th scope="col">Opening</th>
                <th scope="col">Kind</th>
                <th scope="col">Department</th>
                <th scope="col">Seats</th>
                <th scope="col">Deadline</th>
                <th scope="col">Reward</th>
                {student && <th scope="col">Application</th>}
                {admin && (
                  <th scope="col">
                    <span className="portal-sr">Preview</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {openings.map((opening) => {
                const mine = application(opening.id)
                return (
                  <tr key={opening.id}>
                    {student && <td className="openings-number">{opening.projectNumber ?? '—'}</td>}
                    <th scope="row">
                      {!student && opening.projectNumber && (
                        <span className="openings-record-code">{opening.projectNumber}</span>
                      )}
                      <OpeningListLink to={`/portal/openings/${opening.id}`}>
                        {opening.title}
                      </OpeningListLink>
                      <small>{opening.leadMentor}</small>
                    </th>
                    <td>{KIND_LABEL[opening.kind]}</td>
                    <td>{opening.department || '—'}</td>
                    <td className={student ? 'is-number' : 'openings-seats'}>
                      {!student && <SeatBar open={opening.seatsOpen} total={opening.seatsTotal} />}
                      {seatsLabel(opening.seatsOpen, opening.seatsTotal)}
                    </td>
                    <td>{formatDate(opening.applicationDeadline)}</td>
                    <td>{opening.reward || '—'}</td>
                    {student && (
                      <td>
                        {mine ? (
                          <StatusBadge status={mine.status} label={applicationLabel(mine.status)} />
                        ) : opening.applicationsOpen ? (
                          '—'
                        ) : (
                          <StatusBadge status="closed" />
                        )}
                      </td>
                    )}
                    {admin && (
                      <td className="is-actions">
                        <button
                          type="button"
                          className="portal-button is-small is-quiet"
                          aria-label={`Preview ${opening.title}`}
                          onClick={() => setPreview(opening.id)}
                        >
                          Preview
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </TableWrap>
      )}
      {preview && (
        <OpeningPreview
          key={preview}
          id={preview}
          onClose={() => setPreview(null)}
          reload={listing.reload}
          onRecorded={() => setPreview(null)}
        />
      )}
    </Loadable>
  )
}

function Mine({ filters }: { filters: Filters }) {
  const overview = useApi<{ projects: MyOpening[] }>('/api/faculty/overview')
  const all = overview.data?.projects ?? []
  const openings = all.filter((opening) => matches(opening, opening.leadMentorName, filters))
  return (
    <Loadable loading={overview.loading} error={overview.error} onRetry={overview.reload}>
      <Stats
        items={[
          { label: 'My openings', value: all.length },
          {
            label: 'Drafts',
            value: all.filter((opening) => opening.status === 'draft').length,
          },
          {
            label: 'Awaiting review',
            value: all.filter((opening) => opening.status === 'submitted').length,
            tone: 'wait',
          },
          {
            label: 'Offers pending',
            value: all.reduce((sum, opening) => sum + opening.offersPending, 0),
            tone: 'wait',
          },
        ]}
      />
      <Toolbar filters={filters} departments={departmentsOf(all)} />
      <p className="portal-meta openings-count" role="status">
        {countLabel(openings.length)}
      </p>
      {openings.length === 0 ? (
        <p className="portal-empty">No openings.</p>
      ) : (
        <TableWrap label="My openings">
          <table className="portal-table">
            <thead>
              <tr>
                <th scope="col">Opening</th>
                <th scope="col">Kind</th>
                <th scope="col">Status</th>
                <th scope="col">Role</th>
                <th scope="col">Seats</th>
                <th scope="col">Applicants</th>
                <th scope="col">Offers pending</th>
                <th scope="col">Updated</th>
              </tr>
            </thead>
            <tbody>
              {openings.map((opening) => (
                <tr key={opening.id}>
                  <th scope="row">
                    {opening.projectNumber && (
                      <span className="openings-record-code">{opening.projectNumber}</span>
                    )}
                    <OpeningListLink to={`/portal/openings/${opening.id}`}>
                      {opening.title}
                    </OpeningListLink>
                    <small>{opening.cycleName}</small>
                  </th>
                  <td>{KIND_LABEL[opening.kind]}</td>
                  <td>
                    <StatusBadge status={opening.status} />
                  </td>
                  <td>{opening.access === 'lead' ? 'Lead' : 'Co-mentor'}</td>
                  <td className="is-number">
                    {opening.status === 'approved'
                      ? seatsLabel(opening.seatsOpen, opening.seatsTotal)
                      : opening.seatsTotal}
                  </td>
                  <td className="is-number">{opening.applicantsOpen}</td>
                  <td className="is-number">{opening.offersPending}</td>
                  <td>{formatDateTime(opening.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </Loadable>
  )
}

function Registry({ filters }: { filters: Filters }) {
  const listing = useApi<{ projects: ReviewedOpening[] }>('/api/admin/projects')
  const [preview, setPreview] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<{
    record: DecisionRecord
    title: string
    id: string
  } | null>(null)
  const all = listing.data?.projects ?? []
  const openings = all.filter((opening) => matches(opening, opening.leadMentorName, filters))
  return (
    <Loadable loading={listing.loading} error={listing.error} onRetry={listing.reload}>
      <Stats
        items={[
          { label: 'Openings', value: all.length },
          {
            label: 'Awaiting review',
            value: all.filter((opening) => opening.status === 'submitted').length,
            tone: 'wait',
          },
          { label: 'Applicants', value: all.reduce((sum, opening) => sum + opening.applicants, 0) },
          {
            label: 'Enrolled',
            value: all.reduce((sum, opening) => sum + opening.enrolled, 0),
            tone: 'ok',
          },
        ]}
      />
      <Toolbar filters={filters} departments={departmentsOf(all)} />
      <p className="portal-meta openings-count" role="status">
        {countLabel(openings.length)}
      </p>
      {receipt && <DecisionReceipt {...receipt} />}
      <OpeningLedger openings={openings} label="All openings" onPreview={setPreview} />
      {preview && (
        <OpeningPreview
          key={preview}
          id={preview}
          onClose={() => setPreview(null)}
          reload={listing.reload}
          onRecorded={(record, title) => {
            setReceipt({ record, title, id: preview })
            setPreview(null)
          }}
        />
      )}
    </Loadable>
  )
}

export default function OpeningsPage() {
  const { user } = useSession()
  const [parameters] = useSearchParams()
  const requested = useTab(VIEWS, 'view')
  if (!user) return null
  const staff = user.role !== 'student'
  const view = !staff || (requested === 'registry' && user.role !== 'admin') ? 'all' : requested
  const kind = parameters.get('kind') ?? ''
  const filters: Filters = {
    search: parameters.get('q') ?? '',
    department: parameters.get('department') ?? '',
    kind: isKind(kind) ? kind : '',
  }
  return (
    <PortalShell
      title="Openings"
      actions={
        staff && (
          <OpeningListLink className="portal-button is-primary" to="/portal/openings/new">
            New opening
          </OpeningListLink>
        )
      }
    >
      {staff && (
        <Tabs
          label="Openings views"
          parameter="view"
          active={view}
          tabs={[
            { id: 'all', label: user.role === 'faculty' ? 'All' : 'Approved' },
            { id: 'mine', label: user.role === 'faculty' ? 'My drafts' : 'Mine' },
            ...(user.role === 'admin' ? [{ id: 'registry' as const, label: 'All openings' }] : []),
          ]}
        />
      )}
      <div className={staff ? 'openings-workspace openings-ledger' : undefined}>
        {view === 'registry' ? (
          <Registry filters={filters} />
        ) : view === 'mine' ? (
          <Mine filters={filters} />
        ) : (
          <Approved filters={filters} student={!staff} admin={user.role === 'admin'} />
        )}
      </div>
    </PortalShell>
  )
}
