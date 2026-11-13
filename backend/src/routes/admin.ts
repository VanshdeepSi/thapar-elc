import type { ApiResponse } from '../types.js'

export function handleAdminDashboard(): ApiResponse<{
  activeCycle: string
  totalProposals: number
  approvedProjects: number
  totalEnrolledStudents: number
  openSeatsRemaining: number
}> {
  return {
    success: true,
    data: {
      activeCycle: 'Summer Internship 2026',
      totalProposals: 154,
      approvedProjects: 142,
      totalEnrolledStudents: 986,
      openSeatsRemaining: 114,
    },
    timestamp: new Date().toISOString(),
  }
}
