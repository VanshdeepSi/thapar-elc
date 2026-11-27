import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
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

  useEffect(() => {
    const controller = new AbortController()
    api<{ user: SessionUser | null }>('/api/auth/me', { signal: controller.signal })
      .then((data) => setCurrentUser(data.user))
      // An unreachable API simply means nobody is signed in; public pages still work.
      .catch(() => undefined)
      .finally(() => {
        if (!controller.signal.aborted) setStatus('ready')
      })
    return () => controller.abort()
  }, [])

  // Jab user kisi aur tab se wapas aaye, backend se session status dubara verify karo
  useEffect(() => {
    if (!user) return

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        api<{ user: SessionUser | null }>('/api/auth/me')
          .then((data) => {
            if (!data.user) {
              setSignedOut(true)
              setCurrentUser(null)
            }
          })
          .catch(() => undefined)
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [user])

  const setUser = useCallback((next: SessionUser) => {
    setSignedOut(false)
    setCurrentUser(next)
  }, [])

  const signOut = useCallback(async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => undefined)
    setSignedOut(true)
    setCurrentUser(null)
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
