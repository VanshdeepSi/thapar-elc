import { useRef, useState } from 'react'
import { Link } from 'react-router'
import EngineeringHero from './components/EngineeringHero'
import PhotoGallery from './components/PhotoGallery'
import LearningSection from './components/LearningSection'
import ProjectShowcase from './components/ProjectShowcase'
import FacultyProfiles from './components/FacultyProfiles'
import FacultyProfileDialog from './components/FacultyProfileDialog'
import Reveal from '../../components/ui/Reveal'
import { centreFacts } from '../../data/content'
import { faculty } from '../../data/faculty'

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
      <EngineeringHero />

      <article className="reading-page" aria-labelledby="about-title" tabIndex={-1}>
        {/* B0: QUICK STATS */}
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
        </Reveal>

        {/* B1: CONCISE OVERVIEW + GALLERY */}
        <Reveal id="about" className="overview layout-row">
          <div className="reading-label">
            <h2 id="about-title">About the centre</h2>
            <p className="side-note">
              Experiential Learning Centre
              <br />
              TIET, Patiala
            </p>
          </div>
          <div className="introduction">
            <p className="lead-copy">
              The Experiential Learning Centre connects engineering theory with the experience of
              designing, building and testing something real.
            </p>
            <p>
              From Semester 1 to 5 and summer internships, students tackle open-ended industrial and
              societal problems in small teams, supported by faculty research and hands-on practice.
            </p>
          </div>
        </Reveal>

        <svg
          width="0"
          height="0"
          style={{ position: 'absolute', pointerEvents: 'none' }}
          aria-hidden="true"
        >
          <defs>
            <filter id="elc-optical-crisp">
              <feConvolveMatrix
                order="3"
                kernelMatrix="0 -0.18 0 -0.18 1.72 -0.18 0 -0.18 0"
                preserveAlpha="true"
              />
            </filter>
          </defs>
        </svg>

        <Reveal>
          <PhotoGallery />
        </Reveal>

        {/* B2: LEARNING AT ELC */}
        <Reveal className="learning-layout-wrapper">
          <LearningSection />
        </Reveal>

        {/* B3: PROJECTS (CIRCULAR WHEEL) */}
        <Reveal id="projects" className="projects-layout-wrapper">
          <ProjectShowcase onFacultySelect={selectFaculty} />
        </Reveal>

        {/* B4: LEADERSHIP (2 Leaders) */}
        <Reveal className="leadership-layout-wrapper">
          <FacultyProfiles onSelect={selectFaculty} />
        </Reveal>

        {/* B5: COMPACT PORTAL VERIFY & COLOPHON */}
        <Reveal className="portal-closing-band layout-row">
          <div className="reading-label">
            <div className="centre-kicker font-mono">
              <span aria-hidden="true" />
              PORTAL &amp; CAMPUS
            </div>
            <h2 className="font-display">Verify &amp; Visit</h2>
            <p className="side-note font-body">
              <Link to="/verify" className="action-card-arrow font-mono">
                Verify credential ledger →
              </Link>
            </p>
          </div>

          <div className="portal-closing-content">
            <div className="portal-colophon-grid">
              <div className="colophon-col">
                <span className="colophon-label font-mono">CAMPUS LOCATION</span>
                <p className="colophon-value font-body">
                  Experiential Learning Centre,
                  <br />
                  Thapar Institute of Engineering &amp; Technology,
                  <br />
                  Bhadson Road, Patiala, Punjab 147004
                </p>
              </div>

              <div className="colophon-col">
                <span className="colophon-label font-mono">OPERATIONAL HOURS</span>
                <p className="colophon-value font-body">
                  Monday to Saturday
                  <br />
                  09:00 to 18:00 IST
                  <br />
                  <span className="colophon-sub">Closed Sundays &amp; University Holidays</span>
                </p>
              </div>

              <div className="colophon-col">
                <span className="colophon-label font-mono">COORDINATOR CONTACTS</span>
                <p className="colophon-value font-mono">
                  <a href="mailto:rkduvedi@thapar.edu">rkduvedi@thapar.edu</a>
                  <br />
                  <a href="mailto:sharad.saxena@thapar.edu">sharad.saxena@thapar.edu</a>
                </p>
              </div>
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
