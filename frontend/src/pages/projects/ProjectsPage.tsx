import { useSearchParams } from 'react-router-dom'
import { projects } from '../../data/content'
import SectionMasthead from '../../components/layout/SectionMasthead'
import Reveal from '../../components/ui/Reveal'
import ProjectCard from '../../components/cards/ProjectCard'
import ProjectFocus from './components/ProjectFocus'
import { Source, EndLink } from '../../components/ui/PortfolioElements'
import updateQuery from '../../utils/updateQuery'

type Project = (typeof projects)[number]
const groups = ['All work', 'Mobility', 'Internships', 'Healthcare']
const projectGroup = (project: Project) =>
  project.category === 'Student summer internship'
    ? 'Internships'
    : project.id === 'jee-1-mechanical-ventilator'
      ? 'Healthcare'
      : 'Mobility'
export default function ProjectsPage() {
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
        heroImage={{
          src: '/images/hero-projects.jpg',
          alt: 'Multi-axis industrial robotic arms assembling an automotive chassis frame inside a fabrication bay',
          objectPosition: 'center 42%',
        }}
        title={
          <>
            Engineering you <br />
            <em>can point to.</em>
          </>
        }
        intro="Student projects and faculty-led engineering, documented from concept to prototype. Explore the decisions, people and evidence behind the work."
      >
        <a href="#project-library" className="folio-inline">
          Explore all five projects <span aria-hidden="true">↓</span>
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
        All five projects, original photographs and student posters are documented in the ELC centre
        brief. Dates refer to the recorded development period or internship.
      </Source>
      <EndLink to="/people" label="Explore the centre" title="Faculty & leadership." />
    </main>
  )
}
