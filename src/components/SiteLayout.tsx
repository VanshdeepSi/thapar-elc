import { useEffect, useRef, useState } from 'react'
import { motion, useScroll } from 'framer-motion'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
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
      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <p className="footer-name">Experiential Learning Centre (ELC)</p>
            <address>
              Thapar Institute of Engineering and Technology
              <br />
              Bhadson Road, Patiala, Punjab – 147004
            </address>
          </div>
          <p className="copyright">
            © {new Date().getFullYear()} TIET ELC Portal. All rights reserved.
          </p>
        </div>
      </footer>
    </>
  )
}
