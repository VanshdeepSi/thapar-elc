import { useEffect, useState, useRef } from 'react'

export interface SpineItem {
  id: string
  index: string
  name: string
}

export const ACTIVITIES_SPINE_ITEMS: SpineItem[] = [
  { id: 'sem-1', index: '01', name: 'Semester 1' },
  { id: 'sem-2', index: '02', name: 'Semester 2' },
  { id: 'sem-3', index: '03', name: 'Semester 3' },
  { id: 'sem-4', index: '04', name: 'Semester 4' },
  { id: 'sem-5', index: '05', name: 'Semester 5' },
]

interface ActivitySpineProps {
  items?: SpineItem[]
}

export default function ActivitySpine({ items = ACTIVITIES_SPINE_ITEMS }: ActivitySpineProps) {
  const spineRef = useRef<HTMLElement>(null)
  const markerRef = useRef<HTMLDivElement>(null)
  const progressFillRef = useRef<HTMLDivElement>(null)

  const [activeItem, setActiveItem] = useState<SpineItem>(items[0])
  const [scrollProgress, setScrollProgress] = useState(0)

  // Target Y and smoothed current Y for the red dot marker
  const currentYRef = useRef(0)
  const targetYRef = useRef(0)
  const animFrameRef = useRef<number | null>(null)

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || window.pageYOffset
      const winH = window.innerHeight
      const docH = document.documentElement.scrollHeight
      const footerEl = document.querySelector('footer.site-footer') as HTMLElement | null

      // Collision guard with footer
      let availableBottom = 64
      let spineOpacity = 1
      if (footerEl) {
        const fRect = footerEl.getBoundingClientRect()
        if (fRect.top < winH) {
          availableBottom = Math.max(64, winH - fRect.top + 32)
          if (fRect.top < 160) {
            spineOpacity = Math.max(0, (fRect.top - 80) / 80)
          }
        }
      }

      if (spineRef.current) {
        spineRef.current.style.bottom = `${availableBottom}px`
        spineRef.current.style.opacity = String(spineOpacity)
        spineRef.current.style.pointerEvents = spineOpacity < 0.1 ? 'none' : 'auto'
      }

      // Total scroll progress for mobile 2px top bar
      const maxScroll = Math.max(1, docH - winH)
      const p = Math.min(1, Math.max(0, scrollY / maxScroll))
      setScrollProgress(p)

      // Reference line: yRef = scrollY + stack + 28
      const headerEl = document.querySelector('.site-header') as HTMLElement | null
      const headerBottom = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) : 94
      const isMobile = window.innerWidth < 760
      const telemetryH = isMobile ? 72 : 88
      const stack = headerBottom + telemetryH
      const yRef = scrollY + stack + 28

      // Continuous slider tracking matching Image 2 reference
      const sectionTops: Array<{ item: SpineItem; top: number; idx: number }> = []
      items.forEach((item, idx) => {
        const el = document.getElementById(item.id)
        if (el) {
          sectionTops.push({ item, top: el.getBoundingClientRect().top + scrollY, idx })
        }
      })

      let active = items[0]
      let ratio = 0

      if (sectionTops.length > 0) {
        const first = sectionTops[0]
        const last = sectionTops[sectionTops.length - 1]
        const n = sectionTops.length

        if (yRef <= first.top) {
          active = first.item
          ratio = 0
        } else if (yRef >= last.top) {
          active = last.item
          ratio = 1
        } else {
          for (let j = 0; j < n - 1; j++) {
            const curr = sectionTops[j]
            const next = sectionTops[j + 1]
            if (yRef >= curr.top && yRef < next.top) {
              const segRatio = (yRef - curr.top) / Math.max(1, next.top - curr.top)
              ratio = (curr.idx + segRatio) / Math.max(1, items.length - 1)
              active = segRatio < 0.5 ? curr.item : next.item
              break
            }
          }
        }
      }
      setActiveItem(active)

      // Calculate target Y along spine height
      if (spineRef.current) {
        const spineH = spineRef.current.clientHeight
        targetYRef.current = Math.max(0, Math.min(1, ratio)) * (spineH - 24)
      }
    }

    // 60fps lerp loop (lerp 0.15/frame) for translateY marker motion
    const lerpLoop = () => {
      const diff = targetYRef.current - currentYRef.current
      if (Math.abs(diff) > 0.05) {
        currentYRef.current += diff * 0.15
        if (markerRef.current) {
          markerRef.current.style.transform = `translateY(${currentYRef.current}px)`
        }
        if (progressFillRef.current && spineRef.current) {
          const spineH = Math.max(1, spineRef.current.clientHeight)
          const scale = Math.min(1, Math.max(0, (currentYRef.current + 8) / spineH))
          progressFillRef.current.style.transform = `scaleY(${scale})`
        }
      }
      animFrameRef.current = requestAnimationFrame(lerpLoop)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })
    handleScroll()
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
    const headerBottom = headerEl ? Math.ceil(headerEl.getBoundingClientRect().bottom) : 94
    const isMobile = window.innerWidth < 760
    const telemetryH = isMobile ? 72 : 88
    const stack = headerBottom + telemetryH
    const T_i = el.getBoundingClientRect().top + window.scrollY
    const targetScroll = Math.max(0, T_i - (stack + 24))
    window.scrollTo({ top: targetScroll, behavior: 'smooth' })
  }

  return (
    <>
      {/* 2px Mobile Top Bar (< 1360px) */}
      <div
        className="trace-mobile-bar"
        style={{ width: `${(scrollProgress * 100).toFixed(2)}%` }}
        aria-hidden="true"
      />

      {/* Left Vertical Spine Navigation (>= 1360px only; never overlaps content) */}
      <nav
        ref={spineRef}
        id="traceSpine"
        className="trace-spine"
        aria-label="Activities sections progress"
      >
        {/* Dynamic scaleY progress fill line */}
        <div ref={progressFillRef} className="spine-progress-fill" aria-hidden="true" />

        {/* Dynamic translateY Red-dot Marker (Lerped 0.15/frame, matches Image 2 reference) */}
        <div ref={markerRef} className="spine-marker" aria-hidden="true">
          <div className="spine-node">
            <span className="spine-red-dot" />
            <span className="spine-index font-mono">{activeItem.index}</span>
          </div>
        </div>

        {/* Semantic focusable button notches (Zero aria-hidden on interactive buttons) */}
        <div className="spine-ticks-list" role="list">
          {items.map((item) => {
            const isActive = activeItem.id === item.id
            return (
              <div key={item.id} role="listitem">
                <button
                  type="button"
                  className={`spine-tick-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => scrollToSection(item.id)}
                  aria-label={`Jump to ${item.index} ${item.name}`}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <span className="spine-tick-point" aria-hidden="true" />
                  <span className="spine-tick-label font-mono">
                    {item.index} • {item.name}
                  </span>
                </button>
              </div>
            )
          })}
        </div>
      </nav>
    </>
  )
}
