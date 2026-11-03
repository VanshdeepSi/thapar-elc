import coordinatorRecords from './faculty.json'
import { leaders } from '../content'

export type FacultyMember = {
  id: string
  name: string
  designation: string
  role: string
  department: string
  photo: string
  photoPosition: string
  source: string
  email?: string
  specialisation?: string
}

export const faculty: FacultyMember[] = [
  ...leaders.map((leader) => ({
    ...leader,
    designation: leader.id === 'r-k-duvedi' ? 'Professor' : 'Associate Professor',
    source: 'ELC centre brief, People; public ELC portal, Leadership',
  })),
  ...coordinatorRecords,
]

export const facultyDepartments = [
  ...new Set(coordinatorRecords.map((member) => member.department)),
]
