import { useEffect, useRef, useState } from 'react'
import { motion, useScroll } from 'framer-motion'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { activities } from '../data/activities'
import HeaderBrand from './HeaderBrand'
import { faculty } from '../data/faculty'
import { projects } from '../content'

export const sitePages = [
  'Home',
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
          '/register': 'Register',
          '/signin': 'Sign in',
        } as Record<string, string>
      )[pathname]
    document.title = page ? `${page} | ELC, TIET` : 'Experiential Learning Centre | TIET, Patiala'
    const frame = requestAnimationFrame(() => {
      if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
      else window.scrollTo({ top: 0, behavior: 'instant' })
      if (!firstVisit.current && !hash)
        document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
      firstVisit.current = false
    })
    return () => cancelAnimationFrame(frame)
  }, [pathname, hash])
  return null
}

export default function SiteLayout() {
  const { pathname } = useLocation()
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
                <NavLink key={name} to={pagePath(name)} end={name === 'Home'}>
                  {({ isActive }) => (
                    <>
                      {isActive && glassHighlight}
                      {name}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
            <NavLink to="/activities">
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
            <NavLink className="button-link" to="/signin">
              Sign in
            </NavLink>
          </nav>
        </div>
        <motion.span
          className="reading-progress"
          aria-hidden="true"
          style={{ scaleX: scrollYProgress }}
        />
      </header>
      <Outlet />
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
                Technology, Bhadson Road, Patiala, Punjab 147004, India. Established 2018.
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
                © 2018–2026 Experiential Learning Centre · TIET Patiala. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </>
  )
}
