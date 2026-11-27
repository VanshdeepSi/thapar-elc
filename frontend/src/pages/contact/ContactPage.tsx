import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import SourceNote from '../../components/ui/SourceNote'

const enquiryTopics = [
  {
    label: 'General enquiry',
    subject: '',
    guidance: 'Tell us a little about yourself and how the centre can help.',
  },
]

const DRAFT_KEY = 'elc-contact-draft'
const PORTAL_CONTACT_URL = 'https://coefs.thapar.edu/contact'
const MAP_URL = 'https://maps.google.com/?cid=1249579167908243363'
const DIRECTIONS_URL =
  'https://www.google.com/maps/dir/?api=1&destination=ELC+Building,+Thapar+Institute+of+Engineering+and+Technology,+Bhadson+Road,+Patiala,+Punjab+147004'
const MAP_EMBED_URL =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3442.871957520886!2d76.36984827579947!3d30.35458867476897!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3910297b20223c3d%3A0x115765a1f5e627a3!2sELC%20Building!5e0!3m2!1sen!2sin!4v1795777857435!5m2!1sen!2sin'

type Values = { name: string; email: string; subject: string; message: string }
type FieldName = keyof Values

type Draft = Values & { topic: number }

function readDraft(): Draft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const draft = JSON.parse(raw) as Partial<Draft>
    return {
      topic:
        typeof draft.topic === 'number' && draft.topic >= 0 && draft.topic < enquiryTopics.length
          ? draft.topic
          : 0,
      name: typeof draft.name === 'string' ? draft.name : '',
      email: typeof draft.email === 'string' ? draft.email : '',
      subject: typeof draft.subject === 'string' ? draft.subject : '',
      message: typeof draft.message === 'string' ? draft.message : '',
    }
  } catch {
    return null
  }
}

function validate(values: Values): Partial<Record<FieldName, string>> {
  const next: Partial<Record<FieldName, string>> = {}
  if (!values.name.trim()) next.name = 'Enter your full name.'
  if (!values.email.trim()) next.email = 'Enter your email address.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()))
    next.email = 'Enter a valid email address.'
  if (!values.message.trim()) next.message = 'Enter your message.'
  return next
}

type FieldProps = {
  name: FieldName
  label: string
  value: string
  error?: string
  type?: 'text' | 'email'
  autoComplete: string
  placeholder?: string
  optional?: boolean
  onChange: (name: FieldName, value: string) => void
  onBlur: (name: FieldName) => void
}

