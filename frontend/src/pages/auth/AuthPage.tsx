import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import useApi from '../../hooks/useApi'
import { useSession } from '../../hooks/useSession'
import { api, ApiError, type SessionUser } from '../../utils/api'

interface AuthConfig {
  googleClientId: string | null
  devLogin: boolean
}

interface GoogleIdentity {
  initialize(options: {
    client_id: string
    callback: (response: { credential?: string }) => void
    hd?: string
  }): void
  renderButton(element: HTMLElement, options: Record<string, string | number>): void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } }
  }
}

const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client'

function loadGoogleIdentity(): Promise<GoogleIdentity> {
  return new Promise((resolve, reject) => {
    const ready = () =>
      window.google ? resolve(window.google.accounts.id) : reject(new Error('unavailable'))
    if (window.google) return ready()
    let script = document.querySelector<HTMLScriptElement>(`script[src="${GOOGLE_SCRIPT}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = GOOGLE_SCRIPT
      script.async = true
      document.head.append(script)
    }
    script.addEventListener('load', ready)
    script.addEventListener('error', () => reject(new Error('unavailable')))
  })
}

/** Only in-app portal paths are accepted, so `next` cannot send someone to another site. */
function destination(next: string | null) {
  return next && /^\/portal(\/[\w\-/]*)?$/.test(next) ? next : '/portal'
}

export default function AuthPage() {
  const [parameters] = useSearchParams()
  const navigate = useNavigate()
  const { status, user, setUser } = useSession()
  const config = useApi<AuthConfig>('/api/auth/config')
  const googleButton = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const next = destination(parameters.get('next'))
  const clientId = config.data?.googleClientId ?? null

  useEffect(() => {
    if (!clientId || user) return
    let cancelled = false
    loadGoogleIdentity()
      .then((google) => {
        if (cancelled || !googleButton.current) return
        google.initialize({
          client_id: clientId,
          hd: 'thapar.edu',
          callback: ({ credential }) => {
            if (!credential) return setError('Google did not return a sign-in. Please try again.')
            void signIn('/api/auth/google', { credential })
          },
        })
        google.renderButton(googleButton.current, {
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          width: Math.min(360, googleButton.current.clientWidth || 320),
        })
      })
      .catch(() => {
        if (!cancelled)
          setError('Google sign-in could not load. Check your connection and reload the page.')
      })
    return () => {
      cancelled = true
    }
    // Re-rendering the Google button on every render would reset it; signIn reads only
    // stable setters and `next`.
  }, [clientId, user])

  async function signIn(path: string, body: unknown) {
    setBusy(true)
    setError('')
    try {
      const data = await api<{ user: SessionUser }>(path, { method: 'POST', body })
      setUser(data.user)
      navigate(next, { replace: true })
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'Sign-in failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function developmentSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const address = email.trim().toLowerCase()
    if (!/^[^\s@]+@thapar\.edu$/.test(address)) {
      setEmailError('Enter an @thapar.edu email address.')
      document.getElementById('dev-email')?.focus()
      return
    }
    void signIn('/api/auth/dev-login', { email: address })
  }

  if (status === 'ready' && user) return <Navigate to={next} replace />

  return (
    <main id="page-content" className="auth-page inner-page" tabIndex={-1}>
      <div className="auth-brand">
        <Link className="auth-logo" to="/" aria-label="ELC home">
          <img
            src="/images/elc-logo-hires.png"
            alt="Experiential Learning Centre, TIET, Patiala"
            width="2176"
            height="1164"
          />
        </Link>
        <h2>Hands-on engineering at Thapar.</h2>
        <p>
          Explore the activities, practical tools and collaborative work that connect engineering
          theory with experience.
        </p>
        <Link className="auth-explore" to="/activities">
          Browse learning activities
        </Link>
      </div>
      <div className="auth-form-column">
        <div className="auth-form-wrapper">
          <Link className="back-home" to="/">
            ELC home
          </Link>
          <p className="eyebrow">ELC portal</p>
          <h1>Sign in</h1>
          <p className="auth-description">
            Use your Thapar Google account. Only <strong>@thapar.edu</strong> addresses can sign in;
            there is no separate password or registration.
          </p>
          <p className="auth-availability">
            Faculty and admin workspaces open after sign-in. Faculty access is granted by the ELC
            office. Public pages need no account.
          </p>

          {config.loading && (
            <p className="auth-feedback" role="status">
              Checking sign-in availability…
            </p>
          )}
          {config.error && (
            <div className="auth-feedback" role="alert">
              <p>Sign-in is unavailable right now. Please try again later.</p>
              <Link to="/activities">Explore activities in the meantime</Link>
            </div>
          )}
          {config.data && !clientId && !config.data.devLogin && (
            <div className="auth-feedback" role="status">
              <p>Google sign-in has not been switched on for this site yet.</p>
              <Link to="/activities">Explore activities in the meantime</Link>
            </div>
          )}
          {clientId && <div className="auth-google" ref={googleButton} />}

          {config.data?.devLogin && (
            <form className="auth-form auth-dev" onSubmit={developmentSignIn} noValidate>
              <p className="auth-dev-label">Development sign-in</p>
              <div className="field auth-field">
                <label htmlFor="dev-email">Thapar email address</label>
                <input
                  id="dev-email"
                  name="email"
                  type="email"
                  value={email}
                  autoComplete="email"
                  required
                  placeholder="you@thapar.edu"
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={`dev-email-hint${emailError ? ' dev-email-error' : ''}`}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setEmailError('')
                  }}
                />
                <p className="field-hint" id="dev-email-hint">
                  Available on development servers only. It signs in without Google.
                </p>
                {emailError && (
                  <p className="field-error" id="dev-email-error">
                    {emailError}
                  </p>
                )}
              </div>
              <button className="button-link auth-submit" type="submit" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          )}

          {error && (
            <p className="auth-feedback field-error" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </main>
  )
}
