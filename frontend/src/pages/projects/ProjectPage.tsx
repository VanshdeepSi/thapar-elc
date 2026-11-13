import { Link } from 'react-router-dom'
import { Source, EndLink } from '../../components/ui/PortfolioElements'
import { useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { faculty } from '../../data/faculty'
import { projects } from '../../data/content'
import CopyPageLink from '../../components/ui/CopyPageLink'
import PhotoViewer from '../../components/media/PhotoViewer'
import Reveal from '../../components/ui/Reveal'
import ProfileCard from '../../components/cards/ProfileCard'
import NotFoundPage from '../not-found/NotFoundPage'

export default function ProjectPage() {
  const { id } = useParams()
  return <ProjectDetail key={id} id={id} />
}

function ProjectDetail({ id }: { id?: string }) {
  const [parameters] = useSearchParams()
  const [photoOpen, setPhotoOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const project = projects.find((item) => item.id === id)
  if (!project) return <NotFoundPage />
  const mentors = faculty.filter((person) => project.facultyIds.some((key) => key === person.id))
  const suffix = parameters.size ? `?${parameters}` : ''
  const next = projects[(projects.indexOf(project) + 1) % projects.length]
  return (
    <main id="page-content" className="folio-page case-page inner-page" tabIndex={-1}>
      <div className="folio-breadcrumb">
        <Link to={`/projects${suffix}#project-${project.id}`}>← All projects</Link>
        <span>Case study / {String(projects.indexOf(project) + 1).padStart(2, '0')}</span>
      </div>
      <header className="case-heading">
        <p className="folio-label">
          <span className="folio-dot" />
          {project.field}
        </p>
        <h1>{project.name}</h1>
        <p>{project.description}</p>
        <div className="case-heading-bottom">
          <span>
            {project.category} <span aria-hidden="true">/</span> {project.period}
          </span>
          <CopyPageLink key={project.id} path={`/projects/${project.id}`} />
        </div>
      </header>
      <button
        ref={opener}
        className={`case-artwork ${project.photo.kind === 'poster' ? 'is-poster' : ''}`}
        onClick={() => setPhotoOpen(true)}
        aria-label={`View original ${project.photo.kind}: ${project.name}`}
      >
        <img
          src={project.photo.src}
          alt={project.photo.alt}
          width={project.photo.width}
          height={project.photo.height}
        />
        <span>
          Explore original {project.photo.kind} <span aria-hidden="true">↗</span>
        </span>
      </button>
      <div className="case-story-layout">
        <aside className="case-story-index">
          <span className="folio-label">Inside the build</span>
          <a href="#challenge">01 / The challenge</a>
          <a href="#built">02 / What was built</a>
          <a href="#evidence">03 / Project evidence</a>
          {mentors.length > 0 && <a href="#mentors">04 / The mentors</a>}
        </aside>
        <div className="case-story-sections">
          {[
            { id: 'challenge', label: 'The challenge', content: project.challenge },
            { id: 'built', label: 'What was built', content: project.built },
            { id: 'evidence', label: 'Project evidence', content: project.evidence },
          ].map((section, index) => (
            <Reveal key={section.id} id={section.id} className="case-story-section">
              <span className="folio-label">0{index + 1}</span>
              <h2>{section.label}</h2>
              <p>{section.content}</p>
            </Reveal>
          ))}
        </div>
      </div>
      {(mentors.length > 0 || project.photo.mentors) && (
        <section id="mentors" className="case-mentors" aria-labelledby="mentors-title">
          <div className="folio-section-heading">
            <div>
              <p className="folio-label">The people behind the project</p>
              <h2 id="mentors-title">Project mentors.</h2>
            </div>
          </div>
          {project.photo.mentors && <p className="case-mentor-credits">{project.photo.mentors}</p>}
          <div className="identity-grid">
            {mentors.map((member) => (
              <ProfileCard key={member.id} member={member} />
            ))}
          </div>
        </section>
      )}
      <Source>{`Source: ${project.photo.source}.`}</Source>
      <EndLink to={`/projects/${next.id}`} label="Next project" title={next.name} />
      {photoOpen && (
        <PhotoViewer
          photos={[project.photo]}
          selected={0}
          onChange={() => {}}
          onClose={() => {
            setPhotoOpen(false)
            opener.current?.focus()
          }}
        />
      )}
    </main>
  )
}
