import type { ApiResponse } from '../types.js'

export async function handleAcceptOffer(request: Request): Promise<{
  status: number
  body: ApiResponse<{ enrollmentId: string; status: string; message: string }>
}> {
  try {
    const json = (await request.json()) as { offerId?: string }
    if (!json.offerId) {
      return {
        status: 400,
        body: {
          success: false,
          error: 'offerId is required',
          timestamp: new Date().toISOString(),
        },
      }
    }

    return {
      status: 200,
      body: {
        success: true,
        data: {
          enrollmentId: `enr_${Date.now()}`,
          status: 'enrolled',
          message:
            'Offer accepted successfully. Other project enquiries have been automatically closed.',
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
