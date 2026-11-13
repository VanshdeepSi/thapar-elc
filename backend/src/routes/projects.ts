import type { ApiResponse, ProjectSummary } from '../types.js'

export const SAMPLE_PROJECTS: ProjectSummary[] = [
  {
    id: 'proj_thar_ev',
    projectNumber: 'ELC-2026-01',
    title: 'THAR-eV: Full-Scale All-Terrain Electric Vehicle',
    department: 'Mechanical Engineering',
    leadMentor: 'Dr. R. K. Duvedi',
    coMentors: ['Dr. Anil Arora', 'Dr. Vivek Panwar'],
    seatsTotal: 10,
    seatsOpen: 3,
    status: 'approved',
  },
  {
    id: 'proj_autonomous_vehicle',
    projectNumber: 'ELC-2026-02',
    title: 'Outdoor Autonomous Vehicle & Localization System',
    department: 'Electrical and Instrumentation Engineering',
    leadMentor: 'Dr. Bikramjit Sharma',
    coMentors: ['Dr. Sandeep Mandia'],
    seatsTotal: 10,
    seatsOpen: 0,
    status: 'approved',
  },
  {
    id: 'proj_self_balancing_robot',
    projectNumber: 'ELC-2026-03',
    title: 'Two-Wheeled Autonomous Self-Balancing Robot with PID Control',
    department: 'Mechatronics & Robotics',
    leadMentor: 'Dr. Vivek Panwar',
    coMentors: ['Dr. Shakti Singh'],
    seatsTotal: 8,
    seatsOpen: 2,
    status: 'approved',
  },
  {
    id: 'proj_cyclone_detection',
    projectNumber: 'ELC-2026-04',
    title: 'Multi-Spectral Satellite Imagery AI Cyclone Severity Prediction',
    department: 'Computer Science and Engineering',
    leadMentor: 'Dr. Sharad Saxena',
    coMentors: ['Dr. Himanshu Chawla'],
    seatsTotal: 10,
    seatsOpen: 5,
    status: 'approved',
  },
]

export function handleGetProjects(url: URL): ApiResponse<ProjectSummary[]> {
  const department = url.searchParams.get('department')
  const openOnly = url.searchParams.get('openOnly') === 'true'

  let filtered = [...SAMPLE_PROJECTS]
  if (department) {
    filtered = filtered.filter((p) => p.department.toLowerCase().includes(department.toLowerCase()))
  }
  if (openOnly) {
    filtered = filtered.filter((p) => p.seatsOpen > 0)
  }

  return {
    success: true,
    data: filtered,
    timestamp: new Date().toISOString(),
  }
}
