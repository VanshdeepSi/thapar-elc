import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { faculty, type FacultyMember } from '../data/faculty'
import { projects } from '../content'
import SpotlightCard from '../components/SpotlightCard'
import CopyPageLink from '../components/CopyPageLink'
import PhotoViewer from '../components/PhotoViewer'
import Reveal from '../components/Reveal'
import useReducedMotion from '../hooks/useReducedMotion'
import NotFoundPage from './NotFoundPage'
import SectionMasthead from '../components/SectionMasthead'

type Project = (typeof projects)[number]
const shortDepartment = (department: string) =>
  department
    .replace(/Computer Science (?:and|&) Engineering/, 'Computer Science')
    .replace('Electrical and Instrumentation Engineering', 'Electrical & Instrumentation')
    .replace('Electronics and Communication Engineering', 'Electronics & Communication')
const departments = [...new Set(faculty.map((member) => shortDepartment(member.department)))]
function updateQuery(
  name: string,
  value: string,
  setParameters: ReturnType<typeof useSearchParams>[1],
) {
  const next = new URLSearchParams(window.location.search)
  if (value) next.set(name, value)
  else next.delete(name)
  setParameters(next, { replace: true })
}
function Source({ children }: { children: string }) {
  return <p className="folio-source">{children}</p>
}
function EndLink({ to, label, title }: { to: string; label: string; title: string }) {
  return (
    <Link className="folio-next" to={to}>
      <span>
        <span className="folio-label">{label}</span>
        <strong>{title}</strong>
      </span>
      <span className="folio-next-arrow" aria-hidden="true">
        ↗
      </span>
    </Link>
  )
}
function ProfileCard({
  member,
  featured = false,
  index = 0,
  suffix = '',
}: {
  member: FacultyMember
  featured?: boolean
  index?: number
  suffix?: string
}) {
  const count = projects.filter((project) =>
    project.facultyIds.some((id) => id === member.id),
  ).length
  return (
    <SpotlightCard
      id={`${featured ? 'leader' : 'person'}-${member.id}`}
      className={`identity-card ${featured ? `identity-featured identity-tone-${index}` : ''}`}
    >
      <Link
        className="identity-link"
        to={`/people/${member.id}${suffix}`}
        aria-label={`View profile: ${member.name}`}
      >
        <div className="identity-top">
          <span>{featured ? 'Centre leadership' : member.role}</span>
        </div>
        <div className="identity-main">
          <div className="identity-portrait">
            <img
              src={member.photo}
              alt=""
              width="140"
              height="170"
              loading="lazy"
              style={{ objectPosition: member.photoPosition }}
            />
          </div>
          <div className="identity-copy">
            <p className="identity-role">{featured ? member.role : member.designation}</p>
            <h3>{member.name}</h3>
            <p className="identity-department">{member.department}</p>
            {featured && <p className="identity-designation">{member.designation}</p>}
            {featured && <p className="identity-expertise">{member.specialisation}</p>}
          </div>
        </div>
        <div className="identity-bottom">
          <span>
            {count
              ? `${count} documented projects`
              : featured
                ? 'Centre leadership'
                : member.id === 'sharad-saxena'
                  ? 'Centre coordination'
                  : 'Department coordinator'}
          </span>
          <span className="identity-open">
            View profile <span aria-hidden="true">↗</span>
          </span>
        </div>
      </Link>
    </SpotlightCard>
  )
}

