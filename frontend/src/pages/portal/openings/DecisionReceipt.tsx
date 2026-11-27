import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '../components/PortalShell'
import type { DecisionRecord } from './OpeningReview'

export default function DecisionReceipt({
  record,
  title,
  id,
}: {
  record: DecisionRecord
  title: string
  id: string
}) {
  const receipt = useRef<HTMLElement>(null)
  useEffect(() => {
    const frame = requestAnimationFrame(() => receipt.current?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [record])
  const status = {
    approve: 'approved',
    request_changes: 'changes_requested',
    reject: 'rejected',
  }[record.decision]
  return (
    <section ref={receipt} tabIndex={-1} className="openings-receipt" aria-label="Decision receipt">
      <div className="openings-receipt-mark" aria-hidden="true">
        ✓
      </div>
      <div>
        <h2>Decision receipt</h2>
        <Link to={`/portal/openings/${id}`}>{title}</Link>
        {record.note && <p className="portal-prose">{record.note}</p>}
      </div>
      <div className="openings-receipt-result">
        <StatusBadge status={status} />
        {record.decision === 'approve' && (
          <span>Stipend: {record.funded ? 'Funded' : 'Not funded'}</span>
        )}
      </div>
    </section>
  )
}
