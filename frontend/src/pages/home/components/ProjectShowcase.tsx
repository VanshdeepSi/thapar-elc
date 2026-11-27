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

  // Profile links point at `/#project-<id>`; show that project so the anchor exists to scroll to.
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
    <>
      <style>{`
        @keyframes elcProjectProgress {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        @keyframes elcProjectFade {
          from { opacity: 0.4; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .project-wheel-wrapper {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .project-top-bar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          padding: 0.65rem 1rem;
          background: rgba(15, 23, 42, 0.03);
          border: 1px solid rgba(15, 23, 42, 0.1);
          border-radius: 6px;
        }
        .project-pills-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.5rem;
        }
        .project-pill-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.4rem 0.75rem;
          border: 1px solid rgba(15, 23, 42, 0.14);
          border-radius: 4px;
          background: #fff;
          font-size: 0.8rem;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .project-pill-btn:hover {
          border-color: rgba(15, 23, 42, 0.35);
        }
        .project-pill-btn.is-active {
          background: #0f172a;
          color: #fff;
          border-color: #0f172a;
        }
        .project-pill-year {
          opacity: 0.7;
          font-size: 0.72rem;
        }
        .vfs-inline-badge {
          font-size: 0.76rem;
          color: #7f1d1d;
          background: #fef2f2;
          border: 1px solid #fecaca;
          padding: 0.35rem 0.7rem;
          border-radius: 4px;
        }
        .project-wheel-card {
          position: relative;
          overflow: hidden;
          border: 1px solid rgba(15, 23, 42, 0.12);
          border-radius: 8px;
          background: #fff;
          animation: elcProjectFade 0.35s ease;
        }
        .project-progress-track {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: rgba(15, 23, 42, 0.08);
          z-index: 10;
        }
        .project-progress-fill {
          width: 100%;
          height: 100%;
          background: var(--accent, #b91c1c);
          transform-origin: left center;
          animation: elcProjectProgress ${AUTO_SLIDE_MS}ms linear forwards;
        }
        .project-card-grid {
          display: grid;
          grid-template-columns: minmax(280px, 44%) 1fr;
          align-items: stretch;
        }
        @media (max-width: 860px) {
          .project-card-grid {
            grid-template-columns: 1fr;
          }
        }
        .project-card-media {
          position: relative;
          background: #f8fafc;
          border-right: 1px solid rgba(15, 23, 42, 0.08);
          display: flex;
        }
        @media (max-width: 860px) {
          .project-card-media {
            border-right: none;
            border-bottom: 1px solid rgba(15, 23, 42, 0.08);
          }
        }
        .project-card-media .project-photo-btn {
          width: 100%;
          height: 100%;
          display: block;
          padding: 0;
          border: none;
          background: transparent;
          cursor: pointer;
          position: relative;
        }
        .project-card-media .project-main-image {
          width: 100%;
          height: 100%;
          min-height: 270px;
          max-height: 360px;
          object-fit: cover;
          display: block;
        }
        .project-card-content {
          padding: 1.25rem 1.5rem;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 1rem;
        }
        .project-card-header-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
          padding-bottom: 0.65rem;
          border-bottom: 1px solid rgba(15, 23, 42, 0.08);
        }
        .wheel-nav-btns {
          display: flex;
          align-items: center;
          gap: 0.45rem;
        }
        .wheel-nav-btn {
          padding: 0.3rem 0.65rem;
          border: 1px solid rgba(15, 23, 42, 0.16);
          border-radius: 4px;
          background: #fff;
          font-size: 0.76rem;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        .wheel-nav-btn:hover {
          background: rgba(15, 23, 42, 0.06);
        }
        .project-compact-desc {
          margin: 0.35rem 0 0;
          line-height: 1.55;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .projects-inline-footer {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          padding: 0.75rem 1rem;
          border-top: 1px solid rgba(15, 23, 42, 0.1);
          background: rgba(15, 23, 42, 0.015);
          border-radius: 6px;
        }
        .projects-inline-footer p {
          margin: 0;
          font-size: 0.9rem;
          flex: 1 1 320px;
        }
        .projects-inline-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
        }
      `}</style>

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

        <div className="project-wheel-wrapper">
          {/* TOP HORIZONTAL PROJECT PILLS + GLOBAL RECOGNITION */}
          <div className="project-top-bar">
            <div className="project-pills-row" role="tablist" aria-label="Featured Projects">
              {displayProjects.map((item, idx) => {
                const isActive = activeProjectIdx === idx
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`project-pill-btn font-mono ${isActive ? 'is-active' : ''}`}
                    onClick={() => setActiveProjectIdx(idx)}
                  >
                    <span>0{idx + 1}</span>
                    <span>{item.shortName}</span>
                    <span className="project-pill-year">({item.period})</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* FULL-WIDTH 2-COLUMN ACTIVE PROJECT CARD */}
          <div onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)}>
            <article
              key={activeProject.id}
              id={`project-${activeProject.id}`}
              className="project-wheel-card"
              aria-labelledby={`heading-${activeProject.id}`}
            >
              {/* TOP MOVING PROGRESS LINE */}
              <div className="project-progress-track" aria-hidden="true">
                <div
                  key={`${activeProject.id}-${isPaused}`}
                  className="project-progress-fill"
                  style={{
                    animationPlayState: isPaused || selectedPhoto !== null ? 'paused' : 'running',
                  }}
                />
              </div>

              <div className="project-card-grid">
                {/* LEFT PHOTO */}
                <div className="project-card-media">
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
                      src={activeProject.photo.src}
                      alt={activeProject.photo.alt}
                      width={activeProject.photo.width}
                      height={activeProject.photo.height}
                      className="project-main-image"
                    />
                    <div className="project-photo-overlay">
                      <span className="photo-action-chip font-mono">View photo ↗</span>
                    </div>
                  </button>
                </div>

                {/* RIGHT DETAILS + CONTROLS */}
                <div className="project-card-content">
                  <div>
                    <div className="project-card-header-row font-mono">
                      <div className="project-meta-strip" style={{ margin: 0 }}>
                        <span className="meta-category">{activeProject.category}</span>
                        <span className="meta-period">{activeProject.period}</span>
                        <span className="meta-field">{activeProject.field}</span>
                      </div>
                    </div>

                    <h3
                      id={`heading-${activeProject.id}`}
                      className="project-title font-display"
                      style={{ marginTop: '0.65rem', marginBottom: '0.25rem' }}
                    >
                      <Link to={`/projects/${activeProject.id}`}>{activeProject.name}</Link>
                    </h3>

                    <p className="project-desc project-compact-desc font-body">
                      {activeProject.description}
                    </p>
                  </div>

                  {/* COLLAPSED BY DEFAULT SPECIFICATION DISCLOSURE */}
                  <div className="project-specs-accordion">
                    <details className="project-story-disclosure">
                      <summary className="font-mono">
                        <span>PROJECT SPECIFICATION &amp; EVIDENCE</span>
                        <span className="summary-chevron" aria-hidden="true">
                          ▾
                        </span>
                      </summary>
                      <div className="disclosure-content">
                        <div className="spec-row">
                          <span className="spec-key font-mono">THE CHALLENGE:</span>
                          <p className="spec-val font-body">{activeProject.challenge}</p>
                        </div>
                        <div className="spec-row">
                          <span className="spec-key font-mono">WHAT WAS BUILT:</span>
                          <p className="spec-val font-body">{activeProject.built}</p>
                        </div>
                        <div className="spec-row">
                          <span className="spec-key font-mono">DOCUMENTED EVIDENCE:</span>
                          <p className="spec-val font-body">{activeProject.evidence}</p>
                        </div>
                        {activeProject.photo.mentors && (
                          <div className="spec-row">
                            <span className="spec-key font-mono">PROJECT MENTORS:</span>
                            <p className="spec-val font-body">{activeProject.photo.mentors}</p>
                          </div>
                        )}
                        {activeProject.facultyIds.length > 0 && (
                          <div className="spec-row faculty-chips-row">
                            <span className="spec-key font-mono">LEAD FACULTY:</span>
                            <div className="faculty-buttons-wrap">
                              {faculty
                                .filter((m) => activeProject.facultyIds.includes(m.id))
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
              </div>
            </article>
          </div>

          {/* SINGLE-LINE INLINE FOOTER BAR */}
          <div className="projects-inline-footer">
            <p className="font-body">
              Wider work includes robotics, drones, materials testing and Thapar Satellite Project
              support.
            </p>
            <div className="projects-inline-actions">
              <Link to="/activities" className="outline-button font-mono">
                Explore all activities →
              </Link>
              <Link to="/projects" className="outline-button font-mono">
                View full project archive →
              </Link>
            </div>
          </div>
        </div>
      </section>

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
