import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { api } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  FlowSchematic,
  Loadable,
  Section,
  Segmented,
  StatusBadge,
  TableWrap,
  formatDate,
  formatDateTime,
  useAction,
  useToast,
} from '../components/PortalShell'
import { ChipFilter, useUrlValue, verifyPath } from '../records/shared'
import { httpsError, useFormValidation } from './FormValidation'
import DashboardReadouts from './DashboardReadouts'

interface Deliverables {
  posterUrl: string | null
  reportUrl: string | null
  repoUrl: string | null
  updatedAt: string
}

interface PipelineRow {
  id: string
  status: 'submitted' | 'slot_booked' | 'screened' | 'offered' | 'enrolled' | 'declined' | 'closed'
  appliedAt: string
  canCertify: boolean
  opening: { id: string; number: string | null; title: string; department: string; kind: string }
  applicant: { id: string; name: string; department: string | null }
  mentor: { id: string; name: string }
  offer: { id: string; status: string; expiresAt: string } | null
  deliverables: Deliverables | null
  certificate: { id: string; number: string; status: string; issueDate: string } | null
}

const STAGES = ['all', 'applied', 'enrolled', 'certified'] as const
type Stage = (typeof STAGES)[number]

const isCertified = (row: PipelineRow) => row.certificate?.status === 'confirmed'
const isOpenApplication = (row: PipelineRow) =>
  row.status !== 'enrolled' && row.status !== 'declined' && row.status !== 'closed'

function inStage(row: PipelineRow, stage: Stage) {
  if (stage === 'applied') return isOpenApplication(row)
  if (stage === 'enrolled') return row.status === 'enrolled' && !isCertified(row)
  if (stage === 'certified') return isCertified(row)
  return true
}

const LINKS = [
  ['posterUrl', 'Poster'],
  ['reportUrl', 'Report'],
  ['repoUrl', 'Repository'],
] as const

function DeliverableLinks({ row, subject }: { row: PipelineRow; subject: string }) {
  if (row.status !== 'enrolled') return '—'
  const present = LINKS.filter(([key]) => row.deliverables?.[key])
  if (!present.length) return <StatusBadge status="none" label="None" />
  return (
    <>
      {present.map(([key, label], index) => (
        <span key={key}>
          {index > 0 && ' · '}
          <a
            href={row.deliverables?.[key] ?? undefined}
            target="_blank"
            rel="noreferrer"
            aria-label={`${label}, ${subject}`}
          >
            {label}
          </a>
        </span>
      ))}
      {LINKS.filter(([key]) => key !== 'repoUrl' && !row.deliverables?.[key]).map(
        ([key, label]) => (
          <small key={key}>No {label.toLowerCase()}</small>
        ),
      )}
    </>
  )
}

interface FormProps {
  row: PipelineRow
  reload: () => void
  close: () => void
}

function DeliverablesForm({ row, reload, close }: FormProps) {
  const [values, setValues] = useState({
    posterUrl: row.deliverables?.posterUrl ?? '',
    reportUrl: row.deliverables?.reportUrl ?? '',
    repoUrl: row.deliverables?.repoUrl ?? '',
  })
  const action = useAction(reload)
  const validation = useFormValidation()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !validation.validate(
        event.currentTarget,
        Object.fromEntries(LINKS.map(([key, label]) => [key, httpsError(values[key], label)])),
      )
    )
      return
    const saved = await action.run(() =>
      api(`/api/pipeline/${row.id}/deliverables`, { method: 'PUT', body: values }),
    )
    if (saved) close()
  }
  return (
    <form className="portal-form" onSubmit={submit} noValidate>
      <ActionMessage message={validation.message ?? action.message} />
      {LINKS.map(([key, label]) => (
        <div className="field" key={key}>
          <label htmlFor={`deliverable-${key}`}>{label} link</label>
          <input
            {...validation.props(key)}
            id={`deliverable-${key}`}
            type="url"
            inputMode="url"
            placeholder="https://"
            maxLength={500}
            value={values[key]}
            onChange={(event) => {
              validation.clear(key)
              setValues({ ...values, [key]: event.target.value })
            }}
          />
          {validation.error(key)}
        </div>
      ))}
      <button type="submit" className="portal-button is-primary" disabled={action.busy}>
        Save deliverables
      </button>
    </form>
  )
}

