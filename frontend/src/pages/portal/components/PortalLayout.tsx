import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import PageBoundary, { PageLoading } from '../../../components/layout/PageBoundary'
import useApi from '../../../hooks/useApi'
import useReducedMotion from '../../../hooks/useReducedMotion'
import { useSession } from '../../../hooks/useSession'
import type { UserRole } from '../../../utils/api'
import { Dialog, formatDate } from './PortalShell'
import { PortalPageContext } from './PortalContext'
import { ToastProvider, Toaster } from './PortalToast'
import '../portal.css'

interface Page {
  to: string
  label: string
  roles: readonly UserRole[]
}

const ALL = ['student', 'faculty', 'admin'] as const
const STAFF = ['faculty', 'admin'] as const
const ADMIN = ['admin'] as const

const icon = (path: ReactNode) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {path}
    </g>
  </svg>
)

/** The portal's information architecture: dock sections, each with its pages. */
export const SECTIONS: { label: string; icon: ReactNode; pages: Page[] }[] = [
  {
    label: 'Dashboard',
    icon: icon(<path d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z" />),
    pages: [{ to: '/portal/dashboard', label: 'Dashboard', roles: ALL }],
  },
  {
    label: 'Openings',
    icon: icon(
      <path d="M3.5 8.5h17v10.5h-17zM9 8.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2.5M3.5 13h17" />,
    ),
    pages: [
      { to: '/portal/openings', label: 'Openings', roles: ALL },
      { to: '/portal/openings/review', label: 'Review queue', roles: ADMIN },
      { to: '/portal/openings/new', label: 'New opening', roles: STAFF },
    ],
  },
  {
    label: 'People',
    icon: icon(
      <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 13 0M16.5 4.4a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8" />,
    ),
    pages: [
      { to: '/portal/students', label: 'Students', roles: STAFF },
      { to: '/portal/faculty', label: 'Faculty', roles: ALL },
      { to: '/portal/profile', label: 'My profile', roles: ['student'] },
    ],
  },
  {
    label: 'Programme',
    icon: icon(<path d="M4 6h16v14H4zM4 10h16M8.5 3.5v4M15.5 3.5v4M8 14h3M8 17h6" />),
    pages: [
      { to: '/portal/teams', label: 'Teams', roles: ALL },
      { to: '/portal/events', label: 'Events', roles: ALL },
    ],
  },
  {
    label: 'Support',
    icon: icon(
      <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM5.7 5.7l3.8 3.8M14.5 14.5l3.8 3.8M18.3 5.7l-3.8 3.8M9.5 14.5l-3.8 3.8" />,
    ),
    pages: [
      { to: '/portal/doubts', label: 'Doubt desk', roles: ALL },
      { to: '/portal/facilities', label: 'Facilities', roles: ALL },
      { to: '/portal/community', label: 'Community', roles: ALL },
    ],
  },
  {
    label: 'Records',
    icon: icon(
      <path d="M12 14.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM8.6 13.4 7.5 21l4.5-2.5 4.5 2.5-1.1-7.6" />,
    ),
    pages: [
      { to: '/portal/certificates', label: 'Certificates', roles: ALL },
      { to: '/portal/cycles', label: 'Cycles', roles: ADMIN },
      { to: '/portal/audit', label: 'Audit log', roles: ADMIN },
    ],
  },
]

const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Admin',
  faculty: 'Faculty',
  student: 'Student',
}

const matches = (page: Page, pathname: string) =>
  pathname === page.to || pathname.startsWith(`${page.to}/`)

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

const DATUM_TRANSITION = { duration: 0.24, ease: [0.22, 1, 0.36, 1] } as const

/** The active cycle as both staff overview endpoints return it. */
interface ActiveCycle {
  id: string
  proposalsOpen: boolean
  name: string
  startDate: string
  endDate: string
  facultyProposalsDeadline: string | null
  studentEnrolmentDeadline: string | null
}

/** The page panel's collapsed state lasts for the browser tab; nothing goes to localStorage. */
const PANEL_KEY = 'elc-portal-panel'
const readCollapsed = () => {
  try {
    return sessionStorage.getItem(PANEL_KEY) === 'collapsed'
  } catch {
    return false
  }
}

