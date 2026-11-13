export interface Env {
  DB?: {
    prepare(query: string): {
      bind(...values: unknown[]): {
        all(): Promise<{ results: unknown[] }>
        first(): Promise<unknown>
        run(): Promise<{ success: boolean }>
      }
    }
  }
  ENVIRONMENT?: string
  PORTAL_ORIGIN?: string
}

export type UserRole = 'student' | 'faculty' | 'admin' | 'public'

export interface UserProfile {
  id: string
  email: string
  name: string
  role: UserRole
  department?: string
  cgpa?: number
  rollNumber?: string
}

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  timestamp: string
}

export interface HealthStatus {
  status: 'ok' | 'degraded' | 'error'
  service: string
  version: string
  environment: string
  uptimeSeconds: number
  database: 'connected' | 'mock' | 'unreachable'
  docsUrl: string
}

export interface ProjectSummary {
  id: string
  projectNumber: string
  title: string
  department: string
  leadMentor: string
  coMentors: string[]
  seatsTotal: number
  seatsOpen: number
  status: 'draft' | 'submitted' | 'approved' | 'rejected'
}

export interface CertificateVerification {
  valid: boolean
  certificateNumber: string
  studentName?: string
  projectTitle?: string
  completionDate?: string
  verificationUrl?: string
}

export interface ContactSubmission {
  name: string
  email: string
  subject: string
  message: string
  department?: string
}
