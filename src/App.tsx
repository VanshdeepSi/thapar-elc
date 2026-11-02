import { motion, useScroll } from 'framer-motion'
import RotatingLogo from './components/RotatingLogo'
import PhotoGallery from './components/PhotoGallery'
import Reveal from './components/Reveal'
import { leaders, learningAreas, learningJourney, projects, portalUrl } from './content'

export default function App() {
  const { scrollYProgress } = useScroll()
  return (
    <>
      <a className="skip-link" href="#about">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a
            className="institution-link"
            href="https://www.thapar.edu/"
            aria-label="Thapar Institute of Engineering and Technology"
          >
            <img
              src="/images/thapar-logo.png"
              alt="Thapar Institute of Engineering & Technology"
              width="612"
              height="107"
            />
          </a>
          <nav aria-label="Main navigation">
            <a href="#about">About ELC</a>
            <a href={`${portalUrl}/activities`}>Activities</a>
            <a className="register-link" href={`${portalUrl}/signin?tab=signup`}>
              Register
            </a>
            <a className="button-link" href={`${portalUrl}/signin`}>
              Sign in
            </a>
          </nav>
        </div>
        <motion.span
          className="reading-progress"
          aria-hidden="true"
          style={{ scaleX: scrollYProgress }}
        />
      </header>
      <main id="home">
        <div className="hero" aria-labelledby="page-title">
          <div className="hero-centre">
            <h1 id="page-title" className="visually-hidden">
              Experiential Learning Centre, TIET, Patiala
            </h1>
            <RotatingLogo />
            <p className="hero-description">Hands-on, multidisciplinary engineering at Thapar.</p>
            <p className="logo-hint">Hover or tap the logo. Give it a spin.</p>
          </div>
          <div className="hero-bottom">
            <span>TIET, Patiala</span>
            <a className="hero-link" href="#about">
              Learn about ELC
            </a>
            <span>Learning through practice, since 2018</span>
          </div>
        </div>
        <article id="about" className="reading-page" aria-labelledby="about-title" tabIndex={-1}>
          <Reveal className="overview layout-row">
            <div className="reading-label">
              <h2 id="about-title">About the centre</h2>
              <p className="side-note">
                Established in January 2018
                <br />
                Thapar Institute of Engineering &amp; Technology
              </p>
            </div>
            <div className="introduction">
              <p className="lead-copy">
                The Experiential Learning Centre connects engineering theory with the experience of
                designing, building and testing something real.
              </p>
              <p>
                At TIET, Patiala, ELC gives students an environment to explore open-ended
                engineering problems, work in small teams and develop solutions for societal and
                industrial needs. Faculty-led research and exposure to industrial practices support
                that process.
              </p>
              <p>
                Experiential activities begin in the first semester and continue through the fifth
                semester of undergraduate programmes. Summer internships offer opportunities to go
                further with real-world projects, building the experience students carry into their
                final-year capstone work.
              </p>
            </div>
          </Reveal>
          <Reveal>
            <PhotoGallery />
          </Reveal>
          <Reveal className="learning-layout layout-row">
            <div className="reading-label">
              <h2>Learning at ELC</h2>
              <p className="side-note">
                Explore the disciplines, tools and practical work behind the learning.
              </p>
            </div>
            <div>
              <div className="learning-areas">
                {learningAreas.map((area, index) => (
                  <details className="learning-area" key={area.title}>
                    <summary>
                      <span className="area-number" aria-hidden="true">
                        0{index + 1}
                      </span>
                      <span className="area-overview">
                        <span className="area-title">{area.title}</span>
                        <span className="area-description">{area.description}</span>
                      </span>
                      <span className="area-toggle">
                        <span className="when-closed">Explore</span>
                        <span className="when-open">Less</span>
                      </span>
                    </summary>
                    <div className="area-detail">
                      <p>{area.detail}</p>
                      <p className="area-tools">
                        <strong>Tools and exposure</strong>
                        <br />
                        {area.tools}
                      </p>
                    </div>
                  </details>
                ))}
              </div>
              <div className="learning-method">
                <h3>From a question to a working solution</h3>
                <ol className="learning-journey">
                  {learningJourney.map((step, index) => (
                    <li key={step.title}>
                      <span className="step-number" aria-hidden="true">
                        0{index + 1}
                      </span>
                      <h4>{step.title}</h4>
                      <p>{step.description}</p>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="facilities-copy">
                <h3>A place to make it happen</h3>
                <p>
                  The centre combines activity workspaces with makerspaces for mechanical
                  engineering, electrical and electronics engineering, and robotics and autonomous
                  systems. Students work with fabrication and assembly stations, 3D printers, CNC
                  laser cutting, electronics testing equipment, soldering stations and drone-testing
                  facilities.
                </p>
              </div>
            </div>
          </Reveal>
          <Reveal className="project-layout layout-row">
            <div className="reading-label">
              <h2>Projects developed at ELC</h2>
              <p className="side-note">
                Engineering applied to mobility, automation and healthcare.
              </p>
            </div>
            <div>
              <div className="project-list">
                {projects.map((project) => (
                  <div className="project" key={project.name}>
                    <p className="eyebrow">{project.field}</p>
                    <h3>{project.name}</h3>
                    <p>{project.description}</p>
                  </div>
                ))}
              </div>
              <p className="body-copy project-context">
                The centre’s wider work includes robotic systems, drone projects, materials-testing
                machines and support systems for the Thapar Satellite Project.
              </p>
              <p className="portal-links">
                <a href={`${portalUrl}/teams`}>Explore student teams</a>
                <a href={`${portalUrl}/activities`}>View activities and proofs</a>
              </p>
            </div>
          </Reveal>
          <Reveal className="leadership-layout layout-row">
            <div className="reading-label">
              <h2>Leadership and mentorship</h2>
              <p className="side-note">
                Faculty expertise supports the work from its first idea to its practical
                application.
              </p>
            </div>
            <div className="leadership">
              {leaders.map((leader) => (
                <div className="leader" key={leader.name}>
                  <img
                    src={leader.photo}
                    alt={leader.name}
                    width="112"
                    height="136"
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: leader.photoPosition }}
                  />
                  <div className="leader-details">
                    <h3>{leader.name}</h3>
                    <p className="leader-role">{leader.role}</p>
                    <p className="leader-department">{leader.department}</p>
                    <p className="leader-specialisation">{leader.specialisation}</p>
                    <a href={`mailto:${leader.email}`}>{leader.email}</a>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal className="portal-layout layout-row">
            <div className="reading-label">
              <h2>Explore the ELC portal</h2>
              <p className="side-note">The people, activities and evidence behind the learning.</p>
            </div>
            <div className="portal-information">
              <p>
                Browse student teams and activities to learn more about work at the centre. The
                credential ledger offers a way to verify credentials through the existing portal.
              </p>
              <p>
                Already part of ELC? Sign in to access your teams and activities, or register
                through the portal to get started.
              </p>
              <div className="portal-actions">
                <a className="button-link" href={`${portalUrl}/signin`}>
                  Sign in to the portal
                </a>
                <a href={`${portalUrl}/verify`}>Verify a credential</a>
              </div>
            </div>
          </Reveal>
        </article>
      </main>
      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <p className="footer-name">Experiential Learning Centre (ELC)</p>
            <address>
              Thapar Institute of Engineering and Technology
              <br />
              Bhadson Road, Patiala, Punjab – 147004
            </address>
          </div>
          <p className="copyright">
            © {new Date().getFullYear()} TIET ELC Portal. All rights reserved.
          </p>
        </div>
      </footer>
    </>
  )
}
