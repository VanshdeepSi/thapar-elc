import { useRef, useState } from 'react'
import { projects } from '../content'
import PhotoViewer from './PhotoViewer'

const projectPhotos = projects.map((project) => project.photo)

export default function ProjectShowcase() {
  const [selected, setSelected] = useState<number | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)

  return (
    <>
      <div className="project-list">
        {projects.map((project, index) => (
          <div className="project" key={project.name}>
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
            <h3>{project.name}</h3>
            <p className="project-description">{project.description}</p>
          </div>
        ))}
      </div>
      <p className="media-source project-source">
        Project details, photographs and student posters are documented in the ELC centre brief.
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
