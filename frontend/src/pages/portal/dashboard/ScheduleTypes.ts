export interface TimetableBlock {
  id: string
  /** 1 = Monday … 7 = Sunday */
  weekday: number
  /** 'HH:MM' */
  startTime: string
  endTime: string
  title: string
  location: string
  cohort: string
  mentorId: string | null
  mentorName: string | null
}

export interface Timetable {
  cycle: { id: string; name: string } | null
  blocks: TimetableBlock[]
  /** Accounts an admin can assign to a block; empty for everyone else. */
  mentors: { id: string; name: string }[]
}

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const

export type MeetingStatus = 'scheduled' | 'completed' | 'cancelled'

export interface Meeting {
  id: string
  scheduledAt: string
  agenda: string
  status: MeetingStatus
  projectId: string | null
  projectTitle: string | null
  facultyId: string
  facultyName: string
  studentId: string
  studentName: string
  createdByName: string
}

/** Someone the caller can meet, with the openings the meeting can be about. */
export interface MeetingPerson {
  id: string
  name: string
  openings: { id: string; title: string }[]
}
