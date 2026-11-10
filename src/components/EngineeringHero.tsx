import { Link } from 'react-router-dom'
import EngineeringScene from './EngineeringScene'

export default function EngineeringHero() {
  return (
    <section className="hero engineering-hero" aria-labelledby="page-title">
      <div className="engineering-intro">
        <h1 id="page-title">
          Build it before <br />
          you <em>graduate.</em>
        </h1>
        <p className="engineering-description">
          Big ideas deserve more than a classroom. <br className="desktop-break" />
          Design, build and test them at Thapar’s open workshop.
        </p>
        <div className="engineering-actions">
          <Link className="button-link hero-primary" to="/activities">
            Explore activities <span aria-hidden="true">↗</span>
          </Link>
          <a className="hero-secondary" href="#about">
            Discover the centre <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
      <EngineeringScene />
    </section>
  )
}
