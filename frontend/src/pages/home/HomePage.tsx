import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import EngineeringHero from './components/EngineeringHero'
import PhotoGallery from './components/PhotoGallery'
import LearningSection from './components/LearningSection'
import ProjectShowcase from './components/ProjectShowcase'
import FacultyProfiles from './components/FacultyProfiles'
import FacultyProfileDialog from './components/FacultyProfileDialog'
import Reveal from '../../components/ui/Reveal'
import { centreFacts, portalUrl } from '../../data/content'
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
        <Reveal id="about" className="overview layout-row">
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

        {/* B2: LEARNING AT ELC (Sticky Discipline Tabs + 4-Step Horizontal Rail) */}
        <Reveal className="learning-layout-wrapper">
          <LearningSection />
        </Reveal>

        {/* B3: PROJECTS (Sticky Left Index + Large Photos with Crossfade & VFS Proof Line) */}
        <Reveal id="projects" className="projects-layout-wrapper">
          <ProjectShowcase onFacultySelect={selectFaculty} />
        </Reveal>

        {/* B4: LEADERSHIP (2 Prominent Leaders Spotlight + 12 Coordinators Compact Roster) */}
        <Reveal className="leadership-layout-wrapper">
          <FacultyProfiles onSelect={selectFaculty} />
        </Reveal>

        {/* B5: EXPLORE THE PORTAL & ARCHITECTURAL COLOPHON (3 Actions + Sourced Address & Hours) */}
        <Reveal className="portal-closing-band layout-row">
          <div className="reading-label">
            <div className="centre-kicker font-mono">
              <span aria-hidden="true" />
              PORTAL ACTIONS
            </div>
            <h2 className="font-display">Explore the ELC portal</h2>
            <p className="side-note font-body">
              The people, activities and evidence behind the learning.
            </p>
          </div>

          <div className="portal-closing-content">
            <p className="portal-closing-lead font-body">
              Browse learning activities and student teams to learn more about work at the centre.
              The credential ledger offers a verifiable way to validate student certifications
              through the existing portal.
            </p>

            {/* Three primary actions */}
            <div
              className="portal-three-actions-grid"
              role="group"
              aria-label="Portal Navigation Actions"
            >
              <Link to="/activities" className="portal-action-card">
                <span className="action-card-num font-mono">01</span>
                <h3 className="action-card-title font-display">Browse activities</h3>
                <p className="action-card-desc font-body">
                  26 required engineering activities across Semesters 1 to 5.
                </p>
                <span className="action-card-arrow font-mono">View activities →</span>
              </Link>

              <Link to="/people" className="portal-action-card">
                <span className="action-card-num font-mono">02</span>
                <h3 className="action-card-title font-display">Meet people</h3>
                <p className="action-card-desc font-body">
                  Two centre leaders and twelve cross-disciplinary department coordinators.
                </p>
                <span className="action-card-arrow font-mono">Meet faculty →</span>
              </Link>

              <a href={`${portalUrl}/verify`} className="portal-action-card">
                <span className="action-card-num font-mono">03</span>
                <h3 className="action-card-title font-display">Verify credentials</h3>
                <p className="action-card-desc font-body">
                  Verify authentic digital activity credentials and project completion proofs.
                </p>
                <span className="action-card-arrow font-mono">Verify ledger ↗</span>
              </a>
            </div>

            {/* Sourced Campus Address, Hours and Contacts */}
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
                  rkduvedi@thapar.edu
                  <br />
                  sharad.saxena@thapar.edu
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
