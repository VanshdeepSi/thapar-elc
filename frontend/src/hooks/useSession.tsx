import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { api, type SessionUser } from '../utils/api'

interface Session {
  /** `loading` until the first check completes; pages must not redirect before then. */
  status: 'loading' | 'ready'
  user: SessionUser | null
  /** True once the person has chosen to sign out, so guards do not offer a way back in. */
  signedOut: boolean
  setUser: (user: SessionUser) => void
  signOut: () => Promise<void>
}

const SessionContext = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Session['status']>('loading')
  const [user, setCurrentUser] = useState<SessionUser | null>(null)
  const [signedOut, setSignedOut] = useState(false)

  const pending = useRef<AbortController | null>(null)
  const channel = useRef<BroadcastChannel | null>(null)

  const verify = useCallback(async (hideWorkspace = false) => {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    if (hideWorkspace) setStatus('loading')
    try {
      const { user } = await api<{ user: SessionUser | null }>('/api/auth/me', {
        signal: controller.signal,
      })
      if (!controller.signal.aborted) setCurrentUser(user)
    } catch {
      if (!controller.signal.aborted) setCurrentUser(null)
    } finally {
      if (!controller.signal.aborted) setStatus('ready')
    }
  }, [])

  useEffect(() => {
    void verify()
    const changes =
      typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('elc-auth')
    channel.current = changes
    if (changes) changes.onmessage = () => void verify(true)
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) void verify(true)
    }
    const visible = () => {
      if (document.visibilityState === 'visible') void verify()
    }
    const refused = () => void verify(true)
    window.addEventListener('pageshow', restored)
    window.addEventListener('elc-session-refused', refused)
    document.addEventListener('visibilitychange', visible)
    return () => {
      pending.current?.abort()
      changes?.close()
      channel.current = null
      window.removeEventListener('pageshow', restored)
      window.removeEventListener('elc-session-refused', refused)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [verify])

  // The server ends a session after 10 idle minutes and extends it on any request made in its
  // last 5. Typing and clicking never reach the server, so while someone is working in the page a
  // light check-in every 4 minutes keeps the session alive; a tab left quiet past the idle window
  // still clears its data. Unsaved long forms are also kept by `useFormDraft`.
  useEffect(() => {
    if (!user) return
    const idle = 10 * 60_000
    const keepAlive = 4 * 60_000
    let timeout: number
    let lastContact = Date.now()
    let checking = false
    const contact = () => {
      lastContact = Date.now()
      window.clearTimeout(timeout)
      timeout = window.setTimeout(() => void verify(true), idle + 1000)
    }
    const working = () => {
      if (checking || Date.now() - lastContact < keepAlive) return
      checking = true
      api<{ user: SessionUser | null }>('/api/auth/me')
        .then(({ user: current }) => (current ? contact() : void verify(true)))
        .catch(() => undefined)
        .finally(() => {
          checking = false
        })
    }
    const activity = ['keydown', 'input', 'pointerdown', 'wheel', 'touchstart'] as const
    contact()
    window.addEventListener('elc-session-active', contact)
    for (const type of activity)
      window.addEventListener(type, working, { capture: true, passive: true })
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('elc-session-active', contact)
      for (const type of activity) window.removeEventListener(type, working, { capture: true })
    }
  }, [user, verify])

  const setUser = useCallback((next: SessionUser) => {
    pending.current?.abort()
    setStatus('ready')
    setSignedOut(false)
    setCurrentUser(next)
    channel.current?.postMessage('changed')
  }, [])

  const signOut = useCallback(async () => {
    await api('/api/auth/logout', { method: 'POST' })
    pending.current?.abort()
    setStatus('ready')
    setSignedOut(true)
    setCurrentUser(null)
    channel.current?.postMessage('changed')
  }, [])

  const value = useMemo(
    () => ({ status, user, signedOut, setUser, signOut }),
    [status, user, signedOut, setUser, signOut],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): Session {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession must be used inside SessionProvider')
  return session
}
