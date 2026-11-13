import records from './activities.json'

export type Activity = {
  slug: string
  title: string
  department: string
  semester: number
  summary: string
  challenge: string
  process: string
  equipment: string
  faculty: string
  outcome: string
}

// Documented learning activities from the supplied ELCWebsite.docx.
export const activities: Activity[] = records
export const departments = [...new Set(activities.map((activity) => activity.department))]
