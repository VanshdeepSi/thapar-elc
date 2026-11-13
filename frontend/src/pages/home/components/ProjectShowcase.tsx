import { useRef, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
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
    photo: projects[1].photo,
    facultyIds: projects[1].facultyIds,
  },
  {
    id: 'materials-testing-machines',
    name: 'Materials-Testing Machines',
    shortName: 'Materials Testing',
    period: '2024',
    field: 'Mechanical engineering',
    category: 'Student summer internship',
    description: projects[2].description,
    challenge: projects[2].challenge,
    built: projects[2].built,
    evidence: projects[2].evidence,
    photo: projects[2].photo,
    facultyIds: projects[2].facultyIds,
  },
  {
    id: 'jee-1-mechanical-ventilator',
    name: 'Jee-1 Mechanical Ventilator',
    shortName: 'JEE-1 Ventilator',
    period: '2020–2021',
    field: 'Healthcare engineering',
    category: 'Faculty-led research',
    description: projects[5].description,
    challenge: projects[5].challenge,
    built: projects[5].built,
    evidence: projects[5].evidence,
    photo: projects[5].photo,
    facultyIds: projects[5].facultyIds,
  },
]

export default function ProjectShowcase({
  onFacultySelect,
  items,
}: {
  interactive?: boolean
  onFacultySelect: SelectFaculty
  items?: any[]
}) {
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null)
  const [activeProjectIdx, setActiveProjectIdx] = useState<number>(0)
  const opener = useRef<HTMLButtonElement | null>(null)
  const displayProjects: ProjectItem[] = items && items.length > 0 ? items : FEATURED_PROJECTS

  // Track active project while scrolling through the right project cards
  useEffect(() => {
    const handleScroll = () => {
      const winH = window.innerHeight
      let matched = 0
      for (let i = displayProjects.length - 1; i >= 0; i--) {
        const el = document.getElementById(`project-${displayProjects[i].id}`)
        if (el) {
          const rect = el.getBoundingClientRect()
          if (rect.top <= winH * 0.4) {
            matched = i
            break
          }
        }
      }
      setActiveProjectIdx(matched)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [displayProjects])

  const scrollToProject = (id: string, idx: number) => {
    setActiveProjectIdx(idx)
    const el = document.getElementById(`project-${id}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const photosList = displayProjects.map((p) => p.photo)

  return (
    <>
      <section className="projects-showcase-section" aria-labelledby="projects-heading">
        <div className="projects-section-header">
          <div className="centre-kicker font-mono">
            <span aria-hidden="true" />
            ENGINEERED SYSTEMS
          </div>
          <h2 id="projects-heading" className="font-display">
            Projects developed at ELC
          </h2>
          <p className="font-body">
            Student teams, summer internships and faculty-led work, captured in project photographs.
          </p>
        </div>

        <div className="projects-split-layout">
          {/* LEFT STICKY PROJECT INDEX WITH YEARS & PROOF LINE */}
          <aside className="projects-sticky-index" aria-label="Project Index">
            <div className="sticky-index-inner">
              <span className="index-rail-label font-mono">FEATURED PORTFOLIO</span>
              <ul className="project-index-list">
                {displayProjects.map((item, idx) => {
                  const isActive = activeProjectIdx === idx
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`project-index-btn font-mono ${isActive ? 'is-active' : ''}`}
                        onClick={() => scrollToProject(item.id, idx)}
                        aria-current={isActive ? 'true' : undefined}
                      >
                        <span className="index-dot" aria-hidden="true" />
                        <span className="index-num">0{idx + 1}</span>
                        <span className="index-name">{item.shortName}</span>
                        <span className="index-year">({item.period})</span>
                      </button>
                    </li>
                  )
                })}
              </ul>

              {/* Verified Proof Line from Hero */}
              <div className="projects-proof-banner">
                <span className="proof-tag font-mono">GLOBAL RECOGNITION</span>
                <p className="proof-text font-body">
                  <strong>VFS 2025: 3rd worldwide</strong> in Vertical Flight Society student design
                  competition.
                </p>
              </div>
            </div>
          </aside>

          {/* RIGHT PROJECT DOSSIER BLOCKS WITH LARGE PHOTOS & DETAILS */}
          <div className="projects-dossier-list">
            {displayProjects.map((project, index) => (
              <article
                key={project.id}
                id={`project-${project.id}`}
                className="project-dossier-card"
                aria-labelledby={`heading-${project.id}`}
              >
                {/* Large Project Photo with Lightbox Action */}
                <div className="project-photo-container">
                  <button
                    type="button"
                    className="project-photo-btn"
                    aria-label={`View photo of ${project.name}`}
                    onClick={(e) => {
                      opener.current = e.currentTarget
                      setSelectedPhoto(index)
                    }}
                  >
                    <img
                      src={project.photo.src}
                      alt={project.photo.alt}
                      width={project.photo.width}
                      height={project.photo.height}
                      loading="lazy"
                      className="project-main-image"
                    />
                    <div className="project-photo-overlay">
                      <span className="photo-action-chip font-mono">View photo ↗</span>
                    </div>
                  </button>
                </div>

                <div className="project-details-body">
                  <div className="project-details-top">
                    <div className="project-meta-strip font-mono">
                      <span className="meta-category">{project.category}</span>
                      <span className="meta-period">{project.period}</span>
                      <span className="meta-field">{project.field}</span>
                    </div>

                    <h3 id={`heading-${project.id}`} className="project-title font-display">
                      <Link to={`/projects/${project.id}`}>{project.name}</Link>
                    </h3>

                    <p className="project-desc font-body">{project.description}</p>
                  </div>

                  <div className="project-specs-accordion">
                    <details className="project-story-disclosure" open={index === 0}>
                      <summary className="font-mono">
                        <span>PROJECT SPECIFICATION &amp; EVIDENCE</span>
                        <span className="summary-chevron" aria-hidden="true">
                          ▾
                        </span>
                      </summary>
                      <div className="disclosure-content">
                        <div className="spec-row">
                          <span className="spec-key font-mono">THE CHALLENGE:</span>
                          <p className="spec-val font-body">{project.challenge}</p>
                        </div>
                        <div className="spec-row">
                          <span className="spec-key font-mono">WHAT WAS BUILT:</span>
                          <p className="spec-val font-body">{project.built}</p>
                        </div>
                        <div className="spec-row">
                          <span className="spec-key font-mono">DOCUMENTED EVIDENCE:</span>
                          <p className="spec-val font-body">{project.evidence}</p>
                        </div>
                        {project.photo.mentors && (
                          <div className="spec-row">
                            <span className="spec-key font-mono">PROJECT MENTORS:</span>
                            <p className="spec-val font-body">{project.photo.mentors}</p>
                          </div>
                        )}
                        {project.facultyIds.length > 0 && (
                          <div className="spec-row faculty-chips-row">
                            <span className="spec-key font-mono">LEAD FACULTY:</span>
                            <div className="faculty-buttons-wrap">
                              {faculty
                                .filter((m) => project.facultyIds.includes(m.id))
                                .map((member) => (
                                  <button
                                    key={member.id}
                                    type="button"
                                    className="faculty-chip-btn font-mono"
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
                </div>
              </article>
            ))}

            <div className="projects-closing-strip">
              <p className="font-body">
                The centre’s wider work includes robotic systems, drone projects, materials-testing
                machines and support systems for the Thapar Satellite Project.
              </p>
              <div className="projects-actions-row">
                <Link to="/activities" className="outline-button font-mono">
                  Explore all activities →
                </Link>
                <Link to="/projects" className="outline-button font-mono">
                  View full project archive →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIGHTBOX FOR PROJECT PHOTOGRAPHS */}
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
    </>
  )
}
