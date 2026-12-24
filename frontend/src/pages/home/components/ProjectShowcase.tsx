import { useRef, useState, useEffect, useCallback, useLayoutEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { projects } from '../../../data/content'
import { faculty } from '../../../data/faculty'
import type { SelectFaculty } from './FacultyProfiles'
import PhotoViewer from '../../../components/media/PhotoViewer'

export interface ProjectItem {
  id: string
  name: string
  shortName: string
  period: string
  field: string
  category: string
  description: string
  challenge: string
  built: string
  evidence: string
  displaySrc: string
  photo: (typeof projects)[0]['photo']
  facultyIds: string[]
}

const FEATURED_PROJECTS: ProjectItem[] = [
  {
    id: 'thar-ev',
    name: 'THAR-EV Conversion',
    shortName: 'THAR-EV',
    period: '2018–2023',
    field: 'Electric mobility',
    category: 'Interdisciplinary student team',
    description: projects[0].description,
    challenge: projects[0].challenge,
    built: projects[0].built,
    evidence: projects[0].evidence,
    displaySrc: '/images/project-thar-ev.jpg',
    photo: projects[0].photo,
    facultyIds: projects[0].facultyIds,
  },
  {
    id: 'outdoor-autonomous-vehicle',
    name: 'Outdoor Autonomous Vehicle',
    shortName: 'Outdoor AV',
    period: '2019–2023',
    field: 'Autonomous systems',
    category: 'Faculty-mentored project',
    description: projects[1].description,
    challenge: projects[1].challenge,
    built: projects[1].built,
    evidence: projects[1].evidence,
    displaySrc: '/images/project-dbw-rover.jpg',
    photo: projects[1].photo,
    facultyIds: projects[1].facultyIds,
  },
  {
    id: 'jee-1-mechanical-ventilator',
    name: 'Jee-1 Mechanical Ventilator',
    shortName: 'JEE-1 Ventilator',
    period: '2020–2021',
    field: 'Healthcare engineering',
    category: 'Faculty-led research',
    description: projects[4].description,
    challenge: projects[4].challenge,
    built: projects[4].built,
    evidence: projects[4].evidence,
    displaySrc: '/images/project-jee-1.webp',
    photo: projects[4].photo,
    facultyIds: projects[4].facultyIds,
  },
]

const AUTO_SLIDE_MS = 6000

export default function ProjectShowcase({
  onFacultySelect,
  items,
}: {
  interactive?: boolean
  onFacultySelect: SelectFaculty
  items?: ProjectItem[]
}) {
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null)
  const [activeProjectIdx, setActiveProjectIdx] = useState<number>(0)
  const [isPaused, setIsPaused] = useState<boolean>(false)
  const opener = useRef<HTMLButtonElement | null>(null)

  const displayProjects: ProjectItem[] = items && items.length > 0 ? items : FEATURED_PROJECTS
  const total = displayProjects.length

  const { hash } = useLocation()
  useLayoutEffect(() => {
    const linked = displayProjects.findIndex((project) => hash === `#project-${project.id}`)
    if (linked >= 0) setActiveProjectIdx(linked)
  }, [hash, displayProjects])

  const goToNext = useCallback(() => {
    setActiveProjectIdx((prev) => (prev + 1) % total)
  }, [total])

  useEffect(() => {
    if (isPaused || selectedPhoto !== null || total <= 1) return
    const timer = window.setInterval(goToNext, AUTO_SLIDE_MS)
    return () => window.clearInterval(timer)
  }, [isPaused, selectedPhoto, total, goToNext, activeProjectIdx])

  const activeProject = displayProjects[activeProjectIdx] || displayProjects[0]
  const photosList = displayProjects.map((p) => p.photo)

  return (
    <div>
      <div className="home-projects-header">
        <div>
          <p className="home-kicker home-kicker--light">Engineered systems</p>
          <h2 id="projects-heading" className="home-band-title">
            Projects developed at ELC
          </h2>
          <p className="home-band-lead">
            Flagship builds taken from open challenge to documented hardware.
          </p>
        </div>
        <Link to="/projects" className="home-action-link home-action-link--light">
          Full project archive <span aria-hidden="true">→</span>
        </Link>
      </div>

      {/* MODEL-SHOWCASE SELECTOR TABS + PLAYBACK CONTROLS */}
      <div className="home-project-bar">
        <div className="home-project-tabs" role="tablist" aria-label="Featured Projects">
          {displayProjects.map((item, idx) => {
            const isActive = activeProjectIdx === idx
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`home-project-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => setActiveProjectIdx(idx)}
              >
                <span>0{idx + 1}</span>
                <span>{item.shortName}</span>
                <span className="project-pill-year">({item.period})</span>
              </button>
            )
          })}
        </div>
        <div className="home-project-controls" aria-label="Project showcase controls">
          <button
            type="button"
            className="home-project-ctrl-btn"
            aria-label="Previous project"
            onClick={() => setActiveProjectIdx((prev) => (prev - 1 + total) % total)}
          >
            ←
          </button>
          <button
            type="button"
            className="home-project-ctrl-btn home-project-ctrl-toggle"
            aria-pressed={isPaused}
            onClick={() => setIsPaused((p) => !p)}
          >
            {isPaused ? 'Play' : 'Pause'}
          </button>
          <button
            type="button"
            className="home-project-ctrl-btn"
            aria-label="Next project"
            onClick={goToNext}
          >
            →
          </button>
        </div>
      </div>

      {/* HIGH-IMPACT DARK NAVY VISUAL SHOWCASE */}
      <div onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)}>
        <article
          key={activeProject.id}
          id={`project-${activeProject.id}`}
          className="home-project-stage"
          aria-labelledby={`heading-${activeProject.id}`}
        >
          <div className="home-project-progress" aria-hidden="true">
            <div
              key={`${activeProject.id}-${isPaused}`}
              className="home-project-progress-fill"
              style={{
                animationPlayState: isPaused || selectedPhoto !== null ? 'paused' : 'running',
              }}
            />
          </div>

          <button
            type="button"
            className="project-photo-btn"
            aria-label={`View photo of ${activeProject.name}`}
            onClick={(e) => {
              opener.current = e.currentTarget
              setSelectedPhoto(activeProjectIdx)
            }}
          >
            <img
              src={activeProject.displaySrc}
              alt={activeProject.photo.alt}
              width={activeProject.photo.width}
              height={activeProject.photo.height}
            />
            <span className="home-project-photo-badge">Inspect photo ↗</span>
          </button>

          <div className="home-project-copy">
            <div>
              <div className="home-project-meta">
                <span>{activeProject.category}</span>
                <span>{activeProject.period}</span>
                <span>{activeProject.field}</span>
              </div>
              <h3 id={`heading-${activeProject.id}`}>
                <Link to={`/projects/${activeProject.id}`}>{activeProject.name}</Link>
              </h3>
              <p className="home-project-summary">{activeProject.description}</p>
              <Link
                to={`/projects/${activeProject.id}`}
                className="home-action-link home-action-link--light"
              >
                View case study <span aria-hidden="true">→</span>
              </Link>
            </div>

            <details className="home-project-disclosure project-story-disclosure">
              <summary>
                <span>Specification &amp; evidence</span>
                <span aria-hidden="true">▾</span>
              </summary>
              <div className="home-project-disclosure-body">
                <div>
                  <strong>The challenge</strong>
                  <span>{activeProject.challenge}</span>
                </div>
                <div>
                  <strong>What was built</strong>
                  <span>{activeProject.built}</span>
                </div>
                <div>
                  <strong>Evidence</strong>
                  <span>{activeProject.evidence}</span>
                </div>
                {activeProject.photo.mentors && (
                  <div>
                    <strong>Project mentors</strong>
                    <span>{activeProject.photo.mentors}</span>
                  </div>
                )}
                {activeProject.facultyIds.length > 0 && (
                  <div>
                    <strong>Lead faculty</strong>
                    <div className="home-project-faculty-btns">
                      {faculty
                        .filter((m) => activeProject.facultyIds.includes(m.id))
                        .map((member) => (
                          <button
                            key={member.id}
                            type="button"
                            className="home-project-faculty-btn"
                            onClick={(e) => onFacultySelect(member.id, e.currentTarget)}
                          >
                            {member.name} →
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </details>
          </div>
        </article>
      </div>

      <div className="home-projects-footer">
        <p>Wider builds include robotics, drones, and Thapar Satellite Project support.</p>
        <div className="home-projects-footer-actions">
          <Link to="/activities" className="home-action-link home-action-link--light">
            Explore all activities <span aria-hidden="true">→</span>
          </Link>
          <Link to="/projects" className="home-action-link home-action-link--light">
            View full project archive <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      {selectedPhoto !== null && (
        <PhotoViewer
          photos={photosList}
          selected={selectedPhoto}
          onChange={setSelectedPhoto}
          onClose={() => {
            setSelectedPhoto(null)
            opener.current?.focus()
          }}
        />
      )}
    </div>
  )
}
