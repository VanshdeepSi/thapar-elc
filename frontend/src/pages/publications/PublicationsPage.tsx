import { Link } from 'react-router-dom'
import PageFrame from '../../components/layout/PageFrame'
import SourceNote from '../../components/ui/SourceNote'
import { useRef, useState } from 'react'
import { projects } from '../../data/content'
import PhotoViewer from '../../components/media/PhotoViewer'

const posters = projects.filter((project) => project.photo.kind === 'poster')

export default function PublicationsPage() {
  const [selected, setSelected] = useState<number | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  return (
    <PageFrame
      name="Publications"
      title="The work, documented."
      intro="Read original student project posters and explore the methods, prototypes and findings recorded by ELC teams."
      heroImage={{
        src: '/images/hero-publications.jpg',
        alt: 'Deep-navy structural engineering blueprint layout showing technical elevation studies',
        objectPosition: 'center 50%',
      }}
    >
      <div className="archive-register" aria-label="Publication collection">
        <div>
          <strong>02</strong>
          <span>Original project posters</span>
        </div>
        <div>
          <strong>2023–25</strong>
          <span>Summer internship records</span>
        </div>
        <div>
          <strong>Open access</strong>
          <span>Read the original artwork</span>
        </div>
      </div>
      <section className="centre-section" aria-labelledby="posters-heading">
        <div className="centre-section-title">
          <p className="centre-kicker">Student work</p>
          <h2 id="posters-heading">Project posters</h2>
          <p>Original summer-internship posters reproduced from the centre brief.</p>
        </div>
        <div className="publication-list">
          {posters.map((project, index) => (
            <article className="publication-item" key={project.id}>
              <button
                className="publication-art"
                aria-label={`Read poster: ${project.name}`}
                onClick={(event) => {
                  opener.current = event.currentTarget
                  setSelected(index)
                }}
              >
                <img
                  src={project.photo.preview}
                  alt={project.photo.alt}
                  width={project.photo.width}
                  height={project.photo.height}
                  loading="lazy"
                />
                <span>Open original poster ↗</span>
              </button>
              <div>
                <p className="centre-kicker">
                  Record 0{index + 1} / {project.period}
                </p>
                <h3>{project.name}</h3>
                <p>{project.description}</p>
                <dl className="publication-index">
                  <div>
                    <dt>Format</dt>
                    <dd>Original student poster</dd>
                  </div>
                  <div>
                    <dt>Inside</dt>
                    <dd>Methodology · findings · team credits</dd>
                  </div>
                </dl>
                <Link className="centre-text-link" to={`/projects/${project.id}`}>
                  Project context ↗
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="publication-note">
        <p className="centre-kicker">Journal & conference publications</p>
        <h2>A verified bibliography is still to come.</h2>
        <p>
          A confirmed list of ELC-affiliated research papers is not available in the current source
          material. The student posters above are project records, not peer-reviewed publications.
        </p>
        <Link className="centre-text-link" to="/contact">
          Contact the centre for publication enquiries ↗
        </Link>
      </section>
      <SourceNote>
        Source: original ELC Summer Internship 2023 and 2025 posters in the supplied centre brief.
        Full-size posters retain the original methodology and team credits.
      </SourceNote>
      {selected !== null && (
        <PhotoViewer
          photos={posters.map((project) => project.photo)}
          selected={selected}
          onChange={setSelected}
          onClose={() => {
            setSelected(null)
            opener.current?.focus()
          }}
        />
      )}
    </PageFrame>
  )
}
