import { Suspense, useEffect, useRef, useState } from 'react'
import { motion, useScroll } from 'framer-motion'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { activities } from '../../data/activities'
import HeaderBrand from './HeaderBrand'
import { faculty } from '../../data/faculty'
import { projects } from '../../data/content'
import PageBoundary, { PageLoading } from './PageBoundary'
import { useSession } from '../../hooks/useSession'

export const sitePages = [
  'Home',
  'Activities',
  'About',
  'People',
  'Infrastructure',
  'Projects',
  'Publications',
  'News',
  'Contact',
]
const pagePath = (name: string) => (name === 'Home' ? '/' : `/${name.toLowerCase()}`)

function RouteEffects() {
  const { pathname, hash } = useLocation()
  const firstVisit = useRef(true)
  useEffect(() => {
    const activity = pathname.startsWith('/activities/')
      ? activities.find((item) => pathname === `/activities/${item.slug}`)
      : null
    const page =
      faculty.find((member) => pathname === `/people/${member.id}`)?.name ??
      projects.find((project) => pathname === `/projects/${project.id}`)?.name ??
      activity?.title ??
      (
        {
          ...Object.fromEntries(sitePages.map((name) => [pagePath(name), name])),
          '/activities': 'Activities',
          '/signin': 'Sign in',
          '/team': 'Our Team',
        } as Record<string, string>
      )[pathname] ??
      (pathname.startsWith('/verify') ? 'Verify a certificate' : undefined)
    document.title = page ? `${page} | ELC, TIET` : 'Page not found | ELC, TIET'
    const descriptions: Record<string, string> = {
      '/': 'Discover hands-on engineering at the Experiential Learning Centre, TIET Patiala. Explore student projects, studios and faculty mentorship.',
      '/about':
        'Explore the ELC learning approach, participating departments and engineering facilities at TIET Patiala.',
      '/activities':
        'Explore 26 engineering activities across semesters 1 to 5. Browse by department, hardware and semester.',
      '/people':
        'Meet ELC leadership and faculty coordinators. Browse disciplines, expertise and documented project mentorship.',
      '/projects':
        'Explore five documented ELC projects, from THAR-EV to robotics, materials testing and healthcare engineering.',
      '/infrastructure':
        'Explore ELC makerspaces for mechanical engineering, electronics and robotics, and the work they support.',
      '/publications':
        'Read original ELC student project posters, methodologies, findings and team credits.',
      '/news':
        'Explore documented ELC student projects and engineering milestones in the 2021–2025 archive.',
      '/contact':
        'Contact the Experiential Learning Centre at TIET Patiala about activities, projects, collaborations and workspace visits.',
      '/signin': 'Sign in to the ELC portal with your Thapar Google account.',
      '/team': 'Meet the student team behind the Experiential Learning Centre at TIET Patiala.',
    }
    const person = faculty.find((member) => pathname === `/people/${member.id}`)
    const project = projects.find((item) => pathname === `/projects/${item.id}`)
    const description =
      descriptions[pathname] ??
      project?.description ??
      activity?.summary ??
      (person
        ? `${person.name}, ${person.role}. ${person.department}. Explore their work at ELC.`
        : 'Explore the Experiential Learning Centre at TIET Patiala.')
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
    const robots = document.querySelector('meta[name="robots"]')
    robots?.setAttribute(
      'content',
      page && pathname !== '/signin' ? 'index,follow' : 'noindex,follow',
    )
    // A lazy route may commit after the navigation effect. Wait for its actual content.
    const placePage = () => {
      const main = document.querySelector<HTMLElement>('main:not([data-loading])')
      if (!main) return false
      if (hash) {
        let id: string
        try {
          id = decodeURIComponent(hash.slice(1))
        } catch {
          id = hash.slice(1)
        }
        const target = document.getElementById(id)
        if (target) target.scrollIntoView({ block: 'start' })
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' })
        if (!firstVisit.current) main.focus({ preventScroll: true })
      }
      firstVisit.current = false
      return true
    }
    const observer = new MutationObserver(() => {
      if (placePage()) observer.disconnect()
    })
    const frame = requestAnimationFrame(() => {
      if (!placePage())
        observer.observe(document.getElementById('root')!, { childList: true, subtree: true })
    })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [pathname, hash])
  return null
}

export default function SiteLayout() {
  const { pathname } = useLocation()
  const { user } = useSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const header = useRef<HTMLElement>(null)

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    const headerEl = header.current
    if (!headerEl) return
    const updateHeaderBottom = () => {
      const bottom = Math.ceil(headerEl.getBoundingClientRect().bottom)
      document.documentElement.style.setProperty('--header-bottom', `${bottom}px`)
    }
    updateHeaderBottom()
    const observer = new ResizeObserver(updateHeaderBottom)
    observer.observe(headerEl)
    window.addEventListener('resize', updateHeaderBottom, { passive: true })
    window.addEventListener('orientationchange', updateHeaderBottom, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateHeaderBottom)
      window.removeEventListener('orientationchange', updateHeaderBottom)
    }
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButton.current?.focus()
      }
    }
    function closeOutside(event: PointerEvent) {
      if (!header.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    document.addEventListener('pointerdown', closeOutside)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      document.removeEventListener('pointerdown', closeOutside)
    }
  }, [menuOpen])
  const { scrollYProgress } = useScroll()
  const glassHighlight = <span className="dock-active-surface" aria-hidden="true" />
  return (
    <>
      <style>{`
        /* Active nav link: Translucent frosted blue glass */
        .site-header .dock-pages a[aria-current="page"],
        .site-header .dock-mobile-activities[aria-current="page"] {
          color: #1d4ed8 !important;
        }
        .site-header .dock-pages a[aria-current="page"] .dock-active-surface,
        .site-header .dock-mobile-activities[aria-current="page"] .dock-active-surface {
          background: rgba(37, 99, 235, 0.14) !important;
          border: 1px solid rgba(37, 99, 235, 0.28) !important;
          backdrop-filter: blur(12px) saturate(160%) !important;
          -webkit-backdrop-filter: blur(12px) saturate(160%) !important;
          box-shadow: 0 2px 10px rgba(37, 99, 235, 0.1) !important;
        }

        /* Sign in / Portal button: Translucent frosted crimson-red glass */
        .site-header nav > .button-link {
          background: rgba(185, 28, 28, 0.14) !important;
          color: #b91c1c !important;
          border: 1px solid rgba(185, 28, 28, 0.3) !important;
          backdrop-filter: blur(12px) saturate(160%) !important;
          -webkit-backdrop-filter: blur(12px) saturate(160%) !important;
          box-shadow: 0 2px 10px rgba(185, 28, 28, 0.1) !important;
          transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease !important;
        }
        .site-header nav > .button-link:hover {
          background: rgba(185, 28, 28, 0.22) !important;
          border-color: rgba(185, 28, 28, 0.45) !important;
        }
      `}</style>
      <RouteEffects />
      <a className="skip-link" href={pathname === '/' ? '#about' : '#page-content'}>
        Skip to content
      </a>
      <header className="site-header" ref={header}>
        <div className="header-inner">
          <HeaderBrand />
          <nav
            aria-label="Main navigation"
            onClick={(event) => {
              if ((event.target as Element).closest('a')) setMenuOpen(false)
            }}
          >
            <div id="dock-pages" className={`dock-pages${menuOpen ? ' is-open' : ''}`}>
              {sitePages.map((name) => (
                <NavLink
                  key={name}
                  to={pagePath(name)}
                  end={name === 'Home'}
                  className={name === 'Activities' ? 'dock-activities' : undefined}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && glassHighlight}
                      {name}
                      {name === 'Activities' && (
                        <span className="dock-status-dot" aria-hidden="true" />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
            <NavLink to="/activities" className="dock-mobile-activities">
              {({ isActive }) => <>{isActive && glassHighlight}Activities</>}
            </NavLink>
            <button
              ref={menuButton}
              className="dock-menu-toggle"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="dock-pages"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? 'Close' : 'Menu'}
              <span aria-hidden="true">{menuOpen ? '−' : '+'}</span>
            </button>
            <NavLink className="button-link" to={user ? '/portal' : '/signin'}>
              {user ? 'Portal' : 'Sign in'}
            </NavLink>
          </nav>
        </div>
        <motion.span
          className="reading-progress"
          aria-hidden="true"
          style={{ scaleX: scrollYProgress }}
        />
      </header>
      <PageBoundary key={pathname}>
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </PageBoundary>
      <footer className="site-footer" role="contentinfo">
        <div className="footer-inner">
          <div className="footer-grid">
            <div>
              <div className="footer-logos">
                <img
                  src="/images/elc-footer-logo.png"
                  alt="Experiential Learning Centre"
                  className="footer-logo-img"
                  width="75"
                  height="40"
                />
                <div className="footer-logo-divider" aria-hidden="true" />
                <img
                  src="/images/thapar-official-logo.png"
                  alt="Thapar Institute of Engineering and Technology"
                  className="footer-logo-img"
                  width="83"
                  height="40"
                />
              </div>
              <address className="footer-address">
                Experiential Learning Centre, Block B, Thapar Institute of Engineering &amp;
                Technology, Bhadson Road, Patiala, Punjab 147004, India.
              </address>
            </div>

            <div className="footer-nav-block">
              <nav className="footer-links" aria-label="Footer Navigation">
                <Link to="/infrastructure" className="footer-link">
                  Studios
                </Link>
                <Link to="/projects" className="footer-link">
                  Projects
                </Link>
                <Link to="/activities" className="footer-link">
                  Curriculum
                </Link>
                <Link to="/team" className="footer-link">
                  Our Team
                </Link>
                <a
                  href="https://www.thapar.edu"
                  className="footer-link"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Thapar University Main Site
                </a>
              </nav>
              <p className="footer-copyright font-mono">
                © {new Date().getFullYear()} Experiential Learning Centre · TIET Patiala. All
                rights reserved.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </>
  )
}
