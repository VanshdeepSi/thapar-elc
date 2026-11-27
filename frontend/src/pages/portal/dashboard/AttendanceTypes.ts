export interface LabSession {
  id: string
  /** 'YYYY-MM-DD' */
  date: string
  hours: number
  status: 'present' | 'absent'
  notes: string
  projectId: string
  projectTitle: string
  studentId: string
  studentName: string
  loggedByName: string
}

/** An opening the caller can log for, with its enrolled students. */
export interface RosterOpening {
  id: string
  title: string
  students: { id: string; name: string }[]
}

/** Hours with at most two decimals and no trailing zeros: 3, 3.5, 3.25. */
export const hoursLabel = (hours: number) => String(Math.round(hours * 100) / 100)
