import type { Applicant, ApplicantStatus, Mentor, Project, Slot } from '../../../utils/api'

export const KINDS = ['project', 'fellowship', 'hackathon', 'event'] as const
export type OpeningKind = (typeof KINDS)[number]

export const KIND_LABEL: Record<OpeningKind, string> = {
  project: 'Project',
  fellowship: 'Fellowship',
  hackathon: 'Hackathon',
  event: 'Event',
}

export const isKind = (value: string): value is OpeningKind =>
  (KINDS as readonly string[]).includes(value)

export interface Opening extends Project {
  kind: OpeningKind
  reward: string
  applicationDeadline: string | null
}

/** `admin` reads; only `lead` and `co_mentor` act on the opening. Other faculty get a 404. */
export type Access = 'lead' | 'co_mentor' | 'admin'

export interface StaffDetail {
  project: Opening & { coMentors: Mentor[]; access: Access; reviewedByName: string | null }
  slots: Slot[]
  applicants: Applicant[]
}

export interface MyOpening extends Opening {
  access: 'lead' | 'co_mentor'
  applicantsOpen: number
  offersPending: number
}

/** An approved opening as every signed-in person may see it. */
export interface ListedOpening {
  id: string
  projectNumber: string | null
  title: string
  kind: OpeningKind
  reward: string
  applicationDeadline: string | null
  description: string
  department: string
  prerequisites: string
  seatsTotal: number
  seatsOpen: number
  stipendFunded: boolean
  cycleName: string
  leadMentorId: string
  leadMentor: string
  coMentors: string[]
  applicationsOpen: boolean
  screeningInstructions?: string
  screeningQuestions?: string[]
}

export interface Listing {
  cycle: { name: string; startDate: string; endDate: string } | null
  projects: ListedOpening[]
  total: number
  slots?: Slot[]
}

export interface Application {
  id: string
  status: ApplicantStatus
  createdAt: string
  project: { id: string; projectNumber: string | null; title: string }
  answers: string[]
  slot: {
    startTime: string
    mode: 'online' | 'offline'
    locationOrUrl: string
    durationMinutes: number
  } | null
  offer: Applicant['offer']
}

/** An application is shown as "Applied" until the mentor acts on it. */
export const applicationLabel = (status: ApplicantStatus) =>
  status === 'submitted' ? 'Applied' : undefined

export const modeLabel = (mode: 'online' | 'offline') =>
  mode === 'online' ? 'Online' : 'In person'