function Field({
  name,
  label,
  value,
  error,
  type = 'text',
  autoComplete,
  placeholder,
  optional = false,
  onChange,
  onBlur,
}: FieldProps) {
  const describedBy = error ? `${name}-error` : undefined
  const properties = {
    id: `contact-${name}`,
    name,
    value,
    required: !optional,
    'aria-invalid': Boolean(error),
    'aria-describedby': describedBy,
    placeholder,
    autoComplete,
    onChange: (event: { target: { value: string } }) => onChange(name, event.target.value),
    onBlur: () => onBlur(name),
  }
  return (
    <div className="contact-field">
      <label htmlFor={`contact-${name}`}>
        {label}
        {optional && <span aria-hidden="true"> (optional)</span>}
      </label>
      {name === 'message' ? (
        <textarea
          rows={5}
          className={value.trim() && !error ? 'is-valid' : undefined}
          {...properties}
        />
      ) : (
        <input
          type={type}
          className={value.trim() && !error ? 'is-valid' : undefined}
          {...properties}
        />
      )}
      {error && (
        <p className="contact-field-error" id={`${name}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

export default function ContactPage() {
  const draft = useRef(readDraft())
  const [topic, setTopic] = useState(draft.current?.topic ?? 0)
  const [values, setValues] = useState<Values>({
    name: draft.current?.name ?? '',
    email: draft.current?.email ?? '',
    subject: draft.current?.subject ?? '',
    message: draft.current?.message ?? '',
  })
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [attempted, setAttempted] = useState(false)
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'failed'>('idle')
  const [serverError, setServerError] = useState('')
  const [copied, setCopied] = useState<'idle' | 'copied' | 'manual'>('idle')
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const copyInput = useRef<HTMLInputElement>(null)
  const successHeading = useRef<HTMLHeadingElement>(null)

  const errors = validate(values)
  const errorFor = (field: FieldName) =>
    (touched[field] || attempted) && errors[field] ? errors[field] : undefined

  useEffect(() => {
    try {
      if (status === 'success') sessionStorage.removeItem(DRAFT_KEY)
      else sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...values, topic }))
    } catch {}
  }, [values, topic, status])

  useEffect(() => {
    if (status === 'success') successHeading.current?.focus()
  }, [status])

  useEffect(() => {
    if (copied === 'manual') {
      copyInput.current?.focus()
      copyInput.current?.select()
    }
  }, [copied])

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    },
    [],
  )

  function changeField(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }))
  }

  function blurField(name: FieldName) {
    // Visiting an untouched field never nags; leaving a field the user actually
    // filled validates it. Submitting validates everything.
    if (values[name].trim()) setTouched((current) => ({ ...current, [name]: true }))
  }

  function chooseTopic(index: number) {
    setTopic(index)
    setValues((current) => ({ ...current, subject: enquiryTopics[index].subject }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return
    setAttempted(true)
    setTouched((current) => ({ ...current, name: true, email: true, message: true }))
    const firstInvalid = (['name', 'email', 'subject', 'message'] as FieldName[]).find(
      (field) => errors[field],
    )
    if (firstInvalid) {
      document.getElementById(`contact-${firstInvalid}`)?.focus()
      return
    }
    setStatus('sending')
    setServerError('')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          subject: values.subject.trim(),
          message: values.message.trim(),
        }),
      })
      const body = (await response.json().catch(() => null)) as {
        success?: boolean
        error?: string
      } | null
      if (response.ok && body?.success) {
        setStatus('success')
        return
      }
      setStatus('failed')
      setServerError(body?.error || 'The enquiry service could not accept the request. Try again.')
    } catch {
      setStatus('failed')
      setServerError(
        'The enquiry service could not be reached. Check your connection and try again.',
      )
    }
  }

  function resetForm() {
    setValues({ name: '', email: '', subject: '', message: '' })
    setTouched({})
    setAttempted(false)
    setTopic(0)
    setServerError('')
    setStatus('idle')
  }

  async function copyLocation() {
    try {
      await navigator.clipboard.writeText(MAP_URL)
      setCopied('copied')
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied('idle'), 2500)
    } catch {
      setCopied('manual')
    }
  }

  const sending = status === 'sending'
  return (
    <main id="page-content" className="contact-page" tabIndex={-1}>
      <header className="contact-hero contact-rise">
        <div className="contact-hero-copy">
          <p className="centre-kicker font-mono">
            <span aria-hidden="true" />
            ELC / 08 · CONTACT
          </p>
          <h1 className="font-display">Start a conversation.</h1>
          <p className="contact-intro font-body">
            Have a question about learning at ELC, a project idea or a potential collaboration? Send
            an enquiry below, or find us on campus.
          </p>
        </div>
        <div className="masthead-drawing contact-drawing" aria-hidden="true">
          <svg viewBox="0 0 280 180" fill="none">
            <path className="drawing-guide" d="M20 90h240M140 15v150M25 25h230v130H25z" />
            <path className="drawing-guide" d="M40 40h64v44H40zM40 40l32 24 32-24" />
            <path className="contact-route" d="M108 62c28 0 42 30 62 44" />
            <g className="drawing-orbit">
              <path d="M172 118a24 24 0 0 1 48 0" />
              <path d="M164 118a32 32 0 0 1 64 0" />
              <circle cx="196" cy="118" r="5" className="drawing-hub" />
            </g>
            <circle cx="132" cy="72" r="4" className="drawing-node" />
            <circle cx="156" cy="92" r="4" className="drawing-node" />
            <path
              className="contact-pin"
              d="M196 82c-8 0-14 6-14 13 0 10 14 23 14 23s14-13 14-23c0-7-6-13-14-13Z"
            />
            <circle cx="196" cy="95" r="4.5" className="contact-pin-dot" />
            <path
              className="drawing-ticks"
              d="M20 20v10m-5-5h10m230-5v10m-5-5h10M20 150v10m-5-5h10m230-5v10m-5-5h10"
            />
          </svg>
          <span>Every build starts with a question.</span>
        </div>
      </header>

      <div className="contact-columns">
        <section
          className="contact-panel contact-card contact-rise contact-panel-enquiry"
          aria-labelledby="enquiry-heading"
        >
          <div className="contact-card-head">
            <p className="centre-kicker font-mono">MAKE A CONNECTION</p>
            <h2 id="enquiry-heading" className="font-display">
              What brings you to ELC?
            </h2>
          </div>
          {status === 'success' ? (
            <div className="contact-success" role="status">
              <span className="contact-success-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                  <path
                    d="m5 13 4 4L19 7"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <h3 className="font-display" tabIndex={-1} ref={successHeading}>
                Enquiry submitted.
              </h3>
              <p className="font-body">The ELC enquiry service accepted your request.</p>
              <button type="button" className="contact-button" onClick={resetForm}>
                Send another enquiry
              </button>
            </div>
          ) : (
            <form className="contact-form" onSubmit={submit} noValidate>
              <div className="contact-topic-options" role="group" aria-label="Enquiry topic">
                {enquiryTopics.map((item, index) => (
                  <button
                    key={item.label}
                    type="button"
                    aria-pressed={topic === index}
                    onClick={() => chooseTopic(index)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="contact-topic-guidance font-body" role="status">
                {enquiryTopics[topic].guidance}
              </p>
              <div className="contact-row">
                <Field
                  name="name"
                  label="Full name"
                  value={values.name}
                  error={errorFor('name')}
                  autoComplete="name"
                  placeholder="Your name"
                  onChange={changeField}
                  onBlur={blurField}
                />
                <Field
                  name="email"
                  label="Email address"
                  type="email"
                  value={values.email}
                  error={errorFor('email')}
                  autoComplete="email"
                  placeholder="you@institution.com"
                  onChange={changeField}
                  onBlur={blurField}
                />
              </div>
              <Field
                name="subject"
                label="Subject"
                value={values.subject}
                error={errorFor('subject')}
                autoComplete="off"
                placeholder="Research collaboration, visit, enquiry…"
                optional
                onChange={changeField}
                onBlur={blurField}
              />
              <Field
                name="message"
                label="Message"
                value={values.message}
                error={errorFor('message')}
                autoComplete="off"
                placeholder="Tell us about your enquiry…"
                onChange={changeField}
                onBlur={blurField}
              />
              {status === 'failed' && (
                <div className="contact-alert" role="alert">
                  <p className="font-body">{serverError}</p>
                  <button type="submit" className="contact-button" disabled={sending}>
                    Retry
                  </button>
                </div>
              )}
              <button className="contact-button primary" type="submit" disabled={sending}>
                {sending ? 'Sending…' : 'Send enquiry'}
              </button>
            </form>
          )}
          <a
            className="contact-portal-cta"
            href={PORTAL_CONTACT_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="contact-cta-kicker font-mono">INSTITUTE CONTACT PORTAL</span>
            <strong className="font-display">Reach the centre through COEFS</strong>
            <p className="font-body">
              Enquiries, collaborations and visits are also handled on the institute&rsquo;s central
              contact page.
            </p>
            <span className="contact-cta-action font-mono">
              Open the contact portal <span aria-hidden="true">↗</span>
            </span>
            <span className="visually-hidden">(opens in a new tab)</span>
          </a>
        </section>

        <section
          className="contact-panel contact-card contact-rise contact-panel-visit"
          aria-labelledby="visit-heading"
        >
          <div className="contact-card-head">
            <p className="centre-kicker font-mono">FIND US</p>
            <h2 id="visit-heading" className="font-display">
              On campus. Open to possibilities.
            </h2>
          </div>
          <address className="contact-address font-body">
            Experiential Learning Centre, Thapar Institute of Engineering and Technology, Bhadson
            Road, Patiala, Punjab 147004, India.
          </address>
          <div className="contact-map-frame">
            <div className="contact-map-placeholder" aria-hidden="true" />
            <iframe
              className="contact-map-embed"
              src={MAP_EMBED_URL}
              title="Map showing the ELC Building at Thapar Institute of Engineering and Technology, Patiala"
              loading="lazy"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              tabIndex={-1}
            />
            <a
              className="contact-map-link"
              href={MAP_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open ELC Building in Google Maps (opens in a new tab)"
            />
            <span className="contact-map-pin" aria-hidden="true">
              <span className="contact-pin-ring" />
              <svg viewBox="0 0 28 38" width="28" height="38" aria-hidden="true">
                <path
                  d="M14 1C7.4 1 2 6.3 2 12.8 2 21.5 14 37 14 37s12-15.5 12-24.2C26 6.3 20.6 1 14 1Z"
                  fill="var(--navy)"
                  stroke="var(--paper)"
                  strokeWidth="1.6"
                />
                <circle cx="14" cy="12.6" r="4.4" fill="var(--red)" />
              </svg>
            </span>
            <span className="contact-map-chip font-mono" aria-hidden="true">
              ELC Building · Open in Google Maps <span aria-hidden="true">↗</span>
            </span>
          </div>
          <div className="contact-map-actions">
            <a
              className="contact-button"
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Get directions <span aria-hidden="true">↗</span>
            </a>
            <button type="button" className="contact-button" onClick={copyLocation}>
              {copied === 'copied' ? 'Link copied ✓' : 'Copy location link'}
            </button>
          </div>
          <span className="visually-hidden" role="status">
            {copied === 'copied'
              ? 'Location link copied to clipboard.'
              : copied === 'manual'
                ? 'Select and copy the location link below.'
                : ''}
          </span>
          {copied === 'manual' && (
            <label className="contact-copy-fallback">
              Location link
              <input
                ref={copyInput}
                value={MAP_URL}
                readOnly
                onFocus={(event) => event.currentTarget.select()}
              />
            </label>
          )}
          <p className="contact-visit-note font-body">
            Before visiting, send an enquiry to confirm workspace, equipment access and
            availability.{' '}
            <Link to="/activities" className="centre-text-link">
              Find your activity <span aria-hidden="true">↗</span>
            </Link>
          </p>
        </section>
      </div>

      <SourceNote>
        Centre and campus details: supplied ELC centre brief. Enquiries are accepted by the ELC
        portal service.
      </SourceNote>
    </main>
  )
}