function CertifyForm({ row, reload, close }: FormProps) {
  const action = useAction(reload)
  async function certify() {
    const issued = await action.run(() =>
      api(`/api/pipeline/${row.id}/certify`, { method: 'POST' }),
    )
    if (issued) close()
  }
  return (
    <div className="portal-form">
      <ActionMessage message={action.message} />
      <dl className="portal-facts">
        <div>
          <dt>Student</dt>
          <dd>{row.applicant.name}</dd>
        </div>
        <div>
          <dt>Opening</dt>
          <dd>{row.opening.title}</dd>
        </div>
        <div>
          <dt>Deliverables</dt>
          <dd>
            <DeliverableLinks row={row} subject={row.applicant.name} />
          </dd>
        </div>
      </dl>
      <button
        type="button"
        className="portal-button is-primary"
        disabled={action.busy}
        onClick={certify}
      >
        Issue certificate
      </button>
    </div>
  )
}

export default function PipelineTab() {
  const { user } = useSession()
  const pipeline = useApi<{ rows: PipelineRow[] }>('/api/pipeline')
  const action = useAction(pipeline.reload)
  const [requested, setStage] = useUrlValue('stage')
  const { toast } = useToast()
  const [dialog, setDialog] = useState<{ kind: 'deliverables' | 'certify'; id: string } | null>(
    null,
  )
  if (!user) return null

  const isStudent = user.role === 'student'
  const rows = pipeline.data?.rows ?? []
  const stage = STAGES.find((id) => id === requested) ?? 'all'
  const shown = rows.filter((row) => inStage(row, stage))
  const count = (id: Stage) => rows.filter((row) => inStage(row, id)).length
  const open = dialog ? rows.find((row) => row.id === dialog.id) : undefined
  const close = () => setDialog(null)
  const saved = () => {
    toast(dialog?.kind === 'certify' ? 'Certificate issued.' : 'Deliverables saved.')
    close()
  }
  const StageFilter = isStudent ? ChipFilter : Segmented

  const respond = (row: PipelineRow, decision: 'accept' | 'decline') =>
    action.run(
      () =>
        api(`/api/student/offers/${row.offer?.id}/respond`, { method: 'POST', body: { decision } }),
      decision === 'accept' ? `Enrolled on ${row.opening.title}.` : 'Offer declined.',
    )

  function actions(row: PipelineRow) {
    const pendingOffer = row.status === 'offered' && row.offer?.status === 'pending'
    if (isStudent && pendingOffer)
      return (
        <>
          <button
            type="button"
            className="portal-button is-small is-primary"
            disabled={action.busy}
            aria-label={`Accept offer for ${row.opening.title}`}
            onClick={() => respond(row, 'accept')}
          >
            Accept
          </button>
          <button
            type="button"
            className="portal-button is-small"
            disabled={action.busy}
            aria-label={`Decline offer for ${row.opening.title}`}
            onClick={() => respond(row, 'decline')}
          >
            Decline
          </button>
        </>
      )
    if (isStudent && row.status === 'enrolled' && !isCertified(row))
      return (
        <button
          type="button"
          className="portal-button is-small"
          aria-label={`Edit deliverables for ${row.opening.title}`}
          onClick={() => setDialog({ kind: 'deliverables', id: row.id })}
        >
          Edit deliverables
        </button>
      )
    if (
      row.canCertify &&
      row.status === 'enrolled' &&
      !isCertified(row) &&
      row.deliverables?.posterUrl &&
      row.deliverables.reportUrl
    )
      return (
        <button
          type="button"
          className="portal-button is-small is-primary"
          aria-label={`Certify ${row.applicant.name}`}
          onClick={() => setDialog({ kind: 'certify', id: row.id })}
        >
          Certify
        </button>
      )
    return null
  }

  return (
    <>
      {isStudent && !pipeline.error && (
        <DashboardReadouts
          loading={pipeline.loading}
          items={[
            { label: 'Applications', value: rows.length, tally: true },
            { label: 'In screening', value: count('applied'), tally: true, tone: 'wait' },
            {
              label: 'Enrolled',
              value: rows.filter((row) => row.status === 'enrolled').length,
              tone: 'ok',
            },
            { label: 'Certified', value: count('certified'), tally: true, tone: 'ok' },
          ]}
        />
      )}
      {!isStudent && pipeline.loading && (
        <div className="dashboard-flow-loading" aria-hidden="true">
          {STAGES.map((id) => (
            <i key={id} />
          ))}
        </div>
      )}
      {!isStudent && !pipeline.loading && !pipeline.error && (
        <FlowSchematic<Stage>
          nodes={[
            { id: 'all', label: 'Applied', count: rows.length },
            { id: 'applied', label: 'Screening', count: count('applied'), tone: 'wait' },
            { id: 'enrolled', label: 'Enrolled', count: count('enrolled'), tone: 'ok' },
            { id: 'certified', label: 'Certified', count: count('certified'), tone: 'ok' },
          ]}
          active={stage}
          onSelect={(id) => setStage(id === 'all' ? '' : id)}
        />
      )}
      <Section
        title="Pipeline"
        meta={pipeline.data ? `${shown.length} of ${rows.length}` : undefined}
        actions={
          <StageFilter
            label="Stage"
            parameter="stage"
            options={[
              { id: 'all', label: 'All' },
              { id: 'applied', label: 'In screening', tone: 'wait' },
              { id: 'enrolled', label: 'Enrolled', tone: 'ok' },
              { id: 'certified', label: 'Certified', tone: 'ok' },
            ]}
          />
        }
      >
        <ActionMessage message={action.message} />
        <Loadable loading={pipeline.loading} error={pipeline.error} onRetry={pipeline.reload}>
          {shown.length === 0 ? (
            <p className="portal-empty">No applications.</p>
          ) : (
            <TableWrap label="Pipeline">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th scope="col">Opening</th>
                    {!isStudent && <th scope="col">Applicant</th>}
                    <th scope="col">Mentor</th>
                    <th scope="col">Stage 1</th>
                    <th scope="col">Deliverables</th>
                    <th scope="col">Certificate</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((row) => (
                    <tr key={row.id}>
                      <th scope="row">
                        <Link to={`/portal/openings/${row.opening.id}`}>{row.opening.title}</Link>
                        <small>
                          {[row.opening.number, row.opening.department].filter(Boolean).join(' · ')}
                        </small>
                      </th>
                      {!isStudent && (
                        <td>
                          <Link to={`/portal/students/${row.applicant.id}`}>
                            {row.applicant.name}
                          </Link>
                          {row.applicant.department && <small>{row.applicant.department}</small>}
                        </td>
                      )}
                      <td>{row.mentor.name}</td>
                      <td>
                        <StatusBadge
                          status={row.status}
                          label={row.status === 'submitted' ? 'Applied' : undefined}
                        />
                        {row.status === 'offered' && row.offer?.status === 'pending' ? (
                          <small>Expires {formatDateTime(row.offer.expiresAt)}</small>
                        ) : (
                          <small>Applied {formatDate(row.appliedAt)}</small>
                        )}
                      </td>
                      <td>
                        <DeliverableLinks
                          row={row}
                          subject={isStudent ? row.opening.title : row.applicant.name}
                        />
                      </td>
                      <td>
                        {row.certificate ? (
                          <>
                            <Link to={verifyPath(row.certificate.number)}>
                              {row.certificate.number}
                            </Link>
                            <small>
                              {row.certificate.status === 'revoked' ? (
                                <StatusBadge status="revoked" />
                              ) : (
                                `Issued ${formatDate(row.certificate.issueDate)}`
                              )}
                            </small>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="is-actions">{actions(row)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Loadable>
      </Section>
      <Dialog
        title={dialog?.kind === 'certify' ? 'Certify' : 'Deliverables'}
        open={Boolean(open)}
        onClose={close}
      >
        {open && dialog?.kind === 'deliverables' && (
          <DeliverablesForm row={open} reload={pipeline.reload} close={saved} />
        )}
        {open && dialog?.kind === 'certify' && (
          <CertifyForm row={open} reload={pipeline.reload} close={saved} />
        )}
      </Dialog>
    </>
  )
}
