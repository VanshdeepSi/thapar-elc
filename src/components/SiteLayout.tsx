import { useEffect, useRef } from 'react'
import { motion, useScroll } from 'framer-motion'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { activities } from '../data/activities'

function RouteEffects() {
  const { pathname, hash } = useLocation()
  const firstVisit = useRef(true)
  useEffect(() => {
    const activity = pathname.startsWith('/activities/')
      ? activities.find((item) => pathname === `/activities/${item.slug}`)
      : null
    const page =
      activity?.title ??
      (
        { '/activities': 'Activities', '/register': 'Register', '/signin': 'Sign in' } as Record<
          string,
          string
        >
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
  const { scrollYProgress } = useScroll()
  return (
    <>
      <RouteEffects />
      <a className="skip-link" href={pathname === '/' ? '#about' : '#page-content'}>
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a
            className="institution-link"
            href="https://www.thapar.edu/"
            aria-label="Thapar Institute of Engineering and Technology"
          >
            <img
              src="/images/thapar-logo.png"
              alt="Thapar Institute of Engineering & Technology"
              width="612"
              height="107"
            />
          </a>
          <nav aria-label="Main navigation">
            <Link to="/#about">About ELC</Link>
            <NavLink to="/activities">Activities</NavLink>
            <NavLink className="register-link" to="/register">
              Register
            </NavLink>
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
