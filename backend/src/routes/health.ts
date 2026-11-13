import type { ApiResponse, Env, HealthStatus } from '../types.js'

export function handleHealth(env?: Env): ApiResponse<HealthStatus> {
  const hasDb = Boolean(env && env.DB)

  return {
    success: true,
    data: {
      status: 'ok',
      service: 'elc-backend-worker',
      version: '1.0.0',
      environment: env?.ENVIRONMENT || 'development',
      uptimeSeconds: Math.floor(process.uptime ? process.uptime() : 0),
      database: hasDb ? 'connected' : 'mock',
      docsUrl: '/docs',
    },
    timestamp: new Date().toISOString(),
  }
}
