import type { ApiResponse } from '../types.js'

export async function handleBookSlot(request: Request): Promise<{
  status: number
  body: ApiResponse<{ bookingId: string; slotId: string; status: string }>
}> {
  try {
    const json = (await request.json()) as { projectId?: string; slotId?: string }
    if (!json.projectId || !json.slotId) {
      return {
        status: 400,
        body: {
          success: false,
          error: 'projectId and slotId are required',
          timestamp: new Date().toISOString(),
        },
      }
    }

    return {
      status: 200,
      body: {
        success: true,
        data: {
          bookingId: `bk_${Date.now()}`,
          slotId: json.slotId,
          status: 'confirmed',
        },
        timestamp: new Date().toISOString(),
      },
    }
  } catch {
    return {
      status: 400,
      body: {
        success: false,
        error: 'Invalid request body',
        timestamp: new Date().toISOString(),
      },
    }
  }
}
