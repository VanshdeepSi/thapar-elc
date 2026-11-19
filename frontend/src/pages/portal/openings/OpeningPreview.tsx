import { useState } from 'react'
import OpeningListLink from './OpeningListLink'
import useApi from '../../../hooks/useApi'
import {
  ActionMessage,
  Dialog,
  Loadable,
  Sheet,
  useAction,
  useToast,
} from '../components/PortalShell'
import OpeningFacts from './OpeningFacts'
import OpeningReview, { type DecisionRecord } from './OpeningReview'
import type { StaffDetail } from './types'

export default function OpeningPreview({
  id,
  onClose,
  onRecorded,
  reload,
}: {
  id: string
  onClose: () => void
  onRecorded: (record: DecisionRecord, title: string) => void
  reload: () => void
}) {
  const detail = useApi<StaffDetail>(`/api/faculty/projects/${id}`)
  const [decisionTitle, setDecisionTitle] = useState<string | null>(null)
  const action = useAction(() => {
    detail.reload()
    reload()
  })
  const { toast } = useToast()
  const project = detail.data?.project
  return (
    <>
      <Sheet title="Opening preview" open onClose={onClose}>
        <Loadable loading={detail.loading} error={detail.error} onRetry={detail.reload}>
          {project && (
            <div className="openings-preview">
              <header className="openings-preview-heading">
                {project.projectNumber && <p className="portal-meta">{project.projectNumber}</p>}
                <h3>{project.title}</h3>
                <div className="portal-actions">
                  <OpeningListLink className="portal-button" to={`/portal/openings/${id}`}>
                    Open opening
                  </OpeningListLink>
                  {project.status === 'submitted' && (
                    <button
                      className="portal-button is-primary"
                      onClick={() => setDecisionTitle(project.title)}
                    >
                      Record decision
                    </button>
                  )}
                </div>
              </header>
              <OpeningFacts
                opening={{
                  ...project,
                  applicants: detail.data?.applicants.length,
                  enrolled: detail.data?.applicants.filter((person) => person.status === 'enrolled')
                    .length,
                  approved: project.status === 'approved',
                  coMentors: project.coMentors.map((mentor) => mentor.name),
                }}
              />
            </div>
          )}
        </Loadable>
      </Sheet>
      {decisionTitle && (
        <Dialog title="Review opening" open onClose={() => setDecisionTitle(null)}>
          <p className="openings-dialog-subject">{decisionTitle}</p>
          <ActionMessage message={action.message} />
          <OpeningReview
            id={id}
            run={action.run}
            busy={action.busy}
            onRecorded={(record) => {
              toast('Decision recorded.', { tone: 'success' })
              onRecorded(record, decisionTitle)
            }}
          />
        </Dialog>
      )}
    </>
  )
}
