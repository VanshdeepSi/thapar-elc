import { Link } from 'react-router-dom'
import { Source, EndLink } from '../../components/ui/PortfolioElements'
import { useParams, useSearchParams } from 'react-router-dom'
import { faculty } from '../../data/faculty'
import { projects } from '../../data/content'
import CopyPageLink from '../../components/ui/CopyPageLink'
import Reveal from '../../components/ui/Reveal'
import ProjectCard from '../../components/cards/ProjectCard'
import NotFoundPage from '../not-found/NotFoundPage'

export default function PersonPage() {
  const { id } = useParams()
  const [parameters] = useSearchParams()
  const member = faculty.find((person) => person.id === id)
  if (!member) return <NotFoundPage />
  const related = projects.filter((project) => project.facultyIds.some((key) => key === member.id))
  const suffix = parameters.size ? `?${parameters}` : ''
  const next = faculty[(faculty.indexOf(member) + 1) % faculty.length]
  return (
    <main id="page-content" className="folio-page profile-page inner-page" tabIndex={-1}>
      <div className="folio-breadcrumb">
        <Link to={`/people${suffix}#person-${member.id}`}>← All people</Link>
        <span>Faculty profile / {String(faculty.indexOf(member) + 1).padStart(2, '0')}</span>
      </div>
      <section className="profile-hero" aria-labelledby="profile-name">
        <div className="profile-portrait-stage">
          <div className="profile-photo-frame">
            <img
              src={member.photo}
              alt={member.name}
              width="240"
              height="290"
              style={{ objectPosition: member.photoPosition }}
            />
          </div>
          <span className="profile-stage-caption">Experiential Learning Centre</span>
        </div>
        <div className="profile-hero-copy">
          <p className="folio-label">{member.role}</p>
          <h1 id="profile-name">{member.name}</h1>
          <p className="profile-title">
            {member.designation}
            <br />
            {member.department}
          </p>
          {member.specialisation && (
            <p className="profile-specialisation">{member.specialisation}</p>
          )}
          <div className="folio-actions">
            {member.email ? (
              <a className="folio-button" href={`mailto:${member.email}`}>
                Send an email <span aria-hidden="true">↗</span>
              </a>
            ) : (
              <Link className="folio-button" to="/contact">
                Contact the centre ↗
              </Link>
            )}
            <CopyPageLink key={member.id} path={`/people/${member.id}`} />
          </div>
        </div>
      </section>
      <section className="profile-facts" aria-label="Faculty information">
        <div>
          <span>Discipline</span>
          <strong>{member.department}</strong>
        </div>
        <div>
          <span>Role at the centre</span>
          <strong>{member.role}</strong>
        </div>
        <div>
          <span>{related.length ? 'Project mentorship' : 'Academic designation'}</span>
          <strong>
            {related.length ? `${related.length} documented projects` : member.designation}
          </strong>
        </div>
      </section>
      {related.length > 0 ? (
        <section className="profile-work" aria-labelledby="mentorship-title">
          <div className="folio-section-heading">
            <div>
              <p className="folio-label">From guidance to practice</p>
              <h2 id="mentorship-title">Project mentorship.</h2>
            </div>
            <span>Credited in the centre brief</span>
          </div>
          <div className="work-grid">
            {related.map((project) => (
              <Reveal key={project.id}>
                <ProjectCard project={project} />
              </Reveal>
            ))}
          </div>
        </section>
      ) : (
        <section className="profile-conversation">
          <p className="folio-label">Learning across disciplines</p>
          <h2>Start with a question.</h2>
          <p>
            {member.name} is listed as a department faculty coordinator for {member.department} in
            the centre brief. Explore the activity programme or contact the centre to find the right
            starting point.
          </p>
          <Link className="folio-inline" to="/activities">
            Explore learning activities ↗
          </Link>
        </section>
      )}
      <Source>{`Source: ${member.source}.`}</Source>
      <EndLink to={`/people/${next.id}`} label="Next faculty profile" title={next.name} />
    </main>
  )
}
