/** Client for the ELC portal API. Sessions travel in an HttpOnly cookie, never in script. */

// In development Vite proxies /api to the local Worker, so requests stay same-origin.
const API_BASE: string =
  import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? '' : 'https://elc-backend.mlsctiet.com')

export const apiUrl = (path: string) => `${API_BASE}${path}`

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

export async function api<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
    body?: unknown
    signal?: AbortSignal
  } = {},
): Promise<T> {
  let response: Response
  try {
    response = await fetch(apiUrl(path), {
      method: options.method ?? 'GET',
      credentials: 'include',
      cache: 'no-store',
      signal: options.signal,
      headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'The portal could not be reached. Check your connection and try again.')
  }
  const payload = (await response.json().catch(() => null)) as {
    success?: boolean
    data?: T
    error?: string
  } | null
  if (!response.ok || !payload?.success) {
    if (response.status === 401 && !path.startsWith('/api/auth/') && !options.signal?.aborted)
      window.dispatchEvent(new Event('elc-session-refused'))
    throw new ApiError(
      response.status,
      payload?.error ?? 'The portal is unavailable right now. Please try again shortly.',
    )
  }
  if (!path.startsWith('/api/auth/')) window.dispatchEvent(new Event('elc-session-active'))
  return payload.data as T
}

export type UserRole = 'student' | 'faculty' | 'admin'

export interface SessionUser {
  id: string
  email: string
  name: string
  role: UserRole
  department: string | null
  canSwitchRole?: boolean
}

export type ProjectStatus = 'draft' | 'submitted' | 'changes_requested' | 'approved' | 'rejected'

export interface Cycle {
  id: string
  name: string
  startDate: string
  endDate: string
  facultyProposalsDeadline: string | null
  studentEnrolmentDeadline: string | null
}

export interface ActiveCycle extends Cycle {
  proposalsOpen: boolean
  enrolmentOpen: boolean
}

export interface Mentor {
  id: string
  name: string
  email: string
}

export interface Project {
  id: string
  projectNumber: string | null
  cycleId: string
  cycleName: string
  title: string
  description: string
  department: string
  prerequisites: string
  seatsTotal: number
  seatsOpen: number
  status: ProjectStatus
  stipendFunded: boolean
  screeningInstructions: string
  screeningQuestions: string[]
  reviewNote: string | null
  reviewedAt: string | null
  submittedAt: string | null
  updatedAt: string
  leadMentorId: string
  leadMentorName: string
  leadMentorEmail: string
}

export interface ProjectInput {
  title: string
  description: string
  department: string
  prerequisites: string
  seatsTotal: number
  coMentorEmails: string[]
  screeningInstructions: string
  screeningQuestions: string[]
}

export interface Slot {
  id: string
  mode: 'online' | 'offline'
  locationOrUrl: string
  startTime: string
  durationMinutes: number
  capacity: number
  bookedCount: number
}

export type ApplicantStatus =
  'submitted' | 'slot_booked' | 'screened' | 'offered' | 'enrolled' | 'declined' | 'closed'

export interface Applicant {
  applicantName: string
  applicantEmail: string
  id: string
  status: ApplicantStatus
  createdAt: string
  answers: string[]
  slotId: string | null
  student: {
    id: string
    name: string
    email: string
    department: string | null
    rollNumber: string | null
    cgpa: number | null
  }
  offer: {
    id: string
    status: 'pending' | 'accepted' | 'declined' | 'expired' | 'withdrawn'
    sentAt: string
    expiresAt: string
  } | null
}
