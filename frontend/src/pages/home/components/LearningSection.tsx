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
  const totalAreas = learningAreas.length
  const currentStep = learningJourney[activeStep] || learningJourney[0]

  const stepArea = (delta: number) => {
    setActiveArea((prev) => (prev + delta + totalAreas) % totalAreas)
  }

  return (
    <div className="home-learning-block">
      <div className="home-learning-header">
        <div>
          <p className="home-kicker">Core curricular domains</p>
          <h2 id="learning-heading" className="home-band-title">
            Learning at ELC
          </h2>
          <p className="home-band-lead">
            Four tracks pairing workshop hardware with real engineering tools.
          </p>
        </div>
        <span className="home-learning-counter" aria-hidden="true">
          0{activeArea + 1} / 0{totalAreas}
        </span>
      </div>

      {/* CLEAN VISUAL SHOWCASE STAGE + LEFT/RIGHT ARROWS + 4 HORIZONTAL TABS */}
      <div className="home-domain-showcase">
        <div
          id={`discipline-panel-${activeArea}`}
          role="tabpanel"
          aria-labelledby={`discipline-tab-${activeArea}`}
          className="discipline-detail-panel home-domain-card"
        >
          <div className="home-domain-media">
            {domainImages.map((img, idx) => (
              <img
                key={img.src}
                src={img.src}
                alt={img.alt}
                loading="eager"
                decoding="async"
                aria-hidden={activeArea !== idx}
                className={`home-domain-slide ${activeArea === idx ? 'is-active' : ''}`}
              />
            ))}

            <button
              type="button"
              className="home-domain-arrow is-prev"
              aria-label="Previous discipline"
              onClick={() => stepArea(-1)}
            >
              <span aria-hidden="true">←</span>
            </button>
            <button
              type="button"
              className="home-domain-arrow is-next"
              aria-label="Next discipline"
              onClick={() => stepArea(1)}
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>

          <div className="home-domain-caption">
            <div className="home-domain-caption-main">
              <h3>{area.title}</h3>
              <p>{area.concise}</p>
            </div>
            <div className="home-domain-tools">
              <span className="tools-box-label">TOOLS &amp; EXPOSURE:</span>
              <ul className="home-domain-tool-list" aria-label="Tools used in this domain">
                {area.toolList.map((tool) => (
                  <li key={tool}>{tool}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="home-domains-tabbar" role="tablist" aria-label="Curricular Disciplines">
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
                className={`home-domain-tab-item ${isActive ? 'is-active' : ''}`}
                tabIndex={isActive ? 0 : -1}
                onKeyDown={(event) => {
                  const next =
                    event.key === 'ArrowRight' || event.key === 'ArrowDown'
                      ? (idx + 1) % totalAreas
                      : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
                        ? (idx + totalAreas - 1) % totalAreas
                        : event.key === 'Home'
                          ? 0
                          : event.key === 'End'
                            ? totalAreas - 1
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
                <span className="tab-title">{item.shortLabel}</span>
              </button>
            )
          })}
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