/** Jump to any page by name. Opened from the dock or with Ctrl/⌘ + K. */
function CommandPalette({
  open,
  onClose,
  pages,
}: {
  open: boolean
  onClose: () => void
  pages: { to: string; label: string; section: string; action?: boolean }[]
}) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const results = pages.filter((page) =>
    `${page.section} ${page.label}`.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const active = Math.min(index, Math.max(results.length - 1, 0))

  const input = useRef<HTMLInputElement>(null)
  const resultsList = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (open)
      resultsList.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' })
  }, [active, query, open])

  useEffect(() => {
    // Runs after the dialog has opened (child effects first), so typing can start at once.
    if (open) input.current?.focus()
    else {
      setQuery('')
      setIndex(0)
    }
  }, [open])

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setIndex((active + step + results.length) % Math.max(results.length, 1))
    } else if (event.key === 'Enter' && results[active]) {
      event.preventDefault()
      navigate(results[active].to)
      onClose()
    }
  }

  return (
    <Dialog title="Go to" open={open} onClose={onClose}>
      <div className="portal-command">
        <input
          // Not type="search": there Escape clears the text instead of closing the dialog.
          type="text"
          role="searchbox"
          aria-label="Find a page"
          aria-controls="portal-command-results"
          placeholder="Find a page"
          value={query}
          ref={input}
          onChange={(event) => {
            setQuery(event.target.value)
            setIndex(0)
          }}
          onKeyDown={onKeyDown}
        />
        <p className="portal-sr" role="status" aria-live="polite">
          {open && results[active]
            ? `${results[active].label}, ${results[active].action ? 'Quick action' : results[active].section}`
            : ''}
        </p>
        <ul id="portal-command-results" ref={resultsList}>
          {results.map((page, position) => (
            <li key={`${page.action ? 'action' : 'page'}:${page.to}`}>
              {page.action !== results[position - 1]?.action && (
                <p className="portal-command-group">{page.action ? 'Quick actions' : 'Pages'}</p>
              )}
              <Link to={page.to} data-active={position === active || undefined} onClick={onClose}>
                <span>{page.label}</span>
                <small>{page.action ? 'Action ↗' : page.section}</small>
              </Link>
            </li>
          ))}
          {results.length === 0 && <li className="portal-command-empty">No pages match.</li>}
        </ul>
      </div>
    </Dialog>
  )
}

/**
 * The signed-in application shell. It replaces the public site's dock and footer entirely:
 * a floating dock of sections, that section's pages, account controls and workspace data.
 */
