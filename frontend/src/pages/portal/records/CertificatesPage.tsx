import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { api } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  Loadable,
  PortalShell,
  StatusBadge,
  TableWrap,
  formatDate,
  useAction,
} from '../components/PortalShell'
import { ChipFilter, ExportLink, SearchField, matches, useUrlValue, verifyPath } from './shared'

interface CertificateRow {
  id: string
  number: string
  status: 'confirmed' | 'revoked' | 'shortlisted'
  issueDate: string
  holderId: string
  holderName: string
  openingId: string
  openingNumber: string | null
  openingTitle: string
  mentorName: string
  issuedByName: string | null
  revokedAt: string | null
  revokeReason: string | null
}

const STATUSES = ['all', 'confirmed', 'revoked'] as const

function RevokeForm({
  certificate,
  reload,
  close,
}: {
  certificate: CertificateRow
  reload: () => void
  close: () => void
}) {
  const [reason, setReason] = useState('')
  const action = useAction(reload)
  async function submit(event: FormEvent) {
    event.preventDefault()
    const revoked = await action.run(() =>
      api(`/api/certificates/${certificate.id}/revoke`, { method: 'POST', body: { reason } }),
    )
    if (revoked) close()
  }
  return (
    <form className="portal-form" onSubmit={submit} noValidate>
      <ActionMessage message={action.message} />
      <dl className="portal-facts">
        <div>
          <dt>Number</dt>
          <dd>{certificate.number}</dd>
        </div>
        <div>
          <dt>Holder</dt>
          <dd>{certificate.holderName}</dd>
        </div>
      </dl>
      <div className="field">
        <label htmlFor="revoke-reason">Reason</label>
        <textarea
          id="revoke-reason"
          rows={3}
          maxLength={500}
          required
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      <button type="submit" className="portal-button is-danger" disabled={action.busy}>
        Revoke certificate
      </button>
    </form>
  )
}

export default function CertificatesPage() {
  const { user } = useSession()
  const certificates = useApi<{ rows: CertificateRow[] }>('/api/certificates')
  const [query] = useUrlValue('q')
  const [requested] = useUrlValue('status')
  const [revoking, setRevoking] = useState<string | null>(null)
  if (!user) return null

  const isStaff = user.role !== 'student'
  const isAdmin = user.role === 'admin'
  const rows = certificates.data?.rows ?? []
  const status = STATUSES.find((id) => id === requested) ?? 'all'
  const shown = rows.filter(
    (row) =>
      (status === 'all' || row.status === status) &&
      matches(query, [
        row.number,
        row.holderName,
        row.openingTitle,
        row.openingNumber,
        row.mentorName,
      ]),
  )
  const target = rows.find((row) => row.id === revoking)

  return (
    <PortalShell
      title="Certificates"
      meta={certificates.data && `${shown.length} of ${rows.length}`}
      actions={isStaff && <ExportLink path="/api/certificates.csv" query={query} />}
    >
      <div className="portal-toolbar">
        <SearchField label="Search certificates" />
        <ChipFilter
          label="Status"
          parameter="status"
          options={[
            { id: 'all', label: 'All' },
            { id: 'confirmed', label: 'Confirmed' },
            { id: 'revoked', label: 'Revoked' },
          ]}
        />
      </div>
      <Loadable
        loading={certificates.loading}
        error={certificates.error}
        onRetry={certificates.reload}
      >
        {shown.length === 0 ? (
          <p className="portal-empty">No certificates.</p>
        ) : (
          <TableWrap label="Certificates">
            <table className="portal-table">
              <thead>
                <tr>
                  <th scope="col">Number</th>
                  {isStaff && <th scope="col">Holder</th>}
                  <th scope="col">Opening</th>
                  <th scope="col">Mentor</th>
                  <th scope="col">Issued</th>
                  <th scope="col">Status</th>
                  {isAdmin && <th scope="col">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">
                      <Link to={verifyPath(row.number)}>{row.number}</Link>
                    </th>
                    {isStaff && (
                      <td>
                        <Link to={`/portal/students/${row.holderId}`}>{row.holderName}</Link>
                      </td>
                    )}
                    <td>
                      <Link to={`/portal/openings/${row.openingId}`}>{row.openingTitle}</Link>
                      {row.openingNumber && <small>{row.openingNumber}</small>}
                    </td>
                    <td>{row.mentorName}</td>
                    <td>
                      {formatDate(row.issueDate)}
                      {row.issuedByName && <small>{row.issuedByName}</small>}
                    </td>
                    <td>
                      <StatusBadge status={row.status} />
                      {row.status === 'revoked' && row.revokeReason && (
                        <small>{row.revokeReason}</small>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="is-actions">
                        {row.status !== 'revoked' && (
                          <button
                            type="button"
                            className="portal-button is-small is-danger"
                            aria-label={`Revoke ${row.number}`}
                            onClick={() => setRevoking(row.id)}
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Loadable>
      <Dialog title="Revoke certificate" open={Boolean(target)} onClose={() => setRevoking(null)}>
        {target && (
          <RevokeForm
            certificate={target}
            reload={certificates.reload}
            close={() => setRevoking(null)}
          />
        )}
      </Dialog>
    </PortalShell>
  )
}
