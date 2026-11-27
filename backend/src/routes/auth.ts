import { HttpError, readBody, text, thaparEmail, type Context } from '../http.js'
import { endSession, signInUser, startSession, verifyGoogleIdToken } from '../session.js'
import type { Env } from '../types.js'

export function devLoginEnabled(env: Env): boolean {
  return env.DEV_LOGIN === 'true' && env.ENVIRONMENT !== 'production'
}

/** Tells the sign-in page which methods this deployment actually supports. */
export function authConfig(ctx: Context) {
  return {
    googleClientId: ctx.env.GOOGLE_CLIENT_ID || null,
    devLogin: devLoginEnabled(ctx.env),
  }
}

function signedIn(user: unknown, setCookie: string): Response {
  return new Response(
    JSON.stringify({ success: true, data: { user }, timestamp: new Date().toISOString() }),
    { status: 200, headers: { 'Content-Type': 'application/json', 'Set-Cookie': setCookie } },
  )
}

export async function googleLogin(ctx: Context): Promise<Response> {
  const clientId = ctx.env.GOOGLE_CLIENT_ID
  if (!clientId) throw new HttpError(503, 'Google sign-in is not configured for this deployment.')
  const body = await readBody(ctx.request)
  const credential = text(body, 'credential', 'Google credential', { min: 1, max: 4096 })
  const identity = await verifyGoogleIdToken(credential, clientId)
  const user = await signInUser(ctx.db, ctx.env, identity)
  return signedIn(user, await startSession(ctx.db, ctx.request, user.id))
}

export async function devLogin(ctx: Context): Promise<Response> {
  if (!devLoginEnabled(ctx.env)) throw new HttpError(404, 'Not found.')
  const body = await readBody(ctx.request)
  const email = thaparEmail(body.email)
  const user = await signInUser(ctx.db, ctx.env, {
    email,
    name: text(body, 'name', 'Name', { max: 120 }),
  })
  return signedIn(user, await startSession(ctx.db, ctx.request, user.id))
}

export async function logout(ctx: Context): Promise<Response> {
  const setCookie = await endSession(ctx.db, ctx.request)
  return new Response(
    JSON.stringify({ success: true, data: { user: null }, timestamp: new Date().toISOString() }),
    { status: 200, headers: { 'Content-Type': 'application/json', 'Set-Cookie': setCookie } },
  )
}
