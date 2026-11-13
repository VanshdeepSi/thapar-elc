import { openApiSpec } from './openapi.js'
import { handleAdminDashboard } from './routes/admin.js'
import { handleLogin } from './routes/auth.js'
import { handleVerifyCertificate } from './routes/certificates.js'
import { handleContact } from './routes/contact.js'
import { handleHealth } from './routes/health.js'
import { handleAcceptOffer } from './routes/offers.js'
import { handleGetProjects } from './routes/projects.js'
import { handleBookSlot } from './routes/slots.js'
import { renderSwaggerUi } from './swagger-ui.js'
import type { Env } from './types.js'

function corsHeaders(origin = '*'): HeadersInit {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  }
}

export default {
  async fetch(request: Request, env: Env = {}): Promise<Response> {
    const url = new URL(request.url)
    const pathname = url.pathname
    const method = request.method
    const origin = request.headers.get('Origin') || '*'

    // Handle CORS preflight
    if (method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(origin),
      })
    }

    const defaultHeaders = {
      'Content-Type': 'application/json',
      ...corsHeaders(origin),
    }

    try {
      // 1. Health check
      if (pathname === '/health' || pathname === '/api/health') {
        const health = handleHealth(env)
        return new Response(JSON.stringify(health), {
          status: 200,
          headers: defaultHeaders,
        })
      }

      // 2. OpenAPI JSON Spec
      if (pathname === '/openapi.json' || pathname === '/api/openapi.json') {
        return new Response(JSON.stringify(openApiSpec, null, 2), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders(origin),
          },
        })
      }

      // 3. Swagger UI Documentation
      if (pathname === '/docs' || pathname === '/api/docs' || pathname === '/') {
        const html = renderSwaggerUi('/openapi.json')
        return new Response(html, {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            ...corsHeaders(origin),
          },
        })
      }

      // 4. Auth
      if (pathname === '/api/auth/login' && method === 'POST') {
        const result = await handleLogin(request)
        return new Response(JSON.stringify(result.body), {
          status: result.status,
          headers: defaultHeaders,
        })
      }

      // 5. Projects Directory
      if (pathname === '/api/projects' && method === 'GET') {
        const result = handleGetProjects(url)
        return new Response(JSON.stringify(result), {
          status: 200,
          headers: defaultHeaders,
        })
      }

      // 6. Slot Booking
      if (pathname === '/api/slots/book' && method === 'POST') {
        const result = await handleBookSlot(request)
        return new Response(JSON.stringify(result.body), {
          status: result.status,
          headers: defaultHeaders,
        })
      }

      // 7. Offer Acceptance
      if (pathname === '/api/offers/accept' && method === 'POST') {
        const result = await handleAcceptOffer(request)
        return new Response(JSON.stringify(result.body), {
          status: result.status,
          headers: defaultHeaders,
        })
      }

      // 7b. Contact Form
      if (pathname === '/api/contact' && method === 'POST') {
        const body = await request.json().catch(() => null)
        const result = handleContact(body)
        return new Response(JSON.stringify(result.response), {
          status: result.statusCode,
          headers: defaultHeaders,
        })
      }

      // 8. Public Certificate Verification
      if (pathname.startsWith('/api/verify/') && method === 'GET') {
        const certificateId = pathname.replace('/api/verify/', '')
        const result = handleVerifyCertificate(certificateId)
        return new Response(JSON.stringify(result.body), {
          status: result.status,
          headers: defaultHeaders,
        })
      }

      // 9. Admin Dashboard
      if (pathname === '/api/admin/dashboard' && method === 'GET') {
        const result = handleAdminDashboard()
        return new Response(JSON.stringify(result), {
          status: 200,
          headers: defaultHeaders,
        })
      }

      // Not found
      return new Response(
        JSON.stringify({
          success: false,
          error: `Route not found: ${method} ${pathname}. Visit /docs for available endpoints.`,
          timestamp: new Date().toISOString(),
        }),
        {
          status: 404,
          headers: defaultHeaders,
        },
      )
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Internal Server Error'
      return new Response(
        JSON.stringify({
          success: false,
          error: errorMessage,
          timestamp: new Date().toISOString(),
        }),
        {
          status: 500,
          headers: defaultHeaders,
        },
      )
    }
  },
}
