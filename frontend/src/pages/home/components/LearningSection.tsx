import { useState, useRef, useEffect } from 'react'
import { learningAreas, learningJourney } from '../../../data/content'

const domainImages = [
  {
    src: '/images/gen-domain-robotics.jpg',
    alt: 'Orange industrial robotic arm performing precision manufacturing automation',
  },
  {
    src: '/images/gen-domain-automation.jpg',
    alt: 'Industrial programmable logic controller cabinet with neatly wired control channels',
  },
  {
    src: '/images/studio-software-ai.jpg',
    alt: 'Computer vision wireframe display beside a depth camera and edge-compute module',
  },
  {
    src: '/images/gen-domain-mentorship.jpg',
    alt: 'Open university fab lab equipped with CNC router and collaborative prototyping tables',
  },
]

export default function LearningSection() {
  const [activeArea, setActiveArea] = useState<number>(0)
  const railRef = useRef<HTMLDivElement>(null)
  const [railDrawn, setRailDrawn] = useState(false)

  // Trace line draws once when the 7-step journey enters the viewport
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

    if (typeof IntersectionObserver === 'undefined') {
      setRailDrawn(true)
      return
    }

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
  const visual = domainImages[activeArea] || domainImages[0]
  const topSteps = learningJourney.slice(0, 4)
  const bottomSteps = learningJourney.slice(4)

  return (
    <div className="home-learning-block">
      <div>
        <p className="home-kicker">Core curricular domains</p>
        <h2 id="learning-heading" className="home-band-title">
          Learning at ELC
        </h2>
        <p className="home-band-lead">
          Explore the disciplines, tools, and seven-step hands-on cycle behind every studio build.
        </p>
      </div>

      {/* VISUAL 4-DOMAIN INTERACTIVE SPLIT */}
      <div className="home-domains-grid" style={{ marginTop: '36px' }}>
        <div className="home-domains-tabs" role="tablist" aria-label="Curricular Disciplines">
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
                className={`home-domain-tab ${isActive ? 'is-active' : ''}`}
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
                <span className="tab-index">0{idx + 1}</span>
                <span>
                  <span className="tab-title">{item.title}</span>
                  <span className="tab-desc">{item.description}</span>
                </span>
              </button>
            )
          })}
        </div>

        <div
          id={`discipline-panel-${activeArea}`}
          role="tabpanel"
          aria-labelledby={`discipline-tab-${activeArea}`}
          className="discipline-detail-panel home-domain-stage"
        >
          <div className="home-domain-photo">
            <img src={visual.src} alt={visual.alt} loading="lazy" />
          </div>
          <div className="home-domain-body">
            <h3>{area.title}</h3>
            <p>{area.detail}</p>
            <div className="home-domain-tools">
              <span className="tools-box-label">TOOLS &amp; EXPOSURE:</span>
              <p className="tools-box-value">
                {area.tools
                  .split(/,\s*|\.\s*/)
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* RESTORED 7-STEP CONNECTED 4 + 3 ANIMATED CRIMSON RAIL */}
      <div
        className="home-journey-rail-block"
        ref={railRef}
        role="region"
        aria-label="Seven-step engineering journey"
      >
        <div className="home-journey-rail-header">
          <p className="home-kicker">The ELC pedagogy</p>
          <h3>From a question to a working solution</h3>
        </div>

        <div className="home-journey-rows-stack">
          <div className="home-journey-row-rail">
            <div className="home-journey-trace is-top" aria-hidden="true">
              <div className={`home-journey-trace-fill ${railDrawn ? 'is-drawn' : ''}`} />
            </div>
            <ol className="home-journey-steps-grid" start={1}>
              {topSteps.map((step, index) => (
                <li
                  key={step.title}
                  className={`home-journey-step-item ${railDrawn ? 'is-drawn' : ''}`}
                  style={{ transitionDelay: `${index * 160}ms` }}
                >
                  <div className="home-step-node-wrap">
                    <span className="home-journey-node">0{index + 1}</span>
                  </div>
                  <h4>{step.title}</h4>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>

          {bottomSteps.length > 0 && (
            <div className="home-journey-row-rail">
              <div className="home-journey-trace is-bottom" aria-hidden="true">
                <div className={`home-journey-trace-fill is-delayed ${railDrawn ? 'is-drawn' : ''}`} />
              </div>
              <ol className="home-journey-steps-grid" start={5}>
                {bottomSteps.map((step, index) => (
                  <li
                    key={step.title}
                    className={`home-journey-step-item ${railDrawn ? 'is-drawn' : ''}`}
                    style={{ transitionDelay: `${(index + 4) * 160}ms` }}
                  >
                    <div className="home-step-node-wrap">
                      <span className="home-journey-node">0{index + 5}</span>
                    </div>
                    <h4>{step.title}</h4>
                    <p>{step.description}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
