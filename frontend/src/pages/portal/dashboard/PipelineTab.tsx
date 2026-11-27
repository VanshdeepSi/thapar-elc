import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { api } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  Loadable,
  Section,
  Segmented,
  Sheet,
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
import StaffOverview from './StaffOverview'

interface Deliverables {
  posterUrl: string | null
  reportUrl: string | null
  repoUrl: string | null
  updatedAt: string
}

export interface PipelineRow {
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

const STAGES = ['all', 'applied', 'offered', 'enrolled', 'ready', 'certified'] as const
export type Stage = (typeof STAGES)[number]

export const isCertified = (row: PipelineRow) => row.certificate?.status === 'confirmed'
const isOpenApplication = (row: PipelineRow) =>
  row.status !== 'enrolled' && row.status !== 'declined' && row.status !== 'closed'

/** Enrolled, uncertified, both documents filed and the caller may issue the certificate. */
export const isReady = (row: PipelineRow) =>
  row.canCertify &&
  row.status === 'enrolled' &&
  !isCertified(row) &&
  Boolean(row.deliverables?.posterUrl && row.deliverables.reportUrl)

function inStage(row: PipelineRow, stage: Stage, student: boolean) {
  if (stage === 'applied')
    return student ? isOpenApplication(row) : ['submitted', 'slot_booked'].includes(row.status)
  if (stage === 'offered') return row.status === 'offered' && row.offer?.status === 'pending'
  if (stage === 'ready') return isReady(row)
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

function StageDate({ row }: { row: PipelineRow }) {
  if (row.status === 'offered' && row.offer?.status === 'pending')
    return <small>Expires {formatDateTime(row.offer.expiresAt)}</small>
  return <small>Applied {formatDate(row.appliedAt)}</small>
}

function CertificateCell({ row }: { row: PipelineRow }) {
  if (!row.certificate) return <span className="pipeline-none">—</span>
  return (
    <span className="pipeline-certificate">
      <Link
        to={verifyPath(row.certificate.number)}
        className={row.certificate.status === 'revoked' ? 'is-revoked' : undefined}
      >
        {row.certificate.number}
      </Link>
      {row.certificate.status === 'revoked' ? (
        <small className="portal-certificate-revoked">Revoked</small>
      ) : (
        <small>Issued {formatDate(row.certificate.issueDate)}</small>
      )}
    </span>
  )
}

/** The full application record, opened from any row. */
function PipelineRecord({
  row,
  isStudent,
  actions,
}: {
  row: PipelineRow
  isStudent: boolean
  actions: ReactNode
}) {
  return (
    <div className="pipeline-record">
      <dl className="portal-facts">
        <div className="is-wide">
          <dt>Opening</dt>
          <dd>
            <Link to={`/portal/openings/${row.opening.id}`}>{row.opening.title}</Link>
            <small>
              {[row.opening.number, row.opening.department, row.opening.kind]
                .filter(Boolean)
                .join(' · ')}
            </small>
          </dd>
        </div>
        {!isStudent && (
          <div>
            <dt>Applicant</dt>
            <dd>
              <Link to={`/portal/students/${row.applicant.id}`}>{row.applicant.name}</Link>
              {row.applicant.department && <small>{row.applicant.department}</small>}
            </dd>
          </div>
        )}
        <div>
          <dt>Mentor</dt>
          <dd>{row.mentor.name}</dd>
        </div>
        <div>
          <dt>Stage</dt>
          <dd>
            <StatusBadge
              status={row.status}
              label={row.status === 'submitted' ? 'Applied' : undefined}
            />
            <StageDate row={row} />
          </dd>
        </div>
        <div>
          <dt>Deliverables</dt>
          <dd>
            <DeliverableLinks
              row={row}
              subject={isStudent ? row.opening.title : row.applicant.name}
            />
            {row.deliverables && <small>Updated {formatDate(row.deliverables.updatedAt)}</small>}
          </dd>
        </div>
        <div>
          <dt>Certificate</dt>
          <dd>
            <CertificateCell row={row} />
          </dd>
        </div>
      </dl>
      {actions && <div className="pipeline-record-actions">{actions}</div>}
    </div>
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
  const [detailId, setDetailId] = useState<string | null>(null)
  if (!user) return null

  const isStudent = user.role === 'student'
  const rows = pipeline.data?.rows ?? []
  const stage =
    STAGES.find(
      (id) =>
        id === requested &&
        // Only admins issue certificates, so only they filter for rows ready to certify.
        (id !== 'ready' || user.role === 'admin') &&
        (!isStudent || id !== 'offered'),
    ) ?? 'all'
  const shown = rows.filter((row) => inStage(row, stage, isStudent))
  const count = (id: Stage) => rows.filter((row) => inStage(row, id, isStudent)).length
  const open = dialog ? rows.find((row) => row.id === dialog.id) : undefined
  const detail = detailId ? rows.find((row) => row.id === detailId) : undefined
  // A single-mentor ledger repeats one name on every row; the sheet still shows it.
  const showMentor = isStudent || new Set(shown.map((row) => row.mentor.id)).size > 1
  const subjectOf = (row: PipelineRow) => (isStudent ? row.opening.title : row.applicant.name)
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
    if (isReady(row))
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
            { label: 'Applications', value: rows.length },
            { label: 'In screening', value: count('applied'), tone: 'wait' },
            {
              label: 'Enrolled',
              value: rows.filter((row) => row.status === 'enrolled').length,
              tone: 'ok',
            },
            { label: 'Certified', value: count('certified'), tone: 'ok' },
          ]}
        />
      )}
      {!isStudent && pipeline.loading && (
        <div className="overview-loading" aria-hidden="true">
          {Array.from({ length: 7 }, (_, index) => (
            <i key={index} />
          ))}
        </div>
      )}
      {!isStudent && !pipeline.loading && !pipeline.error && (
        <StaffOverview
          rows={rows}
          onStage={(id) => {
            setStage(id === 'all' ? '' : id)
            requestAnimationFrame(() =>
              document.querySelector('.dashboard-view .portal-section')?.scrollIntoView({
                block: 'start',
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'auto'
                  : 'smooth',
              }),
            )
          }}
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
              {
                id: 'applied',
                label: isStudent ? 'In screening' : 'Needs screening',
                tone: 'wait',
              },
              ...(!isStudent
                ? [
                    {
                      id: 'offered' as const,
                      label: 'Awaiting student response',
                      tone: 'wait' as const,
                    },
                  ]
                : []),
              { id: 'enrolled', label: 'Enrolled', tone: 'ok' },
              ...(user.role === 'admin'
                ? [{ id: 'ready' as const, label: 'Ready to certify', tone: 'wait' as const }]
                : []),
              { id: 'certified', label: 'Certified', tone: 'ok' },
            ]}
          />
        }
      >
        <ActionMessage message={action.message} />
        <Loadable loading={pipeline.loading} error={pipeline.error} onRetry={pipeline.reload}>
          {shown.length === 0 ? (
            <div className="portal-empty">
              {!isStudent && stage !== 'all' ? (
                <>
                  <p>
                    {
                      {
                        applied: 'No applications need screening.',
                        offered: 'No offers awaiting student response.',
                        enrolled: 'No enrolled applications.',
                        ready: 'No applications ready to certify.',
                        certified: 'No certified applications.',
                      }[stage]
                    }
                  </p>
                  <button
                    type="button"
                    className="portal-button is-small"
                    onClick={() => setStage('')}
                  >
                    Show all
                  </button>
                </>
              ) : (
                'No applications.'
              )}
            </div>
          ) : (
            <TableWrap label="Pipeline">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th scope="col" className="is-opening">
                      Opening
                    </th>
                    {!isStudent && (
                      <th scope="col" className="is-person">
                        Applicant
                      </th>
                    )}
                    {showMentor && (
                      <th scope="col" className="is-person">
                        Mentor
                      </th>
                    )}
                    <th scope="col" className="is-stage">
                      Stage
                    </th>
                    <th scope="col" className="is-deliverables">
                      Deliverables
                    </th>
                    <th scope="col" className="is-outcome">
                      Outcome
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((row) => (
                    <tr
                      key={row.id}
                      data-ready={(!isStudent && isReady(row)) || undefined}
                      onClick={(event) => {
                        // Links and buttons keep their own behaviour; the rest of the row opens the record.
                        if ((event.target as HTMLElement).closest('a, button')) return
                        setDetailId(row.id)
                      }}
                    >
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
                      {showMentor && <td>{row.mentor.name}</td>}
                      <td>
                        <span className="pipeline-stage">
                          <StatusBadge
                            status={row.status}
                            label={row.status === 'submitted' ? 'Applied' : undefined}
                          />
                          <StageDate row={row} />
                        </span>
                      </td>
                      <td>
                        <DeliverableLinks row={row} subject={subjectOf(row)} />
                      </td>
                      <td className="is-actions">
                        {actions(row) ?? <CertificateCell row={row} />}
                        <button
                          type="button"
                          className="pipeline-details"
                          aria-label={`Details for ${subjectOf(row)}`}
                          onClick={() => setDetailId(row.id)}
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Loadable>
      </Section>
      <Sheet
        title={detail ? subjectOf(detail) : 'Application'}
        open={Boolean(detail) && !open}
        onClose={() => setDetailId(null)}
      >
        {detail && <PipelineRecord row={detail} isStudent={isStudent} actions={actions(detail)} />}
      </Sheet>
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
