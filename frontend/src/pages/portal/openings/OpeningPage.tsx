import { useContext, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import useApi from '../../../hooks/useApi'
import { useSession } from '../../../hooks/useSession'
import { api } from '../../../utils/api'
import {
  ActionMessage,
  Dialog,
  Loadable,
  Notice,
  PortalShell,
  Section,
  Stats,
  useToast,
  useAction,
} from '../components/PortalShell'
import { PortalPageContext } from '../components/PortalContext'
import ProjectMessages from '../support/ProjectMessages'
import OpeningApplicants from './OpeningApplicants'
import { openingListPath } from './OpeningListLink'
import OpeningFacts from './OpeningFacts'
import OpeningReview, { type DecisionRecord } from './OpeningReview'
import DecisionReceipt from './DecisionReceipt'
import OpeningSlots from './OpeningSlots'
import OpeningStudent from './OpeningStudent'
import { KIND_LABEL, type StaffDetail } from './types'
import './openings.css'

const BACK = { to: '/portal/openings', label: 'Openings' }

function DeleteDraft({ id, title, list }: { id: string; title: string; list: string }) {
  const navigate = useNavigate()
  const action = useAction()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="portal-button is-danger" onClick={() => setOpen(true)}>
        Delete
      </button>
      <Dialog title="Delete draft" open={open} onClose={() => setOpen(false)}>
        <div className="portal-form">
          <p>{title}</p>
          <ActionMessage message={action.message} />
          <div className="portal-actions">
            <button
              type="button"
              className="portal-button is-danger"
              disabled={action.busy}
              onClick={async () => {
                const deleted = await action.run(() =>
                  api(`/api/faculty/projects/${id}`, { method: 'DELETE' }),
                )
                if (deleted) navigate(list, { replace: true })
              }}
            >
              Delete draft
            </button>
            <button type="button" className="portal-button" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      </Dialog>
    </>
  )
}

function StaffOpening({ id, admin }: { id: string; admin: boolean }) {
  const location = useLocation()
  const base = `/api/faculty/projects/${id}`
  const detail = useApi<StaffDetail>(base)
  const page = useContext(PortalPageContext)
  const action = useAction(detail.reload)
  const { run, busy } = action
  const { toast } = useToast()
  const [receipt, setReceipt] = useState<DecisionRecord | null>(null)
  const project = detail.data?.project
  const list = openingListPath(location.state?.list)
  const saved = Boolean((location.state as { saved?: boolean } | null)?.saved)
  const lead = project?.access === 'lead'
  const editable = lead && (project.status === 'draft' || project.status === 'changes_requested')
  const post = (path: string) => async () => {
    await api(`${base}/${path}`, { method: 'POST' })
    page?.refreshWorkspace()
  }

  return (
    <PortalShell
      title={project?.title ?? 'Opening'}
      meta={
        project &&
        [project.projectNumber, KIND_LABEL[project.kind], project.cycleName]
          .filter(Boolean)
          .join(' · ')
      }
      back={{
        to: list,
        label: list.startsWith('/portal/openings/review') ? 'Review queue' : 'Openings',
      }}
      actions={
        lead &&
        project.status !== 'approved' &&
        project.status !== 'rejected' && (
          <>
            {editable && (
              <>
                <button
                  type="button"
                  className="portal-button is-primary"
                  disabled={busy}
                  onClick={() => run(post('submit'), 'Submitted for review.')}
                >
                  {project.status === 'draft' ? 'Submit' : 'Resubmit'}
                </button>
                <Link className="portal-button" to={`/portal/openings/${id}/edit`} state={{ list }}>
                  Edit
                </Link>
              </>
            )}
            {project.status === 'submitted' && (
              <button
                type="button"
                className="portal-button"
                disabled={busy}
                onClick={() => run(post('withdraw'), 'Withdrawn to draft.')}
              >
                Withdraw
              </button>
            )}
            {project.status === 'draft' && (
              <DeleteDraft
                id={id}
                title={project.title}
                list={openingListPath(location.state?.list, '/portal/openings?view=mine')}
              />
            )}
          </>
        )
      }
    >
      <Loadable loading={detail.loading} error={detail.error} onRetry={detail.reload}>
        {project && detail.data && (
          <>
            {action.message ? (
              <ActionMessage message={action.message} />
            ) : (
              saved && (
                <Notice tone="success">
                  <p>Saved.</p>
                </Notice>
              )
            )}
            {receipt && <DecisionReceipt record={receipt} title={project.title} id={id} />}
            {project.status === 'approved' && project.access !== 'viewer' && (
              <div className="openings-readouts">
                <Stats
                  items={[
                    {
                      label: 'Open seats',
                      value: project.seatsOpen,
                      note: `${project.seatsTotal} total`,
                    },
                    { label: 'Applicants', value: detail.data.applicants.length },
                    {
                      label: 'Offers pending',
                      value: detail.data.applicants.filter(
                        (applicant) => applicant.offer?.status === 'pending',
                      ).length,
                      tone: 'wait',
                    },
                    { label: 'Interview slots', value: detail.data.slots.length },
                  ]}
                />
              </div>
            )}
            <div
              className="openings-detail"
              data-review={(admin && project.status === 'submitted') || undefined}
            >
              <Section title="Details">
                <div className="openings-facts-panel">
                  <OpeningFacts
                    opening={{
                      ...project,
                      approved: project.status === 'approved',
                      coMentors: project.coMentors.map((mentor) => mentor.name),
                    }}
                  />
                </div>
              </Section>
              {admin && project.status === 'submitted' && (
                <OpeningReview
                  id={id}
                  run={run}
                  busy={busy}
                  onRecorded={(record) => {
                    setReceipt(record)
                    toast('Decision recorded.', { tone: 'success' })
                  }}
                />
              )}
            </div>
            <div className="openings-ledger">
              {project.status === 'approved' && project.access !== 'viewer' && (
                <>
                  <OpeningApplicants detail={detail.data} action={action} />
                  <OpeningSlots detail={detail.data} run={run} busy={busy} reload={detail.reload} />
                  <ProjectMessages projectId={id} />
                </>
              )}
            </div>
          </>
        )}
      </Loadable>
    </PortalShell>
  )
}

/** One opening. Mentors and admins manage it; students apply and answer offers. */
export default function OpeningPage() {
  const { user } = useSession()
  const { id } = useParams()
  if (!user || !id) return null
  return user.role === 'student' ? (
    <OpeningStudent id={id} back={BACK} />
  ) : (
    <StaffOpening key={id} id={id} admin={user.role === 'admin'} />
  )
}
