import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { projects } from '../content'
import { faculty } from '../data/faculty'
import { featuredProjectIds } from '../data/homepageDesign'
import type { SelectFaculty } from './FacultyProfiles'
import PhotoViewer from './PhotoViewer'

const featuredProjects = projects.filter((project) =>
  featuredProjectIds.some((id) => id === project.id),
)

export default function ProjectShowcase({
  interactive,
  onFacultySelect,
  items = featuredProjects,
}: {
  interactive: boolean
  items?: typeof projects
  onFacultySelect: SelectFaculty
}) {
  const projectPhotos = items.map((project) => project.photo)
  const [selected, setSelected] = useState<number | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)

  return (
    <>
      <div className={`project-list${interactive ? ' project-list-interactive' : ''}`}>
        {items.map((project, index) => (
          <div className="project" id={`project-${project.id}`} key={project.name}>
            {interactive && (
              <div className="project-card-header">
                <span>Project {String(index + 1).padStart(2, '0')}</span>
                <span>{project.period}</span>
              </div>
            )}
            <button
              type="button"
              className="project-artwork photograph"
              aria-label={`View ${project.photo.kind}: ${project.name}`}
              onClick={(event) => {
                opener.current = event.currentTarget
                setSelected(index)
              }}
            >
              <span className="photo-frame">
                <img
                  src={project.photo.preview}
                  alt={project.photo.alt}
                  width={project.photo.width}
                  height={project.photo.height}
                  loading="lazy"
                  decoding="async"
                />
              </span>
              <span className="photo-caption">
                <span>{project.category}</span>
                <span className="photo-action">View {project.photo.kind}</span>
              </span>
            </button>
            <p className="eyebrow project-metadata">
              <span>{project.field}</span>
              <span>{project.period}</span>
            </p>
            <h3>
              <Link to={`/projects/${project.id}`}>{project.name}</Link>
            </h3>
            <p className="project-description">{project.description}</p>
            {interactive && (
              <details className="project-story">
                <summary>
                  <span className="when-closed">Read project story</span>
                  <span className="when-open">Close story</span>
                  <span aria-hidden="true" className="story-indicator">
                    <span className="when-closed">+</span>
                    <span className="when-open">−</span>
                  </span>
                </summary>
                <div className="project-story-content">
                  <dl>
                    <div>
                      <dt>The challenge</dt>
                      <dd>{project.challenge}</dd>
                    </div>
                    <div>
                      <dt>What was built</dt>
                      <dd>{project.built}</dd>
                    </div>
                    <div>
                      <dt>Project evidence</dt>
                      <dd>{project.evidence}</dd>
                    </div>
                  </dl>
                  {project.photo.mentors && (
                    <div className="project-mentors">
                      <h4>Mentors</h4>
                      <p>{project.photo.mentors}</p>
                    </div>
                  )}
                  {project.facultyIds.length > 0 && (
                    <div className="project-faculty-links">
                      {faculty
                        .filter((member) => project.facultyIds.some((id) => id === member.id))
                        .map((member) => (
                          <button
                            type="button"
                            key={member.id}
                            onClick={(event) => onFacultySelect(member.id, event.currentTarget)}
                          >
                            <img src={member.photo} alt="" width="32" height="38" loading="lazy" />
                            <span>
                              {member.name}
                              <span className="mentor-profile-label">View faculty profile</span>
                            </span>
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              </details>
            )}
          </div>
        ))}
      </div>
      <p className="media-source project-source">
        Project details and photographs are documented in the ELC centre brief.
      </p>
      {selected !== null && (
        <PhotoViewer
          photos={projectPhotos}
          selected={selected}
          onChange={setSelected}
          onClose={() => {
            setSelected(null)
            opener.current?.focus()
          }}
        />
      )}
    </>
  )
}
