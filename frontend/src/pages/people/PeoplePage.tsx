import { useSearchParams } from 'react-router-dom'
import { faculty } from '../../data/faculty'
import Reveal from '../../components/ui/Reveal'
import SectionMasthead from '../../components/layout/SectionMasthead'
import ProfileCard from '../../components/cards/ProfileCard'
import { Source, EndLink } from '../../components/ui/PortfolioElements'
import updateQuery from '../../utils/updateQuery'

const shortDepartment = (department: string) =>
  department
    .replace(/Computer Science (?:and|&) Engineering/, 'Computer Science')
    .replace('Electrical and Instrumentation Engineering', 'Electrical & Instrumentation')
    .replace('Electronics and Communication Engineering', 'Electronics & Communication')
// The two centre leaders have their own section, so the directory lists everyone after them.
const leaders = faculty.slice(0, 2)
const directoryFaculty = faculty.slice(2)
const disciplineCount = new Set(faculty.map((member) => shortDepartment(member.department))).size
const departments = [
  ...new Set(directoryFaculty.map((member) => shortDepartment(member.department))),
]
export default function PeoplePage() {
  const [parameters, setParameters] = useSearchParams()
  const query = parameters.get('q') ?? ''
  const department = parameters.get('department') ?? ''
  const filtering = Boolean(query || department)
  const visible = directoryFaculty.filter(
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
        heroImage={{
          src: '/images/hero-people.jpg',
          alt: 'Engineering students collaborating over a circuit board inside an electronics laboratory',
          objectPosition: 'center 28%',
        }}
        title={
          <>
            Good questions. <br />
            <em>Experienced guides.</em>
          </>
        }
        intro={`Centre leadership and faculty mentorship across ${disciplineCount} disciplines. Meet the people connecting ideas to working prototypes.`}
      >
        <a href="#faculty-directory" className="folio-inline">
          Meet all {directoryFaculty.length} faculty <span aria-hidden="true">↓</span>
        </a>
      </SectionMasthead>
      <section className="people-leaders" aria-labelledby="people-leaders-title">
        <div className="folio-section-heading">
          <h2 id="people-leaders-title">Centre leadership</h2>
          <span>Experiential Learning Centre</span>
        </div>
        <div className="identity-leaders">
          {leaders.map((member, index) => (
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
            {departments.length} disciplines / {directoryFaculty.length} people
          </span>
        </div>
        <div className="discipline-rail" role="group" aria-label="Browse faculty disciplines">
          <button
            aria-pressed={!department}
            onClick={() => updateQuery('department', '', setParameters)}
          >
            All disciplines <span>{directoryFaculty.length}</span>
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
                {
                  directoryFaculty.filter((member) => shortDepartment(member.department) === name)
                    .length
                }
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
