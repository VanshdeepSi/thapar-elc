import { useLayoutEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import useReducedMotion from '../hooks/useReducedMotion'

export default function HeaderBrand() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const reducedMotion = useReducedMotion()
  const [pastHeroLogo, setPastHeroLogo] = useState(false)
  const showELC = pathname !== '/' || pastHeroLogo

  useLayoutEffect(() => {
    const logo = document.querySelector('.hero .logo-stage')
    const header = document.querySelector('.site-header')
    if (pathname !== '/' || !logo || !header) return

    let visibilityObserver: IntersectionObserver
    function observeLogo() {
      visibilityObserver?.disconnect()
      const headerHeight = header!.getBoundingClientRect().height
      setPastHeroLogo(logo!.getBoundingClientRect().bottom <= headerHeight)
      visibilityObserver = new IntersectionObserver(
        ([entry]) => setPastHeroLogo(entry.boundingClientRect.bottom <= headerHeight),
        { rootMargin: `-${headerHeight}px 0px 0px 0px`, threshold: 0 },
      )
      visibilityObserver.observe(logo!)
    }
    observeLogo()
    const resizeObserver = new ResizeObserver(observeLogo)
    resizeObserver.observe(header)
    return () => {
      visibilityObserver.disconnect()
      resizeObserver.disconnect()
    }
  }, [pathname])

  return (
    <a
      className="institution-link"
      href={showELC ? '/' : 'https://www.thapar.edu/'}
      aria-label={
        showELC
          ? 'Experiential Learning Centre — home'
          : 'Thapar Institute of Engineering and Technology'
      }
      onClick={(event) => {
        if (
          !showELC ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return
        event.preventDefault()
        navigate('/')
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' })
      }}
    >
      <span className={`header-brand ${showELC ? '' : 'is-active'}`} aria-hidden={showELC}>
        <img src="/images/thapar-logo.png" alt="" width="612" height="107" />
      </span>
      <span
        className={`header-brand header-brand-elc ${showELC ? 'is-active' : ''}`}
        aria-hidden={!showELC}
      >
        <img src="/images/elc-header-mark.png" alt="" width="1888" height="728" />
        <span className="header-brand-caption">
          <span>
            Experiential
            <br />
            Learning Centre
          </span>
          <small>TIET, Patiala</small>
        </span>
      </span>
    </a>
  )
}
