import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'

type Mode = 'signin' | 'register'
type Values = { fullName: string; email: string; password: string; confirmPassword: string }
type FieldName = keyof Values
type Errors = Partial<Record<FieldName, string>>

type FieldProps = {
  name: FieldName
  label: string
  value: string
  error?: string
  type?: 'text' | 'email' | 'password'
  autoComplete: string
  hint?: string
  onChange: (name: FieldName, value: string) => void
}

function Field({
  name,
  label,
  value,
  error,
  type = 'text',
  autoComplete,
  hint,
  onChange,
}: FieldProps) {
  const [visible, setVisible] = useState(false)
  const password = type === 'password'
  const describedBy =
    [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className="field auth-field">
      <label htmlFor={name}>{label}</label>
      <div className={password ? 'input-with-control' : undefined}>
        <input
          id={name}
          name={name}
          type={password && visible ? 'text' : type}
          value={value}
          autoComplete={autoComplete}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          placeholder={type === 'email' ? 'you@thapar.edu' : undefined}
          onChange={(event) => onChange(name, event.target.value)}
        />
        {password && (
          <button
            className="password-control"
            type="button"
            aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            aria-controls={name}
            aria-pressed={visible}
            onClick={() => setVisible((show) => !show)}
          >
            {visible ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {hint && (
        <p className="field-hint" id={`${name}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={`${name}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

export default function AuthPage({ mode }: { mode: Mode }) {
  const [parameters] = useSearchParams()
  const register = mode === 'register'
  const [values, setValues] = useState<Values>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)
  if (!register && parameters.get('tab') === 'signup') return <Navigate to="/register" replace />

  function changeField(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setSubmitted(false)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Errors = {}
    if (register && !values.fullName.trim()) next.fullName = 'Enter your full name.'
    if (!values.email.trim()) next.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()))
      next.email = 'Enter a valid email address.'
    if (!values.password) next.password = 'Enter your password.'
    else if (register && values.password.length < 8) next.password = 'Use at least 8 characters.'
    if (register && !values.confirmPassword) next.confirmPassword = 'Confirm your password.'
    else if (register && values.confirmPassword !== values.password)
      next.confirmPassword = 'Your passwords do not match.'
    setErrors(next)
    setSubmitted(false)
    const firstError = Object.keys(next)[0]
    if (firstError) {
      document.getElementById(firstError)?.focus()
      return
    }
    // Frontend-only: never send credentials, persist them or create a fake session.
    setValues((current) => ({ ...current, password: '', confirmPassword: '' }))
    setSubmitted(true)
  }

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
          <h1>{register ? 'Create your account' : 'Sign in'}</h1>
          <p className="auth-description">
            {register
              ? 'Register for the Experiential Learning Centre portal.'
              : 'Welcome back to the Experiential Learning Centre.'}
          </p>
          <p className="auth-availability">
            Account access is coming soon. You can explore activities without an account.
          </p>
          <form className="auth-form" onSubmit={submit} noValidate>
            {register && (
              <Field
                name="fullName"
                label="Full name"
                value={values.fullName}
                error={errors.fullName}
                autoComplete="name"
                onChange={changeField}
              />
            )}
            <Field
              name="email"
              label="Email address"
              type="email"
              value={values.email}
              error={errors.email}
              autoComplete="email"
              onChange={changeField}
            />
            <Field
              name="password"
              label="Password"
              type="password"
              value={values.password}
              error={errors.password}
              autoComplete={register ? 'new-password' : 'current-password'}
              hint={register ? 'Use at least 8 characters.' : undefined}
              onChange={changeField}
            />
            {register && (
              <Field
                name="confirmPassword"
                label="Confirm password"
                type="password"
                value={values.confirmPassword}
                error={errors.confirmPassword}
                autoComplete="new-password"
                onChange={changeField}
              />
            )}
            <button className="button-link auth-submit" type="submit">
              {register ? 'Create account' : 'Sign in'}
            </button>
            {submitted && (
              <div className="auth-feedback" role="status">
                <p>
                  {register
                    ? 'Registration opens soon. Your details haven’t been submitted.'
                    : 'Account sign-in is coming soon. Your details haven’t been submitted.'}
                </p>
                <Link to="/activities">Explore activities in the meantime</Link>
              </div>
            )}
          </form>
          <p className="auth-switch">
            {register ? 'Already have an account?' : 'New to the ELC portal?'}{' '}
            <Link to={register ? '/signin' : '/register'}>{register ? 'Sign in' : 'Register'}</Link>
          </p>
        </div>
      </div>
    </main>
  )
}
