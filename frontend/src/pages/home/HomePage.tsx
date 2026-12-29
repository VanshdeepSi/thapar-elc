import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import EngineeringHero from './components/EngineeringHero'
import PhotoGallery from './components/PhotoGallery'
import LearningSection from './components/LearningSection'
import ProjectShowcase from './components/ProjectShowcase'
import FacultyProfiles from './components/FacultyProfiles'
import FacultyProfileDialog from './components/FacultyProfileDialog'
import Reveal from '../../components/ui/Reveal'
import { faculty } from '../../data/faculty'
import './home-editorial.css'

const impactFacts = [
  {
    value: '2018',
    label: 'Founded in Patiala',
    detail: 'Open undergraduate studio at TIET.',
  },
  {
    value: '60',
    label: 'Networked workbenches',
    detail: 'Power and internet at every station.',
  },
  {
    value: '240',
    label: 'Concurrent builders',
    detail: 'Four-student teams across three studios.',
  },
  {
    value: 'Sem 1–5',
    label: 'Required curriculum',
    detail: 'Hands-on building from the first term.',
  },
]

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
        {/* BAND 1: DEEP NAVY IMPACT STRIP */}
        <section className="home-band home-band--navy" aria-labelledby="glance-heading">
          <Reveal className="home-band-inner home-band-inner--tight">
            <div className="home-impact-header">
              <h2 id="glance-heading">ELC at a glance</h2>
              <p>Learning spaces &amp; academic reach</p>
            </div>
            <dl className="home-impact-grid">
              {impactFacts.map((fact) => (
                <div className="home-impact-item" key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd className="home-impact-value">{fact.value}</dd>
                  <dd className="home-impact-detail">{fact.detail}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </section>

        {/* BAND 2: PAPER ABOUT TEASER SPLIT */}
        <section id="about" className="home-band home-band--paper" aria-labelledby="about-title">
          <Reveal className="home-band-inner home-about-split">
            <div className="home-about-copy">
              <p className="home-kicker">Where theory meets the workbench</p>
              <h2 id="about-title" className="home-band-title">
                About the centre
              </h2>
              <p className="home-about-lead">
                Students turn course fundamentals into working hardware, tackling open-ended
                industrial and societal problems in small interdisciplinary teams.
              </p>
              <Link to="/about" className="home-action-link">
                Read our story <span aria-hidden="true">→</span>
              </Link>
            </div>
            <figure className="home-about-media">
              <div className="home-about-frame">
                <img
                  src="/images/studio-open-hall.jpg"
                  alt="Sunlit collaborative workbenches and prototyping rigs inside an ELC-style university makerspace"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <figcaption className="home-about-caption">
                <span>Experiential Learning Centre · TIET Patiala</span>
                <span>3 studios · 60 benches</span>
              </figcaption>
            </figure>
          </Reveal>
        </section>

        {/* BAND 3: WARM STONE MAKERSPACES SHOWCASE + 6-PHOTO STRIP */}
        <section
          className="home-band home-band--stone"
          aria-labelledby="inside-elc-heading"
        >
          <Reveal className="home-band-inner">
            <PhotoGallery />
          </Reveal>
        </section>

        {/* BAND 4: PAPER LEARNING AT ELC (4-STEP JOURNEY + VISUAL DOMAINS) */}
        <section className="home-band home-band--paper" aria-labelledby="learning-heading">
          <Reveal className="home-band-inner">
            <LearningSection />
          </Reveal>
        </section>

        {/* BAND 5: DEEP NAVY FLAGSHIP PROJECTS SPOTLIGHT */}
        <section id="projects" className="home-band home-band--navy" aria-labelledby="projects-heading">
          <Reveal className="home-band-inner">
            <ProjectShowcase onFacultySelect={selectFaculty} />
          </Reveal>
        </section>

        {/* BAND 6: PAPER LEADERSHIP SPOTLIGHT */}
        <section className="home-band home-band--paper" aria-labelledby="leadership-heading">
          <Reveal className="home-band-inner">
            <FacultyProfiles onSelect={selectFaculty} />
          </Reveal>
        </section>

        {/* BAND 7: UNIFIED OFF-WHITE VISIT & VERIFY CARD BAND */}
        <section className="home-band home-band--stone" aria-labelledby="visit-verify-heading">
          <Reveal className="home-band-inner home-band-inner--tight">
            <div className="home-closing-card">
              <div className="home-closing-grid">
              <div>
                <p className="home-kicker">Portal &amp; campus</p>
                <h2 id="visit-verify-heading" className="home-band-title">
                  Verify &amp; Visit
                </h2>
                <p className="home-band-lead">
                  Check issued student certificates or plan a visit to the ELC studios on campus.
                </p>
                <Link to="/verify" className="home-closing-cta">
                  Verify credential ledger <span aria-hidden="true">→</span>
                </Link>
              </div>

              <div className="home-colophon-grid">
                <div>
                  <span className="home-colophon-label">Campus location</span>
                  <p className="home-colophon-value">
                    Experiential Learning Centre,
                    <br />
                    TIET, Bhadson Road,
                    <br />
                    Patiala, Punjab 147004
                  </p>
                </div>

                <div>
                  <span className="home-colophon-label">Studio hours</span>
                  <p className="home-colophon-value">
                    Monday to Saturday
                    <br />
                    09:00 – 18:00 IST
                    <br />
                    Closed Sundays &amp; Holidays
                  </p>
                </div>

                <div>
                  <span className="home-colophon-label">Coordinator emails</span>
                  <p className="home-colophon-value">
                    <a href="mailto:rkduvedi@thapar.edu">rkduvedi@thapar.edu</a>
                    <br />
                    <a href="mailto:sharad.saxena@thapar.edu">sharad.saxena@thapar.edu</a>
                  </p>
                </div>
              </div>
              </div>
            </div>
          </Reveal>
        </section>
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
