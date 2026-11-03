import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import RotatingLogo from '../components/RotatingLogo'
import HeroBackdrop from '../components/HeroBackdrop'
import HeroPreview from '../components/HeroPreview'
import PhotoGallery from '../components/PhotoGallery'
import ProjectShowcase from '../components/ProjectShowcase'
import FacultyProfiles from '../components/FacultyProfiles'
import FacultyProfileDialog from '../components/FacultyProfileDialog'
import Reveal from '../components/Reveal'
import { centreFacts, learningAreas, learningJourney, portalUrl } from '../content'
import { faculty } from '../data/faculty'
import { showHeroBackdrop, showHeroPreview, showProjectStories } from '../data/homepageDesign'

export default function HomePage() {
  const [selectedFaculty, setSelectedFaculty] = useState<string | null>(null)
  const facultyOpener = useRef<HTMLButtonElement | null>(null)
  const selectedMember = faculty.find((member) => member.id === selectedFaculty)
  function selectFaculty(id: string, opener: HTMLButtonElement) {
    facultyOpener.current = opener
    setSelectedFaculty(id)
  }
  return (
    <main id="home" tabIndex={-1}>
      <div
        className={`hero${showHeroPreview ? ' hero--with-preview' : ''}`}
        aria-labelledby="page-title"
      >
        {showHeroBackdrop && <HeroBackdrop />}
        <div className="hero-centre">
          <h1 id="page-title" className="visually-hidden">
            Experiential Learning Centre, TIET, Patiala
          </h1>
          <RotatingLogo />
          <p className="hero-description">Hands-on, multidisciplinary engineering at Thapar.</p>
          <div className="hero-actions">
            <Link className="button-link" to="/activities">
              Explore activities
            </Link>
          </div>
          <p className="logo-hint">Hover or tap the logo. Give it a spin.</p>
          {showHeroPreview && <HeroPreview />}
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
              At TIET, Patiala, ELC gives students an environment to explore open-ended engineering
              problems, work in small teams and develop solutions for societal and industrial needs.
              Faculty-led research and exposure to industrial practices support that process.
            </p>
            <p>
              Experiential activities begin in the first semester and continue through the fifth
              semester of undergraduate programmes. Summer internships offer opportunities to go
              further with real-world projects, building the experience students carry into their
              final-year capstone work.
            </p>
          </div>
        </Reveal>
        <Reveal className="centre-facts">
          <div className="facts-introduction">
            <h2>ELC at a glance</h2>
            <p>Learning spaces and academic reach.</p>
          </div>
          <dl className="facts-grid">
            {centreFacts.map((fact) => (
              <div className="centre-fact" key={fact.label}>
                <dt>{fact.label}</dt>
                <dd className="fact-value">{fact.value}</dd>
                <dd className="fact-detail">{fact.detail}</dd>
              </div>
            ))}
          </dl>
          <p className="media-source">
            Facilities and academic scope documented in the ELC centre brief.
          </p>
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
                The centre combines activity workspaces with makerspaces for mechanical engineering,
                electrical and electronics engineering, and robotics and autonomous systems.
                Students work with fabrication and assembly stations, 3D printers, CNC laser
                cutting, electronics testing equipment, soldering stations and drone-testing
                facilities.
              </p>
              <dl className="facility-facts">
                <div>
                  <dt>Workbenches</dt>
                  <dd>60</dd>
                </div>
                <div>
                  <dt>Activity-space capacity</dt>
                  <dd>240 students</dd>
                </div>
              </dl>
            </div>
          </div>
        </Reveal>
        <Reveal className="project-layout layout-row">
          <div className="reading-label">
            <h2>Projects developed at ELC</h2>
            <p className="side-note">
              Student teams, summer internships and faculty-led work, captured in project
              photographs.
            </p>
          </div>
          <div>
            <ProjectShowcase interactive={showProjectStories} onFacultySelect={selectFaculty} />
            <p className="body-copy project-context">
              The centre’s wider work includes robotic systems, drone projects, materials-testing
              machines and support systems for the Thapar Satellite Project.
            </p>
            <p className="portal-links">
              <a href={`${portalUrl}/teams`}>Explore student teams</a>
              <Link to="/activities">View activities</Link>
            </p>
          </div>
        </Reveal>
        <Reveal className="leadership-layout layout-row">
          <div className="reading-label">
            <h2>Leadership and mentorship</h2>
            <p className="side-note">
              Faculty expertise supports the work from its first idea to its practical application.
            </p>
          </div>
          <FacultyProfiles onSelect={selectFaculty} />
        </Reveal>
        <Reveal className="portal-layout layout-row">
          <div className="reading-label">
            <h2>Explore the ELC portal</h2>
            <p className="side-note">The people, activities and evidence behind the learning.</p>
          </div>
          <div className="portal-information">
            <p>
              Browse learning activities and student teams to learn more about work at the centre.
              The credential ledger offers a way to verify credentials through the existing portal.
            </p>
            <p>
              Explore activities here, or visit the sign-in and registration pages. Account access
              will open as the new ELC portal develops.
            </p>
            <div className="portal-actions">
              <Link className="button-link" to="/signin">
                Sign in to the portal
              </Link>
              <a href={`${portalUrl}/verify`}>Verify a credential</a>
            </div>
          </div>
        </Reveal>
      </article>
      {selectedMember && (
        <FacultyProfileDialog
          member={selectedMember}
          onClose={(restoreFocus) => {
            setSelectedFaculty(null)
            if (restoreFocus) facultyOpener.current?.focus()
          }}
        />
      )}
    </main>
  )
}
