import { useState, useRef, useEffect } from 'react'
import { learningAreas, learningJourney } from '../../../data/content'

export default function LearningSection() {
  const [activeArea, setActiveArea] = useState<number>(0)
  const railRef = useRef<HTMLDivElement>(null)
  const [railDrawn, setRailDrawn] = useState(false)

  // Trace line draws once when 4-step journey enters viewport
  useEffect(() => {
    const el = railRef.current
    if (!el) return

    const checkVisible = () => {
      const rect = el.getBoundingClientRect()
      const winH = window.innerHeight || document.documentElement.clientHeight
      if (rect.top <= winH - 40 && rect.bottom > 0) {
        setRailDrawn(true)
        return true
      }
      if (rect.top < 0) {
        setRailDrawn(true)
        return true
      }
      return false
    }

    if (checkVisible()) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight - 40) {
          setRailDrawn(true)
          observer.disconnect()
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const area = learningAreas[activeArea] || learningAreas[0]

  return (
    <section className="learning-section-wrapper" aria-labelledby="learning-heading">
      <div className="learning-section-header">
        <div className="centre-kicker font-mono">
          <span aria-hidden="true" />
          CORE CURRICULAR DOMAINS
        </div>
        <h2 id="learning-heading" className="font-display">
          Learning at ELC
        </h2>
        <p className="font-body">
          Explore the disciplines, tools and practical work behind the learning.
        </p>
      </div>

      {/* DISCIPLINE EXPLORATION: LEFT STICKY TABS + RIGHT DETAIL PANEL */}
      <div className="learning-disciplines-split">
        {/* Left Sticky Vertical Tabs */}
        <div className="learning-tabs-rail" role="tablist" aria-label="Curricular Disciplines">
          {learningAreas.map((item, idx) => {
            const isActive = activeArea === idx
            return (
              <button
                key={item.title}
                type="button"
                role="tab"
                id={`discipline-tab-${idx}`}
                aria-selected={isActive}
                aria-controls={`discipline-panel-${idx}`}
                className={`discipline-tab-btn ${isActive ? 'is-active' : ''}`}
                tabIndex={isActive ? 0 : -1}
                onKeyDown={(event) => {
                  const next =
                    event.key === 'ArrowDown' || event.key === 'ArrowRight'
                      ? (idx + 1) % learningAreas.length
                      : event.key === 'ArrowUp' || event.key === 'ArrowLeft'
                        ? (idx + learningAreas.length - 1) % learningAreas.length
                        : event.key === 'Home'
                          ? 0
                          : event.key === 'End'
                            ? learningAreas.length - 1
                            : null
                  if (next !== null) {
                    event.preventDefault()
                    setActiveArea(next)
                    document.getElementById(`discipline-tab-${next}`)?.focus()
                  }
                }}
                onClick={() => setActiveArea(idx)}
              >
                <div className="tab-btn-content">
                  <span className="tab-index font-mono">0{idx + 1}</span>
                  <div className="tab-text-group">
                    <span className="tab-title font-display">{item.title}</span>
                    <span className="tab-desc font-body">{item.description}</span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Right Detail Panel */}
        <div
          id={`discipline-panel-${activeArea}`}
          role="tabpanel"
          aria-labelledby={`discipline-tab-${activeArea}`}
          className="discipline-detail-panel"
        >
          <div className="discipline-meta-row">
            <span className="discipline-num font-mono">DISCIPLINE 0{activeArea + 1}</span>
            <span className="discipline-tag font-mono">TIET UNDERGRADUATE CURRICULUM</span>
          </div>
          <h3 className="discipline-detail-title font-display">{area.title}</h3>
          <p className="discipline-detail-copy font-body">{area.detail}</p>

          <div className="discipline-tools-box">
            <span className="tools-box-label font-mono">TOOLS &amp; EXPOSURE:</span>
            <p className="tools-box-value font-mono">
              {area.tools
                .split(/,\s*|\.\s*/)
                .map((t) => t.trim())
                .filter(Boolean)
                .join('  •  ')}
            </p>
          </div>
        </div>
      </div>

      {/* 4-STEP JOURNEY: HORIZONTAL RAIL WITH TRACE LINE DRAWING ONCE */}
      <div
        className="learning-journey-block"
        ref={railRef}
        role="region"
        aria-label="Four-step engineering journey"
      >
        <div className="journey-header">
          <span className="journey-kicker font-mono">THE ELC PEDAGOGY</span>
          <h3 className="journey-title font-display">From a question to a working solution</h3>
        </div>

        <div className="journey-rail-container">
          {/* Animated SVG Trace Line across the 4 steps */}
          <svg
            className="journey-trace-svg"
            viewBox="0 0 1000 24"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line x1="15" y1="12" x2="780" y2="12" stroke="#DCDAD3" strokeWidth="1.5" />
            <line
              x1="15"
              y1="12"
              x2="780"
              y2="12"
              stroke="#BE1E2D"
              strokeWidth="2"
              className={`journey-trace-active ${railDrawn ? 'is-drawn' : ''}`}
            />
          </svg>

          <ol className="journey-steps-grid">
            {learningJourney.map((step, index) => (
              <li key={step.title} className="journey-step-item">
                <div className="step-node-indicator">
                  <span className="step-circle font-mono">0{index + 1}</span>
                </div>
                <h4 className="step-title font-display">{step.title}</h4>
                <p className="step-description font-body">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
