import { HttpError, audit, oneOf, readBody, text, thaparEmail, type Context } from '../http.js'
import {
  adminEmails,
  currentUser,
  endSession,
  signInUser,
  startSession,
  verifyGoogleIdToken,
} from '../session.js'

async function devLoginEnabled({ env, url, db }: Context): Promise<boolean> {
  return (
    env.DEV_LOGIN === 'true' &&
    env.ENVIRONMENT === 'development' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    // Older and unavailable databases cannot establish that development login is safe.
    Boolean(await db.one('SELECT id FROM development_login WHERE id = 1').catch(() => null))
  )
}

/** Tells the sign-in page which methods this deployment actually supports. */
export async function authConfig(ctx: Context) {
  return {
    googleClientId: ctx.env.GOOGLE_CLIENT_ID || null,
    devLogin: await devLoginEnabled(ctx),
  }
}

function signedIn(ctx: Context, identity: Parameters<typeof signInUser>[2]): Promise<Response> {
  return ctx.db.tx(async () => {
    const user = await signInUser(ctx.db, ctx.env, identity)
    await endSession(ctx.db, ctx.request)
    const setCookie = await startSession(ctx.db, ctx.request, user.id)
    // Every sign-in is on the audit trail, so admin and staff access can be reviewed later.
    await audit({ ...ctx, user }, 'auth.sign_in', 'user', user.id, {
      method: identity.sub ? 'google' : 'development',
      role: user.role,
    })
    return new Response(
      JSON.stringify({ success: true, data: { user }, timestamp: new Date().toISOString() }),
      { headers: { 'Content-Type': 'application/json', 'Set-Cookie': setCookie } },
    )
  })
}

export async function googleLogin(ctx: Context): Promise<Response> {
  const clientId = ctx.env.GOOGLE_CLIENT_ID
  if (!clientId) throw new HttpError(503, 'Google sign-in is not configured for this deployment.')
  const body = await readBody(ctx.request)
  const credential = text(body, 'credential', 'Google credential', { min: 1, max: 4096 })
  const identity = await verifyGoogleIdToken(credential, clientId)
  return signedIn(ctx, identity)
}

export async function devLogin(ctx: Context): Promise<Response> {
  if (!(await devLoginEnabled(ctx))) throw new HttpError(404, 'Not found.')
  const body = await readBody(ctx.request)
  const email = thaparEmail(body.email)
  return signedIn(ctx, {
    email,
    name: text(body, 'name', 'Name', { max: 120 }),
  })
}

export async function logout(ctx: Context): Promise<Response> {
  const setCookie = await endSession(ctx.db, ctx.request)
  return new Response(
    JSON.stringify({ success: true, data: { user: null }, timestamp: new Date().toISOString() }),
    { status: 200, headers: { 'Content-Type': 'application/json', 'Set-Cookie': setCookie } },
  )
}

export async function switchRole(ctx: Context) {
  const user = await currentUser(ctx.db, ctx.request)
  if (!user) throw new HttpError(401, 'Sign in first.')
  if (!adminEmails(ctx.env).includes(user.email.toLowerCase())) {
    throw new HttpError(403, 'Only configured administrators can switch roles.')
  }
  const body = await readBody(ctx.request)
  const role = oneOf(body, 'role', 'Role', ['admin', 'faculty', 'student'] as const)
  await ctx.db.query('UPDATE users SET role = $1, updated_at = now() WHERE id = $2', [
    role,
    user.id,
  ])
  await audit({ ...ctx, user }, 'auth.switch_role', 'user', user.id, {
    from: user.role,
    to: role,
  })
  return {
    user: {
      ...user,
      role,
      canSwitchRole: true,
    },
  }
}