export function PeoplePage() {
  const [parameters, setParameters] = useSearchParams()
  const query = parameters.get('q') ?? ''
  const department = parameters.get('department') ?? ''
  const filtering = Boolean(query || department)
  const visible = faculty.filter(
    (member) =>
      (!department || shortDepartment(member.department) === department) &&
      `${member.name} ${member.department} ${member.role} ${member.specialisation ?? ''}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  const suffix = parameters.size ? `?${parameters}` : ''
  return (
    <main id="page-content" className="folio-page people-folio inner-page" tabIndex={-1}>
      <SectionMasthead
        name="People"
        title={
          <>
            Good questions. <br />
            <em>Experienced guides.</em>
          </>
        }
        intro={`Centre leadership and faculty mentorship across ${departments.length} disciplines. Meet the people connecting ideas to working prototypes.`}
      >
        <a href="#faculty-directory" className="folio-inline">
          Meet all {faculty.length} faculty <span aria-hidden="true">↓</span>
        </a>
      </SectionMasthead>
      <section className="people-leaders" aria-labelledby="people-leaders-title">
        <div className="folio-section-heading">
          <h2 id="people-leaders-title">Centre leadership</h2>
          <span>Experiential Learning Centre</span>
        </div>
        <div className="identity-leaders">
          {faculty.slice(0, 2).map((member, index) => (
            <Reveal key={member.id}>
              <ProfileCard member={member} featured index={index} />
            </Reveal>
          ))}
        </div>
      </section>
      <section
        id="faculty-directory"
        className="people-directory"
        aria-labelledby="directory-title"
      >
        <div className="folio-section-heading">
          <div>
            <p className="folio-label">Faculty directory</p>
            <h2 id="directory-title">Explore our faculty.</h2>
          </div>
          <span>
            {departments.length} disciplines / {faculty.length} people
          </span>
        </div>
        <div className="discipline-rail" role="group" aria-label="Browse faculty disciplines">
          <button
            aria-pressed={!department}
            onClick={() => updateQuery('department', '', setParameters)}
          >
            All disciplines <span>{faculty.length}</span>
          </button>
          {departments.map((name) => (
            <button
              key={name}
              aria-pressed={department === name}
              onClick={() =>
                updateQuery('department', department === name ? '' : name, setParameters)
              }
            >
              {name}
              <span>
                {faculty.filter((member) => shortDepartment(member.department) === name).length}
              </span>
            </button>
          ))}
        </div>
        <div className="folio-filterbar">
          <label className="folio-search">
            <span className="visually-hidden">Search faculty</span>
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={query}
              placeholder="Search names, disciplines or expertise"
              onChange={(event) => updateQuery('q', event.target.value, setParameters)}
            />
          </label>
          <label className="folio-select" htmlFor="people-department">
            <span className="visually-hidden">Department</span>
            <select
              id="people-department"
              aria-label="Department"
              value={department}
              onChange={(event) => updateQuery('department', event.target.value, setParameters)}
            >
              <option value="">All disciplines</option>
              {departments.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="folio-results">
          <p role="status">
            {visible.length} {visible.length === 1 ? 'faculty member' : 'faculty members'}
          </p>
          {filtering && (
            <button type="button" onClick={() => setParameters({}, { replace: true })}>
              Clear filters ↺
            </button>
          )}
        </div>
        <div className="identity-grid">
          {visible.map((member) => (
            <Reveal key={member.id}>
              <ProfileCard member={member} suffix={suffix} />
            </Reveal>
          ))}
        </div>
        {!visible.length && (
          <div className="folio-empty">
            <h3>No matching faculty.</h3>
            <p>Try another name or choose a different discipline.</p>
            <button className="folio-button" onClick={() => setParameters({}, { replace: true })}>
              Show everyone
            </button>
          </div>
        )}
      </section>
      <Source>
        Faculty roles, portraits and department affiliations follow the supplied ELC centre brief.
        Leadership expertise and email addresses also use the public ELC portal.
      </Source>
      <EndLink to="/projects" label="Explore the centre" title="Projects & student work." />
    </main>
  )
}

const focusProjects = [projects[0], projects[1], projects[5]]
function ProjectFocus() {
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()
  const project = focusProjects[active]
  return (
    <section className="project-focus" aria-label="Project showcase">
      <div className="focus-grid" aria-hidden="true" />
      <div className="focus-topline">
        <span>Selected projects</span>
        <span>Design, development and testing</span>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          className="focus-stage"
          key={project.id}
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
          transition={{ duration: reduced ? 0 : 0.22 }}
        >
          <div className="focus-copy">
            <p className="folio-label">{project.field}</p>
            <h2>{project.name}</h2>
            <p>{project.description}</p>
            <Link className="folio-button light" to={`/projects/${project.id}`}>
              Inside the project <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <Link
            className="focus-image"
            to={`/projects/${project.id}`}
            aria-label={`Explore ${project.name}`}
          >
            <img
              src={project.photo.src}
              alt={project.photo.alt}
              width={project.photo.width}
              height={project.photo.height}
            />
            <span className="focus-image-caption">
              <span>{project.category}</span>
              <span>{project.period}</span>
            </span>
          </Link>
        </motion.div>
      </AnimatePresence>
      <div className="focus-selectors" role="group" aria-label="Choose a featured project">
        {focusProjects.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={index === active}
            onClick={() => setActive(index)}
          >
            <span>0{index + 1}</span>
            <span>{item.name}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
const groups = ['All work', 'Mobility', 'Internships', 'Healthcare']
const projectGroup = (project: Project) =>
  project.category === 'Student summer internship'
    ? 'Internships'
    : project.id === 'jee-1-mechanical-ventilator'
      ? 'Healthcare'
      : 'Mobility'
function ProjectCard({ project, suffix = '' }: { project: Project; suffix?: string }) {
  return (
    <SpotlightCard className="work-card" id={`project-${project.id}`}>
      <Link
        className="work-link"
        to={`/projects/${project.id}${suffix}`}
        aria-label={`Explore project: ${project.name}`}
      >
        <div className={`work-image ${project.photo.kind === 'poster' ? 'is-poster' : ''}`}>
          <img
            src={project.photo.preview}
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
export function ProjectsPage() {
  const [parameters, setParameters] = useSearchParams()
  const category = parameters.get('category') ?? 'All work'
  const query = parameters.get('q') ?? ''
  const visible = projects.filter(
    (project) =>
      (category === 'All work' || projectGroup(project) === category) &&
      `${project.name} ${project.field} ${project.description}`
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  )
  const suffix = parameters.size ? `?${parameters}` : ''
  return (
    <main id="page-content" className="folio-page projects-folio inner-page" tabIndex={-1}>
      <SectionMasthead
        name="Projects"
        title={
          <>
            Engineering you <br />
            <em>can point to.</em>
          </>
        }
        intro="Student projects and faculty-led engineering, documented from concept to prototype. Explore the decisions, people and evidence behind the work."
      >
        <a href="#project-library" className="folio-inline">
          Explore all six projects <span aria-hidden="true">↓</span>
        </a>
      </SectionMasthead>
      <ProjectFocus />
      <section id="project-library" className="work-library" aria-labelledby="work-title">
        <div className="folio-section-heading">
          <div>
            <p className="folio-label">Project archive</p>
            <h2 id="work-title">Explore the work.</h2>
          </div>
          <span>Student teams & faculty-led work</span>
        </div>
        <div className="work-filters">
          <div className="work-filter-pills" role="group" aria-label="Filter projects">
            {groups.map((group) => (
              <button
                key={group}
                aria-pressed={category === group}
                onClick={() =>
                  updateQuery('category', group === 'All work' ? '' : group, setParameters)
                }
              >
                {group}
                <span>
                  {group === 'All work'
                    ? projects.length
                    : projects.filter((project) => projectGroup(project) === group).length}
                </span>
              </button>
            ))}
          </div>
          <label className="folio-search">
            <span className="visually-hidden">Search projects</span>
            <span aria-hidden="true">⌕</span>
            <input
              value={query}
              type="search"
              placeholder="Find a project"
              onChange={(event) => updateQuery('q', event.target.value, setParameters)}
            />
          </label>
        </div>
        <div className="folio-results">
          <p role="status">
            {visible.length} {visible.length === 1 ? 'project' : 'projects'} in the collection
          </p>
          {(query || category !== 'All work') && (
            <button onClick={() => setParameters({}, { replace: true })}>Clear filters ↺</button>
          )}
        </div>
        <div className="work-grid">
          {visible.map((project) => (
            <Reveal key={project.id}>
              <ProjectCard project={project} suffix={suffix} />
            </Reveal>
          ))}
        </div>
        {!visible.length && (
          <div className="folio-empty">
            <h3>No matching projects.</h3>
            <p>Try another search or explore the full collection.</p>
            <button className="folio-button" onClick={() => setParameters({}, { replace: true })}>
              Show all projects
            </button>
          </div>
        )}
      </section>
      <Source>
        All six projects, original photographs and student posters are documented in the ELC centre
        brief. Dates refer to the recorded development period or internship.
      </Source>
      <EndLink to="/people" label="Explore the centre" title="Faculty & leadership." />
    </main>
  )
}

export function PersonPage() {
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

export function ProjectPage() {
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
