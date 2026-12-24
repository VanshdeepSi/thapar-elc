import { useEffect, useState, useRef } from 'react'

export interface SpineItem {
  id: string
  index: string
  name: string
  subtitle?: string
}

export const ACTIVITIES_SPINE_ITEMS: SpineItem[] = [
  { id: 'sem-1', index: '01', name: 'Semester 1', subtitle: 'Fundamental Tools' },
  { id: 'sem-2', index: '02', name: 'Semester 2', subtitle: 'Robotics & Vision' },
  { id: 'sem-3', index: '03', name: 'Semester 3', subtitle: 'Systems & Power' },
  { id: 'sem-4', index: '04', name: 'Semester 4', subtitle: 'Kinematics & ML' },
  { id: 'sem-5', index: '05', name: 'Semester 5', subtitle: 'Advanced Synthesis' },
]

interface ActivitySpineProps {
  items?: SpineItem[]
}

const TRACK_INSET_PX = 10

export default function ActivitySpine({ items = ACTIVITIES_SPINE_ITEMS }: ActivitySpineProps) {
  const spineRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const markerRef = useRef<HTMLDivElement>(null)
  const progressFillRef = useRef<HTMLDivElement>(null)

  const [activeItem, setActiveItem] = useState<SpineItem>(items[0])
  const [scrollProgress, setScrollProgress] = useState(0)

  // Normalized ratio [0, 1] lerped smoothly at 60fps so dot stays pixel-locked to tick centers
  const currentRatioRef = useRef(0)
  const targetRatioRef = useRef(0)
  const animFrameRef = useRef<number | null>(null)

  useEffect(() => {
    const getStackBottom = () => {
      const headerEl = document.querySelector('.site-header') as HTMLElement | null
      const dockEl = document.querySelector('.act-telemetry-dock') as HTMLElement | null
      const headerBottom = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) : 94
      const fallbackTelemetry = window.innerWidth <= 768 ? 116 : 88
      const telemetryH = dockEl ? Math.ceil(dockEl.getBoundingClientRect().height) : fallbackTelemetry
      return {
        headerBottom,
        telemetryH,
        stack: headerBottom + telemetryH,
        dockBottom: dockEl ? Math.ceil(dockEl.getBoundingClientRect().bottom) : headerBottom + telemetryH,
      }
    }

    const applyMarkerGeometry = (ratio: number) => {
      const clamped = Math.max(0, Math.min(1, ratio))
      const trackH = trackRef.current ? trackRef.current.clientHeight : 0
      const y = clamped * trackH
      if (markerRef.current) {
        markerRef.current.style.transform = `translate3d(0, ${y}px, 0)`
      }
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleY(${clamped})`
      }
    }

    const handleScroll = () => {
      const scrollY = window.scrollY || window.pageYOffset
      const winH = window.innerHeight
      const docH = document.documentElement.scrollHeight
      const footerEl = document.querySelector('footer.site-footer') as HTMLElement | null
      const { stack, dockBottom } = getStackBottom()

      // Keep the spine strictly below the hero & telemetry dock and cleanly above the footer
      const spineTop = Math.max(stack + 28, dockBottom + 28)
      let spineBottom = 56
      let spineOpacity = 1

      if (footerEl) {
        const fRect = footerEl.getBoundingClientRect()
        if (fRect.top < winH) {
          spineBottom = Math.max(56, winH - fRect.top + 36)
        }
      }

      const availableH = winH - spineTop - spineBottom
      if (availableH < 180) {
        spineOpacity = Math.max(0, (availableH - 110) / 70)
      }

      if (spineRef.current) {
        spineRef.current.style.top = `${spineTop}px`
        spineRef.current.style.bottom = `${spineBottom}px`
        spineRef.current.style.opacity = String(spineOpacity)
        spineRef.current.style.pointerEvents = spineOpacity < 0.15 ? 'none' : 'auto'
      }

      // Total scroll progress for mobile 2px top bar
      const maxScroll = Math.max(1, docH - winH)
      setScrollProgress(Math.min(1, Math.max(0, scrollY / maxScroll)))

      // Reference line matching RocketAscentCurve and scroll-margin-top (stack + 28px)
      const yRef = scrollY + stack + 28
      const sectionTops: Array<{ item: SpineItem; top: number; idx: number }> = []
      items.forEach((item, idx) => {
        const el = document.getElementById(item.id)
        if (el) {
          sectionTops.push({ item, top: el.getBoundingClientRect().top + scrollY, idx })
        }
      })

      let active = items[0]
      let ratio = 0
      const denom = Math.max(1, items.length - 1)

      if (sectionTops.length > 0) {
        const first = sectionTops[0]
        const last = sectionTops[sectionTops.length - 1]
        if (yRef <= first.top) {
          active = first.item
          ratio = 0
        } else if (yRef >= last.top) {
          active = last.item
          ratio = 1
        } else {
          for (let j = 0; j < sectionTops.length - 1; j++) {
            const curr = sectionTops[j]
            const next = sectionTops[j + 1]
            if (yRef >= curr.top && yRef < next.top) {
              const segRatio = (yRef - curr.top) / Math.max(1, next.top - curr.top)
              ratio = (curr.idx + segRatio) / denom
              active = segRatio < 0.5 ? curr.item : next.item
              break
            }
          }
        }
      }

      setActiveItem(active)
      targetRatioRef.current = Math.max(0, Math.min(1, ratio))
      // Re-sync instantly when spine height changes (e.g. hero scrolling out)
      applyMarkerGeometry(currentRatioRef.current)
    }

    const lerpLoop = () => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (prefersReduced) {
        currentRatioRef.current = targetRatioRef.current
      } else {
        const diff = targetRatioRef.current - currentRatioRef.current
        if (Math.abs(diff) > 0.0004) {
          currentRatioRef.current += diff * 0.16
        } else {
          currentRatioRef.current = targetRatioRef.current
        }
      }
      applyMarkerGeometry(currentRatioRef.current)
      animFrameRef.current = requestAnimationFrame(lerpLoop)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })
    handleScroll()
    currentRatioRef.current = targetRatioRef.current
    applyMarkerGeometry(currentRatioRef.current)
    animFrameRef.current = requestAnimationFrame(lerpLoop)

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [items])

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    const headerEl = document.querySelector('.site-header') as HTMLElement | null
    const dockEl = document.querySelector('.act-telemetry-dock') as HTMLElement | null
    const headerBottom = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) : 94
    const fallbackTelemetry = window.innerWidth <= 768 ? 116 : 88
    const telemetryH = dockEl ? Math.ceil(dockEl.getBoundingClientRect().height) : fallbackTelemetry
    const stack = headerBottom + telemetryH
    const sectionDocTop = el.getBoundingClientRect().top + window.scrollY
    const targetScroll = Math.max(0, sectionDocTop - (stack + 24))
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: targetScroll, behavior: prefersReduced ? 'auto' : 'smooth' })
  }

  const denom = Math.max(1, items.length - 1)

  return (
    <>
      {/* 2px Mobile Top Bar (< 1360px) */}
      <div
        className="trace-mobile-bar"
        style={{ width: `${(scrollProgress * 100).toFixed(2)}%` }}
        aria-hidden="true"
      />

      {/* Left Vertical Spine Navigation (>= 1360px only; stays strictly below hero & telemetry dock) */}
      <nav
        ref={spineRef}
        id="traceSpine"
        className="trace-spine"
        aria-label="Activities sections progress"
      >
        <div
          ref={trackRef}
          className="spine-track-inner"
          style={{ top: `${TRACK_INSET_PX}px`, bottom: `${TRACK_INSET_PX}px` }}
        >
          {/* Baseline hairline */}
          <div className="spine-baseline" aria-hidden="true" />

          {/* Dynamic scaleY progress fill line */}
          <div ref={progressFillRef} className="spine-progress-fill" aria-hidden="true" />

          {/* Dynamic translateY red-dot marker (centered strictly on the rail) */}
          <div ref={markerRef} className="spine-marker" aria-hidden="true">
            <span className="spine-red-dot" />
          </div>

          {/* Precision-positioned tick buttons matching exact [0, 100%] rail geometry */}
          <div className="spine-ticks-list" role="list">
            {items.map((item, idx) => {
              const isActive = activeItem.id === item.id
              const pct = items.length === 1 ? 0 : (idx / denom) * 100
              return (
                <div
                  key={item.id}
                  role="listitem"
                  className="spine-tick-slot"
                  style={{ top: `${pct}%` }}
                >
                  <button
                    type="button"
                    className={`spine-tick-item ${isActive ? 'is-active' : ''}`}
                    onClick={() => scrollToSection(item.id)}
                    aria-label={`Jump to ${item.index} ${item.name}${item.subtitle ? `: ${item.subtitle}` : ''}`}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    <span className="spine-tick-code font-mono" aria-hidden="true">
                      {item.index}
                    </span>
                    <span className="spine-tick-point" aria-hidden="true" />
                    <span className="spine-tick-label font-mono">
                      <strong>{item.name}</strong>
                      {item.subtitle && <span className="spine-tick-sub"> · {item.subtitle}</span>}
                    </span>
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </nav>
    </>
  )
}
