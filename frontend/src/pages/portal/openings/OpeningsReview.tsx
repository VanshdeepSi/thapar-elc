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
  const openings = (queue.data?.projects ?? []).filter(
    (opening) => status === 'all' || opening.status === status,
  )
  return (
    <PortalShell
      title="Review queue"
      actions={
        <a className="portal-button" href={apiUrl('/api/admin/exports/projects.csv')} download>
          Export CSV
        </a>
      }
    >
      <div className="openings-workspace">
        <Stats
          items={[
            {
              label: 'Awaiting review',
              value: counts ? count('submitted') : '—',
              tally: true,
              tone: 'wait',
            },
            {
              label: 'Changes requested',
              value: counts ? count('changes_requested') : '—',
              tally: true,
              tone: 'wait',
            },
            { label: 'Approved', value: counts ? count('approved') : '—', tally: true, tone: 'ok' },
            {
              label: 'Rejected',
              value: counts ? count('rejected') : '—',
              tally: true,
              tone: 'stop',
            },
          ]}
        />
        <Tabs
          label="Review status"
          parameter="status"
          active={status}
          tabs={[
            {
              id: 'submitted',
              label: 'Awaiting review',
              count: counts && count('submitted'),
              tone: 'wait',
            },
            {
              id: 'changes_requested',
              label: 'Changes requested',
              count: counts && count('changes_requested'),
              tone: 'wait',
            },
            { id: 'approved', label: 'Approved', count: counts && count('approved'), tone: 'ok' },
            { id: 'rejected', label: 'Rejected', count: counts && count('rejected'), tone: 'stop' },
            { id: 'all', label: 'All' },
          ]}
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
