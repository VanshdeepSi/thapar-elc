import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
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
  const [activeStep, setActiveStep] = useState<number>(0)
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
  const currentStep = learningJourney[activeStep] || learningJourney[0]

  return (
    <div className="home-learning-block">
      <div>
        <p className="home-kicker">Core curricular domains</p>
        <h2 id="learning-heading" className="home-band-title">
          Learning at ELC
        </h2>
        <p className="home-band-lead">
          Explore the disciplines, tools, and simple four-step cycle behind every studio build.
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

      {/* SIMPLIFIED 4-STEP INTERACTIVE PROCESS */}
      <div
        className="home-journey-rail-block"
        ref={railRef}
        role="region"
        aria-label="How a project comes together"
      >
        <div className="home-journey-rail-header">
          <div>
            <p className="home-kicker">How it works</p>
            <h3>How a project comes together</h3>
            <p className="home-journey-subtitle">
              Four simple steps from an idea to something you can hold.
            </p>
          </div>
          <span className="home-journey-count" aria-hidden="true">
            0{activeStep + 1} / 0{learningJourney.length}
          </span>
        </div>

        <div
          className={`home-journey-track ${railDrawn ? 'is-drawn' : ''}`}
          role="tablist"
          aria-label="Project steps"
        >
          {learningJourney.map((step, index) => {
            const isSelected = activeStep === index
            const isCompleted = index < activeStep
            const lineActive = railDrawn && index < activeStep
            return (
              <button
                key={step.title}
                type="button"
                role="tab"
                id={`journey-tab-${index}`}
                aria-selected={isSelected}
                aria-controls="journey-active-panel"
                tabIndex={isSelected ? 0 : -1}
                className={`home-journey-step-btn ${isSelected ? 'is-active' : ''} ${isCompleted ? 'is-completed' : ''} ${lineActive ? 'is-line-filled' : ''}`}
                style={{ transitionDelay: railDrawn ? `${index * 80}ms` : '0ms' }}
                onClick={() => setActiveStep(index)}
                onKeyDown={(event) => {
                  const next =
                    event.key === 'ArrowRight' || event.key === 'ArrowDown'
                      ? (index + 1) % learningJourney.length
                      : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
                        ? (index + learningJourney.length - 1) % learningJourney.length
                        : event.key === 'Home'
                          ? 0
                          : event.key === 'End'
                            ? learningJourney.length - 1
                            : null
                  if (next !== null) {
                    event.preventDefault()
                    setActiveStep(next)
                    document.getElementById(`journey-tab-${next}`)?.focus()
                  }
                }}
              >
                <span className="home-step-node-wrap">
                  <span className="home-journey-node">0{index + 1}</span>
                </span>
                <span className="home-step-title">{step.title}</span>
                <span className="home-step-short">{step.short}</span>
              </button>
            )
          })}
        </div>

        <div
          id="journey-active-panel"
          role="tabpanel"
          aria-labelledby={`journey-tab-${activeStep}`}
          className="home-journey-note"
        >
          <div className="home-journey-note-copy">
            <span className="home-journey-note-label">
              Step 0{activeStep + 1} · {currentStep.title}
            </span>
            <p>{currentStep.description}</p>
          </div>
          <Link to="/activities" className="home-action-link">
            Browse activities <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
