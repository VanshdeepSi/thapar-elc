import type { ApiResponse, UserProfile } from '../types.js'

export async function handleLogin(request: Request): Promise<{
  status: number
  body: ApiResponse<{ token: string; user: UserProfile }>
}> {
  try {
    const json = (await request.json()) as { token?: string; email?: string }
    const email = json.email || 'student@thapar.edu'

    if (!email.endsWith('@thapar.edu')) {
      return {
        status: 401,
        body: {
          success: false,
          error: 'Only @thapar.edu accounts are eligible to access the ELC portal',
          timestamp: new Date().toISOString(),
        },
      }
    }

    const isFaculty = email.startsWith('faculty.') || email.includes('prof')
    const isAdmin = email.startsWith('admin') || email.includes('elc_management')
    const role = isAdmin ? 'admin' : isFaculty ? 'faculty' : 'student'

    return {
      status: 200,
      body: {
        success: true,
        data: {
          token: `jwt_session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
          user: {
            id: `usr_${Date.now()}`,
            email,
            name: email.split('@')[0].replace('.', ' ').toUpperCase(),
            role,
            department: 'Computer Science and Engineering',
          },
        },
        timestamp: new Date().toISOString(),
      },
    }
  } catch {
    return {
      status: 400,
      body: {
        success: false,
        error: 'Invalid JSON payload',
        timestamp: new Date().toISOString(),
      },
    }
  }
}
