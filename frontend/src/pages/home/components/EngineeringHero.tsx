import { Link } from 'react-router-dom'
import EngineeringScene from './EngineeringScene'

export default function EngineeringHero() {
  return (
    <section id="hero" className="hero hero-section engineering-hero" aria-labelledby="hero-title">
      <div className="site-container hero-container">
        <div className="hero-main-content engineering-intro">
          <span className="hero-eyebrow font-mono">Experiential Learning Centre, TIET Patiala</span>
          <h1 id="hero-title" className="hero-title font-display">
            <span className="hero-title-line">Build it before</span>{' '}
            <span className="hero-title-line">you graduate.</span>
          </h1>
          <p className="hero-lead font-body engineering-description">
            ELC is Thapar's open workshop. From the first semester, students build real hardware
            (circuits, powertrains, robots, a satellite calibration chamber) in three studios on
            campus.
          </p>
          <div className="hero-cta-group engineering-actions">
            <Link
              className="btn-primary button-link hero-primary"
              to="/activities"
              aria-label="Explore activities"
            >
              Explore the studios <span aria-hidden="true">↗</span>
            </Link>
            <a
              className="link-editorial hero-secondary"
              href="#projects"
              aria-label="Read the projects"
            >
              Read the projects <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </div>
      <EngineeringScene />
    </section>
  )
}
