import { useState, useRef, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import SourceNote from '../../components/ui/SourceNote'
import HardwarePictogram, { type PictogramKey } from '../../components/media/HardwarePictogram'

const spaces: Array<{
  id: string
  code: string
  name: string
  tagline: string
  diagram: PictogramKey
  summary: string
  tools: string[]
  image: string
  alt: string
  link: string
  action: string
}> = [
  {
    id: 'mechanical',
    code: 'Studio 01',
    name: 'Mechanical makerspace',
    tagline: 'Turn sketches into working hardware.',
    diagram: 'cad-tools',
    summary:
      'Fabrication, machining, and assembly turning CAD models into working chassis, suspension rigs, and materials-testing machines.',
    tools: [
      'Multi-axis CNC laser cutting system',
      'FDM 3D printing farm & tooling bay',
      'Benchtop lathes & milling machines',
      'Tensile & compression testing rigs',
    ],
    image: '/images/gen-infra-mech.jpg',
    alt: 'Precision milling machine handwheel and bed inside the mechanical fabrication bay',
    link: '/projects/thar-ev',
    action: 'Explore THAR-EV →',
  },
  {
    id: 'electrical',
    code: 'Studio 02',
    name: 'Electrical & electronics makerspace',
    tagline: 'Measure, wire, and debug real signals.',
    diagram: 'pcb',
    summary:
      'Dedicated benches for circuit prototyping, chemical PCB etching, sensor interfacing, and switch-mode power validation.',
    tools: [
      '4-channel digital storage oscilloscopes',
      'Temperature-controlled soldering stations',
      'Dual-channel DC power supplies (0–30V)',
      'PCB etching tanks & multimeter suites',
    ],
    image: '/images/studio-electrical-wide.jpg',
    alt: 'JEE-1 ventilator electronic control prototype built inside the electrical makerspace',
    link: '/activities?department=Electronics+%26+Communication',
    action: 'Browse ECE activities →',
  },
  {
    id: 'robotics',
    code: 'Studio 03',
    name: 'Robotics makerspace',
    tagline: 'Make sensing become movement.',
    diagram: 'robotic-arm',
    summary:
      'Integration studio combining mechanical arms, actuators, stereo vision, and control firmware for autonomous rovers and robots.',
    tools: [
      '6-DOF articulated robotic arms & servos',
      'NVIDIA Jetson edge AI compute kits',
      'Stereo depth cameras & OpenCV rigs',
      'Drive-by-wire & robot testing space',
    ],
    image: '/images/gen-infra-robotics.jpg',
    alt: 'Yellow articulated robotic arm operating on a steel beam inside the robotics bay',
    link: '/activities/robotic-arm-arduino',
    action: 'Explore robotic-arm activity →',
  },
]

export default function InfrastructurePage() {
  const [activeIndex, setActiveIndex] = useState(0)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const activeSpace = spaces[activeIndex]

  const selectTab = (nextIndex: number, moveFocus = false) => {
    setActiveIndex(nextIndex)
    if (moveFocus) tabRefs.current[nextIndex]?.focus()
  }

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = spaces.length - 1
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      selectTab(index === last ? 0 : index + 1, true)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      selectTab(index === 0 ? last : index - 1, true)
    } else if (event.key === 'Home') {
      event.preventDefault()
      selectTab(0, true)
    } else if (event.key === 'End') {
      event.preventDefault()
      selectTab(last, true)
    }
  }

  return (
    <main id="page-content" className="infra-editorial-page inner-page" tabIndex={-1}>
      {/* LIGHT OFF-WHITE EDITORIAL MASTHEAD */}
      <section className="infra-hero" aria-label="Infrastructure overview">
        <div className="infra-inner infra-hero-content">
          <div className="infra-hero-copy">
            <p className="infra-kicker">Infrastructure</p>
            <h1>Room to think. Tools to make.</h1>
            <p className="infra-hero-lead">
              Shared activity spaces and three dedicated makerspaces carry every build from early
              sketch to tested hardware.
            </p>
          </div>
          <figure className="infra-hero-media">
            <img
              src="/images/gen-infra-hero.jpg"
              alt="Precision articulated robotic arm machining a large steel gear assembly inside a glass-walled engineering fabrication cell"
              loading="eager"
              decoding="async"
              style={{ objectPosition: 'center 38%' }}
            />
          </figure>
        </div>
      </section>

      {/* DEEP NAVY CAPACITY STRIP */}
      <section className="infra-band infra-band--navy" aria-label="Facility capacity">
        <div className="infra-inner infra-inner--tight">
          <dl className="infra-metrics-grid">
            <div className="infra-metric">
              <dt>Activity spaces</dt>
              <dd>3</dd>
            </div>
            <div className="infra-metric">
              <dt>Powered workbenches with internet</dt>
              <dd>60</dd>
            </div>
            <div className="infra-metric">
              <dt>Students accommodated</dt>
              <dd>240</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* INTERACTIVE STUDIO EXPLORER (SINGLE TABPANEL) + VISUAL OVERVIEW STRIP */}
      <section className="infra-band infra-band--paper" aria-labelledby="makerspaces-heading">
        <div className="infra-inner">
          <p className="infra-kicker">Three makerspaces</p>
          <h2 id="makerspaces-heading" className="about-section-h2" style={{ marginBottom: '28px' }}>
            Different tools. One open workshop.
          </h2>

          <div
            className="infra-tablist"
            role="tablist"
            aria-label="Explore makerspaces"
          >
            {spaces.map((space, idx) => {
              const selected = idx === activeIndex
              return (
                <button
                  key={space.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el
                  }}
                  id={`studio-tab-${space.id}`}
                  type="button"
                  role="tab"
                  className={`infra-tab ${selected ? 'is-active' : ''}`}
                  aria-selected={selected}
                  aria-controls={`studio-panel-${space.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => selectTab(idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                >
                  <span className="infra-tab-code">{space.code}</span>
                  <span className="infra-tab-name">{space.name}</span>
                </button>
              )
            })}
          </div>

          <article
            id={`studio-panel-${activeSpace.id}`}
            role="tabpanel"
            aria-labelledby={`studio-tab-${activeSpace.id}`}
            className="infra-space-row infra-space-panel"
          >
            <div className="infra-space-media">
              <img src={activeSpace.image} alt={activeSpace.alt} />
            </div>
            <div className="infra-space-copy">
              <div className="infra-space-head">
                <div>
                  <p className="infra-kicker">{activeSpace.code}</p>
                  <h3>{activeSpace.tagline}</h3>
                </div>
                <div className="infra-space-diagram" aria-hidden="true">
                  <HardwarePictogram name={activeSpace.diagram} width={116} height={86} />
                </div>
              </div>
              <p className="infra-space-name">{activeSpace.name}</p>
              <p>{activeSpace.summary}</p>
              <ul className="infra-space-tools">
                {activeSpace.tools.map((tool) => (
                  <li key={tool}>{tool}</li>
                ))}
              </ul>
              <Link to={activeSpace.link} className="home-action-link">
                {activeSpace.action}
              </Link>
            </div>
          </article>

          <div className="infra-thumbs-row" aria-label="Quick makerspace preview">
            {spaces.map((space, idx) => (
              <button
                key={space.id}
                type="button"
                className={`infra-thumb-card ${idx === activeIndex ? 'is-active' : ''}`}
                onClick={() => selectTab(idx)}
              >
                <div className="infra-thumb-media">
                  <img src={space.image} alt="" loading="lazy" />
                </div>
                <span className="infra-thumb-code">{space.code}</span>
                <span className="infra-thumb-title">{space.name}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* WARM STONE CALLOUT */}
      <section className="infra-band infra-band--stone">
        <div className="infra-inner infra-inner--tight infra-callout-row">
          <div>
            <h2>Planning a visit or a project?</h2>
            <p>Contact the centre about studio access, equipment, and team scheduling.</p>
          </div>
          <Link className="infra-btn infra-btn--navy" to="/contact">
            Contact ELC ↗
          </Link>
        </div>
      </section>

      <div className="infra-inner infra-inner--tight">
        <SourceNote />
      </div>
    </main>
  )
}
