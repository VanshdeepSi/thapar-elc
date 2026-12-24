import { Link } from 'react-router-dom'
import type { projects } from '../../data/content'
import SpotlightCard from '../ui/SpotlightCard'

type Project = (typeof projects)[number]
const hiResCardSrc: Record<string, string> = {
  'thar-ev': '/images/project-thar-ev.jpg',
  'outdoor-autonomous-vehicle': '/images/project-dbw-rover.jpg',
}

export default function ProjectCard({
  project,
  suffix = '',
}: {
  project: Project
  suffix?: string
}) {
  const imageSrc = hiResCardSrc[project.id] ?? project.photo.preview
  return (
    <SpotlightCard className="work-card" id={`project-${project.id}`}>
      <Link
        className="work-link"
        to={`/projects/${project.id}${suffix}`}
        aria-label={`Explore project: ${project.name}`}
      >
        <div className={`work-image ${project.photo.kind === 'poster' ? 'is-poster' : ''}`}>
          <img
            src={imageSrc}
            alt={project.photo.alt}
            width={project.photo.width}
            height={project.photo.height}
            loading="lazy"
          />
        </div>
        <div className="work-copy">
          <div className="work-meta">
            <span>{project.field}</span>
            <span>{project.period}</span>
          </div>
          <h3>{project.name}</h3>
          <p>{project.description}</p>
          <div className="work-bottom">
            <span>{project.category}</span>
            <span>
              View case study <span aria-hidden="true">↗</span>
            </span>
          </div>
        </div>
      </Link>
    </SpotlightCard>
  )
}
