import type { ApiResponse, ContactSubmission } from '../types.js'

export function handleContact(body: unknown): {
  statusCode: number
  response: ApiResponse<{ messageId: string }>
} {
  if (!body || typeof body !== 'object') {
    return {
      statusCode: 400,
      response: {
        success: false,
        error: 'Invalid request body',
        timestamp: new Date().toISOString(),
      },
    }
  }

  const payload = body as Partial<ContactSubmission>
  if (!payload.name || !payload.email || !payload.message) {
    return {
      statusCode: 400,
      response: {
        success: false,
        error: 'Name, email, and message are required fields',
        timestamp: new Date().toISOString(),
      },
    }
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(payload.email)) {
    return {
      statusCode: 400,
      response: {
        success: false,
        error: 'Invalid email address format',
        timestamp: new Date().toISOString(),
      },
    }
  }

  const messageId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
  return {
    statusCode: 201,
    response: {
      success: true,
      data: { messageId },
      timestamp: new Date().toISOString(),
    },
  }
}
