import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ProjectStatus } from '../../../utils/api'
import { StatusBadge, formatDate, formatDateTime, seatsLabel } from '../components/PortalShell'
import { KIND_LABEL, type OpeningKind } from './types'

export interface OpeningFactsData {
  kind: OpeningKind
  /** Omitted where only approved openings are shown. */
  status?: ProjectStatus
  approved: boolean
  leadMentorId: string
  leadMentorName: string
  leadMentorEmail?: string
  coMentors: string[]
  department: string
  cycleName: string
  seatsTotal: number
  seatsOpen: number
  applicants?: number
  enrolled?: number
  stipendFunded: boolean
  reward: string
  applicationDeadline: string | null
  submittedAt?: string | null
  reviewedAt?: string | null
  reviewedByName?: string | null
  reviewNote?: string | null
  description: string
  prerequisites: string
  screeningInstructions: string
  screeningQuestions: string[]
}

function Fact({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? 'is-wide' : undefined} data-fact={label}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

export default function OpeningFacts({ opening }: { opening: OpeningFactsData }) {
  return (
    <dl className="portal-facts openings-facts">
      {opening.status && (
        <Fact label="Status">
          <StatusBadge status={opening.status} />
        </Fact>
      )}
      <Fact label="Kind">{KIND_LABEL[opening.kind]}</Fact>
      <Fact label="Lead mentor">
        <Link to={`/portal/faculty/${opening.leadMentorId}`}>{opening.leadMentorName}</Link>
        {opening.leadMentorEmail && <small>{opening.leadMentorEmail}</small>}
      </Fact>
      <Fact label="Co-mentors">{opening.coMentors.join(', ') || '—'}</Fact>
      <Fact label="Department">{opening.department || '—'}</Fact>
      <Fact label="Cycle">{opening.cycleName}</Fact>
      <Fact label="Seats">
        {opening.approved ? seatsLabel(opening.seatsOpen, opening.seatsTotal) : opening.seatsTotal}
      </Fact>
      {opening.applicants !== undefined && <Fact label="Applicants">{opening.applicants}</Fact>}
      {opening.enrolled !== undefined && <Fact label="Enrolled">{opening.enrolled}</Fact>}
      <Fact label="Application deadline">{formatDate(opening.applicationDeadline)}</Fact>
      <Fact label="Reward">{opening.reward || '—'}</Fact>
      <Fact label="Stipend">
        {!opening.approved ? '—' : opening.stipendFunded ? 'Funded' : 'Not funded'}
      </Fact>
      {opening.submittedAt !== undefined && (
        <Fact label="Submitted">
          {opening.submittedAt ? formatDateTime(opening.submittedAt) : '—'}
        </Fact>
      )}
      {opening.reviewedAt !== undefined && (
        <Fact label="Reviewed">
          {opening.reviewedAt ? formatDateTime(opening.reviewedAt) : '—'}
          {opening.reviewedAt && opening.reviewedByName && <small>{opening.reviewedByName}</small>}
        </Fact>
      )}
      {opening.reviewNote && (
        <Fact label="Review note" wide>
          <p className="portal-prose">{opening.reviewNote}</p>
        </Fact>
      )}
      <Fact label="Description" wide>
        <p className="portal-prose">{opening.description || '—'}</p>
      </Fact>
      <Fact label="Prerequisites" wide>
        <p className="portal-prose">{opening.prerequisites || '—'}</p>
      </Fact>
      <Fact label="Screening" wide>
        {opening.screeningInstructions && (
          <p className="portal-prose">{opening.screeningInstructions}</p>
        )}
        {opening.screeningQuestions.length ? (
          <ol>
            {opening.screeningQuestions.map((question, index) => (
              <li key={index}>{question}</li>
            ))}
          </ol>
        ) : (
          !opening.screeningInstructions && '—'
        )}
      </Fact>
    </dl>
  )
}
