import { useState } from 'react'
import useApi from '../../../hooks/useApi'
import { apiUrl } from '../../../utils/api'
import { Loadable, PortalShell, RequireRole, Stats, Tabs, useTab } from '../components/PortalShell'
import DecisionReceipt from './DecisionReceipt'
import OpeningLedger, { type ReviewedOpening } from './OpeningLedger'
import OpeningPreview from './OpeningPreview'
import type { DecisionRecord } from './OpeningReview'
import './openings.css'

const FILTERS = ['submitted', 'changes_requested', 'approved', 'rejected', 'all'] as const

function Queue() {
  const status = useTab(FILTERS, 'status')
  const queue = useApi<{ counts: Record<string, number>; projects: ReviewedOpening[] }>(
    '/api/admin/projects',
  )
  const [preview, setPreview] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<{
    record: DecisionRecord
    title: string
    id: string
  } | null>(null)
  const counts = queue.data?.counts
  const count = (key: string) => counts?.[key] ?? 0
  const statuses = [
    { id: 'submitted', label: 'Awaiting review', tone: 'wait' },
    { id: 'changes_requested', label: 'Changes requested', tone: 'wait' },
    { id: 'approved', label: 'Approved', tone: 'ok' },
    { id: 'rejected', label: 'Rejected', tone: 'stop' },
  ] as const
  const summaries = statuses.map(({ id, label, tone }) => ({
    id,
    label,
    count: counts && count(id),
    tone: count(id) > 0 ? tone : undefined,
  }))
  const openings = (queue.data?.projects ?? []).filter(
    (opening) => status === 'all' || opening.status === status,
  )
  return (
    <PortalShell
      title="Review queue"
      meta="All cycles"
      actions={
        <a className="portal-button" href={apiUrl('/api/admin/exports/projects.csv')} download>
          Export CSV
        </a>
      }
    >
      <div className="openings-workspace openings-queue">
        <Stats items={summaries.map((item) => ({ ...item, value: item.count ?? '—' }))} />
        <Tabs
          label="Review status"
          parameter="status"
          active={status}
          tabs={[...summaries, { id: 'all', label: 'All' }]}
        />
        {receipt && <DecisionReceipt {...receipt} />}
        <Loadable loading={queue.loading} error={queue.error} onRetry={queue.reload}>
          <OpeningLedger openings={openings} label="Review queue" onPreview={setPreview} />
        </Loadable>
      </div>
      {preview && (
        <OpeningPreview
          key={preview}
          id={preview}
          onClose={() => setPreview(null)}
          reload={queue.reload}
          onRecorded={(record, title) => {
            setReceipt({ record, title, id: preview })
            setPreview(null)
          }}
        />
      )}
    </PortalShell>
  )
}

export default function OpeningsReview() {
  return (
    <RequireRole roles={['admin']}>
      <Queue />
    </RequireRole>
  )
}