export default function PortalLayout() {
  const { status, user, signedOut, signOut } = useSession()
  const { pathname } = useLocation()
  const reduced = useReducedMotion()
  const [leaving, setLeaving] = useState(false)
  const [palette, setPalette] = useState(false)
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const main = useRef<HTMLDivElement>(null)

  function toggleCollapsed() {
    setCollapsed((value) => {
      try {
        sessionStorage.setItem(PANEL_KEY, value ? 'expanded' : 'collapsed')
      } catch {
        // Storage can be unavailable; the toggle still works for this page view.
      }
      return !value
    })
  }

  const sections = useMemo(
    () =>
      user
        ? SECTIONS.map((section) => ({
            ...section,
            pages: section.pages.filter((page) => page.roles.includes(user.role)),
          })).filter((section) => section.pages.length)
        : [],
    [user],
  )
  // The panel's context: the active cycle for staff, plus the review count for admins.
  const workspace = useApi<{ cycle: ActiveCycle | null; awaitingReview?: number }>(
    user?.role === 'admin'
      ? '/api/admin/dashboard'
      : user?.role === 'faculty'
        ? '/api/faculty/overview'
        : null,
  )
  // The page whose path is the longest prefix of the URL, so detail pages keep their tab lit.
  const currentPage = sections
    .flatMap((section) => section.pages)
    .filter((page) => matches(page, pathname))
    .sort((a, b) => b.to.length - a.to.length)[0]
  const currentSection = sections.find((section) => section.pages.includes(currentPage))
  const allPages = useMemo(
    () =>
      [
        ...sections.flatMap((section) =>
          section.pages.map((page) => ({
            to: page.to,
            label: page.label,
            section: section.label,
            action:
              user?.role !== 'student' &&
              ['/portal/openings/new', '/portal/openings/review'].includes(page.to),
          })),
        ),
        ...(user?.role === 'faculty' || user?.role === 'admin'
          ? [
              {
                to: '/portal/openings?view=mine',
                label: 'My openings',
                section: 'Openings',
                action: true,
              },
              ...['Pipeline', 'Attendance', 'Schedule', 'Cohort'].map((label) => ({
                to: '/portal/dashboard?tab=' + label.toLowerCase(),
                label,
                section: 'Dashboard',
                action: false,
              })),
            ]
          : []),
      ].sort((a, b) => Number(b.action) - Number(a.action)),
    [sections, user?.role],
  )

  // Refresh the panel's counts when moving between sections (the first load is already running).
  const reloadWorkspace = workspace.reload
  const sectionLabel = currentSection?.label
  const seenSection = useRef(sectionLabel)
  useEffect(() => {
    if (seenSection.current === sectionLabel) return
    seenSection.current = sectionLabel
    reloadWorkspace()
  }, [sectionLabel, reloadWorkspace])

  useEffect(() => {
    document.title = `${currentPage?.label ?? 'Portal'} | ELC Portal`
    document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex,nofollow')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [currentPage?.label, pathname])

  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPalette((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  if (status === 'loading') return <PageLoading />
  if (!user)
    return (
      <Navigate
        to={signedOut ? '/signin' : `/signin?next=${encodeURIComponent(pathname)}`}
        replace
      />
    )

  const transition = reduced ? { duration: 0 } : DATUM_TRANSITION
  const sectionIndex = SECTIONS.findIndex((section) => section.label === currentSection?.label)
  const canonicalSection = SECTIONS[sectionIndex]
  const pageIndex = canonicalSection?.pages.findIndex((page) => page.to === currentPage?.to) ?? -1
  const pageContext =
    sectionIndex >= 0 && pageIndex >= 0
      ? {
          cycle: workspace.data?.cycle,
          refreshWorkspace: reloadWorkspace,
          section: canonicalSection.label,
          sheet: `${String(sectionIndex + 1).padStart(2, '0')}.${String(pageIndex + 1).padStart(2, '0')}`,
        }
      : null
  const staff = user.role === 'faculty' || user.role === 'admin'
  const hasPages = Boolean(currentSection && currentSection.pages.length > 1)
  const cycle = staff ? workspace.data?.cycle : null
  const reviewCount = workspace.data?.awaitingReview ?? 0
  const sectionNumber = (label: string) =>
    String(SECTIONS.findIndex((item) => item.label === label) + 1).padStart(2, '0')
  const leave = () => {
    setLeaving(true)
    void signOut()
  }
  const search = (
    <button
      type="button"
      className="portal-dock-search"
      aria-label="Go to page with Ctrl K"
      aria-keyshortcuts="Control+K Meta+K"
      onClick={() => setPalette(true)}
    >
      {icon(<path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.5 4.5" />)}
      <kbd aria-hidden="true">Ctrl K</kbd>
    </button>
  )
  return (
    <ToastProvider>
      <PortalPageContext.Provider value={pageContext}>
        <div
          className="portal-app"
          data-portal-role={user.role}
          data-panel={staff || undefined}
          data-pages={(staff && hasPages) || undefined}
          data-collapsed={(staff && collapsed) || undefined}
        >
          <a className="skip-link" href="#page-content">
            Skip to content
          </a>
          {!staff && <div className="portal-backdrop" aria-hidden="true" />}
          <header className="portal-dock">
            <div className="portal-dock-inner">
              <Link
                className="portal-brand"
                to="/portal/dashboard"
                aria-label="ELC Portal dashboard"
              >
                <span aria-hidden="true">ELC</span>
                {' Portal'}
              </Link>
              {staff && search}
              <nav className="portal-dock-tabs" aria-label="Portal sections">
                {sections.map((section) => {
                  const active = section === currentSection
                  return (
                    <Link
                      key={section.label}
                      to={section.pages[0].to}
                      aria-current={active ? 'true' : undefined}
                    >
                      {active && (
                        <motion.span
                          className="portal-dock-pill"
                          layoutId="portal-dock-pill"
                          transition={transition}
                          aria-hidden="true"
                        />
                      )}
                      {section.icon}
                      {staff && (
                        <span
                          className="portal-section-number"
                          data-number={sectionNumber(section.label)}
                          aria-hidden="true"
                        />
                      )}
                      <span className="portal-dock-label">{section.label}</span>
                    </Link>
                  )
                })}
              </nav>
              <div className="portal-dock-account">
                {staff && (
                  <button
                    type="button"
                    className="portal-dock-collapse"
                    aria-controls="portal-panel"
                    aria-expanded={!collapsed}
                    aria-label={collapsed ? 'Expand page panel' : 'Collapse page panel'}
                    title={collapsed ? 'Expand page panel' : 'Collapse page panel'}
                    onClick={toggleCollapsed}
                  >
                    {icon(<path d="M4 4h16v16H4zM9.5 4v16M15.5 10l-2 2 2 2" />)}
                  </button>
                )}
                {!staff && search}
                <p title={`${user.name} · ${ROLE_LABEL[user.role]}`}>
                  <span className="portal-avatar" aria-hidden="true">
                    {initials(user.name)}
                  </span>
                  <span className="portal-dock-user">
                    <span>{user.name}</span>
                    <small>{ROLE_LABEL[user.role]}</small>
                  </span>
                </p>
                <button
                  type="button"
                  className="portal-button is-small portal-rail-signout"
                  disabled={leaving}
                  onClick={leave}
                >
                  Sign out
                </button>
              </div>
            </div>
          </header>
          {staff && currentSection && (
            <div className="portal-panel" id="portal-panel">
              <p className="portal-subnav-title" key={`title-${currentSection.label}`}>
                <span aria-hidden="true">{sectionNumber(currentSection.label)}</span>
                {currentSection.label}
              </p>
              {hasPages && (
                <nav
                  key={currentSection.label}
                  className="portal-subnav"
                  aria-label={`${currentSection.label} pages`}
                >
                  {currentSection.pages.map((page) => (
                    <Link
                      key={page.to}
                      to={page.to}
                      aria-current={page === currentPage ? 'page' : undefined}
                    >
                      {page === currentPage && (
                        <motion.span
                          className="portal-subnav-pill"
                          layoutId="portal-subnav-pill"
                          transition={transition}
                          aria-hidden="true"
                        />
                      )}
                      <span>{page.label}</span>
                      {page.to === '/portal/openings/review' && reviewCount > 0 && (
                        <span className="portal-subnav-count">
                          <span className="portal-sr">, </span>
                          {reviewCount}
                          <span className="portal-sr"> awaiting review across all cycles</span>
                        </span>
                      )}
                    </Link>
                  ))}
                </nav>
              )}
              {cycle && (
                <div className="portal-panel-cycle">
                  <p className="portal-panel-kicker">Active cycle</p>
                  <p className="portal-panel-cycle-name">{cycle.name}</p>
                  <dl>
                    {cycle.facultyProposalsDeadline && (
                      <div>
                        <dt>Proposals close</dt>
                        <dd>{formatDate(cycle.facultyProposalsDeadline)}</dd>
                      </div>
                    )}
                    {cycle.studentEnrolmentDeadline && (
                      <div>
                        <dt>Enrolment closes</dt>
                        <dd>{formatDate(cycle.studentEnrolmentDeadline)}</dd>
                      </div>
                    )}
                    <div>
                      <dt>Runs</dt>
                      <dd>
                        {cycle.startDate.slice(0, 4) === cycle.endDate.slice(0, 4)
                          ? formatDate(cycle.startDate).replace(/ \d{4}$/, '')
                          : formatDate(cycle.startDate)}{' '}
                        – {formatDate(cycle.endDate)}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}
              <div className="portal-panel-account">
                <p>
                  {user.name}
                  <small>
                    {ROLE_LABEL[user.role]} · {user.email}
                  </small>
                </p>
                <button
                  type="button"
                  className="portal-button is-small"
                  disabled={leaving}
                  onClick={leave}
                >
                  Sign out
                </button>
              </div>
            </div>
          )}
          {!staff && currentSection && currentSection.pages.length > 1 && (
            <nav className="portal-subnav" aria-label={`${currentSection.label} pages`}>
              {currentSection.pages.map((page) => (
                <Link
                  key={page.to}
                  to={page.to}
                  aria-current={page === currentPage ? 'page' : undefined}
                >
                  {page === currentPage && (
                    <motion.span
                      className="portal-subnav-pill"
                      layoutId="portal-subnav-pill"
                      transition={transition}
                      aria-hidden="true"
                    />
                  )}
                  <span>{page.label}</span>
                </Link>
              ))}
            </nav>
          )}
          <PageBoundary key={pathname}>
            <Suspense fallback={<PageLoading />}>
              <motion.div
                ref={main}
                key={pathname}
                className="portal-stage"
                initial={reduced ? false : staff ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={staff ? { opacity: 1 } : { opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                <Outlet />
              </motion.div>
            </Suspense>
          </PageBoundary>
          <CommandPalette open={palette} onClose={() => setPalette(false)} pages={allPages} />
          <Toaster />
        </div>
      </PortalPageContext.Provider>
    </ToastProvider>
  )
}
