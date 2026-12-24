import { useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import type { Activity } from '../../../data/activities'
import { getActivityPresentation } from '../../../data/activityPresentation'

interface ActivityDrawerProps {
  activity: Activity
  allActivities: Activity[]
  suffix: string
  onClose: () => void
  onNavigate: (activity: Activity) => void
}

function parseFaculty(text: string) {
  const lines = text
    .split(/\n+/)
    .filter((line) => line.trim() && !/^activity coordinators:?$/i.test(line.trim()))
  const clean = (line: string) =>
    line
      .replace(/^\s*(?:[•*]|\d+[.)]|[lI][.)])\s*/, '')
      .replace(/\s*\((?:Activity|Team) Lead\)/gi, '')
      .replace(/\s*\((?:(?:Assistant|Associate) )?Professor[^)]*\)/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim()
  const leads = lines.filter((line) => /\((?:Activity|Team) Lead\)/i.test(line))
  return {
    lead: leads.length > 0 ? clean(leads[0]) : null,
    members: lines.map(clean).filter(Boolean),
  }
}

export default function ActivityDrawer({
  activity,
  allActivities,
  suffix,
  onClose,
  onNavigate,
}: ActivityDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  const { photo, tools } = getActivityPresentation(activity)
  const faculty = parseFaculty(activity.faculty)

  const currentIndex = allActivities.findIndex((a) => a.slug === activity.slug)
  const hasPrev = currentIndex > 0
  const hasNext = currentIndex < allActivities.length - 1

  const handlePrev = useCallback(() => {
    if (hasPrev) onNavigate(allActivities[currentIndex - 1])
  }, [hasPrev, currentIndex, allActivities, onNavigate])

  const handleNext = useCallback(() => {
    if (hasNext) onNavigate(allActivities[currentIndex + 1])
  }, [hasNext, currentIndex, allActivities, onNavigate])

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    const previousRootOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    const hidden: { element: HTMLElement; inert: boolean }[] = []
    let active: HTMLElement | null = drawerRef.current?.parentElement ?? null
    while (active && active !== document.body) {
      for (const sibling of Array.from(active.parentElement?.children ?? [])) {
        if (sibling !== active && sibling instanceof HTMLElement) {
          hidden.push({ element: sibling, inert: sibling.inert })
          sibling.inert = true
        }
      }
      active = active.parentElement
    }
    closeButtonRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      document.documentElement.style.overflow = previousRootOverflow
      hidden.forEach(({ element, inert }) => {
        element.inert = inert
      })
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      } else if (event.key === 'ArrowLeft' && hasPrev) {
        event.preventDefault()
        handlePrev()
      } else if (event.key === 'ArrowRight' && hasNext) {
        event.preventDefault()
        handleNext()
      } else if (event.key === 'Tab') {
        const focusable = Array.from(
          drawerRef.current?.querySelectorAll<HTMLElement>(
            'a[href], button:not(:disabled), [tabindex="0"]',
          ) ?? [],
        )
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, hasPrev, hasNext, handlePrev, handleNext])

  return (
    <div
      className="activity-drawer-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <div className="activity-drawer-panel" ref={drawerRef}>
        <div className="activity-drawer-header">
          <div className="drawer-header-meta">
            <span className="drawer-sem-badge font-mono">SEM {activity.semester}</span>
            <span className="drawer-dept-name font-mono">{activity.department}</span>
          </div>
          <div className="drawer-header-actions">
            <div className="drawer-nav-group" role="group" aria-label="Activity navigation">
              <button
                type="button"
                className="drawer-nav-btn font-mono"
                onClick={handlePrev}
                aria-disabled={!hasPrev}
                aria-label="Previous activity"
              >
                ← Prev
              </button>
              <button
                type="button"
                className="drawer-nav-btn font-mono"
                onClick={handleNext}
                aria-disabled={!hasNext}
                aria-label="Next activity"
              >
                Next →
              </button>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              className="drawer-close-btn"
              onClick={onClose}
              aria-label="Close activity preview"
            >
              ×
            </button>
          </div>
        </div>

        <div className="activity-drawer-body">
          <h2 id="drawer-title" className="drawer-title font-display">
            {activity.title}
          </h2>

          <figure className="drawer-photo-frame">
            <img
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading="lazy"
            />
            <figcaption className="drawer-photo-caption font-mono">{photo.caption}</figcaption>
          </figure>

          <section className="drawer-section">
            <h3 className="drawer-section-heading font-mono">THE CHALLENGE</h3>
            <p className="drawer-text font-body">{activity.summary}</p>
          </section>

          <section className="drawer-section">
            <h3 className="drawer-section-heading font-mono">WHAT STUDENTS LEARN</h3>
            <p className="drawer-text font-body">{activity.outcome}</p>
          </section>

          <section className="drawer-section">
            <h3 className="drawer-section-heading font-mono">TOOLS &amp; HARDWARE STACK</h3>
            {tools.length > 0 && (
              <p className="drawer-text font-mono" style={{ marginBottom: '8px', fontSize: '12px' }}>
                {tools.join(' · ')}
              </p>
            )}
            <p className="drawer-text font-body">{activity.equipment}</p>
          </section>

          <section className="drawer-section">
            <div className="drawer-faculty-header">
              <h3 className="drawer-section-heading font-mono">FACULTY MENTORSHIP</h3>
              <Link to="/people" className="drawer-people-link font-mono">
                View all faculty directory →
              </Link>
            </div>
            {faculty.lead && (
              <p className="drawer-faculty-lead font-body">
                <strong>Activity Lead:</strong> {faculty.lead}
              </p>
            )}
            <ul className="drawer-faculty-list font-body">
              {faculty.members.map((member) => (
                <li key={member}>
                  <Link to={`/people?q=${encodeURIComponent(member)}`}>{member}</Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="activity-drawer-footer">
          <Link to={`/activities/${activity.slug}${suffix}`} className="drawer-full-btn font-mono">
            Open full activity blueprint →
          </Link>
        </div>
      </div>
    </div>
  )
}
